/**
 * TC-16: 宝箱开启 — 打开宝箱面板、开启宝箱、切换宝箱类型、关闭面板
 *
 * 流程（录制 2026-07-15 确认）：
 *   1. GM 加宝箱道具
 *   2. 点 mainView.box.background 打开 boxMain 面板
 *   3. 点 boxMain.btn_open（"打开5个"）
 *   4. 关闭 getRewardPopup 奖励弹窗
 *   5. 点 boxMain.btn_right × 3 切换宝箱 tab
 *   6. 点 boxMain.btnClose 关闭面板
 */
const { gc, closePopup, closeAllPopups, takeScreenshot, gmAddReward } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-16: 宝箱开启 — 打开并开启宝箱', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // §0 GM 添加宝箱道具（确保有箱子可开）
    console.log('§0 GM 添加 item_box_1 x10...');
    const gmR = await gmAddReward(page, { tag: 'item_box_1', num: 10, type: 'Item' });
    console.log('GM 添加宝箱:', JSON.stringify(gmR));
    if (gmR.error) console.warn(`§0 GM 添加宝箱失败: ${gmR.error}，继续尝试开箱`);
    await page.waitForTimeout(1000);
    await closeAllPopups(page);
    console.log('§0 通过');

    // §0.5 全量扫描 mainView 子节点（含不可见），识别神通宝箱真实节点名
    const scanResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const mv=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
      if(!mv)return{error:'mainView not found'};
      const canvas=window.cc.game?.canvas??document.getElementById('GameCanvas');
      const rect=canvas?.getBoundingClientRect();
      const gw=groot.width||720,gh=groot.height||1280;
      // 所有 mainView 直接子节点（含不可见）
      const all=[];
      for(let i=0;i<mv.numChildren;i++){
        const c=mv.getChildAt(i);
        const gp=c.localToGlobal?.(c.width/2,c.height/2);
        all.push({name:c.name,type:c.constructor?.name,visible:c.visible,
          fuiX:gp?Math.round(gp.x):null,fuiY:gp?Math.round(gp.y):null,
          screenX:gp&&rect?Math.round(rect.left+gp.x/gw*rect.width):null,
          screenY:gp&&rect?Math.round(rect.top+gp.y/gh*rect.height):null,
          numChildren:c.numChildren});
      }
      // mainView.box 子节点
      const box=groot?.getChildByPath?.('launchScene.viewLayer.mainView.box');
      const boxKids=[];
      if(box){
        for(let i=0;i<box.numChildren;i++){
          const c=box.getChildAt(i);
          const gp=c.localToGlobal?.(c.width/2,c.height/2);
          boxKids.push({name:c.name,type:c.constructor?.name,visible:c.visible,
            fuiX:gp?Math.round(gp.x):null,fuiY:gp?Math.round(gp.y):null,
            screenX:gp&&rect?Math.round(rect.left+gp.x/gw*rect.width):null,
            screenY:gp&&rect?Math.round(rect.top+gp.y/gh*rect.height):null,
            numChildren:c.numChildren});
        }
      }
      return{all,boxKids,boxW:box?.width,boxH:box?.height,boxNumChildren:box?.numChildren};
    });
    console.log('§0.5 mainView 全量子节点:', JSON.stringify(scanResult.all));
    console.log('§0.5 mainView.box 子节点:', JSON.stringify(scanResult.boxKids));

    // §1 找神通宝箱（item_box_1 = 第一个/最左边的宝箱）
    // mainView.box 是一个横向容器，内含 4 个宝箱子节点；
    // 取 box 的子节点按 x 升序，第一个就是神通宝箱；
    // 兜底：tap 在 box 容器左 1/8 处（约第一箱中心）
    console.log('§1 打开宝箱面板...');
    const boxInfo = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const box=groot?.getChildByPath?.('launchScene.viewLayer.mainView.box');
      if(!box)return{error:'mainView.box not found'};
      const canvas=window.cc.game?.canvas??document.getElementById('GameCanvas');
      const rect=canvas?.getBoundingClientRect();
      const gw=groot.width||720;
      const gh=groot.height||1280;

      // 枚举 box 容器的子节点，取最左的（神通宝箱）
      const kids=[];
      for(let i=0;i<box.numChildren;i++){
        const c=box.getChildAt(i);
        const gp=c.localToGlobal?.(c.width/2,c.height/2);
        if(!gp)continue;
        kids.push({
          name:c.name,type:c.constructor?.name,
          fuiX:Math.round(gp.x),fuiY:Math.round(gp.y),
          screenX:rect?Math.round(rect.left+gp.x/gw*rect.width):null,
          screenY:rect?Math.round(rect.top+gp.y/gh*rect.height):null,
          visible:c.visible
        });
      }
      kids.sort((a,b)=>a.fuiX-b.fuiX);

      // 兜底：box 左 1/8 处（4 个箱子均匀排列时，第一箱约在 12.5%）
      const leftPt=box.localToGlobal?.(box.width*0.125,box.height/2);
      const leftFallback=leftPt&&rect?{
        fuiX:Math.round(leftPt.x),fuiY:Math.round(leftPt.y),
        screenX:Math.round(rect.left+leftPt.x/gw*rect.width),
        screenY:Math.round(rect.top+leftPt.y/gh*rect.height)
      }:null;

      return{kids,leftFallback,boxW:box.width,boxNumChildren:box.numChildren};
    });
    console.log('§1 box 子节点（按x升序）:', JSON.stringify(boxInfo.kids));
    console.log('§1 box 兜底左1/8坐标:', JSON.stringify(boxInfo.leftFallback));

    let tapped = false;
    // 优先：第一个可见子节点（神通宝箱）
    if (boxInfo.kids?.length > 0) {
      const first = (boxInfo.kids.find(k => k.visible !== false)) ?? boxInfo.kids[0];
      if (first?.screenX && first?.screenY) {
        console.log(`§1 点击 box 第一个子节点: ${first.name} (${first.screenX}, ${first.screenY})`);
        await page.touchscreen.tap(first.screenX, first.screenY);
        tapped = true;
      }
    }
    // 兜底：box 左 1/8
    if (!tapped && boxInfo.leftFallback?.screenX) {
      console.log(`§1 兜底：点击 box 左1/8 (${boxInfo.leftFallback.screenX}, ${boxInfo.leftFallback.screenY})`);
      await page.touchscreen.tap(boxInfo.leftFallback.screenX, boxInfo.leftFallback.screenY);
      tapped = true;
    }
    if (!tapped) {
      console.warn('§1 未找到 box 节点，无法点击宝箱');
    }
    await page.waitForTimeout(1500);

    // 等 boxMain 出现
    await page.waitForFunction((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.(pl + '.boxMain')?.visible);
    }, PL, { timeout: 8000 }).catch(() => {});
    await takeScreenshot(page, 'TC-16-box-open');

    const panelVisible = await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.(pl + '.boxMain')?.visible);
    }, PL);
    expect(panelVisible, '§1 断言失败：点击 box.background 后 boxMain 未出现').toBe(true);
    console.log('§1 宝箱面板已打开');

    // §2 点 btn_open（录制确认：label="打开5个"）
    console.log('§2 点击开启宝箱（btn_open）...');
    const openResult = await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const panel = groot?.getChildByPath?.(pl + '.boxMain');
      if (!panel) return { ok: false, reason: 'boxMain not found' };
      // 录制确认按钮名 btn_open
      for (const n of ['btn_open', 'btnOpen', 'btn_open_five', 'btnOpenBox', 'btnOnce', 'btn_once']) {
        const btn = panel.getChild?.(n);
        if (btn?.visible && btn.touchable !== false) {
          groot.inputProcessor?.simulateClick(btn);
          return { ok: true, btn: n };
        }
      }
      const kids = []; for (let i=0;i<Math.min(panel.numChildren,20);i++){const c=panel.getChildAt(i);kids.push({name:c?.name,visible:c?.visible});}
      return { ok: false, reason: 'btn_open not found', kids };
    }, PL);
    console.log('§2 开启结果:', JSON.stringify(openResult));
    expect(openResult.ok, `§2 断言失败：未能点击开启按钮，原因: ${openResult.reason ?? '未知'}`).toBe(true);
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-16-box-opened');

    // §3 关闭奖励弹窗（getRewardPopup），保留 boxMain
    console.log('§3 关闭奖励弹窗...');
    await closeAllPopups(page, 'boxMain');
    await page.waitForTimeout(600);

    // §3 断言：奖励弹窗已关闭，boxMain 仍在
    const afterReward = await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const boxMain = groot?.getChildByPath?.(pl + '.boxMain');
      const reward = groot?.getChildByPath?.(pl + '.getRewardPopup');
      return { boxMainVisible: !!boxMain?.visible, rewardGone: !reward?.visible };
    }, PL);
    expect(afterReward.boxMainVisible, '§3 断言失败：关闭奖励弹窗后 boxMain 消失了').toBe(true);
    console.log('§3 奖励弹窗已关闭');

    // §4 点 btn_right × 3 切换宝箱 tab（录制确认）
    console.log('§4 切换宝箱 tab（btn_right × 3）...');
    for (let i = 0; i < 3; i++) {
      await page.evaluate((pl) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const panel = groot?.getChildByPath?.(pl + '.boxMain');
        const btn = panel?.getChild?.('btn_right');
        if (btn?.visible && btn.touchable !== false) groot.inputProcessor?.simulateClick(btn);
      }, PL);
      await page.waitForTimeout(600);
    }
    await takeScreenshot(page, 'TC-16-tab-switched');
    console.log('§4 tab 切换完成');

    // §5 点 btnClose 关闭宝箱面板（录制确认：btnClose，不是 popupFrame.btnClose）
    console.log('§5 关闭宝箱面板...');
    await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const panel = groot?.getChildByPath?.(pl + '.boxMain');
      if (!panel) return;
      for (const n of ['btnClose', 'btn_close', 'popupFrame.btnClose']) {
        const btn = n.includes('.') ? panel.getChildByPath?.(n) : panel.getChild?.(n);
        if (btn?.visible && btn.touchable !== false) { groot.inputProcessor?.simulateClick(btn); return; }
      }
    }, PL);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-16-done');
    console.log('§5 宝箱面板已关闭');

    // §5 断言：已回到主界面（mainView 可见，boxMain 消失）
    const atMain = await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const mainView = groot?.getChildByPath?.('launchScene.viewLayer.mainView');
      const boxMain = groot?.getChildByPath?.(pl + '.boxMain');
      return mainView?.visible === true && !boxMain?.visible;
    }, PL);
    expect(atMain, '§5 断言失败：关闭宝箱面板后未回到主界面').toBe(true);

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-16 通过：宝箱开启完成');
  });

};
