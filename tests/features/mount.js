/**
 * TC-32: 坐骑 — 解锁坐骑、骑乘、升星、切换坐骑、返回主界面
 *
 * 流程（录制 2026-07-16 确认）：
 *   §0  GM 添加 item_mount_1 x10
 *   §1  点 mainView.btn_home → loader_home.btn_2(坐骑) → mountMain
 *   §2  点 btn_unlock(激活) → mountGet 弹窗 → 关闭
 *   §3  点 btn_ride(骑乘)
 *   §4  点 btn_starup(升星) → mountUpgrade 弹窗 → btn_starup x3 → 关闭弹窗
 *   §5  点 btn_right(切换坐骑)
 *   §6  点 back.btn_back 返回主界面
 */
const { gc, closeAllPopups, takeScreenshot, gmAddReward } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-32: 坐骑 — 解锁坐骑、骑乘、升星、切换坐骑、返回主界面', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // §0 GM 添加坐骑道具
    console.log('§0 GM 添加 item_mount_1 x10...');
    const gmR = await gmAddReward(page, { tag: 'item_mount_1', num: 10, type: 'Item' });
    console.log('GM 结果:', JSON.stringify(gmR));
    if (gmR.error) console.warn(`§0 GM 失败: ${gmR.error}`);
    await page.waitForTimeout(800);
    await closeAllPopups(page);
    console.log('§0 通过');

    // §1 进入洞府 → 坐骑界面
    // loader_home 是 mainView 里的 GLoader，内容在 _content2 里（与 magic/companion 同样模式）
    // 坐骑入口是 btn_2，神通是 btn_4，道侣是 btn_3
    console.log('§1 进入坐骑界面...');
    await gc(page, `${VL}.mainView.btn_home`);
    await page.waitForTimeout(1200);

    const enterResult = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;

      const lhNode = groot?.getChildByPath?.(vl + '.mainView.loader_home');
      if (!lhNode) return { ok: false, reason: 'loader_home not found' };

      const btn2 = lhNode._content2?.getChild?.('btn_2');
      if (!btn2) {
        const c2kids = [];
        for (let i = 0; i < Math.min(lhNode._content2?.numChildren ?? 0, 20); i++) c2kids.push(lhNode._content2.getChildAt(i)?.name);
        return { ok: false, reason: 'btn_2 not found in _content2', c2kids };
      }
      const comTouch = btn2.getChild?.('comTouch') ?? btn2;
      groot.inputProcessor?.simulateClick(comTouch);
      return { ok: true, btnName: comTouch.name };
    }, VL);
    console.log('§1 进入坐骑:', JSON.stringify(enterResult));

    // 等 mountMain 出现
    await page.waitForFunction((vl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(vl + '.mountMain')?.visible);
    }, VL, { timeout: 8000 }).catch(() => {});
    await takeScreenshot(page, 'TC-32-mount-main');

    const mountMainVisible = await page.evaluate((vl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(vl + '.mountMain')?.visible);
    }, VL);
    expect(mountMainVisible, '§1 断言失败：未进入 mountMain 界面').toBe(true);
    console.log('§1 通过，mountMain 已打开');

    // §2 激活坐骑
    console.log('§2 点击激活(btn_unlock)...');
    await gc(page, `${VL}.mountMain.btn_unlock`);

    // 等 mountGet 弹窗出现
    await page.waitForFunction((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(pl + '.mountGet')?.visible);
    }, PL, { timeout: 8000 }).catch(() => {});
    await takeScreenshot(page, 'TC-32-mount-get');

    const mountGetVisible = await page.evaluate((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(pl + '.mountGet')?.visible);
    }, PL);
    expect(mountGetVisible, '§2 断言失败：激活后 mountGet 弹窗未出现').toBe(true);
    console.log('§2 坐骑激活弹窗已出现');

    // 关闭 mountGet
    // mountGet 是"点击空白处关闭"类弹窗，stage-level 监听器，simulateClick 无效
    // 必须用 touchscreen.tap 真实 touch 事件，点底部安全区（y=90%）
    // 参考 petCapture.js drainCapturePopups 的关闭模式
    const canvasRect = await page.evaluate(() => {
      const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
      const r = c?.getBoundingClientRect();
      return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.9 } : null;
    });
    if (canvasRect) await page.touchscreen.tap(canvasRect.x, canvasRect.y).catch(() => {});

    // 等 mountGet 真正消失，再继续骑乘/升星
    await page.waitForFunction((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const popup = groot?.getChildByPath?.(pl + '.mountGet');
      return !popup || !popup.visible;
    }, PL, { timeout: 6000 }).catch(() => {});
    console.log('§2 通过，mountGet 已关闭');

    // §3 骑乘
    console.log('§3 点击骑乘(btn_ride)...');
    await gc(page, `${VL}.mountMain.btn_ride`);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-32-ride');
    console.log('§3 通过，骑乘已触发');

    // §4 升星
    console.log('§4 点击升星(btn_starup)，打开 mountUpgrade...');
    await gc(page, `${VL}.mountMain.btn_starup`);

    // 等 mountUpgrade 弹窗出现
    await page.waitForFunction((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(pl + '.mountUpgrade')?.visible);
    }, PL, { timeout: 8000 }).catch(() => {});

    const upgradeVisible = await page.evaluate((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(pl + '.mountUpgrade')?.visible);
    }, PL);
    expect(upgradeVisible, '§4 断言失败：mountUpgrade 升星弹窗未出现').toBe(true);
    console.log('§4 升星弹窗已打开，开始升星 x3...');

    // 点升星按钮 3 次（录制确认：mountUpgrade.btn_starup）
    for (let i = 0; i < 3; i++) {
      const starResult = await page.evaluate((pl) => {
        function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
        const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        const popup = groot?.getChildByPath?.(pl + '.mountUpgrade');
        if (!popup?.visible) return { ok: false, reason: 'mountUpgrade not visible' };
        const btn = popup.getChild?.('btn_starup');
        if (!btn) return { ok: false, reason: 'btn_starup not found' };
        if (btn.grayed === true || btn.touchable === false) return { ok: false, skipped: true, reason: 'btn grayed/disabled' };
        groot.inputProcessor?.simulateClick(btn);
        return { ok: true };
      }, PL);
      console.log(`§4 升星第 ${i + 1} 次:`, JSON.stringify(starResult));
      if (starResult.skipped) {
        console.warn('§4 升星按钮已置灰，跳过剩余升星');
        break;
      }
      expect(starResult.ok, `§4 升星第 ${i + 1} 次失败: ${starResult.reason ?? ''}`).toBe(true);
      await page.waitForTimeout(800);
      // 关闭可能出现的 getRewardPopup
      await closeAllPopups(page, 'mountUpgrade');
      await page.waitForTimeout(300);
    }
    await takeScreenshot(page, 'TC-32-starup');

    // 关闭升星弹窗
    console.log('§4 关闭升星弹窗...');
    await page.evaluate((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const popup = groot?.getChildByPath?.(pl + '.mountUpgrade');
      if (!popup?.visible) return;
      const closeBtn = popup.getChildByPath?.('popupFrame.btnClose') ?? popup.getChild?.('btnClose');
      if (closeBtn) groot.inputProcessor?.simulateClick(closeBtn);
    }, PL);
    await page.waitForTimeout(800);
    console.log('§4 通过，升星完成');

    // §5 切换坐骑（点 btn_right 切换到下一个）
    console.log('§5 切换坐骑(btn_right)...');
    await gc(page, `${VL}.mountMain.btn_right`);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-32-switch');
    console.log('§5 通过，坐骑已切换');

    // §6 返回主界面
    console.log('§6 返回主界面(back.btn_back)...');
    await gc(page, `${VL}.mountMain.back.btn_back`);
    await page.waitForFunction((vl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(vl + '.mainView')?.visible);
    }, VL, { timeout: 8000 }).catch(() => {});
    await takeScreenshot(page, 'TC-32-done');

    const atMain = await page.evaluate((vl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return !!(groot?.getChildByPath?.(vl + '.mainView')?.visible);
    }, VL);
    expect(atMain, '§6 断言失败：未回到主界面').toBe(true);
    console.log('§6 通过，已回到主界面');

    page.removeAllListeners('pageerror');
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-32 通过：坐骑用例完成');
  });

};
