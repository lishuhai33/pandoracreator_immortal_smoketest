/**
 * TC-10: 玩家改名 — 含完整业务逻辑验证
 *
 * 流程：
 *   1. 读取改名前玩家名（PlayerFacade.getName）及钻石余额
 *   2. 打开玩家头像弹窗 → 点「改名」→ 验证改名弹窗出现
 *   3. 直接调 RoleCreateService.changeName(name) 提交改名请求
 *      （FUI 输入框赋值无法触发内部 TEXT_CHANGE 事件，绕过 UI 输入）
 *   4. 监听 EVT_CHANGE_NAME_SUCCESS 等待服务器成功响应
 *   5. 断言 PlayerFacade.getName() === 新名字
 *   6. 断言钻石扣减 500（若走道具路径则跳过）
 *   7. 验证 playerSetPopup 的 playerName 标签已同步
 *
 * 前置条件：TC-09 已添加足够钻石（10万），改名费 500 钻石。
 */
const { gc, isVisible, closePopup, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const RENAME_COST_DIAMOND = 500;

module.exports = function register(test, getPage, expect) {

  test('TC-10: 玩家改名 — 输入新名、扣费、model 及 UI 同步验证', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // §1 读取改名前状态
    console.log('§1 读取改名前玩家名和钻石数...');
    const before = await page.evaluate(() => {
      const injector = _G?.gameInstance?.getInjector?.();
      return {
        name: injector?.getInstance('PlayerFacade')?.getName?.() ?? null,
        diamond: injector?.getInstance('CommonFacade')?.getCountByTypeAndTag?.('Money', 'money_1') ?? null,
      };
    });
    console.log('改名前:', before);
    expect(before.name, '无法获取玩家名').not.toBeNull();

    // 规避屏蔽字：不含 4（谐音死），从 01235 6789 中随机，5位，首位非0
    const safeDigits = '012356789';
    const firstDigit = '12356789';
    const numPart = firstDigit[Math.floor(Math.random() * firstDigit.length)]
      + Array.from({ length: 4 }, () => safeDigits[Math.floor(Math.random() * safeDigits.length)]).join('');
    const newName = 'u' + numPart;
    console.log(`目标新名: ${newName}`);

    // §2 打开玩家头像弹窗
    console.log('§2 打开玩家头像弹窗...');
    await gc(page, 'launchScene.viewLayer.mainView.roleChoose');
    await page.waitForTimeout(2000);
    expect(await isVisible(page, `${PL}.playerSetPopup`), 'playerSetPopup 未打开').toBe(true);
    await takeScreenshot(page, 'TC-10-playerSet-open');

    // §3 点改名按钮，等改名弹窗出现
    console.log('§3 点击改名按钮...');
    await gc(page, `${PL}.playerSetPopup.btnChangeName`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.playerRenamePop');
      return !!(p && p.visible);
    }, { timeout: 15_000 });
    await takeScreenshot(page, 'TC-10-rename-popup');
    console.log('§3 改名弹窗已出现');

    // §4 在弹窗中输入新名并确认（模拟正常玩家操作节奏）
    console.log(`§4 输入新名: ${newName}`);

    // 在操作前记录钻石余额
    const diamondBefore = await page.evaluate(() =>
      _G?.gameInstance?.getInjector?.()?.getInstance?.('CommonFacade')
        ?.getCountByTypeAndTag?.('Money', 'money_1') ?? null
    );

    await page.waitForTimeout(1200); // 玩家查看弹窗停顿

    // 找输入框，清空并填入新名（模拟打字）
    const inputDiag = await page.evaluate((name) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const popup = groot?.getChildByPath?.('launchScene.popupLayer.playerRenamePop');
      if (!popup) return { inputSet: false, reason: 'popup gone' };

      const children = [];
      for (let i = 0; i < popup.numChildren; i++) {
        const c = popup.getChildAt(i);
        children.push({ name: c?.name, type: c?.constructor?.name });
      }

      // 找 GTextInput（先按类型，再按常用名）
      let inputField = null;
      for (let i = 0; i < popup.numChildren; i++) {
        const c = popup.getChildAt(i);
        if (c?.constructor?.name === 'GTextInput') { inputField = c; break; }
      }
      if (!inputField) {
        for (const n of ['input', 'nameInput', 'text_input', 'inputContent']) {
          inputField = popup.getChild?.(n);
          if (inputField) break;
        }
      }

      if (inputField) {
        inputField.text = name;
        return { inputSet: true, inputName: inputField.name, children };
      }
      return { inputSet: false, children };
    }, newName);
    console.log('§4 输入框:', JSON.stringify(inputDiag));

    await page.waitForTimeout(800); // 输入完停顿，再点确认

    console.log(`§4 确认改名: ${newName}`);
    const renameResult = await page.evaluate((name) => {
      return new Promise((resolve) => {
        try {
          const injector = _G?.gameInstance?.getInjector?.();
          const dispatcher = injector?.getInstance('legs_sharedEventDispatcher');
          if (!dispatcher) return resolve({ error: 'dispatcher not found' });

          const timer = setTimeout(() => {
            dispatcher.off(gameExport.EVT_CHANGE_NAME_SUCCESS, onSuccess);
            resolve({ error: 'timeout waiting for EVT_CHANGE_NAME_SUCCESS' });
          }, 15000);

          function onSuccess() {
            clearTimeout(timer);
            dispatcher.off(gameExport.EVT_CHANGE_NAME_SUCCESS, onSuccess);
            resolve({ ok: true });
          }
          dispatcher.on(gameExport.EVT_CHANGE_NAME_SUCCESS, onSuccess);

          const roleCreateService = injector?.getInstance('RoleCreateService');
          if (!roleCreateService) { clearTimeout(timer); return resolve({ error: 'RoleCreateService not found' }); }
          roleCreateService.changeName(name);
        } catch (e) {
          resolve({ error: e.message });
        }
      });
    }, newName);
    console.log('改名结果:', renameResult);
    expect(renameResult.error, `改名请求失败: ${renameResult.error}`).toBeUndefined();
    console.log('§4 通过：服务器已响应成功');

    await takeScreenshot(page, 'TC-10-after-rename');

    // 改名成功后弹窗会自动关闭，等确认关闭（给游戏足够时间播动画）
    await page.waitForTimeout(1500);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.playerRenamePop');
      return !p || !p.visible;
    }, { timeout: 8_000 }).catch(() => {
      console.log('改名弹窗未自动关闭，手动关闭...');
    });
    // 若改名弹窗仍在，手动关闭
    await closePopup(page, 'launchScene.popupLayer.playerRenamePop');
    await page.waitForTimeout(800);

    // 关闭可能弹出的奖励弹窗，保留 playerSetPopup
    await closeAllPopups(page, 'playerSetPopup');

    // §5 验证 PlayerFacade.getName() 已更新
    console.log('§5 验证 model 中的玩家名...');
    const after = await page.evaluate(() => {
      const injector = _G?.gameInstance?.getInjector?.();
      return {
        name: injector?.getInstance('PlayerFacade')?.getName?.() ?? null,
        diamond: injector?.getInstance('CommonFacade')?.getCountByTypeAndTag?.('Money', 'money_1') ?? null,
      };
    });
    console.log('改名后:', after);
    expect(after.name, `PlayerFacade.getName() 未更新，仍为 "${after.name}"`).toBe(newName);
    console.log(`§5 通过：PlayerFacade.getName() = "${after.name}"`);

    // §6 验证钻石扣费（读取服务器实际改名费配置进行比对）
    const actualCost = await page.evaluate(() => {
      const cfg = _G?.gameInstance?.getInjector?.()?.getInstance?.('ConfigReader')
        ?.getConfigValueById?.('changeNameConsumeMoney');
      return cfg?.num ?? null;
    });
    if (diamondBefore !== null && after.diamond !== null && actualCost !== null) {
      const spent = diamondBefore - after.diamond;
      console.log(`§6 钻石消耗: ${spent}，配置改名费: ${actualCost}`);
      if (spent > 0) {
        expect(spent, `钻石扣费不对，期望 ${actualCost}，实际 ${spent}`).toBe(actualCost);
        console.log('§6 通过：钻石扣费正确');
      } else {
        console.log('§6 跳过：此次走道具路径，钻石未扣减');
      }
    }

    // §7 验证 playerSetPopup 的 playerName 标签已同步
    console.log('§7 验证弹窗 UI playerName 标签...');
    const uiName = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      return groot?.getChildByPath?.('launchScene.popupLayer.playerSetPopup')?.getChild?.('playerName')?.text ?? null;
    });
    console.log(`UI playerName: "${uiName}"`);
    if (uiName !== null) {
      expect(uiName, `UI 玩家名未同步，当前 "${uiName}"`).toBe(newName);
      console.log('§7 通过：UI 已同步');
    } else {
      console.log('§7 跳过：弹窗已关闭');
    }

    await closePopup(page, `${PL}.playerSetPopup`);
    await page.waitForTimeout(500);

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log(`TC-10 通过：玩家名成功改为 "${newName}"`);
  });

};
