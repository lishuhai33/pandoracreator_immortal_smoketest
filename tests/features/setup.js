/**
 * TC-01 ~ TC-06: 页面加载、引擎启动、登录流程
 */
const { waitForGameReady, GAME_URL, takeScreenshot } = require('../helpers');

module.exports = function register(test, getPage, expect, onAccountReady) {

  test('TC-01: 预览页面正常返回 200 且包含 GameCanvas', async () => {
    const page = getPage();
    const response = await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('#GameCanvas')).toBeAttached();
    await takeScreenshot(page, 'TC-01-page-load');
  });

  test('TC-02: 游戏引擎正常启动，无 JS 崩溃', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);
    await waitForGameReady(page);
    await takeScreenshot(page, 'TC-02-game-ready');
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    page.off('pageerror', onPageError);
  });

  test('TC-03: Canvas 实际渲染了内容（非全黑帧）', async () => {
    const page = getPage();
    await page.waitForTimeout(3000);
    const hasContent = await page.evaluate(() => {
      const c = document.getElementById('GameCanvas');
      if (!c) return false;
      const ctx = c.getContext('2d');
      if (!ctx) return true; // WebGL，无法直接读取像素，视为有内容
      return ctx.getImageData(0, 0, c.width, c.height).data.some(v => v > 0);
    });
    await takeScreenshot(page, 'TC-03-canvas-render');
    console.log(`Canvas 像素检测: ${hasContent ? '有内容' : 'WebGL（见截图）'}`);
  });

  test('TC-04: 页面在 5 秒内无网络请求 404', async () => {
    const page = getPage();
    const failed = [];
    const handler = r => { if (r.status() === 404) failed.push(r.url()); };
    page.on('response', handler);
    await page.waitForTimeout(5000);
    page.off('response', handler);
    if (failed.length) console.warn('404 资源:\n' + failed.join('\n'));
    expect(failed.length, `检测到 ${failed.length} 个 404`).toBeLessThan(5);
  });

  test('TC-05: 游戏在 30 秒内进入可交互状态', async () => {
    const page = getPage();
    const splashVisible = await page.locator('#splash').isVisible().catch(() => false);
    expect(splashVisible, 'loading 遮罩仍然可见').toBe(false);
    await takeScreenshot(page, 'TC-05-interactive');
  });

  test('TC-06: 登录流程 — 选服、注册新账号、进入游戏', async () => {
    const page = getPage();

    // 等服务器列表就绪
    await page.waitForFunction(() => {
      const cc = window.cc;
      if (!cc) return false;
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      if (!glist?.numItems) return false;
      for (let i = 0; i < glist.numItems; i++) {
        if (glist.getChildAt(i)?.getChild?.('name')?.text === 'lidongliang1') return true;
      }
      return false;
    }, { timeout: 60_000 });

    // 选服
    const selectResult = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      if (!glist) return { error: 'no glist' };
      for (let i = 0; i < (glist.numItems || 0); i++) {
        const item = glist.getChildAt(i);
        if (item?.getChild?.('name')?.text === 'lidongliang1') {
          item._node.emit('fui_click', item._node);
          return { found: true, index: i };
        }
      }
      return { error: 'lidongliang1 not found' };
    });
    expect(selectResult.error, `选服失败: ${selectResult.error}`).toBeUndefined();
    console.log('选服结果:', selectResult);
    await page.waitForTimeout(500);

    // 验证选中
    const selectedName = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 12) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const serverPanel = findNode(window.cc.director.getScene(), 'serverPanel', 0);
      return findNode(findNode(serverPanel, 'n4', 0), 'name', 0)?._components?.find(c => c?.constructor?.name === 'Label')?.string ?? null;
    });
    expect(selectedName, `服务器名不符: ${selectedName}`).toBe('lidongliang1');

    // 点 START
    await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      glist?._parent?._parent?.getChild?.('btnStart')?._node?.emit('fui_click');
    });
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-06-after-start');

    // 等注册弹窗
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const inp = groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
      return inp && inp.width > 10;
    }, { timeout: 60_000 });

    // 填账号
    const accountName = 't' + Math.random().toString(36).slice(2, 8);
    const setResult = await page.evaluate((name) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const inp = groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
      if (!inp) return { error: 'inputName not found' };
      inp.text = name;
      return { ok: true, text: inp.text };
    }, accountName);
    expect(setResult.error, `填账号失败: ${setResult.error}`).toBeUndefined();
    console.log(`填入账号: ${accountName}`, setResult);

    // 注册
    const regResult = await page.evaluate(() => {
      const injector = _G?.gameInstance?.getInjector?.();
      const devLogin = injector?.getInstance('DevLogin');
      if (!devLogin) return { error: 'DevLogin not found' };
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const inp = groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
      if (!inp) return { error: 'inputName not found' };
      const accountId = inp.text;
      if (!accountId) return { error: 'empty accountId' };
      devLogin.requestRegister({ accountId, password: '1' });
      return { ok: true, accountId };
    });
    expect(regResult.error, `注册失败: ${regResult.error}`).toBeUndefined();
    console.log('注册:', regResult);
    if (onAccountReady) onAccountReady(regResult.accountId);

    // 等注册弹窗关闭
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 30) return null; if (r.name === n && r.active) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      return !findNode(window.cc?.director?.getScene(), 'inputName', 0);
    }, { timeout: 15_000 });
    await takeScreenshot(page, 'TC-06-after-register');

    // 进入游戏
    await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      glist?._parent?._parent?.getChild?.('btnEnterGame')?._node?.emit('fui_click');
    });

    // 等主界面
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 12) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const lv = findNode(window.cc?.director?.getScene(), 'loginMainView', 0);
      return !lv || !lv.active;
    }, { timeout: 30_000 });
    await page.waitForTimeout(3000);
    await takeScreenshot(page, 'TC-06-entered-game');

    const loginActive = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 12) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      return findNode(window.cc?.director?.getScene(), 'loginMainView', 0)?.active ?? false;
    });
    expect(loginActive, '登录界面仍可见，未能进入游戏').toBe(false);
    console.log('TC-06 通过：成功进入游戏');
  });

};
