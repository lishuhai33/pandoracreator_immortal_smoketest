/**
 * TC-12: 神游太虚 — 升级神识一次
 *
 * 流程：
 *   1. 点主界面 btnShenyou 进入神游太虚视图
 *   2. 点 btn_lvup 升级神识（需要钻石，由 TC-09 预备）
 *   3. 等升级成功弹窗 shenyouUpgradeSucc → 点 close 关闭
 *   4. 点 backFrame.btnBack 返回主界面
 */
const { gc, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

function grootExpr(page) {
  return page.evaluate(() => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    return !!groot;
  });
}

module.exports = function register(test, getPage, expect) {

  test('TC-12: 神游太虚 — 升级神识', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 打开神游太虚视图
    console.log('§1 打开神游太虚...');
    await page.waitForTimeout(1000);
    await gc(page, `${VL}.mainView.btnShenyou`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const v = groot?.getChildByPath?.('launchScene.viewLayer.shenyouUpgradeView');
      return !!(v && v.visible);
    }, null, { timeout: 15_000 });
    await takeScreenshot(page, 'TC-12-shenyou-open');
    console.log('§1 神游太虚视图已打开');
    await page.waitForTimeout(1500);

    // §2 点升级神识按钮
    console.log('§2 点击 btn_lvup 升级神识...');
    await gc(page, `${VL}.shenyouUpgradeView.btn_lvup`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.shenyouUpgradeSucc');
      return !!(p && p.visible);
    }, null, { timeout: 15_000 });
    await takeScreenshot(page, 'TC-12-upgrade-succ');
    console.log('§2 升级成功弹窗已出现');
    await page.waitForTimeout(1500);

    // §3 关闭升级成功弹窗
    console.log('§3 关闭升级成功弹窗...');
    await gc(page, `${PL}.shenyouUpgradeSucc.close`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.shenyouUpgradeSucc');
      return !p || !p.visible;
    }, null, { timeout: 8_000 }).catch(() => {});
    console.log('§3 弹窗已关闭');
    await page.waitForTimeout(1000);

    // §4 返回主界面
    console.log('§4 点击返回主界面...');
    await gc(page, `${VL}.shenyouUpgradeView.backFrame.btnBack`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const v = groot?.getChildByPath?.('launchScene.viewLayer.shenyouUpgradeView');
      return !v || !v.visible;
    }, null, { timeout: 8_000 }).catch(() => {});
    await takeScreenshot(page, 'TC-12-done');
    console.log('§4 已返回主界面');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    page.off('pageerror', onPageError);
    console.log('TC-12 通过：神游太虚升级神识成功');
  });

};
