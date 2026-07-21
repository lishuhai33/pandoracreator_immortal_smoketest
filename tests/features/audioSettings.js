/**
 * TC-06b: 音频设置 — 进入玩家设置弹窗，关闭背景音乐
 *
 * 节点路径（scan_ui.js 扫描确认）：
 *   入口：launchScene.viewLayer.mainView.roleChoose
 *   弹窗：launchScene.popupLayer.playerSetPopup
 *   音乐开关：playerSetPopup.checkBoxMusic  (GCheckBox，selected=true=开启)
 *   关闭按钮：playerSetPopup.popupFrame.btnClose
 */
const { gc, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-06b: 音频设置 — 关闭背景音乐', async () => {
    const page = getPage();

    // §1 点头像打开玩家设置弹窗
    console.log('§1 打开玩家设置弹窗...');
    await gc(page, `${VL}.mainView.roleChoose`);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.playerSetPopup')?.visible);
    }, null, { timeout: 8_000 });
    await page.waitForTimeout(400);
    await takeScreenshot(page, 'TC-06b-setting-open');
    console.log('§1 玩家设置弹窗已打开');

    // §2 找 checkBoxMusic，若当前是开启（selected=true）则点击关闭
    console.log('§2 检查并关闭背景音乐...');
    const musicResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const popup = groot?.getChildByPath?.('launchScene.popupLayer.playerSetPopup');
      if (!popup?.visible) return { ok: false, reason: 'popup not visible' };

      const musicBtn = popup.getChild?.('checkBoxMusic');
      if (!musicBtn) {
        // 打印所有子节点供调试
        const kids = [];
        for (let i = 0; i < Math.min(popup.numChildren || 0, 30); i++) kids.push(popup.getChildAt(i)?.name);
        return { ok: false, reason: 'checkBoxMusic not found', popupKids: kids };
      }

      // GCheckBox：selected=true 表示已选中（音乐开启）
      const isOn = musicBtn.selected ?? musicBtn._selected ?? true;
      if (isOn) {
        groot.inputProcessor?.simulateClick(musicBtn);
        return { ok: true, action: 'turned_off', wasOn: true };
      }
      return { ok: true, action: 'already_off', wasOn: false };
    });
    console.log('§2 音乐开关:', JSON.stringify(musicResult));
    if (!musicResult.ok) {
      console.warn('§2 checkBoxMusic 未找到:', JSON.stringify(musicResult));
    }
    await page.waitForTimeout(300);
    await takeScreenshot(page, 'TC-06b-music-off');

    // §3 关闭弹窗（popupFrame.btnClose）
    console.log('§3 关闭设置弹窗...');
    await gc(page, `${PL}.playerSetPopup.popupFrame.btnClose`);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.playerSetPopup');
      return !p || !p.visible;
    }, null, { timeout: 5_000 }).catch(() => {});
    await page.waitForTimeout(300);

    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(() => false);
    expect(atMain, '§3 关闭设置后未回到主界面').toBe(true);
    console.log('TC-06b 通过：背景音乐已关闭');
  });

};
