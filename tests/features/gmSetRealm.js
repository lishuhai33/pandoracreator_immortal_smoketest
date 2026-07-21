/**
 * TC-GM-REALM: 直接用 GM 把境界设置到 Realm_30
 *
 * 用途：调试后续需要高境界的用例时，在登录后立即运行此用例跳过漫长的升级流程。
 * 正常冒烟套件中注释掉；调试时单独取消注释即可。
 *
 * opCode: 190101
 * params: { data: '{"debugType":"setRealmLv","jsonParam":"{\"realmTag\":\"Realm_30\",\"debugType\":\"setRealmLv\"}"}', modifyClientData: [] }
 */
const { gmDispatch, closeAllPopups, takeScreenshot } = require('../helpers');

module.exports = function register(test, getPage, expect) {

  test('TC-GM-REALM: GM 直接设置境界到 Realm_30', async () => {
    const page = getPage();

    console.log('设置境界到 Realm_30...');
    const result = await gmDispatch(page, 190101, 'setRealmLv', { realmTag: 'Realm_30' });
    console.log('GM 境界结果:', JSON.stringify(result));

    await page.waitForTimeout(2000);
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-GM-REALM-done');

    expect(result.error, `GM 设置境界失败: ${result.error}`).toBeUndefined();
    console.log('TC-GM-REALM 通过：境界已设置为 Realm_30');
  });

};
