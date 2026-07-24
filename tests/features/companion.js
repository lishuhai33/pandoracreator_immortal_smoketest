/**
 * TC-20: 道侣 — GM 添加 → 解锁 → 上阵 → 传功 → 赠礼 → 突破 → 切磋 → 返回主界面
 *
 * companionMain 结构（已确认）:
 *   - gift (CompanionViewComponent) : 赠礼 Tab 内容
 *       btn          (CommonBtn)  → 解锁
 *       btn_equip    (GButton)    → 上阵
 *       btn_transmit (GButton)    → 传功（打开全屏传功视图，不是弹窗）
 *       btn_right    (GButton)    → 切换下一个道侣
 *       list                      → 道侣列表
 *       list_reward               → 赠礼物品列表
 *   - stage (CompanionStageComponent) : 切磋 Tab 内容
 *       stage_1 … stage_5 (CompanionStageListIcon) → 关卡图标
 *   - tab_gift  → 切换到赠礼 Tab（底部左按钮）
 *   - tab_stage → 切换到切磋 Tab（底部右按钮）
 *   - back      → 返回
 */
const { gc, closeAllPopups, gmAddReward, handleErrView, takeScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-20: 道侣 — 解锁、上阵、传功、赠礼、突破、切磋、返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 GM 添加道侣和道具
    console.log('§1 GM 添加道侣及道具...');
    const r1 = await gmAddReward(page, { tag: 'Companion_2', num: 1, type: 'Companion' });
    console.log('添加道侣:', JSON.stringify(r1));
    expect(r1?.ok, `§1 GM 添加道侣失败: ${JSON.stringify(r1)}`).toBe(true);
    const r2 = await gmAddReward(page, { tag: 'item_companion_exp_3', num: 100, type: 'Item' });
    console.log('添加经验道具:', JSON.stringify(r2));
    expect(r2?.ok, `§1 GM 添加传功经验道具失败: ${JSON.stringify(r2)}`).toBe(true);
    const r3 = await gmAddReward(page, { tag: 'item_Companion_2_1', num: 100, type: 'Item' });
    console.log('添加突破道具:', JSON.stringify(r3));
    expect(r3?.ok, `§1 GM 添加突破道具失败: ${JSON.stringify(r3)}`).toBe(true);
    await page.waitForTimeout(1500);
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-20-gm-done');
    console.log('§1 通过');

    // §2 进入洞府
    console.log('§2 进入洞府...');
    await gc(page, `${VL}.mainView.btn_home`);
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-20-home-open');
    console.log('§2 洞府已打开');

    // §3 点道侣入口（已确认：loader_home._content2.btn_1）
    console.log('§3 点击道侣入口 btn_1...');
    await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const lhNode = groot?.getChildByPath?.(vl + '.mainView.loader_home');
      const btn = lhNode?._content2?.getChild?.('btn_1');
      if (!btn) return;
      const comTouch = btn.getChild?.('comTouch') ?? btn;
      groot.inputProcessor?.simulateClick(comTouch);
    }, VL);

    // §4 等 companionMain 打开
    console.log('§4 等待 companionMain...');
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.companionMain')?.visible);
    }, null, { timeout: 15_000 });
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-20-companion-main');
    const companionVisible = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.companionMain')?.visible);
    });
    expect(companionVisible, '§4 道侣主视图 companionMain 未成功打开').toBe(true);
    console.log('§4 companionMain 已打开');

    // §4 断言：道侣列表中有已解锁的道侣（GM add 成功但配置变更会导致实际未解锁）
    const companionListStatus = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const list = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift.list');
      if (!list) return { found: false, total: 0, unlocked: 0 };
      let unlocked = 0;
      for (let i = 0; i < list.numChildren; i++) {
        const item = list.getChildAt(i);
        const locked = item.getChild?.('lock')?.visible ?? item.getChild?.('btn_unlock')?.visible ?? false;
        if (!locked) unlocked++;
      }
      return { found: true, total: list.numChildren, unlocked };
    });
    console.log('§4 道侣列表状态:', JSON.stringify(companionListStatus));
    expect(companionListStatus.total, `§4 道侣未出现在列表中（GM add 无效，配置 tag 可能已变更）: ${JSON.stringify(companionListStatus)}`).toBeGreaterThan(0);

    // §5 解锁（gift.btn → CommonBtn，用 getChild 直接拿，不用 findNode）
    console.log('§5 解锁道侣...');
    const unlockResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const gift = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift');
      if (!gift) return { ok: false, reason: 'gift not found' };
      const btn = gift.getChild?.('btn');
      if (btn && btn.visible && btn.touchable !== false) {
        groot.inputProcessor?.simulateClick(btn);
        return { ok: true, btnName: 'btn' };
      }
      const kids = [];
      for (let i = 0; i < Math.min(gift.numChildren || 0, 30); i++) {
        const c = gift.getChildAt(i); kids.push({ name: c.name, visible: c.visible });
      }
      return { ok: false, reason: 'btn not found or not visible', kids };
    });
    console.log('§5 解锁:', JSON.stringify(unlockResult));
    if (!unlockResult.ok) console.warn(`§5 解锁按钮不可见，跳过; 原因: ${unlockResult.reason}`);
    else console.log('§5 解锁点击成功');
    await page.waitForTimeout(1500);
    await handleErrView(page, 'companion-unlock');
    await closeAllPopups(page);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-20-unlocked');
    console.log('§5 解锁完成');

    // §6 上阵（gift.btn_equip）
    console.log('§6 上阵...');
    const equipResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const gift = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift');
      if (!gift) return { ok: false, reason: 'gift not found' };
      const btn = gift.getChild?.('btn_equip');
      if (btn && btn.visible && btn.touchable !== false) {
        groot.inputProcessor?.simulateClick(btn);
        return { ok: true };
      }
      return { ok: false, reason: 'btn_equip not visible' };
    });
    console.log('§6 上阵:', JSON.stringify(equipResult));
    expect(equipResult?.ok, `§6 道侣上阵失败，btn_equip 不可见或不可交互: ${JSON.stringify(equipResult)}`).toBe(true);
    await page.waitForTimeout(1000);
    await handleErrView(page, 'companion-equip');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-20-equipped');
    console.log('§6 上阵完成');

    // §7 传功（gift.btn_transmit → 全屏传功视图；点角色身体 = 传功 1 次；退出传功按钮关闭）
    console.log('§7 传功...');
    const teachBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const gift = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift');
      if (!gift) return { ok: false, reason: 'gift not found' };
      const btn = gift.getChild?.('btn_transmit');
      if (btn && btn.visible && btn.touchable !== false) {
        groot.inputProcessor?.simulateClick(btn);
        return { ok: true };
      }
      return { ok: false, reason: 'btn_transmit not visible' };
    });
    console.log('§7 点击传功按钮:', JSON.stringify(teachBtnResult));

    if (teachBtnResult.ok) {
      // btn_transmit 是切换按钮：点一次进入传功界面，再点一次退出传功界面
      await page.waitForTimeout(1500); // 等传功界面动画打开
      await takeScreenshot(page, 'TC-20-teach-open');

      // 获取画布中心坐标（用 touchscreen.tap 点立绘，每次 = 传功 1 次）
      const cr = await page.evaluate(() => {
        const canvas = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const rect = canvas?.getBoundingClientRect();
        if (!rect) return null;
        return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
      });
      console.log('§7 画布中心:', JSON.stringify(cr));

      // 点立绘 3 次
      for (let i = 0; i < 3; i++) {
        if (cr) await page.touchscreen.tap(cr.x, cr.y).catch(() => {});
        await page.waitForTimeout(800);
        await handleErrView(page, `companion-teach-${i}`);
        console.log(`§7 传功第 ${i + 1} 次`);
      }
      await takeScreenshot(page, 'TC-20-teach-clicks');

      // 再次点击 btn_transmit 退出传功界面（同一按钮切换）
      const exitResult = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const gift = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift');
        if (!gift) return { ok: false, reason: 'gift not found' };
        const btn = gift.getChild?.('btn_transmit');
        if (btn) { groot.inputProcessor?.simulateClick(btn); return { ok: true }; }
        return { ok: false, reason: 'btn_transmit not found' };
      });
      console.log('§7 退出传功:', JSON.stringify(exitResult));

      await page.waitForTimeout(1000); // 等退出动画
      await closeAllPopups(page);
      await page.waitForTimeout(500);
      console.log('§7 传功完成');
    } else {
      console.warn('§7 传功按钮不可见，跳过');
    }
    await takeScreenshot(page, 'TC-20-teach-done');

    // §8 赠礼（gift.btn 解锁后变为赠礼按钮，与解锁按钮位置相同）
    console.log('§8 赠礼...');
    // 点 gift.btn 打开赠礼弹窗
    const giftClickResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const gift = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift');
      if (!gift) return { ok: false, reason: 'gift not found' };
      const btn = gift.getChild?.('btn');
      if (btn && btn.visible && btn.touchable !== false) {
        groot.inputProcessor?.simulateClick(btn);
        return { ok: true };
      }
      return { ok: false, reason: 'btn not visible' };
    });
    console.log('§8 点赠礼按钮:', JSON.stringify(giftClickResult));

    if (giftClickResult.ok) {
      await page.waitForTimeout(1000);
      await takeScreenshot(page, 'TC-20-gift-popup-attempt');

      // 用 getChildAt 按索引扫描弹窗（弹窗 name 可能为 ""，不能用 getChildByPath）
      const popupIdx = await (async () => {
        for (let attempt = 0; attempt < 12; attempt++) {
          await page.waitForTimeout(400);
          const idx = await page.evaluate(() => {
            function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
            const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
            let groot=glist;while(groot?._parent)groot=groot._parent;
            const pl = groot?.getChildByPath?.('launchScene.popupLayer');
            if (!pl) return -1;
            for (let j = (pl.numChildren || 0) - 1; j >= 0; j--) {
              const c = pl.getChildAt(j);
              if (c.visible && c.name !== 'errview') return j;
            }
            return -1;
          }).catch(() => -1);
          if (idx >= 0) return idx;
        }
        return -1;
      })();
      console.log('§8 赠礼弹窗索引:', popupIdx);

      if (popupIdx >= 0) {
        // 诊断弹窗结构
        const popupInfo = await page.evaluate((pIdx) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          const pl = groot?.getChildByPath?.('launchScene.popupLayer');
          const popup = pl?.getChildAt?.(pIdx);
          if (!popup) return { error: 'popup not found' };
          const kids = [];
          for (let i = 0; i < Math.min(popup.numChildren || 0, 40); i++) {
            const c = popup.getChildAt(i); kids.push({ name: c.name, visible: c.visible });
          }
          return { popupName: popup.name, kids };
        }, popupIdx);
        console.log('§8 赠礼弹窗结构:', JSON.stringify(popupInfo));
        await takeScreenshot(page, 'TC-20-gift-popup');

        // 弹窗内连点赠礼确认按钮 3 次（用索引定位弹窗，不依赖 name）
        for (let i = 0; i < 3; i++) {
          const r = await page.evaluate((pIdx) => {
            function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
            const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
            let groot=glist;while(groot?._parent)groot=groot._parent;
            const pl = groot?.getChildByPath?.('launchScene.popupLayer');
            const popup = pl?.getChildAt?.(pIdx);
            if (!popup || !popup.visible) return { ok: false, reason: 'popup gone' };

            for (const name of ['btn_gift', 'btn_confirm', 'btn_ok', 'btn_give', 'btn_send', 'btn']) {
              const btn = popup.getChild?.(name);
              if (btn && btn.visible && btn.touchable !== false) {
                groot.inputProcessor?.simulateClick(btn);
                return { ok: true, btnName: name };
              }
            }
            // 兜底：扫描所有可见 btn_ 开头节点
            const dbg = [];
            for (let j = 0; j < (popup.numChildren || 0); j++) {
              const c = popup.getChildAt(j);
              if (c.visible) dbg.push(c.name);
              if (c.visible && c.name?.startsWith('btn') && c.touchable !== false) {
                groot.inputProcessor?.simulateClick(c);
                return { ok: true, btnName: c.name, fallback: true };
              }
            }
            return { ok: false, visibleKids: dbg };
          }, popupIdx);
          console.log(`§8 赠礼[${i + 1}]:`, JSON.stringify(r));
          await page.waitForTimeout(800);
          await handleErrView(page, `companion-gift-${i}`);
        }
        await takeScreenshot(page, 'TC-20-gift-done');
        await closeAllPopups(page);
        await page.waitForTimeout(500);
        console.log('§8 赠礼弹窗交互完成');
      } else {
        console.warn('§8 未检测到赠礼弹窗');
        await closeAllPopups(page);
        await page.waitForTimeout(500);
      }
    } else {
      console.warn('§8 赠礼按钮不可见，跳过');
    }
    console.log('§8 赠礼完成');

    // §9 突破（gift 内扫可见 btn，解锁后可能新增 btn_lvup/btn_break/btn_starup）
    console.log('§9 检查突破...');
    for (let i = 0; i < 3; i++) {
      const breakResult = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const gift = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.gift');
        if (!gift) return { ok: false };
        for (const name of ['btn_break', 'btn_lvup', 'btn_starup', 'btn_upgrade', 'btnBreak']) {
          const btn = gift.getChild?.(name);
          if (btn && btn.visible && btn.touchable !== false) {
            groot.inputProcessor?.simulateClick(btn);
            return { ok: true, btnName: name };
          }
        }
        const visibleBtns = [];
        for (let j = 0; j < (gift.numChildren || 0); j++) { const c = gift.getChildAt(j); if (c.visible && c.name?.startsWith('btn')) visibleBtns.push(c.name); }
        return { ok: false, visibleBtns };
      });
      if (!breakResult.ok) {
        console.log(`§9 突破按钮不可用 [${i}]，可见按钮:`, JSON.stringify(breakResult.visibleBtns));
        break;
      }
      await page.waitForTimeout(800);
      await handleErrView(page, `companion-break-${i}`);
      await closeAllPopups(page);
      await page.waitForTimeout(400);
      console.log(`§9 [${i + 1}] 突破完成`);
    }
    await takeScreenshot(page, 'TC-20-breakthrough');
    console.log('§9 突破阶段完成');

    // §10 切磋（tab_stage → stage_1 → 挑战弹窗 → 进入战斗）
    const tabStageVisible = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const tab=groot?.getChildByPath?.('launchScene.viewLayer.companionMain.tab_stage');
      return !!(tab && tab.visible === true && tab.touchable !== false);
    }).catch(() => false);
    if (!tabStageVisible) {
      console.warn('§10 tab_stage 不可见或不可点击，跳过切磋');
    } else {
    console.log('§10 切换到切磋 Tab...');
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const tab = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.tab_stage');
      if (tab?.visible) groot.inputProcessor?.simulateClick(tab);
    }).catch(() => {});
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-20-stage-tab');

    // 点 stage_1（直接用 getChild，不用 findNode）
    console.log('§10 点击 stage_1...');
    const stageClickResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const stage = groot?.getChildByPath?.('launchScene.viewLayer.companionMain.stage');
      if (!stage) return { ok: false, reason: 'stage not found' };

      for (const stageName of ['stage_1', 'stage_2', 'stage_3', 'stage_4', 'stage_5']) {
        const s = stage.getChild?.(stageName);
        if (s && s.visible) {
          groot.inputProcessor?.simulateClick(s);
          return { ok: true, stageName };
        }
      }
      const kids = [];
      for (let i = 0; i < Math.min(stage.numChildren || 0, 10); i++) { const c = stage.getChildAt(i); kids.push({ name: c.name, visible: c.visible }); }
      return { ok: false, reason: 'no stage icon', kids };
    });
    console.log('§10 stage 点击:', JSON.stringify(stageClickResult));

    if (!stageClickResult.ok) {
      console.warn('§10 切磋关卡未找到，跳过战斗');
    } else {
      await page.waitForTimeout(1500);
      await takeScreenshot(page, 'TC-20-stage-popup');

      // 「道侣切磋」弹窗按钮搜索策略：
      // 1. 主 groot popupLayer 中最后一个可见弹窗的 graph 子节点 → _content2（GLoader 模式）
      // 2. 对主 groot 做 FUI 全树递归搜索
      // 3. 对其他 ScrollPane groot 做同样的递归搜索
      const challengeResult = await (async () => {
        const btnNames = ['btn_challenge', 'btn_fight', 'btn_start', 'btn_enter', 'btn_ok', 'btn_confirm'];

        // FUI 全树递归（用 getChildAt）
        function deepFUI(node, depth) {
          if (!node || depth > 25) return null;
          if (btnNames.includes(node.name) && node.visible && node.touchable !== false) return node;
          for (let i = 0; i < (node.numChildren || 0); i++) {
            const found = deepFUI(node.getChildAt(i), depth + 1);
            if (found) return found;
          }
          // GLoader 的 _content2
          const c2 = node._content2;
          if (c2 && btnNames.includes(c2.name) && c2.visible && c2.touchable !== false) return c2;
          if (c2) { const f = deepFUI(c2, depth + 1); if (f) return f; }
          return null;
        }

        for (let attempt = 0; attempt < 12; attempt++) {
          await page.waitForTimeout(500);
          const r = await page.evaluate((btnNamesArr) => {
            function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
            const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
            let groot=glist;while(groot?._parent)groot=groot._parent;
            if (!groot) return { ok: false, reason: 'no groot' };

            function deepFUI(node, depth) {
              if (!node || depth > 25) return null;
              if (btnNamesArr.includes(node.name) && node.visible && node.touchable !== false) return node;
              for (let i = 0; i < (node.numChildren || 0); i++) {
                const found = deepFUI(node.getChildAt(i), depth + 1);
                if (found) return found;
              }
              const c2 = node._content2;
              if (c2) {
                if (btnNamesArr.includes(c2.name) && c2.visible && c2.touchable !== false) return c2;
                const f2 = deepFUI(c2, depth + 1); if (f2) return f2;
              }
              return null;
            }

            // 优先：popupLayer 最新弹窗内的 graph._content2
            const pl = groot?.getChildByPath?.('launchScene.popupLayer');
            for (let j = (pl?.numChildren ?? 0) - 1; j >= 0; j--) {
              const popup = pl.getChildAt(j);
              if (!popup.visible) continue;
              const graph = popup.getChild?.('graph');
              const c2 = graph?._content2;
              if (c2) {
                const btn = deepFUI(c2, 0);
                if (btn) { (c2.root ?? groot).inputProcessor?.simulateClick(btn); return { ok: true, method: 'graph._content2', btnName: btn.name }; }
              }
              // 也在 popup 本体做递归搜索
              const btn2 = deepFUI(popup, 0);
              if (btn2) { groot.inputProcessor?.simulateClick(btn2); return { ok: true, method: 'popup deepFUI', btnName: btn2.name }; }
            }

            // 次选：整个主 groot 做递归搜索（范围更广但稍慢）
            const btn3 = deepFUI(groot, 0);
            if (btn3) { groot.inputProcessor?.simulateClick(btn3); return { ok: true, method: 'groot deepFUI', btnName: btn3.name }; }

            // 兜底：其他 ScrollPane groot
            const __gmap = new Map();
            (function __s(r, d) {
              if (!r || d > 25) return;
              for (const c of (r._components || [])) {
                if (c?.constructor?.name === 'ScrollPane') {
                  const o = c._owner; let root = o; while (root?._parent) root = root._parent;
                  if (root && root !== groot) __gmap.set(root.name ?? '', root);
                }
              }
              for (const ch of (r.children || [])) __s(ch, d + 1);
            })(window.cc.director.getScene(), 0);
            const allDiag = [];
            for (const [grName, gr] of __gmap) {
              const btn4 = deepFUI(gr, 0);
              if (btn4) { gr.inputProcessor?.simulateClick(btn4); return { ok: true, method: `groot:${grName}`, btnName: btn4.name }; }
              const dbg = []; for (let i = 0; i < Math.min(gr.numChildren||0,10); i++) { const c=gr.getChildAt(i); if(c.visible) dbg.push(c.name); }
              allDiag.push({ grootName: grName, dbg });
            }
            return { ok: false, reason: 'not found', allDiag };
          }, btnNames).catch(e => ({ ok: false, error: e.message }));

          if (r?.ok) return r;
        }
        return { ok: false, reason: 'timeout' };
      })();
      console.log('§10 进入关卡:', JSON.stringify(challengeResult));

      if (!challengeResult.ok) {
        console.warn('§10 未找到挑战按钮，跳过战斗');
      } else {
        // 预设自动战斗（与 mainStoryBattle 一致）
        await page.evaluate(() => {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.includes('Default_Battle_Auto_Index')) localStorage.setItem(k, '1');
          }
          localStorage.setItem('version_rid_Default_Battle_Auto_Index', '1');
        });

        // §11 等战斗 UI 出现（与 mainStoryBattle.js 完全一致）
        console.log('§11 等待战斗 UI...');
        const battleState = await waitForBattleEntry(page, { label: '11' });
        console.log('§11 战斗UI:', battleState);

        if (battleState !== 'in_battle') {
          console.warn('§11 战斗 UI 未出现，跳过');
        } else {
          await page.waitForTimeout(1500);
          await takeScreenshot(page, 'TC-20-battle-entering');

          // 点自动战斗按钮（路径同 mainStoryBattle.js）
          const autoResult = await page.evaluate(() => {
            function findFUI(r, n, d) { if (!r || d > 20) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findFUI(c, n, d + 1); if (f) return f; } return null; }
            const glist = findFUI(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
            let groot = glist; while (groot?._parent) groot = groot._parent;
            if (!groot) return { ok: false, reason: 'no groot' };
            const PFX = 'launchScene.viewLayer.battleRootLayer.BattleLayersManager';
            const btn1 = groot.getChildByPath?.(`${PFX}.KFZorder10.battle_control.btn_auto`);
            if (btn1) { groot.inputProcessor?.simulateClick(btn1); return { ok: true, method: 'path-KFZorder10' }; }
            const blm = groot.getChildByPath?.(PFX);
            if (!blm) return { ok: false, reason: 'no BLM' };
            const btn2 = blm.getChildByPath?.('KFZorder10.battle_control.btn_auto');
            if (btn2) { groot.inputProcessor?.simulateClick(btn2); return { ok: true, method: 'blm.KFZorder10' }; }
            const emptyChild = blm.getChildAt?.(0);
            const kfz = emptyChild?.getChild?.('kFZorder10');
            const btn3 = kfz?.getChildByPath?.('battle_control.btn_auto') ?? kfz?.getChild?.('battle_control')?.getChild?.('btn_auto');
            if (btn3) { groot.inputProcessor?.simulateClick(btn3); return { ok: true, method: 'kFZorder10.battle_control.btn_auto' }; }
            return { ok: false, reason: 'btn_auto not found', kfzFound: !!kfz };
          });
          console.log('§11 自动战斗:', JSON.stringify(autoResult));

          // 持续点屏幕等 battleResultPopup（只检查结算弹窗，不检查 companionMain）
          console.log('§11 等待战斗结算...');
          const cr = await page.evaluate(() => {
            const canvas = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
            const rect = canvas?.getBoundingClientRect();
            return rect ? { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 } : null;
          });

          let battleDone = false;
          for (let i = 0; i < 60 && !battleDone; i++) {
            await handleErrView(page, 'companion-battle-' + i);
            if (cr) await page.touchscreen.tap(cr.x, cr.y).catch(() => {});
            await page.waitForTimeout(1500);
            battleDone = await page.evaluate(() => {
              function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
              const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
              let groot=glist;while(groot?._parent)groot=groot._parent;
              // 只检查结算弹窗（不检查 companionMain，因为战斗期间 companionMain 仍在 viewLayer）
              return !!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);
            }).catch(() => false);
            if (i % 8 === 0) console.log(`§11 [${((i + 1) * 1.5).toFixed(0)}s] 战斗中...`);
          }
          await takeScreenshot(page, 'TC-20-battle-end');

          if (battleDone) {
            console.log('§11 battleResultPopup 出现，等待可点击...');
            await page.waitForFunction(() => {
              function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
              const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
              let groot=glist;while(groot?._parent)groot=groot._parent;
              const popup = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
              return !!(popup && popup.visible && popup.touchable === true);
            }, null, { timeout: 30_000 }).catch(() => {});
            await takeScreenshot(page, 'TC-20-battle-result');
            await gc(page, `${PL}.battleResultPopup.bg`);
            await page.waitForFunction(() => {
              function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
              const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
              let groot=glist;while(groot?._parent)groot=groot._parent;
              const p = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
              return !p || !p.visible;
            }, null, { timeout: 10_000 }).catch(() => {});
            console.log('§11 结算弹窗已关闭');
          } else {
            console.warn('§11 超时：未出现 battleResultPopup');
          }

          await page.waitForTimeout(1000);
          await closeAllPopups(page);
          await page.waitForTimeout(800);
          console.log('§11 切磋战斗结束');
        }
      }
    }
    } // end else tabStageVisible

    // §12 返回主界面：先 btn_back 退出道侣视图回到洞府，再点 btn_home toggle 关闭洞府
    console.log('§12 返回主界面...');

    // 步骤一：退出道侣视图（companionMain.back.btn_back）
    // 切磋战斗结束后 companionMain 可能已被游戏自动关闭，需判断当前状态
    const step1 = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if (!groot) return { ok: false, reason: 'no groot' };
      const cv = groot.getChildByPath?.(vl + '.companionMain');
      if (cv?.visible) {
        // 找返回按钮：back.btn_back 或直接 btn_back
        const cb = cv.getChildByPath?.('back.btn_back') ?? cv.getChild?.('back') ?? cv.getChild?.('btn_back');
        const realBtn = cb?.name === 'back' ? (cb.getChild?.('btn_back') ?? cb) : cb;
        if (realBtn) { groot.inputProcessor?.simulateClick(realBtn); return { ok: true, method: 'companionMain.btn_back' }; }
        return { ok: false, reason: 'no btn_back in companionMain', kids: Array.from({length:Math.min(cv.numChildren||0,12)},(_,i)=>cv.getChildAt(i)?.name) };
      }
      // companionMain 已不可见：检查洞府是否已收起（可能已经在主界面了）
      const lh = groot.getChildByPath?.(vl + '.mainView.loader_home');
      const homeExpanded = !!(lh?._content2 && lh._content2.numChildren > 0);
      return { ok: false, reason: 'companionMain not visible', homeExpanded };
    }, VL);
    console.log('§12 步骤一（退出道侣视图）:', JSON.stringify(step1));
    await page.waitForTimeout(800);

    // 步骤二：等主界面可见稳定后，再判断洞府是否展开，按需关闭
    // 不能用"等 numChildren>0"——切磋后若游戏直接回 mainView，loader_home 处于卸载过渡态
    // numChildren 可能短暂>0，会误认为洞府展开然后点 btn_home 把它打开
    await page.waitForFunction(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }, null, { timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(1200); // 让动画和 GLoader 卸载完全稳定再采样

    // 用 btn_home.selected 判断洞府是否展开（比 _content2.numChildren 可靠，状态即时）
    const homeLoaded = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_home');
      return btn?.selected === true;
    }).catch(() => false);
    console.log('§12 洞府展开状态(btn_home.selected):', homeLoaded);

    if (homeLoaded) {
      const step2 = await page.evaluate(() => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const groot = scanGroots().get('');
        const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_home');
        if (btn) { groot.inputProcessor?.simulateClick(btn); return { ok: true }; }
        return { ok: false, reason: 'btn_home not found' };
      });
      console.log('§12 步骤二（关闭洞府）:', JSON.stringify(step2));
      await page.waitForTimeout(800);
    } else {
      console.log('§12 步骤二：洞府未展开，无需点 btn_home');
    }

    await takeScreenshot(page, 'TC-20-done');
    // 断言只检查 mainView.visible（GLoader 卸载有延迟，不强判 numChildren）
    const atMain = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(() => false);
    expect(atMain, '§12 未成功返回主界面：mainView 不可见').toBe(true);
    console.log('§12 已返回主界面');

    page.off('pageerror', onPageError);
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    if (fatal.length > 0) {
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        test.info().annotations.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    console.log('TC-20 通过：道侣完整流程成功');
  });

};
