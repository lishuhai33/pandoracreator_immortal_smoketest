/**
 * TC-08: 玩法预告 — 打开弹窗、领取所有可领奖励、验证 model 状态
 */
const { isVisible, closePopup, closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-08: 玩法预告 — 打开弹窗并领取所有可领奖励', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // 等 FunctionTrailerFacade 数据就绪
    await page.waitForFunction(() => {
      const facade = _G?.gameInstance?.getInjector?.()?.getInstance?.('FunctionTrailerFacade');
      if (!facade) return false;
      try { facade.getSortedFunctionList(); return true; } catch { return false; }
    }, { timeout: 30_000 });

    // §1 打开弹窗
    console.log('§1 打开玩法预告弹窗...');
    await page.evaluate(() => {
      _G?.gameInstance?.getInjector?.()?.getInstance('DevLogin')
        ?.dispatch(new gameExport.PopupEvent('functionTrailer'));
    });
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.functionTrailer');
      return !!(p && p.visible);
    }, { timeout: 30_000 });
    await takeScreenshot(page, 'TC-08-open');
    expect(await isVisible(page, `${PL}.functionTrailer`), '玩法预告弹窗未打开').toBe(true);
    console.log('§1 通过');

    // §2 读取条目
    console.log('§2 获取可领取条目...');
    const listInfo = await page.evaluate(() => {
      const facade = _G?.gameInstance?.getInjector?.()?.getInstance?.('FunctionTrailerFacade');
      if (!facade) return { error: 'FunctionTrailerFacade not found' };
      const all = facade.getSortedFunctionList();
      return {
        total: all.length,
        claimable: all.filter(i => i.canGet).map(i => i.tag),
        alreadyGot: all.filter(i => i.isGot).map(i => i.tag),
        locked: all.filter(i => !i.canGet && !i.isGot).map(i => i.tag),
      };
    });
    if (listInfo.error) {
      console.warn('获取列表失败:', listInfo.error);
    } else {
      console.log(`总数: ${listInfo.total}  可领: ${listInfo.claimable.length}  已领: ${listInfo.alreadyGot.length}  未解锁: ${listInfo.locked.length}`);
      console.log('可领 tags:', listInfo.claimable);
    }

    // §3 逐一领取，主弹窗全程保持打开
    if (!listInfo.error && listInfo.claimable.length > 0) {
      console.log('§3 开始领取...');
      for (const tag of listInfo.claimable) {
        console.log(`  领取: ${tag}`);
        await page.evaluate((t) => {
          _G?.gameInstance?.getInjector?.()?.getInstance('FunctionTrailerFacade')?.requestGetReward(t);
        }, tag);
        await page.waitForTimeout(2000);
        await closeAllPopups(page, 'functionTrailer'); // 关掉奖励弹窗，保留主弹窗
      }
      await takeScreenshot(page, 'TC-08-claimed');
      console.log('§3 通过');

      // §4 验证 model
      console.log('§4 验证领取状态...');
      const verify = await page.evaluate((tags) => {
        const model = _G?.gameInstance?.getInjector?.()?.getInstance?.('FunctionTrailerModel');
        if (!model) return { error: 'FunctionTrailerModel not found' };
        return tags.map(tag => ({ tag, isGot: !!model.isFunctionTrailerGotReward(tag) }));
      }, listInfo.claimable);

      if (!verify.error) {
        for (const item of verify) {
          expect(item.isGot, `奖励 ${item.tag} 领取后 model 未标记已领`).toBe(true);
        }
        console.log('§4 通过:', verify);
      } else {
        console.warn('验证失败:', verify.error);
      }
    } else {
      console.log('§3 跳过（无可领奖励）');
      await takeScreenshot(page, 'TC-08-claimed');
    }

    // §5 关闭主弹窗
    console.log('§5 关闭玩法预告弹窗...');
    await closePopup(page, `${PL}.functionTrailer`);
    await page.waitForTimeout(800);
    expect(await isVisible(page, `${PL}.functionTrailer`), '玩法预告弹窗未关闭').toBe(false);
    console.log('§5 通过');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-08 通过');
  });

};
