/**
 * TC-07: 主界面弹窗巡检（好友、邮件、背包）
 * 验证各弹窗能正常打开、基础交互不崩溃、正常关闭。
 */
const { gc, isVisible, closePopup, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-07: 主界面弹窗巡检 — 好友、邮件、背包', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));
    await takeScreenshot(page, 'TC-07-main-before');

    // §1 好友
    console.log('§1 好友界面...');
    await page.evaluate(() => {
      _G?.gameInstance?.getInjector?.()?.getInstance('DevLogin')
        ?.dispatch(new gameExport.PopupEvent('friendMainPopup'));
    });
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-07-01-friend-open');
    expect(await isVisible(page, `${PL}.friendMainPopup`), 'friendMainPopup 未打开').toBe(true);

    // 好友列表 tab：收礼体力、领取
    await gc(page, `${PL}.friendMainPopup.friendList.btn_select`); await page.waitForTimeout(500);
    await gc(page, `${PL}.friendMainPopup.friendList.btn_back`);   await page.waitForTimeout(300);
    await gc(page, `${PL}.friendMainPopup.friendList.btn_send`);   await page.waitForTimeout(500);
    await gc(page, `${PL}.friendMainPopup.friendList.btn_get`);    await page.waitForTimeout(1000);
    if (await isVisible(page, `${PL}.friendReceivePopup`)) {
      await closePopup(page, `${PL}.friendReceivePopup`); await page.waitForTimeout(500);
    }

    // 查找好友 tab：搜索 jjc1 并发送好友申请
    console.log('  §1-查找：搜索 jjc1 并发申请...');
    await gc(page, `${PL}.friendMainPopup.tap2`); await page.waitForTimeout(800);
    // 在搜索框填入 jjc1
    const searchResult = await page.evaluate((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const inputNode = groot?.getChildByPath?.(pl + '.friendMainPopup.friendAdd.input');
      if (!inputNode) return { error: 'search input not found' };
      inputNode.text = 'jjc1';
      return { ok: true };
    }, PL);
    if (searchResult.error) {
      console.warn('  搜索框未找到:', searchResult.error);
    } else {
      await gc(page, `${PL}.friendMainPopup.friendAdd.btn_search`);
      await page.waitForTimeout(1500);
      await takeScreenshot(page, 'TC-07-01-friend-search');
      // 点申请（列表第一项的申请按钮）
      await gc(page, `${PL}.friendMainPopup.friendAdd.btn_request`);
      await page.waitForTimeout(1000);
      if (await isVisible(page, `${PL}.friendRequestPopup`)) {
        await closePopup(page, `${PL}.friendRequestPopup`); await page.waitForTimeout(500);
      }
      console.log('  §1-查找：完成');
    }
    await takeScreenshot(page, 'TC-07-01-friend-tab2');

    // 黑名单 tab
    await gc(page, `${PL}.friendMainPopup.tap3`); await page.waitForTimeout(500);
    await gc(page, `${PL}.friendMainPopup.blackList.btn_select`);  await page.waitForTimeout(500);
    await gc(page, `${PL}.friendMainPopup.blackList.btn_back`);    await page.waitForTimeout(300);

    await closePopup(page, `${PL}.friendMainPopup`);
    await page.waitForTimeout(800);
    expect(await isVisible(page, `${PL}.friendMainPopup`), 'friendMainPopup 未关闭').toBe(false);
    console.log('§1 通过');

    // §2 邮件
    console.log('§2 邮件界面...');
    await page.evaluate(() => {
      _G?.gameInstance?.getInjector?.()?.getInstance('DevLogin')
        ?.dispatch(new gameExport.PopupEvent('mailMainViewPopup'));
    });
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-07-02-mail-open');
    expect(await isVisible(page, `${PL}.mailMainViewPopup`), 'mailMainViewPopup 未打开').toBe(true);
    await gc(page, `${PL}.mailMainViewPopup.tapSystem`);  await page.waitForTimeout(500);
    await gc(page, `${PL}.mailMainViewPopup.tapNotify`);  await page.waitForTimeout(500);
    await gc(page, `${PL}.mailMainViewPopup.btnReceive`); await page.waitForTimeout(1000);
    await closeAllPopups(page, 'mailMainViewPopup');      // 关闭领取奖励弹窗
    await gc(page, `${PL}.mailMainViewPopup.btnDelete`);  await page.waitForTimeout(500);
    await closeAllPopups(page, 'mailMainViewPopup');
    await closePopup(page, `${PL}.mailMainViewPopup`);
    await page.waitForTimeout(800);
    expect(await isVisible(page, `${PL}.mailMainViewPopup`), 'mailMainViewPopup 未关闭').toBe(false);
    console.log('§2 通过');

    // §3 背包
    console.log('§3 背包界面...');
    await page.evaluate(() => {
      _G?.gameInstance?.getInjector?.()?.getInstance('DevLogin')
        ?.dispatch(new gameExport.PopupEvent('bagMainView'));
    });
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-07-03-bag-open');
    expect(await isVisible(page, `${PL}.bagMainView`), 'bagMainView 未打开').toBe(true);
    await closePopup(page, `${PL}.bagMainView`);
    await page.waitForTimeout(800);
    expect(await isVisible(page, `${PL}.bagMainView`), 'bagMainView 未关闭').toBe(false);
    console.log('§3 通过');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-07 通过');
  });

};
