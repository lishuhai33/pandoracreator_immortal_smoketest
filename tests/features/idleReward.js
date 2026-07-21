/**
 * TC-29: 挂机奖励 — 领取挂机奖励 + 快速扫荡
 *
 * 流程：
 *   1. 点主界面 btn_idleReward 打开 idleRewardMainPopup
 *   2. 点 btn_receive 领取，关闭恭喜获得弹窗
 *   3. 点 btn_quick_sweep 快速扫荡，关闭恭喜获得弹窗
 *   4. 关闭 idleRewardMainPopup 返回主界面
 */
const { gc, closeAllPopups, takeScreenshot } = require('../helpers');

const PL    = 'launchScene.popupLayer';
const POPUP = 'idleRewardMainPopup';

// 循环关闭所有弹窗，直到 popupLayer 里除 excludeName 与无名遮罩外没有可见弹窗。
// 检查到空后额外等 1s 再确认，防止连续弹窗的动画延迟导致提前退出。
async function drainPopups(page, excludeName, label) {
  async function visibleLeftover() {
    return page.evaluate((exc) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const names = [];
      for (let i=0; i<(pl?.numChildren??0); i++) {
        const c = pl.getChildAt(i);
        if (c.visible && c.name !== '' && c.name !== exc) names.push(c.name);
      }
      return names;
    }, excludeName ?? '');
  }

  for (let round = 0; round < 12; round++) {
    await closeAllPopups(page, excludeName);
    await page.waitForTimeout(600);

    let leftover = await visibleLeftover();

    if (leftover.length === 0) {
      // 额外等 2.5s，让下一个宠物弹窗的动画有足够时间弹出再判断
      await page.waitForTimeout(2500);
      leftover = await visibleLeftover();
      if (leftover.length === 0) break;
    }

    if (label) console.log(`  drainPopups[${round}] 残留: ${leftover.join(',')}`);

    // petGet 用 stage-level touch 监听器，simulateClick 无效，必须用真实 touch 事件
    if (leftover.includes('petGet')) {
      const canvasRect = await page.evaluate(() => {
        const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const r = c?.getBoundingClientRect?.();
        return r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
      });
      if (canvasRect) {
        const tx = canvasRect.left + canvasRect.width  * 0.5;
        const ty = canvasRect.top  + canvasRect.height * 0.5;
        console.log(`  drainPopups petGet tap: (${tx.toFixed(0)}, ${ty.toFixed(0)})`);
        await page.touchscreen.tap(tx, ty);
        await page.waitForTimeout(800);
      }
    }

    // 其他无标准关闭按钮的弹窗：找 GButton 或 bg 子节点 simulateClick
    await page.evaluate((exc) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      if (!pl) return;
      function firstBtn(node, depth) {
        if (!node || depth > 6) return null;
        const t = node.constructor?.name ?? '';
        if ((t === 'GButton' || t === 'CommonBtn') && node.visible && node.touchable !== false) return node;
        for (let i=0; i<(node.numChildren??0); i++) {
          const f = firstBtn(node.getChildAt(i), depth + 1);
          if (f) return f;
        }
        return null;
      }
      for (let i=0; i<(pl.numChildren??0); i++) {
        const c = pl.getChildAt(i);
        if (!c.visible || c.name === '' || c.name === exc || c.name === 'petGet') continue;
        const btn = firstBtn(c, 0);
        if (btn) { groot.inputProcessor?.simulateClick(btn); continue; }
        const bgNode = c.getChild?.('bg') || c.getChild?.('touch') || c.getChild?.('touch_mask');
        if (bgNode) groot.inputProcessor?.simulateClick(bgNode);
      }
    }, excludeName ?? '');
    await page.waitForTimeout(600);
  }
}

module.exports = function register(test, getPage, expect) {

  test('TC-29: 挂机奖励 — 领取 + 快速扫荡', async () => {
    const page = getPage();

    // §1 打开挂机奖励弹窗
    console.log('§1 打开挂机奖励弹窗...');
    await page.waitForTimeout(500);
    await gc(page, 'launchScene.viewLayer.mainView.btn_idleReward');
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.idleRewardMainPopup')?.visible);
    }, null, { timeout: 8000 });
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-29-open');
    const popupOpen = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.idleRewardMainPopup')?.visible);
    });
    expect(popupOpen, '挂机奖励弹窗未打开（idleRewardMainPopup 不可见）').toBe(true);
    console.log('§1 挂机奖励弹窗已打开');

    // §2 点击领取按钮，关闭所有连带弹窗（可能有多个宠物/装备弹窗）
    console.log('§2 点击领取按钮...');
    await gc(page, `${PL}.${POPUP}.btn_receive`);
    await page.waitForTimeout(1500);
    await takeScreenshot(page, 'TC-29-after-receive');
    await drainPopups(page, POPUP);
    const receiveOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.idleRewardMainPopup')?.visible);
    });
    expect(receiveOk, '领取奖励后挂机弹窗意外关闭（idleRewardMainPopup 不可见）').toBe(true);
    console.log('§2 领取完毕，所有弹窗已关');

    // §3 点击快速扫荡按钮，关闭所有连带弹窗
    console.log('§3 点击快速扫荡...');
    await gc(page, `${PL}.${POPUP}.btn_quick_sweep`);
    await page.waitForTimeout(1500);
    await takeScreenshot(page, 'TC-29-after-sweep');
    await drainPopups(page, POPUP);
    console.log('§3 快速扫荡完毕，所有弹窗已关');

    // §4 关闭挂机弹窗本身
    console.log('§4 关闭挂机弹窗...');
    await drainPopups(page, '');
    await takeScreenshot(page, 'TC-29-done');

    const backOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    });
    expect(backOk, '未能返回主界面（mainView 不可见）').toBe(true);
    console.log('TC-29 通过：挂机奖励领取 + 快速扫荡完成');
  });

};
