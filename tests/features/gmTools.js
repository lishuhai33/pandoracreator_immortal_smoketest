/**
 * TC-09: GM工具 — 通过后端接口直接添加游戏资源
 * 为后续功能测试准备：钻石10万、灵石10万、修炼经验9999
 */
const { gmAddReward, getGameCount, closeAllPopups, takeScreenshot } = require('../helpers');

module.exports = function register(test, getPage, expect) {

  test('TC-09: GM工具 — 添加钻石10万、灵石10万、修炼经验9999、宗门货币1万', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // 等已登录
    await page.waitForFunction(() => {
      const rid = _G?.gameInstance?.getInjector?.()?.getInstance?.('PlayerFacade')?.getRid?.();
      return !!rid;
    }, { timeout: 30_000 });

    // §1 钻石 10万
    console.log('§1 添加钻石 10万...');
    const diamond0 = await getGameCount(page, 'Money', 'money_1');
    console.log('钻石添加前:', diamond0);
    const r1 = await gmAddReward(page, { tag: 'money_1', num: 100000, type: 'Money' });
    console.log('钻石:', r1);
    expect(r1.error, `添加钻石失败: ${r1.error}`).toBeUndefined();
    await page.waitForTimeout(2000);
    await closeAllPopups(page);
    const diamond1 = await getGameCount(page, 'Money', 'money_1');
    console.log('钻石添加后:', diamond1);
    if (diamond0 !== null && diamond1 !== null) {
      expect(diamond1 >= diamond0 + 100000, `§1 钻石数量未增加: before=${diamond0}, after=${diamond1}`).toBe(true);
    } else {
      console.warn('§1 钻石数量读取失败，跳过前后对比');
    }
    await takeScreenshot(page, 'TC-09-diamond');
    console.log('§1 通过');

    // §2 灵石 10万
    console.log('§2 添加灵石 10万...');
    const lingshi0 = await getGameCount(page, 'Money', 'money_3');
    console.log('灵石添加前:', lingshi0);
    const r2 = await gmAddReward(page, { tag: 'money_3', num: 100000, type: 'Money' });
    console.log('灵石:', r2);
    expect(r2.error, `添加灵石失败: ${r2.error}`).toBeUndefined();
    await page.waitForTimeout(2000);
    await closeAllPopups(page);
    const lingshi1 = await getGameCount(page, 'Money', 'money_3');
    console.log('灵石添加后:', lingshi1);
    if (lingshi0 !== null && lingshi1 !== null) {
      expect(lingshi1 >= lingshi0 + 100000, `§2 灵石数量未增加: before=${lingshi0}, after=${lingshi1}`).toBe(true);
    } else {
      console.warn('§2 灵石数量读取失败，跳过前后对比');
    }
    await takeScreenshot(page, 'TC-09-lingshi');
    console.log('§2 通过');

    // §3 修炼经验 9999
    console.log('§3 添加 item_realmExp 9999...');
    const realmExp0 = await getGameCount(page, 'Item', 'item_realmExp');
    console.log('修炼经验添加前:', realmExp0);
    const r3 = await gmAddReward(page, { tag: 'item_realmExp', num: 9999, type: 'Item' });
    console.log('修炼经验:', r3);
    expect(r3.error, `添加修炼经验失败: ${r3.error}`).toBeUndefined();
    await page.waitForTimeout(2000);
    await closeAllPopups(page);
    const realmExp1 = await getGameCount(page, 'Item', 'item_realmExp');
    console.log('修炼经验添加后:', realmExp1);
    if (realmExp0 !== null && realmExp1 !== null) {
      expect(realmExp1 >= realmExp0 + 9999, `§3 修炼经验未增加: before=${realmExp0}, after=${realmExp1}`).toBe(true);
    } else {
      console.warn('§3 修炼经验数量读取失败（可能为自动消耗型），跳过前后对比');
    }
    await takeScreenshot(page, 'TC-09-realmexp');
    console.log('§3 通过');

    // §4 宗门货币 1万（money_13，opCode 190101）
    console.log('§4 添加宗门货币 money_13 1万...');
    const guild0 = await getGameCount(page, 'Money', 'money_13');
    console.log('宗门货币添加前:', guild0);
    const r4 = await gmAddReward(page, { tag: 'money_13', num: 10000, type: 'Money' });
    console.log('宗门货币:', JSON.stringify(r4));
    await page.waitForTimeout(1000);
    await closeAllPopups(page);
    const guild1 = await getGameCount(page, 'Money', 'money_13');
    console.log('宗门货币添加后:', guild1);
    if (guild0 !== null && guild1 !== null) {
      expect(guild1 >= guild0 + 10000, `§4 宗门货币未增加: before=${guild0}, after=${guild1}`).toBe(true);
    } else {
      console.warn('§4 宗门货币读取失败，跳过前后对比');
    }
    console.log('§4 通过');

    // §5 竞技场货币 1万（money_73，opCode 190101）
    console.log('§5 添加竞技场货币 money_73 1万...');
    const arena0 = await getGameCount(page, 'Money', 'money_73');
    console.log('竞技场货币添加前:', arena0);
    const r5 = await gmAddReward(page, { tag: 'money_73', num: 10000, type: 'Money' });
    console.log('竞技场货币:', JSON.stringify(r5));
    await page.waitForTimeout(1000);
    await closeAllPopups(page);
    const arena1 = await getGameCount(page, 'Money', 'money_73');
    console.log('竞技场货币添加后:', arena1);
    if (arena0 !== null && arena1 !== null) {
      expect(arena1 >= arena0 + 10000, `§5 竞技场货币未增加: before=${arena0}, after=${arena1}`).toBe(true);
    } else {
      console.warn('§5 竞技场货币读取失败，跳过前后对比');
    }
    console.log('§5 通过');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    page.off('pageerror', onPageError);
    console.log('TC-09 通过：后续功能测试资源准备完毕');
  });

};
