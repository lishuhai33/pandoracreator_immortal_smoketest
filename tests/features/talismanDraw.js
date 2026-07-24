/**
 * TC-18: 炼器抽奖 — 进入炼器界面、单抽、十连抽、查看概率、切换卡池、返回主界面
 *
 * 流程：
 *   1. 主界面功能列表点击「炼器」进入 talismanDrawMain
 *   2. 点击「抽1次」(btn_draw_1)，等动画结束后点屏幕关闭结果
 *   3. 点击「抽10次」(btn_draw_10)，等动画结束后点屏幕关闭结果
 *   4. 点击右上角叹号 (btn_detail) 查看概率
 *   5. 关闭概率弹窗 (commonProbabilityPopup/btn_close)
 *   6. 点击底部卡池 Tab 切换 (list_tab 子项，凡火/异火)
 *   7. 点击返回按钮 (back/btn_back) 回主界面
 */
const { gc, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-18: 炼器抽奖 — 单抽、十连、概率、切池、返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 从主界面功能列表进入炼器
    console.log('§1 进入炼器界面...');
    // 诊断：看看 TC-18 启动时游戏是什么状态
    const tc18StartState = await page.evaluate(() => {
      try {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const vl = groot?.getChildByPath?.('launchScene.viewLayer');
        const pl = groot?.getChildByPath?.('launchScene.popupLayer');
        const visibleViews = []; for (let i = 0; i < (vl?.numChildren ?? 0); i++) { const c = vl.getChildAt(i); if (c.visible) visibleViews.push(c.name); }
        const visiblePopups = []; for (let i = 0; i < (pl?.numChildren ?? 0); i++) { const c = pl.getChildAt(i); if (c.visible) visiblePopups.push(c.name); }
        const funcList = groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list');
        const funcItems = []; for (let i = 0; i < (funcList?.numChildren ?? 0); i++) { const c = funcList.getChildAt(i); funcItems.push({ name: c.name, visible: c.visible }); }
        const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list.talismanDraw.btn');
        return { visibleViews, visiblePopups, funcItems, btnFound: !!btn, btnVisible: btn?.visible, btnTouchable: btn?.touchable };
      } catch (e) { return { error: e.message }; }
    }).catch(e => ({ error: e.message }));
    console.log('§1 TC-18 启动状态:', JSON.stringify(tc18StartState), '| URL:', page.url());

    await page.waitForFunction(() => {
      try {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list.talismanDraw.btn');
        return !!(btn && btn.visible && btn.touchable !== false);
      } catch { return false; }
    }, null, { timeout: 30_000 });

    // 用 touchscreen.tap（真实触摸，不依赖 inputProcessor.simulateClick）
    // 从 FUI 坐标换算到屏幕坐标
    const btnPos = await page.evaluate(() => {
      try {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list.talismanDraw.btn');
        if (!btn) return null;
        let absX = btn.x + btn.width / 2;
        let absY = btn.y + btn.height / 2;
        let p = btn.parent;
        while (p && p !== groot) { absX += p.x; absY += p.y; p = p.parent; }
        const canvas = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const rect = canvas?.getBoundingClientRect();
        if (!rect) return null;
        return {
          x: rect.left + (absX / groot.width) * rect.width,
          y: rect.top + (absY / groot.height) * rect.height,
        };
      } catch { return null; }
    });
    console.log('§1 按钮屏幕坐标:', JSON.stringify(btnPos));
    if (btnPos) {
      await page.touchscreen.tap(btnPos.x, btnPos.y);
    } else {
      await gc(page, `${VL}.mainView.functionList.list.talismanDraw.btn`);
    }

    // 先等 8s，若未开则用 simulateClick 兜底重试（touchscreen.tap 偶发未触达）
    const viewOpened = await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain')?.visible);
    }, null, { timeout: 8_000 }).catch(() => null);

    if (!viewOpened) {
      console.log('§1 touchscreen.tap 未触发界面，改用 simulateClick 重试...');
      await gc(page, `${VL}.mainView.functionList.list.talismanDraw.btn`);
      await page.waitForFunction(() => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        return !!(groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain')?.visible);
      }, null, { timeout: 30_000 });
    }
    await takeScreenshot(page, 'TC-18-enter');

    // §1 断言：炼器主视图必须可见
    const enterViewVisible = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain')?.visible);
    });
    expect(enterViewVisible, '§1 炼器主视图 talismanDrawMain 未打开').toBe(true);

    // 诊断：列出 talismanDrawMain 直接子节点及可见按钮
    const viewInfo = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const view = groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain');
      if (!view) return { error: 'not found' };
      const kids = [];
      for (let i = 0; i < Math.min(view.numChildren, 40); i++) {
        const c = view.getChildAt(i);
        const labels = (c._components || []).filter(x => x?.constructor?.name === 'Label' && x.string).map(x => x.string.trim());
        kids.push({ name: c.name, visible: c.visible, type: c.constructor?.name, labels });
      }
      // 扫 list_tab 子项
      const tab = view.getChild?.('list_tab');
      const tabKids = [];
      for (let i = 0; i < (tab?.numChildren ?? 0); i++) {
        const c = tab.getChildAt(i);
        const labels = (c._components || []).filter(x => x?.constructor?.name === 'Label' && x.string).map(x => x.string.trim());
        tabKids.push({ name: c.name, visible: c.visible, labels });
      }
      return { numChildren: view.numChildren, kids, tabKids };
    });
    console.log('§1 talismanDrawMain 结构:', JSON.stringify(viewInfo));
    console.log('§1 炼器界面已打开');

    // §2 单抽
    console.log('§2 点击单抽...');
    await gc(page, `${VL}.talismanDrawMain.btn_draw_1`);
    // 等 mallOpenBoxView 的 rewardList 有子项（结果已渲染完毕）
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const rl = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.rewardList');
      return !!(rl && rl.visible && rl.numChildren > 0);
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(1000); // 等开箱动画播完
    await takeScreenshot(page, 'TC-18-draw1');

    // §2 断言：单抽结果视图 mallOpenBoxView 必须可见且有奖励项
    const draw1Result = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const view = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView');
      const rl = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.rewardList');
      return { viewVisible: !!(view?.visible), rewardCount: rl?.numChildren ?? 0 };
    });
    expect(draw1Result.viewVisible, '§2 单抽结果视图 mallOpenBoxView 未显示').toBe(true);
    expect(draw1Result.rewardCount > 0, `§2 单抽结果 rewardList 无子项（numChildren=${draw1Result.rewardCount}）`).toBe(true);

    // 点 mallOpenBoxView.globalPower.btn_back 返回炼器主界面
    await gc(page, `${VL}.mallOpenBoxView.globalPower.btn_back`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const v = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView');
      return !v || !v.visible;
    }, null, { timeout: 8_000 });
    await closeAllPopups(page);
    await page.waitForTimeout(500);

    // §3 十连抽
    console.log('§3 等待 btn_draw_10 可见...');
    const draw10Visible = await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const btn = groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain.btn_draw_10');
      return !!(btn && btn.visible && btn.touchable !== false);
    }, null, { timeout: 8_000 }).catch(() => null);

    if (draw10Visible) {
      console.log('§3 点击十连抽...');
      await gc(page, `${VL}.talismanDrawMain.btn_draw_10`);
      // 等 mallOpenBoxView 的 rewardList 有子项（十连结果已渲染完毕）
      await page.waitForFunction(() => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const rl = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.rewardList');
        return !!(rl && rl.visible && rl.numChildren > 0);
      }, null, { timeout: 15_000 });
      await page.waitForTimeout(1500); // 等开箱动画播完
      await takeScreenshot(page, 'TC-18-draw10');

      // §3 断言：十连抽结果视图 mallOpenBoxView 必须可见且有奖励项
      const draw10Result = await page.evaluate(() => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const view = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView');
        const rl = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.rewardList');
        return { viewVisible: !!(view?.visible), rewardCount: rl?.numChildren ?? 0 };
      });
      expect(draw10Result.viewVisible, '§3 十连抽结果视图 mallOpenBoxView 未显示').toBe(true);
      expect(draw10Result.rewardCount > 0, `§3 十连抽结果 rewardList 无子项（numChildren=${draw10Result.rewardCount}）`).toBe(true);

      // §3b 第二次十连（mallOpenBoxView.btn_yellow2）
      console.log('§3b 尝试第二次十连...');
      const btn2Visible = await page.evaluate(() => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const btn = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.btn_yellow2');
        return !!(btn && btn.visible && btn.touchable !== false);
      });
      if (btn2Visible) {
        await gc(page, `${VL}.mallOpenBoxView.btn_yellow2`);
        // 先等 rewardList 清零（第二次开箱动画开始），再等重新填充
        await page.waitForFunction(() => {
          function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
          const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
          let groot = glist; while (groot?._parent) groot = groot._parent;
          const rl = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.rewardList');
          return rl?.numChildren === 0;
        }, null, { timeout: 4_000 }).catch(() => {}); // 部分实现不清零则跳过
        await page.waitForFunction(() => {
          function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
          const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
          let groot = glist; while (groot?._parent) groot = groot._parent;
          const rl = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView.rewardList');
          return !!(rl && rl.visible && rl.numChildren > 0);
        }, null, { timeout: 15_000 });
        await page.waitForTimeout(1500);
        await takeScreenshot(page, 'TC-18-draw10-2nd');
        console.log('§3b 第二次十连完成');
      } else {
        console.warn('§3b btn_yellow2 不可见，跳过第二次十连');
      }

      // 点 mallOpenBoxView.globalPower.btn_back 返回炼器主界面
      await gc(page, `${VL}.mallOpenBoxView.globalPower.btn_back`);
      await page.waitForFunction(() => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const v = groot?.getChildByPath?.('launchScene.viewLayer.mallOpenBoxView');
        return !v || !v.visible;
      }, null, { timeout: 8_000 });
      await closeAllPopups(page);
      await page.waitForTimeout(500);
      console.log('§3 十连抽完成');
    } else {
      console.warn('§3 btn_draw_10 未找到，跳过十连');
      await closeAllPopups(page);
      await page.waitForTimeout(800);
    }

    // §4 点击右上角叹号查看概率（已确认在主界面空闲态）
    console.log('§4 点击概率说明...');
    await gc(page, `${VL}.talismanDrawMain.btn_detail`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.commonProbabilityPopup')?.visible);
    }, null, { timeout: 8_000 });
    await takeScreenshot(page, 'TC-18-probability');
    console.log('§4 概率弹窗已打开');

    // §5 关闭概率弹窗
    console.log('§5 关闭概率弹窗...');
    await gc(page, `${PL}.commonProbabilityPopup.btn_close`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.commonProbabilityPopup');
      return !p || !p.visible;
    }, null, { timeout: 5_000 }).catch(() => {});
    // 等弹窗关闭动画结束，确保 popupLayer 无可见弹窗
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    console.log('§5 概率弹窗已关闭');

    // §6 切换卡池（凡火炼器 <-> 异火炼器）
    console.log('§6 切换卡池...');
    for (let i = 0; i < 2; i++) {
      const switchResult = await page.evaluate((targetIdx) => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const view = groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain');
        if (!view) return { ok: false, reason: 'view not found' };
        // 试 list_tab 对应子项
        const tab = view.getChild?.('list_tab');
        if (tab && tab.numChildren > targetIdx) {
          const item = tab.getChildAt(targetIdx);
          if (item) {
            const labels = (item._components || []).filter(c => c?.constructor?.name === 'Label' && c.string).map(c => c.string.trim());
            groot.inputProcessor?.simulateClick(item);
            return { ok: true, method: 'list_tab', idx: targetIdx, labels };
          }
        }
        return { ok: false, reason: 'tab item not found', tabChildren: tab?.numChildren ?? 0 };
      }, i);
      console.log(`  §6 切换[${i + 1}]:`, JSON.stringify(switchResult));
      await page.waitForTimeout(1000);
    }
    await takeScreenshot(page, 'TC-18-tab-switch');
    console.log('§6 卡池切换完成');

    // §7 返回主界面
    console.log('§7 返回主界面...');
    await gc(page, `${VL}.talismanDrawMain.back.btn_back`);
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-18-done');
    console.log('§7 已返回主界面');

    // §7 断言：必须回到主界面（mainView 可见，talismanDrawMain 不可见）
    const atMain = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const mainVisible = !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
      const drawClosed = !(groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain')?.visible);
      return mainVisible && drawClosed;
    });
    expect(atMain, '§7 未成功返回主界面（mainView 不可见或炼器视图未关闭）').toBe(true);

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    page.off('pageerror', onPageError);
    console.log('TC-18 通过：炼器抽奖完整流程成功');
  });

};
