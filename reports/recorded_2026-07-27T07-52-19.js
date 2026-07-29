/**
 * 游历 — 录制生成的用例骨架
 * 录制时间：2026/7/27 16:08:01
 * 共录制 275 步操作
 *
 * 使用前请：
 *   1. 检查每步的节点路径是否正确（路径来自实际点击，可能含多余层级）
 *   2. 补充断言（expect）
 *   3. 移入 tests/features/ 目录并在 smoke.spec.js 中注册
 */
const { gc, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {
  test('游历', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // ── §1 [DOM] btn_travel "游历" ──────────────────────
    // 点后关闭视图: mainView
    // 子节点: n3, title, num, icon, redDot
    await page.evaluate(() => {
      // 独立 groot: loader_story
      const gmap=new Map();
      (function scan(r,d){if(!r||d>30)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root)gmap.set(root.name??'',root);}}for(const ch of(r.children||[]))scan(ch,d+1);})(window.cc.director.getScene(),0);
      const g=gmap.get('loader_story');
      const node=g?.getChildByPath?.('combination.btn_travel');
      if(node)g.inputProcessor?.simulateClick(node);
    });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-1-btn_travel');

    // ── §2 [DOM] loader_iconFrame ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.roleChoose → [无名节点] → loader_iconFrame
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.roleChoose.loader_iconFrame  |  fuiType: GLoader
    await page.touchscreen.tap(114, 42);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-2-loader_iconFrame');

    // ── §3 [DOM] playerSetPopup "游戏设置" ──────────────────────
    // 点后关闭弹窗: playerSetPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, n36, n37, n15, n16, txt1, txt2, picPlayer...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → playerSetPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.playerSetPopup  |  fuiType: GComponent
    await page.touchscreen.tap(582, 214);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-3-playerSetPopup');

    // ── §4 [DOM] loader_iconFrame ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.roleChoose → [无名节点] → loader_iconFrame
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.roleChoose.loader_iconFrame  |  fuiType: GLoader
    await page.touchscreen.tap(187, 28);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-4-loader_iconFrame');

    // ── §5 [DOM] 坐标(576,93) ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]energyMainPopup("购买体力")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(576, 93);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-5-');

    // ── §6 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(309, 85);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-6-loaderTrail');

    // ── §7 [DOM] eventIcon ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_2 → [无名节点] → eventIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_2.eventIcon  |  fuiType: GLoader
    await page.touchscreen.tap(456, 133);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-7-eventIcon');

    // ── §8 [DOM] globalPower "140" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: pic, num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → globalPower
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.globalPower  |  fuiType: GComponent
    await page.touchscreen.tap(549, 55);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-8-globalPower');

    // ── §9 [DOM] globalPower "140" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: pic, num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → globalPower
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.globalPower  |  fuiType: GComponent
    await page.touchscreen.tap(547, 62);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-9-globalPower');

    // ── §10 [DOM] qualityName "事件品质：" ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: txt_name, txt_qualityName
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushMapEvent.unlockEventInfo → [无名节点] → qualityName
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent.unlockEventInfo.qualityName  |  fuiType: GComponent
    await page.touchscreen.tap(432, 362);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-10-qualityName');

    // ── §11 [DOM] 坐标(382,202) "事件品质：" ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: event, qualityName, reward, txt_title, txt_desc, newIcon, txt_name, txt_remove
    // 父节点路径: launchScene.popupLayer.rushMapEvent.unlockEventInfo  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?("事件品质："), [1]?("事件品质："), [2]?("事件品质："), [3]?("事件品质：")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushMapEvent.unlockEventInfo → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent.unlockEventInfo  |  fuiType: EventInfoCell
    await page.touchscreen.tap(382, 202);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-11-');

    // ── §12 [DOM] btnLeft ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: picArrow
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushMapEvent → [无名节点] → btnLeft
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent.btnLeft  |  fuiType: GButton
    await page.touchscreen.tap(100, 423);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-12-btnLeft');

    // ── §13 [DOM] 坐标(91,433) ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]rushMapEvent("地图名称1")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(91, 433);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-13-');

    // ── §14 [DOM] 坐标(318,541) "事件品质：" ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: event, qualityName, reward, txt_title, txt_desc, newIcon, txt_name, txt_remove
    // 父节点路径: launchScene.popupLayer.rushMapEvent.unlockEventInfo  |  当前节点 indexInParent=2
    // 可见兄弟: [0]?("事件品质："), [1]?("事件品质："), [2]?("事件品质："), [3]?("事件品质：")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushMapEvent.unlockEventInfo → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent.unlockEventInfo  |  fuiType: EventInfoCell
    await page.touchscreen.tap(318, 541);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-14-');

    // ── §15 [DOM] 坐标(314,440) "事件品质：" ──────────────────────
    // 子节点: event, qualityName, reward, txt_title, txt_desc, newIcon, txt_name, txt_remove
    // 父节点路径: launchScene.popupLayer.rushMapEvent.unlockEventInfo  |  当前节点 indexInParent=2
    // 可见兄弟: [0]?("事件品质："), [1]?("事件品质："), [2]?("事件品质："), [3]?("事件品质：")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushMapEvent.unlockEventInfo → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent.unlockEventInfo  |  fuiType: EventInfoCell
    await page.touchscreen.tap(314, 440);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-15-');

    // ── §16 [DOM] 坐标(448,509) "100" ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: icon, cost, n2
    // 父节点路径: launchScene.popupLayer.rushMapEvent.unlockEventInfo.reward  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?("100")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushMapEvent.unlockEventInfo.reward → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent.unlockEventInfo.reward  |  fuiType: GComponent
    await page.touchscreen.tap(448, 509);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-16-');

    // ── §17 [DOM] rushMapEvent "地图名称1" ──────────────────────
    // 点后关闭弹窗: rushMapEvent
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, unlockEventInfo, lockedEventInfo, txt_title, txt_desc, btnRight, btnLeft
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushMapEvent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushMapEvent  |  fuiType: GComponent
    await page.touchscreen.tap(592, 103);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-17-rushMapEvent');

    // ── §18 [DOM] eventIcon ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_3 → [无名节点] → eventIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_3.eventIcon  |  fuiType: GLoader
    await page.touchscreen.tap(605, 144);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-18-eventIcon');

    // ── §19 [DOM] 坐标(607,149) ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]itemDetailPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(607, 149);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-19-');

    // ── §20 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(599, 240);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-20-loaderTrail');

    // ── §21 [DOM] 坐标(602,231) ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]itemDetailPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(602, 231);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-21-');

    // ── §22 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(598, 392);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-22-loaderTrail');

    // ── §23 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(589, 405);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-23-loaderTrail');

    // ── §24 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(603, 351);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-24-loaderTrail');

    // ── §25 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(612, 479);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-25-loaderTrail');

    // ── §26 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(628, 483);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-26-loaderTrail');

    // ── §27 [DOM] list "1.在棋盘中找到宝箱所需的所有宝物即可完成关卡挑战。" ──────────────────────
    // 点后关闭弹窗: helpPop
    // 点后关闭视图: mainView, rushMain
    // 子节点: (unnamed)
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.helpPop → [无名节点] → list
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.helpPop.list  |  fuiType: GList
    await page.touchscreen.tap(530, 399);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-27-list');

    // ── §28 [DOM] txtDetail "1.在棋盘中找到宝箱所需的所有宝物即可完成关卡挑战。" ──────────────────────
    // 点后关闭弹窗: helpPop
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txtDetail" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.helpPop.list → [无名节点] → txtDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.helpPop.list.txtDetail  |  fuiType: GRichTextField
    await page.touchscreen.tap(554, 272);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-28-txtDetail');

    // ── §29 [DOM] txtDetail "1.在棋盘中找到宝箱所需的所有宝物即可完成关卡挑战。" ──────────────────────
    // 点后关闭弹窗: helpPop
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txtDetail" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.helpPop.list → [无名节点] → txtDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.helpPop.list.txtDetail  |  fuiType: GRichTextField
    await page.touchscreen.tap(421, 261);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-29-txtDetail');

    // ── §30 [DOM] helpPop "规则说明" ──────────────────────
    // 点后关闭弹窗: helpPop
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, bg, list, drawLevel, txt_desc, n5, list_tab
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → helpPop
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.helpPop  |  fuiType: GComponent
    await page.touchscreen.tap(591, 194);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-30-helpPop');

    // ── §31 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(491, 613);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-31-loaderTrail');

    // ── §32 [DOM] itemDetailPopup ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: n85, n86, n87, n88, n89, n90, n91, n92...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → itemDetailPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.itemDetailPopup  |  fuiType: GComponent
    await page.touchscreen.tap(490, 582);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-32-itemDetailPopup');

    // ── §33 [DOM] itemDetailPopup ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: n85, n86, n87, n88, n89, n90, n91, n92...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → itemDetailPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.itemDetailPopup  |  fuiType: GComponent
    await page.touchscreen.tap(616, 609);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-33-itemDetailPopup');

    // ── §34 [DOM] itemDetailPopup ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: n85, n86, n87, n88, n89, n90, n91, n92...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → itemDetailPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.itemDetailPopup  |  fuiType: GComponent
    await page.touchscreen.tap(593, 299);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-34-itemDetailPopup');

    // ── §35 [DOM] 坐标(395,746) ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]itemDetailPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(395, 746);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-35-');

    // ── §36 [DOM] reward "5" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: rewardIconCmp, loaderIcon, lock, got, sell, up, n16, n17...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.quest → [无名节点] → reward
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.quest.reward  |  fuiType: RewardIcon
    await page.touchscreen.tap(597, 607);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-36-reward');

    // ── §37 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(541, 605);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-37-loaderTrail');

    // ── §38 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(541, 605);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-38-loaderTrail');

    // ── §39 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(549, 606);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-39-loaderTrail');

    // ── §40 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(552, 609);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-40-loaderTrail');

    // ── §41 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(552, 609);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-41-loaderTrail');

    // ── §42 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(552, 609);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-42-loaderTrail');

    // ── §43 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(552, 609);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-43-loaderTrail');

    // ── §44 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(552, 609);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-44-loaderTrail');

    // ── §45 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(358, 371);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-45-loaderTrail');

    // ── §46 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(358, 893);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-46-wheel');

    // ── §47 [DOM] 坐标(377,860) ──────────────────────
    // 点后关闭弹窗: rushEventChance
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]rushEventChance
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(377, 860);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-47-');

    // ── §48 [DOM] test-> ──────────────────────
    // 点后关闭弹窗: rushEventChance
    // 点后关闭视图: mainView, rushMain
    // 子节点: (unnamed)
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: ? → [无名节点] → test->
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: test->  |  fuiType: GComponent
    await page.touchscreen.tap(395, 785);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-48-test->');

    // ── §49 [DOM] 坐标(422,777) ──────────────────────
    // 点后关闭弹窗: rushEventChance, getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=1
    // 可见兄弟: [0]rushEventChance, [1]?, [2]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(422, 777);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-49-');

    // ── §50 [DOM] num6 "50" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: loaderBg, txt_num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel → [无名节点] → num6
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num6  |  fuiType: RushRollCell
    await page.touchscreen.tap(344, 880);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-50-num6');

    // ── §51 [DOM] btn_rush "03:44后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(399, 866);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-51-btn_rush');

    // ── §52 [DOM] btn_rush "03:43后恢复1" ──────────────────────
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-52-btn_rush');

    // ── §53 [DOM] btn_rush "03:43后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-53-btn_rush');

    // ── §54 [DOM] btn_rush "03:43后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-54-btn_rush');

    // ── §55 [DOM] btn_rush "03:43后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-55-btn_rush');

    // ── §56 [DOM] btn_rush "03:43后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-56-btn_rush');

    // ── §57 [DOM] btn_rush "03:40后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-57-btn_rush');

    // ── §58 [DOM] btn_rush "03:40后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(378, 865);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-58-btn_rush');

    // ── §59 [DOM] 坐标(453,703) ──────────────────────
    // 点后关闭弹窗: getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(453, 703);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-59-');

    // ── §60 [DOM] btn_rush "03:32后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(381, 863);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-60-btn_rush');

    // ── §61 [DOM] btn_rush "03:31后恢复1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(381, 863);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-61-btn_rush');

    // ── §62 [DOM] loaderIcon ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushEventChance.listReward.reward → [无名节点] → loaderIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushEventChance.listReward.reward.loaderIcon  |  fuiType: GLoader
    await page.touchscreen.tap(481, 691);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-62-loaderIcon');

    // ── §63 [DOM] loaderIcon ──────────────────────
    // 点后关闭弹窗: rushEventChance
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushEventChance.listReward.reward → [无名节点] → loaderIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushEventChance.listReward.reward.loaderIcon  |  fuiType: GLoader
    await page.touchscreen.tap(499, 685);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-63-loaderIcon');

    // ── §64 [DOM] 坐标(455,759) ──────────────────────
    // 点后关闭弹窗: rushEventChance
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]rushEventChance
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(455, 759);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-64-');

    // ── §65 [DOM] 坐标(445,708) ──────────────────────
    // 点后关闭弹窗: rushEventChance, getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=1
    // 可见兄弟: [0]rushEventChance, [1]?, [2]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(445, 708);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-65-');

    // ── §66 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(391, 633);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-66-loaderTrail');

    // ── §67 [DOM] wheel "1" ──────────────────────
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(361, 875);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-67-wheel');

    // ── §68 [DOM] 坐标(265,648) ──────────────────────
    // 点后关闭弹窗: getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(265, 648);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-68-');

    // ── §69 [DOM] adRush "广告次数" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: btn_ad, picBubble, txt_freeDesc
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → adRush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.adRush  |  fuiType: GComponent
    await page.touchscreen.tap(128, 769);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-69-adRush');

    // ── §70 [DOM] btn_ad "广告次数" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n15, icon, title, txt_times, redDot
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.adRush → [无名节点] → btn_ad
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.adRush.btn_ad  |  fuiType: GButton
    await page.touchscreen.tap(116, 828);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-70-btn_ad');

    // ── §71 [DOM] btn_ad "广告次数" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n15, icon, title, txt_times, redDot
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.adRush → [无名节点] → btn_ad
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.adRush.btn_ad  |  fuiType: GButton
    await page.touchscreen.tap(114, 825);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-71-btn_ad');

    // ── §72 [DOM] btn_ad "广告次数" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n15, icon, title, txt_times, redDot
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.adRush → [无名节点] → btn_ad
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.adRush.btn_ad  |  fuiType: GButton
    await page.touchscreen.tap(115, 824);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-72-btn_ad');

    // ── §73 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(115, 824);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-73-loaderBg2');

    // ── §74 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(354, 868);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-74-wheel');

    // ── §75 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(119, 840);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-75-loaderBg2');

    // ── §76 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(118, 841);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-76-loaderBg2');

    // ── §77 [DOM] loaderBg2 ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(112, 851);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-77-loaderBg2');

    // ── §78 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(109, 857);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-78-loaderBg2');

    // ── §79 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(114, 835);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-79-loaderBg2');

    // ── §80 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(611, 308);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-80-loaderTrail');

    // ── §81 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(611, 252);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-81-loaderTrail');

    // ── §82 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(605, 389);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-82-loaderTrail');

    // ── §83 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(501, 620);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-83-loaderTrail');

    // ── §84 [DOM] itemDetailPopup ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: n85, n86, n87, n88, n89, n90, n91, n92...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → itemDetailPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.itemDetailPopup  |  fuiType: GComponent
    await page.touchscreen.tap(582, 608);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-84-itemDetailPopup');

    // ── §85 [DOM] itemDetailPopup ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: n85, n86, n87, n88, n89, n90, n91, n92...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → itemDetailPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.itemDetailPopup  |  fuiType: GComponent
    await page.touchscreen.tap(616, 601);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-85-itemDetailPopup');

    // ── §86 [DOM] 坐标(500,762) ──────────────────────
    // 点后关闭弹窗: itemDetailPopup
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]itemDetailPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(500, 762);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-86-');

    // ── §87 [DOM] loaderBg ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel.num6 → [无名节点] → loaderBg
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num6.loaderBg  |  fuiType: GLoader
    await page.touchscreen.tap(615, 753);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-87-loaderBg');

    // ── §88 [DOM] 坐标(133,117) ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: n0, n1, n2, n3
    // 父节点路径: DebugRoot  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?
    // [GM操作] ? — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-88-');

    // ── §89 [DOM] 坐标(111,92) ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: n0, n1, n2, n3
    // 父节点路径: DebugRoot  |  当前节点 indexInParent=1
    // 可见兄弟: [0]debugBox("2026-7-27 15:54:51"), [1]?
    // [GM操作] ? — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-89-');

    // ── §90 [DOM] rushTalent "天赋" ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, mapAttr, playerAttr, rule, txt_talentLevel, txt_talentPointsNum, talent, listTab
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent  |  fuiType: GComponent
    await page.touchscreen.tap(109, 101);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-90-rushTalent');

    // ── §91 [DOM] debugBox "2026-7-27 15:54:52" ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, bg2, txtTime, txtRid, titleRid, viewList, viewFunc, txtUrl...
    // [GM操作] 2026-7-27 15:54:52 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-91-debugBox');

    // ── §92 [DOM] rushTalent "天赋" ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, mapAttr, playerAttr, rule, txt_talentLevel, txt_talentPointsNum, talent, listTab
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent  |  fuiType: GComponent
    await page.touchscreen.tap(127, 125);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-92-rushTalent');

    // ── §93 [DOM] helpPop "规则说明" ──────────────────────
    // 点后关闭弹窗: rushTalent, helpPop
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, bg, list, drawLevel, txt_desc, n5, list_tab
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → helpPop
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.helpPop  |  fuiType: GComponent
    await page.touchscreen.tap(584, 193);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-93-helpPop');

    // ── §94 [DOM] talent ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: talentGroup1, talentGroup2
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent → [无名节点] → talent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent  |  fuiType: RushTalentComponent
    await page.touchscreen.tap(301, 326);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-94-talent');

    // ── §95 [DOM] talentGroup1 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: talent_1, talent_2, talent_4, talent_3, talent_5, talent_7, talent_6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent → [无名节点] → talentGroup1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1  |  fuiType: RushTalentGroupComponent
    await page.touchscreen.tap(354, 389);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-95-talentGroup1');

    // ── §96 [DOM] num7 "1" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: loaderBg, txt_num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalentUpgrade.upgradeInfo.beforeWheel.wheel → [无名节点] → num7
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade.upgradeInfo.beforeWheel.wheel.num7  |  fuiType: RushRollCell
    await page.touchscreen.tap(244, 452);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-96-num7');

    // ── §97 [DOM] upgradeInfo "事件品质：" ──────────────────────
    // 子节点: beforeEventInfo, afterEventInfo, beforeBuffDesc, afterBuffDesc, txt_level1, txt_level2, n14, beforeWheel...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalentUpgrade → [无名节点] → upgradeInfo
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade.upgradeInfo  |  fuiType: GComponent
    await page.touchscreen.tap(459, 464);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-97-upgradeInfo');

    // ── §98 [DOM] rushTalentUpgrade "天赋名称1 Lv.0/2" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(582, 202);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-98-rushTalentUpgrade');

    // ── §99 [DOM] talent_2 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: barLevel, n3, loaderIcon, n6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent.talentGroup1 → [无名节点] → talent_2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_2  |  fuiType: RushTalentCell
    await page.touchscreen.tap(403, 414);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-99-talent_2');

    // ── §100 [DOM] rushTalentUpgrade "天赋名称4 Lv.0/2" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(586, 210);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-100-rushTalentUpgrade');

    // ── §101 [DOM] talent_3 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: barLevel, n3, loaderIcon, n6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent.talentGroup1 → [无名节点] → talent_3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_3  |  fuiType: RushTalentCell
    await page.touchscreen.tap(428, 512);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-101-talent_3');

    // ── §102 [DOM] rushTalentUpgrade "天赋名称6 Lv.0/3" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(582, 213);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-102-rushTalentUpgrade');

    // ── §103 [DOM] talentGroup1 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: talent_1, talent_2, talent_4, talent_3, talent_5, talent_7, talent_6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent → [无名节点] → talentGroup1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1  |  fuiType: RushTalentGroupComponent
    await page.touchscreen.tap(348, 562);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-103-talentGroup1');

    // ── §104 [DOM] rushTalentUpgrade "天赋名称7 Lv.0/1" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(579, 223);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-104-rushTalentUpgrade');

    // ── §105 [DOM] talent ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: talentGroup1, talentGroup2
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent → [无名节点] → talent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent  |  fuiType: RushTalentComponent
    await page.touchscreen.tap(256, 516);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-105-talent');

    // ── §106 [DOM] rushTalentUpgrade "天赋名称5 Lv.0/1" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(590, 209);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-106-rushTalentUpgrade');

    // ── §107 [DOM] talent ──────────────────────
    // 点后出现弹窗: rushTalentUpgrade
    // 子节点: talentGroup1, talentGroup2
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent → [无名节点] → talent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent  |  fuiType: RushTalentComponent
    await page.touchscreen.tap(275, 428);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.rushTalentUpgrade')?.visible);
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-107-talent');

    // ── §108 [DOM] rushTalentUpgrade "天赋名称2 Lv.0/2" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(591, 206);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-108-rushTalentUpgrade');

    // ── §109 [DOM] talent_2 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: barLevel, n3, loaderIcon, n6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent.talentGroup1 → [无名节点] → talent_2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_2  |  fuiType: RushTalentCell
    await page.touchscreen.tap(347, 468);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-109-talent_2');

    // ── §110 [DOM] rushTalentUpgrade "天赋名称3 Lv.0/2" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(572, 220);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-110-rushTalentUpgrade');

    // ── §111 [DOM] talent_7 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: barLevel, n3, loaderIcon, n6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent.talentGroup1 → [无名节点] → talent_7
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_7  |  fuiType: RushTalentCell
    await page.touchscreen.tap(493, 580);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-111-talent_7');

    // ── §112 [DOM] rushTalent "天赋" ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, mapAttr, playerAttr, rule, txt_talentLevel, txt_talentPointsNum, talent, listTab
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent  |  fuiType: GComponent
    await page.touchscreen.tap(595, 103);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-112-rushTalent');

    // ── §113 [DOM] wheel "1" ──────────────────────
    // 点后出现弹窗: rushAchievement
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(607, 845);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.rushAchievement')?.visible);
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-113-wheel');

    // ── §114 [DOM] 坐标(218,418) "成就名称1" ──────────────────────
    // 点后出现弹窗: rushAchievementDetail
    // 子节点: n0, txt_name, icon, barNum, picFrame, mask, n5
    // 父节点路径: launchScene.popupLayer.rushAchievement.iconList  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?("成就名称1"), [1]?("成就名称2"), [2]?("成就名称3"), [3]?("成就名称4")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievement.iconList → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushAchievement.iconList  |  fuiType: RushAchievementCell
    await page.touchscreen.tap(218, 418);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.rushAchievementDetail')?.visible);
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-114-');

    // ── §115 [DOM] txt_desc "通过主线关卡天南 1-5" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txt_desc" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail.listCondition → [无名节点] → txt_desc
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.listCondition.txt_desc  |  fuiType: GRichTextField
    await page.touchscreen.tap(318, 529);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-115-txt_desc');

    // ── §116 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(361, 811);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-116-btnCommon');

    // ── §117 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(349, 784);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-117-btnCommon');

    // ── §118 [DOM] rushAchievementDetail "成就名称1" ──────────────────────
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(584, 205);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-118-rushAchievementDetail');

    // ── §119 [DOM] iconList "成就名称1" ──────────────────────
    // 点后关闭弹窗: rushAchievement
    // 点后关闭视图: mainView, rushMain
    // 子节点: (unnamed), (unnamed), (unnamed), (unnamed)
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievement → [无名节点] → iconList
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievement.iconList  |  fuiType: GList
    await page.touchscreen.tap(366, 436);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-119-iconList');

    // ── §120 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(378, 785);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-120-btnCommon');

    // ── §121 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(373, 783);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-121-btnCommon');

    // ── §122 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(367, 781);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-122-btnCommon');

    // ── §123 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(366, 779);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-123-btnCommon');

    // ── §124 [DOM] btnCommon "领取奖励" ──────────────────────
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(367, 770);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-124-btnCommon');

    // ── §125 [DOM] rushAchievementDetail "成就名称2" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(587, 204);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-125-rushAchievementDetail');

    // ── §126 [DOM] icon ──────────────────────
    // 点后关闭弹窗: rushAchievement
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievement.iconList → [无名节点] → icon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievement.iconList.icon  |  fuiType: GLoader
    await page.touchscreen.tap(509, 431);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-126-icon');

    // ── §127 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(362, 779);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-127-btnCommon');

    // ── §128 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(362, 778);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-128-btnCommon');

    // ── §129 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(362, 778);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-129-btnCommon');

    // ── §130 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(376, 776);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-130-btnCommon');

    // ── §131 [DOM] rushAchievementDetail "成就名称3" ──────────────────────
    // 点后关闭弹窗: rushAchievementDetail
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(594, 186);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-131-rushAchievementDetail');

    // ── §132 [DOM] 坐标(211,670) "成就名称4" ──────────────────────
    // 点后出现弹窗: rushAchievementDetail
    // 子节点: n0, txt_name, icon, barNum, picFrame, mask, n5
    // 父节点路径: launchScene.popupLayer.rushAchievement.iconList  |  当前节点 indexInParent=3
    // 可见兄弟: [0]?("成就名称1"), [1]?("成就名称2"), [2]?("成就名称3"), [3]?("成就名称4")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievement.iconList → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushAchievement.iconList  |  fuiType: RushAchievementCell
    await page.touchscreen.tap(211, 670);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.rushAchievementDetail')?.visible);
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-132-');

    // ── §133 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(398, 776);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-133-btnCommon');

    // ── §134 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(396, 768);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-134-btnCommon');

    // ── §135 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(389, 770);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-135-btnCommon');

    // ── §136 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(386, 771);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-136-btnCommon');

    // ── §137 [DOM] rushAchievementDetail "成就名称4" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(582, 191);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-137-rushAchievementDetail');

    // ── §138 [DOM] rushAchievement "天赋成就" ──────────────────────
    // 点后关闭弹窗: rushAchievement
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, iconList, txt_desc
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievement
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievement  |  fuiType: GComponent
    await page.touchscreen.tap(588, 115);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-138-rushAchievement');

    // ── §139 [DOM] btn_back ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.back → [无名节点] → btn_back
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.back.btn_back  |  fuiType: GButton
    await page.touchscreen.tap(132, 946);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-139-btn_back');

    // ── §140 [DOM] btn_travel "游历" ──────────────────────
    // 点后关闭视图: mainView
    // 子节点: n3, title, num, icon, redDot
    await page.evaluate(() => {
      // 独立 groot: loader_story
      const gmap=new Map();
      (function scan(r,d){if(!r||d>30)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root)gmap.set(root.name??'',root);}}for(const ch of(r.children||[]))scan(ch,d+1);})(window.cc.director.getScene(),0);
      const g=gmap.get('loader_story');
      const node=g?.getChildByPath?.('combination.btn_travel');
      if(node)g.inputProcessor?.simulateClick(node);
    });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-140-btn_travel');

    // ── §141 [DOM] btn_back ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.back → [无名节点] → btn_back
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.back.btn_back  |  fuiType: GButton
    await page.touchscreen.tap(141, 947);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-141-btn_back');

    // ── §142 [DOM] btn_travel "游历" ──────────────────────
    // 点后关闭视图: mainView
    // 子节点: n3, title, num, icon, redDot
    await page.evaluate(() => {
      // 独立 groot: loader_story
      const gmap=new Map();
      (function scan(r,d){if(!r||d>30)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root)gmap.set(root.name??'',root);}}for(const ch of(r.children||[]))scan(ch,d+1);})(window.cc.director.getScene(),0);
      const g=gmap.get('loader_story');
      const node=g?.getChildByPath?.('combination.btn_travel');
      if(node)g.inputProcessor?.simulateClick(node);
    });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-142-btn_travel');

    // ── §143 [DOM] btn_back ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.back → [无名节点] → btn_back
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.back.btn_back  |  fuiType: GButton
    await page.touchscreen.tap(142, 955);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-143-btn_back');

    // ── §144 [DOM] btn_travel "游历" ──────────────────────
    // 点后关闭视图: mainView
    // 子节点: n3, title, num, icon, redDot
    await page.evaluate(() => {
      // 独立 groot: loader_story
      const gmap=new Map();
      (function scan(r,d){if(!r||d>30)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root)gmap.set(root.name??'',root);}}for(const ch of(r.children||[]))scan(ch,d+1);})(window.cc.director.getScene(),0);
      const g=gmap.get('loader_story');
      const node=g?.getChildByPath?.('combination.btn_travel');
      if(node)g.inputProcessor?.simulateClick(node);
    });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-144-btn_travel');

    // ── §145 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(285, 354);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-145-loaderTrail');

    // ── §146 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(156, 568);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-146-loaderBg3');

    // ── §147 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(276, 324);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-147-loaderTrail');

    // ── §148 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(288, 351);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-148-loaderTrail');

    // ── §149 [DOM] iconBase ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_1 → [无名节点] → iconBase
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_1.iconBase  |  fuiType: GLoader
    await page.touchscreen.tap(379, 420);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-149-iconBase');

    // ── §150 [DOM] loaderTrail ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(289, 199);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-150-loaderTrail');

    // ── §151 [DOM] txt_realm "凡人·锻体" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txt_realm" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → txt_realm
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.txt_realm  |  fuiType: GRichTextField
    await page.touchscreen.tap(354, 59);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-151-txt_realm');

    // ── §152 [DOM] txt_realm "凡人·锻体" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txt_realm" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → txt_realm
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.txt_realm  |  fuiType: GRichTextField
    await page.touchscreen.tap(353, 70);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-152-txt_realm');

    // ── §153 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(432, 124);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-153-loaderTrail');

    // ── §154 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(121, 115);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-154-loaderBg2');

    // ── §155 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(180, 137);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-155-loaderBg2');

    // ── §156 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(202, 148);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-156-loaderBg2');

    // ── §157 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(213, 178);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-157-loaderBg2');

    // ── §158 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(114, 290);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-158-loaderBg2');

    // ── §159 [DOM] 坐标(90,331) ──────────────────────
    // hitTest 未识别节点，屏幕坐标 (90, 331)
    // TODO: 手动确认该坐标对应的 FUI 节点

    // ── §160 [DOM] 坐标(82,396) ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // hitTest 未识别节点，屏幕坐标 (82, 396)
    // TODO: 手动确认该坐标对应的 FUI 节点

    // ── §161 [DOM] 坐标(76,446) ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // hitTest 未识别节点，屏幕坐标 (76, 446)
    // TODO: 手动确认该坐标对应的 FUI 节点

    // ── §162 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(152, 548);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-162-loaderBg3');

    // ── §163 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(120, 725);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-163-loaderBg3');

    // ── §164 [DOM] loaderBg3 ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(129, 831);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-164-loaderBg3');

    // ── §165 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(124, 841);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-165-loaderBg3');

    // ── §166 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(212, 728);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-166-wheel');

    // ── §167 [DOM] 坐标(321,649) "踩中陷阱了！" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: mountSpine, heroSpine, rewardFloat, txt_trap, txt_back
    // 父节点路径: launchScene.viewLayer.rushMain.loaderBg  |  当前节点 indexInParent=5
    // 可见兄弟: [0]loaderBg3, [1]listTrail, [2]startSpawnPos, [3]pathCon, [4]PointCon, [5]?("踩中陷阱了！")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg  |  fuiType: PathCharacter
    await page.touchscreen.tap(321, 649);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-167-');

    // ── §168 [DOM] 坐标(345,649) "踩中陷阱了！" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: mountSpine, heroSpine, rewardFloat, txt_trap, txt_back
    // 父节点路径: launchScene.viewLayer.rushMain.loaderBg  |  当前节点 indexInParent=5
    // 可见兄弟: [0]loaderBg3, [1]listTrail, [2]startSpawnPos, [3]pathCon, [4]PointCon, [5]?("踩中陷阱了！")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg  |  fuiType: PathCharacter
    await page.touchscreen.tap(345, 649);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-168-');

    // ── §169 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(127, 874);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-169-loaderBg3');

    // ── §170 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(134, 738);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-170-loaderBg3');

    // ── §171 [DOM] loaderBg3 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg3
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg3  |  fuiType: GLoader
    await page.touchscreen.tap(121, 578);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-171-loaderBg3');

    // ── §172 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(126, 522);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-172-loaderBg2');

    // ── §173 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(134, 429);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-173-loaderBg2');

    // ── §174 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(137, 284);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-174-loaderBg2');

    // ── §175 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(142, 215);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-175-loaderBg2');

    // ── §176 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(145, 160);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-176-loaderBg2');

    // ── §177 [DOM] loaderBg2 ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.loaderBg3 → [无名节点] → loaderBg2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.loaderBg3.loaderBg2  |  fuiType: GLoader
    await page.touchscreen.tap(233, 130);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-177-loaderBg2');

    // ── §178 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(388, 114);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-178-loaderTrail');

    // ── §179 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(453, 109);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-179-loaderTrail');

    // ── §180 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(490, 117);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-180-loaderTrail');

    // ── §181 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(501, 115);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-181-loaderTrail');

    // ── §182 [DOM] 坐标(550,30) "1175" ──────────────────────
    // 子节点: n3, icon, title, add, n5, countdown
    // 父节点路径: launchScene.viewLayer.rushMain.resBar.n6  |  当前节点 indexInParent=2
    // 可见兄弟: [0]?("114/3000"), [1]?("2500"), [2]?("1175")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.resBar.n6 → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.viewLayer.rushMain.resBar.n6  |  fuiType: MoneyShowComponent
    await page.touchscreen.tap(550, 30);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-182-');

    // ── §183 [DOM] globalPower "140" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: pic, num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → globalPower
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.globalPower  |  fuiType: GComponent
    await page.touchscreen.tap(610, 47);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-183-globalPower');

    // ── §184 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(517, 120);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-184-loaderTrail');

    // ── §185 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(497, 207);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-185-loaderTrail');

    // ── §186 [DOM] eventIcon ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_2 → [无名节点] → eventIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_2.eventIcon  |  fuiType: GLoader
    await page.touchscreen.tap(490, 360);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-186-eventIcon');

    // ── §187 [DOM] eventIcon ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_3 → [无名节点] → eventIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_3.eventIcon  |  fuiType: GLoader
    await page.touchscreen.tap(552, 522);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-187-eventIcon');

    // ── §188 [DOM] iconBase ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_3 → [无名节点] → iconBase
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.event_3.iconBase  |  fuiType: GLoader
    await page.touchscreen.tap(584, 546);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-188-iconBase');

    // ── §189 [DOM] 坐标(365,662) "踩中陷阱了！" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: mountSpine, heroSpine, rewardFloat, txt_trap, txt_back
    // 父节点路径: launchScene.viewLayer.rushMain.loaderBg  |  当前节点 indexInParent=5
    // 可见兄弟: [0]loaderBg3, [1]listTrail, [2]startSpawnPos, [3]pathCon, [4]PointCon, [5]?("踩中陷阱了！")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg  |  fuiType: PathCharacter
    await page.touchscreen.tap(365, 662);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-189-');

    // ── §190 [DOM] wheel "1" ──────────────────────
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(503, 708);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-190-wheel');

    // ── §191 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(549, 727);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-191-wheel');

    // ── §192 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(545, 752);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-192-wheel');

    // ── §193 [DOM] num2 "2" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: loaderBg, txt_num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel → [无名节点] → num2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num2  |  fuiType: RushRollCell
    await page.touchscreen.tap(541, 804);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-193-num2');

    // ── §194 [DOM] btn_rush "免费游历机会x14" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(544, 852);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-194-btn_rush');

    // ── §195 [DOM] btn_rush "免费游历机会x14" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(489, 878);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-195-btn_rush');

    // ── §196 [DOM] btn_rush "免费游历机会x14" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(472, 847);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-196-btn_rush');

    // ── §197 [DOM] num1 "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: loaderBg, txt_num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel → [无名节点] → num1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num1  |  fuiType: RushRollCell
    await page.touchscreen.tap(445, 805);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-197-num1');

    // ── §198 [DOM] num1 "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: loaderBg, txt_num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel → [无名节点] → num1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num1  |  fuiType: RushRollCell
    await page.touchscreen.tap(425, 787);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-198-num1');

    // ── §199 [DOM] loaderBg ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel.num8 → [无名节点] → loaderBg
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num8.loaderBg  |  fuiType: GLoader
    await page.touchscreen.tap(366, 773);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-199-loaderBg');

    // ── §200 [DOM] loaderBg ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel.num8 → [无名节点] → loaderBg
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num8.loaderBg  |  fuiType: GLoader
    await page.touchscreen.tap(335, 776);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-200-loaderBg');

    // ── §201 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(291, 789);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-201-wheel');

    // ── §202 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(245, 819);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-202-wheel');

    // ── §203 [DOM] loaderBg ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel.num7 → [无名节点] → loaderBg
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num7.loaderBg  |  fuiType: GLoader
    await page.touchscreen.tap(239, 878);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-203-loaderBg');

    // ── §204 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(266, 822);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-204-wheel');

    // ── §205 [DOM] loaderBg ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel.num8 → [无名节点] → loaderBg
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num8.loaderBg  |  fuiType: GLoader
    await page.touchscreen.tap(343, 772);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-205-loaderBg');

    // ── §206 [DOM] num1 "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: loaderBg, txt_num
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel → [无名节点] → num1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num1  |  fuiType: RushRollCell
    await page.touchscreen.tap(427, 781);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-206-num1');

    // ── §207 [DOM] btn_rush "免费游历机会x14" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(488, 833);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-207-btn_rush');

    // ── §208 [DOM] btn_rush "免费游历机会x14" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(499, 864);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-208-btn_rush');

    // ── §209 [DOM] btn_rush "免费游历机会x14" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, n5, txt_desc, title, icon, txt_free
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → btn_rush
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.btn_rush  |  fuiType: GButton
    await page.touchscreen.tap(507, 868);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-209-btn_rush');

    // ── §210 [DOM] wheel "1" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: iconBg, num1, num2, num3, num4, num5, num6, num7...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain → [无名节点] → wheel
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel  |  fuiType: RushSpinWheelComponent
    await page.touchscreen.tap(622, 835);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-210-wheel');

    // ── §211 [DOM] 坐标(542,408) "成就名称2" ──────────────────────
    // 点后关闭弹窗: rushAchievement
    // 点后关闭视图: mainView, rushMain
    // 子节点: n0, txt_name, icon, barNum, picFrame, mask, n5
    // 父节点路径: launchScene.popupLayer.rushAchievement.iconList  |  当前节点 indexInParent=1
    // 可见兄弟: [0]?("成就名称1"), [1]?("成就名称2"), [2]?("成就名称3"), [3]?("成就名称4")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievement.iconList → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.popupLayer.rushAchievement.iconList  |  fuiType: RushAchievementCell
    await page.touchscreen.tap(542, 408);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-211-');

    // ── §212 [DOM] txt_desc "在地图名称1中天赋天赋名称4等级达到2" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txt_desc" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail.listCondition → [无名节点] → txt_desc
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.listCondition.txt_desc  |  fuiType: GRichTextField
    await page.touchscreen.tap(409, 533);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-212-txt_desc');

    // ── §213 [DOM] txt_desc "地图名称1的天赋达到满级" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txt_desc" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail.listCondition → [无名节点] → txt_desc
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.listCondition.txt_desc  |  fuiType: GRichTextField
    await page.touchscreen.tap(389, 365);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-213-txt_desc');

    // ── §214 [DOM] txt_desc "在地图名称1中天赋天赋名称3等级达到2" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // ⚠ 被点节点 "txt_desc" 是 GRichTextField（非交互节点），simulateClick 无效
    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail.listCondition → [无名节点] → txt_desc
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.listCondition.txt_desc  |  fuiType: GRichTextField
    await page.touchscreen.tap(346, 460);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-214-txt_desc');

    // ── §215 [DOM] listCondition "<color=#ff5f5f>0/3</color>" ──────────────────────
    // 子节点: (unnamed), (unnamed), (unnamed), (unnamed), (unnamed)
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → listCondition
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.listCondition  |  fuiType: GList
    await page.touchscreen.tap(374, 396);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-215-listCondition');

    // ── §216 [DOM] rushAchievementDetail "成就名称3" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(357, 587);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-216-rushAchievementDetail');

    // ── §217 [DOM] btnCommon "领取奖励" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg_gold, bg_yellow, bg_blue, bg_green, bg_red, bg_grey, title, ad...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushAchievementDetail → [无名节点] → btnCommon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail.btnCommon  |  fuiType: CommonBtn
    await page.touchscreen.tap(355, 777);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-217-btnCommon');

    // ── §218 [DOM] rushAchievementDetail "成就名称3" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(598, 180);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-218-rushAchievementDetail');

    // ── §219 [DOM] rushAchievementDetail "成就名称3" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(584, 181);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-219-rushAchievementDetail');

    // ── §220 [DOM] rushAchievementDetail "成就名称3" ──────────────────────
    // 点后关闭弹窗: rushAchievement, rushAchievementDetail
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, rewardList, btnCommon
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievementDetail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievementDetail  |  fuiType: GComponent
    await page.touchscreen.tap(573, 202);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-220-rushAchievementDetail');

    // ── §221 [DOM] rushAchievement "天赋成就" ──────────────────────
    // 点后关闭弹窗: rushAchievement
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, iconList, txt_desc
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushAchievement
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushAchievement  |  fuiType: GComponent
    await page.touchscreen.tap(574, 110);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-221-rushAchievement');

    // ── §222 [DOM] loaderBg ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.wheel.num2 → [无名节点] → loaderBg
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.wheel.num2.loaderBg  |  fuiType: GLoader
    await page.touchscreen.tap(607, 767);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-222-loaderBg');

    // ── §223 [DOM] talentGroup1 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: talent_1, talent_2, talent_4, talent_3, talent_5, talent_7, talent_6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent → [无名节点] → talentGroup1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1  |  fuiType: RushTalentGroupComponent
    await page.touchscreen.tap(346, 573);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-223-talentGroup1');

    // ── §224 [DOM] rushTalentUpgrade "天赋名称7 Lv.0/1" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(601, 226);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-224-rushTalentUpgrade');

    // ── §225 [DOM] rushTalentUpgrade "天赋名称7 Lv.0/1" ──────────────────────
    // 点后关闭弹窗: rushTalent, rushTalentUpgrade
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, txt_desc, listCondition, txt_title, txt_upDesc, btnUp, upgradeInfo
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalentUpgrade
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalentUpgrade  |  fuiType: GComponent
    await page.touchscreen.tap(589, 210);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-225-rushTalentUpgrade');

    // ── §226 [DOM] talent_2 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: barLevel, n3, loaderIcon, n6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent.talentGroup1 → [无名节点] → talent_2
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_2  |  fuiType: RushTalentCell
    await page.touchscreen.tap(347, 399);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-226-talent_2');

    // ── §227 [DOM] loaderIcon ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_3 → [无名节点] → loaderIcon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1.talent_3.loaderIcon  |  fuiType: GLoader
    await page.touchscreen.tap(415, 455);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-227-loaderIcon');

    // ── §228 [DOM] talentGroup1 ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: talent_1, talent_2, talent_4, talent_3, talent_5, talent_7, talent_6
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.rushTalent.talent → [无名节点] → talentGroup1
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent.talent.talentGroup1  |  fuiType: RushTalentGroupComponent
    await page.touchscreen.tap(381, 579);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-228-talentGroup1');

    // ── §229 [DOM] rushTalent "天赋" ──────────────────────
    // 点后关闭弹窗: rushTalent
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, mapAttr, playerAttr, rule, txt_talentLevel, txt_talentPointsNum, talent, listTab
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → rushTalent
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.rushTalent  |  fuiType: GComponent
    await page.touchscreen.tap(585, 111);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-229-rushTalent');

    // ── §230 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(583, 308);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-230-loaderTrail');

    // ── §231 [DOM] loaderTrail ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg.listTrail → [无名节点] → loaderTrail
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg.listTrail.loaderTrail  |  fuiType: GLoader
    await page.touchscreen.tap(578, 355);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-231-loaderTrail');

    // ── §232 [DOM] 坐标(313,504) "踩中陷阱了！" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: mountSpine, heroSpine, rewardFloat, txt_trap, txt_back
    // 父节点路径: launchScene.viewLayer.rushMain.loaderBg  |  当前节点 indexInParent=5
    // 可见兄弟: [0]loaderBg3, [1]listTrail, [2]startSpawnPos, [3]pathCon, [4]PointCon, [5]?("踩中陷阱了！")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.loaderBg → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.loaderBg  |  fuiType: PathCharacter
    await page.touchscreen.tap(313, 504);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-232-');

    // ── §233 [DOM] loader_iconFrame ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.roleChoose → [无名节点] → loader_iconFrame
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.roleChoose.loader_iconFrame  |  fuiType: GLoader
    await page.touchscreen.tap(188, 24);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-233-loader_iconFrame');

    // ── §234 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(262, 592);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-234-advertising');

    // ── §235 [DOM] 坐标(295,637) ──────────────────────
    // 点后关闭弹窗: energyMainPopup, getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=1
    // 可见兄弟: [0]energyMainPopup("购买体力"), [1]?, [2]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(295, 637);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-235-');

    // ── §236 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(243, 575);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-236-advertising');

    // ── §237 [DOM] 坐标(267,618) ──────────────────────
    // 点后关闭弹窗: energyMainPopup, getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=1
    // 可见兄弟: [0]energyMainPopup("购买体力"), [1]?, [2]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(267, 618);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-237-');

    // ── §238 [DOM] 坐标(309,641) ──────────────────────
    // 点后关闭弹窗: energyMainPopup, getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=1
    // 可见兄弟: [0]energyMainPopup("购买体力"), [1]?, [2]getRewardPopup
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(309, 641);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-238-');

    // ── §239 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(252, 575);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-239-advertising');

    // ── §240 [DOM] listRelic "5" ──────────────────────
    // 点后关闭弹窗: energyMainPopup, getRewardPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: (unnamed)
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.getRewardPopup → [无名节点] → listRelic
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.getRewardPopup.listRelic  |  fuiType: GList
    await page.touchscreen.tap(271, 607);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-240-listRelic');

    // ── §241 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(221, 567);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-241-advertising');

    // ── §242 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(250, 586);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-242-advertising');

    // ── §243 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(251, 588);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-243-advertising');

    // ── §244 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(251, 588);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-244-advertising');

    // ── §245 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(251, 588);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-245-advertising');

    // ── §246 [DOM] advertising "领取" ──────────────────────
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(251, 588);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-246-advertising');

    // ── §247 [DOM] advertising "领取" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, title, showStr
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.energyMainPopup → [无名节点] → advertising
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup.advertising  |  fuiType: AdvertiseMallADBtn
    await page.touchscreen.tap(251, 588);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-247-advertising');

    // ── §248 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(479, 582);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-248-energyMainPopup');

    // ── §249 [DOM] quickBuyDiamondPopup ──────────────────────
    // 点后关闭弹窗: quickBuyDiamondPopup
    // 子节点: n1, n16, n15, n17, n13, n0, btnClose, goods...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → quickBuyDiamondPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.quickBuyDiamondPopup  |  fuiType: GComponent
    await page.touchscreen.tap(580, 160);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-249-quickBuyDiamondPopup');

    // ── §250 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(520, 705);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-250-energyMainPopup');

    // ── §251 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(523, 692);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-251-energyMainPopup');

    // ── §252 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后出现视图: supplyView
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(506, 789);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.supplyView')?.visible);
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-252-energyMainPopup');

    // ── §253 [DOM] 坐标(148,799) "X100" ──────────────────────
    // 点后关闭视图: mainView, rushMain, supplyView
    // 子节点: bg, bg2, icon, txt_num, txt_name, txt_time, txt_countdown
    // 父节点路径: launchScene.viewLayer.supplyView.list  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?("X100")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView.list → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.viewLayer.supplyView.list  |  fuiType: SupplyCell
    await page.touchscreen.tap(148, 799);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-253-');

    // ── §254 [DOM] 坐标(147,788) "X100" ──────────────────────
    // 点后关闭视图: mainView, rushMain, supplyView
    // 子节点: bg, bg2, icon, txt_num, txt_name, txt_time, txt_countdown
    // 父节点路径: launchScene.viewLayer.supplyView.list  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?("X100")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView.list → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠
    // FUI 路径参考: launchScene.viewLayer.supplyView.list  |  fuiType: SupplyCell
    await page.touchscreen.tap(147, 788);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-254-');

    // ── §255 [DOM] icon ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView.list → [无名节点] → icon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.supplyView.list.icon  |  fuiType: GLoader
    await page.touchscreen.tap(171, 795);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-255-icon');

    // ── §256 [DOM] icon ──────────────────────
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView.list → [无名节点] → icon
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.supplyView.list.icon  |  fuiType: GLoader
    await page.touchscreen.tap(181, 809);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-256-icon');

    // ── §257 [DOM] backFrame ──────────────────────
    // 点后关闭视图: mainView, rushMain, supplyView
    // 子节点: bg, btn_back
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView → [无名节点] → backFrame
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.supplyView.backFrame  |  fuiType: GComponent
    await page.touchscreen.tap(347, 917);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-257-backFrame');

    // ── §258 [DOM] btn_back ──────────────────────
    // 点后关闭视图: mainView, rushMain, supplyView
    // 子节点: bg
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView.backFrame → [无名节点] → btn_back
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.supplyView.backFrame.btn_back  |  fuiType: GButton
    await page.touchscreen.tap(143, 944);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-258-btn_back');

    // ── §259 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(511, 790);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-259-energyMainPopup');

    // ── §260 [DOM] btn_back ──────────────────────
    // 点后关闭视图: mainView, rushMain, supplyView
    // 子节点: bg
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.supplyView.backFrame → [无名节点] → btn_back
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.supplyView.backFrame.btn_back  |  fuiType: GButton
    await page.touchscreen.tap(142, 939);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-260-btn_back');

    // ── §261 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(506, 696);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-261-energyMainPopup');

    // ── §262 [DOM] 坐标(593,84) ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: graph
    // 父节点路径: launchScene.popupLayer  |  当前节点 indexInParent=0
    // 可见兄弟: [0]?, [1]energyMainPopup("购买体力")
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → ?
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer  |  fuiType: GComponent
    await page.touchscreen.tap(593, 84);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-262-');

    // ── §263 [DOM] 坐标(128,45) ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n0, n1, n2, n3
    // 父节点路径: DebugRoot  |  当前节点 indexInParent=1
    // 可见兄弟: [1]?
    // [GM操作] ? — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-263-');

    // ── §264 [DOM] 坐标(208,421) "功能" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n3, title, markBtn, n14, n15, n16
    // 父节点路径: DebugRoot.debugBox.viewList.list  |  当前节点 indexInParent=1
    // 可见兄弟: [0]?("c临时入口"), [1]?("功能"), [2]?("工具"), [3]?("调试")
    // [GM操作] 功能 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-264-');

    // ── §265 [DOM] 坐标(328,725) "商店" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n3, title, markBtn, n14, n15, n16
    // 父节点路径: DebugRoot.debugBox.viewList.list  |  当前节点 indexInParent=3
    // 可见兄弟: [0]?("Buff"), [1]?("主线"), [2]?("公会"), [3]?("商店"), [4]?("图鉴"), [5]?("基础")
    // [GM操作] 商店 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-265-');

    // ── §266 [DOM] 坐标(254,401) "爬塔" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n3, title, markBtn, n14, n15, n16
    // 父节点路径: DebugRoot.debugBox.viewList.list  |  当前节点 indexInParent=18
    // 可见兄弟: [0]?("Buff"), [1]?("主线"), [2]?("公会"), [3]?("商店"), [4]?("图鉴"), [5]?("基础")
    // [GM操作] 爬塔 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-266-');

    // ── §267 [DOM] 坐标(270,604) "境界" ──────────────────────
    // 子节点: n3, title, markBtn, n14, n15, n16
    // 父节点路径: DebugRoot.debugBox.viewList.list  |  当前节点 indexInParent=6
    // 可见兄弟: [0]?("Buff"), [1]?("主线"), [2]?("公会"), [3]?("商店"), [4]?("图鉴"), [5]?("基础")
    // [GM操作] 境界 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-267-');

    // ── §268 [DOM] 坐标(217,534) "基础" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n3, title, markBtn, n14, n15, n16
    // 父节点路径: DebugRoot.debugBox.viewList.list  |  当前节点 indexInParent=5
    // 可见兄弟: [0]?("Buff"), [1]?("主线"), [2]?("公会"), [3]?("商店"), [4]?("图鉴"), [5]?("基础")
    // [GM操作] 基础 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-268-');

    // ── §269 [DOM] 坐标(576,272) "开发者充值" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n3, title, markBtn, n14, n15, n16
    // 父节点路径: DebugRoot.debugBox.viewList.list  |  当前节点 indexInParent=3
    // 可见兄弟: [0]?("一键添加套装"), [1]?("一键添加装备"), [2]?("代金券"), [3]?("开发者充值"), [4]?("按类型加指定道具"), [5]?("按类型加道具")
    // [GM操作] 开发者充值 — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-269-');

    // ── §270 [DOM] btnBack ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n0, n1, n2, n3
    // [GM操作] btnBack — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-270-btnBack');

    // ── §271 [DOM] txtUrl "[url=__ROOT__]根[url]/[url=功能]功能[url]" ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // [GM操作] [url=__ROOT__]根[url]/[url=功能]功能[url] — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-271-txtUrl');

    // ── §272 [DOM] 坐标(118,43) ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // 子节点: n0, n1, n2, n3
    // 父节点路径: DebugRoot  |  当前节点 indexInParent=1
    // 可见兄弟: [0]debugBox("2026-7-27 15:58:14"), [1]?
    // [GM操作] ? — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-272-');

    // ── §273 [DOM] loader_iconFrame ──────────────────────
    // 点后关闭视图: mainView, rushMain
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.viewLayer.rushMain.roleChoose → [无名节点] → loader_iconFrame
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.viewLayer.rushMain.roleChoose.loader_iconFrame  |  fuiType: GLoader
    await page.touchscreen.tap(192, 29);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-273-loader_iconFrame');

    // ── §274 [DOM] energyMainPopup "购买体力" ──────────────────────
    // 点后关闭弹窗: energyMainPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: popupFrame, freeAdvertisingDetails, diamondDetails, diamond, advertising, n23, n12, n15...
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer → [无名节点] → energyMainPopup
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.energyMainPopup  |  fuiType: GComponent
    await page.touchscreen.tap(457, 571);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-274-energyMainPopup');

    // ── §275 [DOM] btnPay "¥6" ──────────────────────
    // 点后关闭弹窗: energyMainPopup, quickBuyDiamondPopup
    // 点后关闭视图: mainView, rushMain
    // 子节点: bg, bg1, n9, title, num, icon, n8
    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整
    //   实际层级: launchScene.popupLayer.quickBuyDiamondPopup → [无名节点] → btnPay
    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。
    // FUI 路径参考: launchScene.popupLayer.quickBuyDiamondPopup.btnPay  |  fuiType: CommonChargeBtn
    await page.touchscreen.tap(470, 646);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'step-275-btnPay');

    // ── 最终断言：回到主界面 ───────────────────────────
    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(()=>false);
    expect(atMain, '未回到主界面').toBe(true);

    page.removeAllListeners('pageerror');
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('游历 通过');
  });
};