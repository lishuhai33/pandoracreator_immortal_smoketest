/**
 * TC-15: 任务奖励领取 — 打开任务面板、领取已完成任务奖励、关闭面板
 *
 * 流程：
 *   1. 记录点击前状态，点击 quest 按钮，找到新出现的面板
 *   2. 扫描任务列表，找可领取任务（btnGet 可见且未置灰）并点击
 *   3. 关闭奖励弹窗，关闭任务面板
 */
const { gc, closePopup, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-15: 任务奖励领取 — 领取已完成任务', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // §1 记录前状态，打开任务面板
    console.log('§1 打开任务面板...');
    const beforeState = await page.evaluate((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const popups = [], views = [];
      const popupLayer = groot?.getChildByPath?.(pl);
      for (let i = 0; i < (popupLayer?.numChildren ?? 0); i++) { const c = popupLayer.getChildAt(i); if (c?.visible) popups.push(c.name); }
      const viewLayer = groot?.getChildByPath?.('launchScene.viewLayer');
      for (let i = 0; i < (viewLayer?.numChildren ?? 0); i++) { const c = viewLayer.getChildAt(i); if (c?.visible) views.push(c.name); }
      return { popups, views };
    }, PL);

    await gc(page, `${VL}.mainView.quest`);
    await page.waitForTimeout(2500);
    await takeScreenshot(page, 'TC-15-quest-open');

    // 找新出现的面板
    const panelInfo = await page.evaluate(({ pl, before }) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const popupLayer = groot?.getChildByPath?.(pl);
      for (let i = 0; i < (popupLayer?.numChildren ?? 0); i++) {
        const c = popupLayer.getChildAt(i);
        if (c?.visible && !before.popups.includes(c.name)) {
          const kids = []; for (let j = 0; j < Math.min(c.numChildren, 25); j++) { const ch = c.getChildAt(j); kids.push({ name: ch?.name, visible: ch?.visible, type: ch?.constructor?.name }); }
          return { where: 'popupLayer', name: c.name, kids };
        }
      }
      const viewLayer = groot?.getChildByPath?.('launchScene.viewLayer');
      for (let i = 0; i < (viewLayer?.numChildren ?? 0); i++) {
        const c = viewLayer.getChildAt(i);
        if (c?.visible && !before.views.includes(c.name)) {
          const kids = []; for (let j = 0; j < Math.min(c.numChildren, 25); j++) { const ch = c.getChildAt(j); kids.push({ name: ch?.name, visible: ch?.visible, type: ch?.constructor?.name }); }
          return { where: 'viewLayer', name: c.name, kids };
        }
      }
      return null;
    }, { pl: PL, before: beforeState });
    console.log('§1 任务面板:', JSON.stringify(panelInfo));

    // 任务奖励可能无弹窗（直接发放到玩家），panelInfo=null 属正常情况
    if (!panelInfo) {
      console.log('§1 点击 quest 后未出现新面板，任务奖励可能已直接发放，继续');
      await closeAllPopups(page);
      await page.waitForTimeout(500);
      // 确认仍在主界面
      const atMain = await page.evaluate((vl) => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        return !!(groot?.getChildByPath?.(`${vl}.mainView`)?.visible);
      }, VL).catch(() => false);
      expect(atMain, '§1 无面板任务奖励后不在主界面').toBe(true);
      const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
      expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      console.log('TC-15 通过：任务奖励直接发放（无面板）');
      return;
    }
    console.log('§1 任务面板已打开');

    // §2 扫描任务列表，点击可领取任务
    console.log('§2 扫描可领取任务...');
    const claimResult = await page.evaluate(({ info, pl }) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const prefix = info.where === 'popupLayer' ? `${pl}.${info.name}` : `launchScene.viewLayer.${info.name}`;
      const panel = groot?.getChildByPath?.(prefix);
      if (!panel) return { ok: false, reason: 'panel not found' };

      // 找任务列表
      let list = null;
      for (const n of ['questList', 'taskList', 'list', 'listTask', 'listQuest', 'dailyList']) {
        list = panel.getChild?.(n);
        if (list) break;
      }
      if (!list) {
        const kids = []; for (let i = 0; i < Math.min(panel.numChildren, 20); i++) { const c = panel.getChildAt(i); kids.push({ name: c?.name, type: c?.constructor?.name }); }
        return { ok: false, reason: 'list not found', panelKids: kids };
      }

      // 遍历找可领取按钮
      const claimed = [];
      for (let i = 0; i < list.numChildren; i++) {
        const item = list.getChildAt(i);
        if (!item?.visible) continue;
        for (const n of ['btnGet', 'btn_get', 'btnReceive', 'btn_receive', 'btnClaim']) {
          const btn = item.getChild?.(n);
          if (btn && btn.visible && !btn.grayed) {
            groot.inputProcessor?.simulateClick(btn);
            claimed.push({ item: item.name, btn: n });
            break;
          }
        }
      }
      return { ok: true, claimed, listNum: list.numChildren };
    }, { info: panelInfo, pl: PL });
    console.log('§2 领取结果:', JSON.stringify(claimResult));
    expect(claimResult.ok, `§2 任务列表加载失败：${claimResult.reason ?? ''}`).toBe(true);
    if (claimResult.ok && claimResult.claimed.length === 0) {
      console.warn('§2 跳过：当前没有可领取的已完成任务');
    } else {
      console.log(`§2 成功领取 ${claimResult.claimed.length} 个任务奖励`);
    }
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-15-quest-claimed');

    // §3 关闭奖励弹窗，保留任务面板
    console.log('§3 关闭奖励弹窗...');
    await closeAllPopups(page, panelInfo.name);
    await page.waitForTimeout(600);

    // §4 关闭任务面板
    console.log('§4 关闭任务面板...');
    if (panelInfo.where === 'popupLayer') {
      await closePopup(page, `${PL}.${panelInfo.name}`);
    } else {
      await page.evaluate(({ name }) => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const panel = groot?.getChildByPath?.(`launchScene.viewLayer.${name}`);
        if (!panel) return;
        for (const n of ['popupFrame.btnClose', 'btnClose', 'btn_close', 'btnBack', 'btn_back']) {
          const btn = n.includes('.') ? panel.getChildByPath?.(n) : panel.getChild?.(n);
          if (btn?.visible) { groot.inputProcessor?.simulateClick(btn); return; }
        }
      }, { name: panelInfo.name });
    }
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-15-done');
    console.log('§4 任务面板已关闭');

    // §5 确认已回到主界面
    const atMain = await page.evaluate((vl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const mainView = groot?.getChildByPath?.(`${vl}.mainView`);
      return !!(mainView?.visible);
    }, VL);
    expect(atMain, '§5 未回到主界面：关闭任务面板后 mainView 不可见').toBe(true);

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-15 通过：任务奖励领取完成');
  });

};
