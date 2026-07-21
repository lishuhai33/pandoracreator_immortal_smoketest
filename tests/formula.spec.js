/**
 * formula.spec.js — 战斗公式独立验证
 * 运行：npx playwright test --config formula.config.js
 *
 * 测试分两层：
 *   A. 属性管道：talisman.finalAttr → TalismanAttr.calAttr → selfAttr.xxx 增大
 *                同时通过 talismanAttrContrib（AttrDataPrepare ignore diff）确认值来自法宝
 *   B. 公式效果：selfAttr 变化 → 神通 per-cast 伤害按文档公式比值变化
 *
 * 文档公式（Immortal-属性公式文档.docx）：
 *   伤害 = MAX(威力 × (1 + Σmax(atk增伤-def减伤,-1)), 0)
 *   威力 = MAX(atk.attack × (ap + ap_playerSkill或ap_weaponSkill) / 100
 *               × (1 + max(apRate - apResist, -1) + 神通/法宝专属apRate) × a + b, 0)
 *   治疗 = MAX(威力 × (1 + healRate + regenRate), 0)
 *   护盾 = MAX((威力 + shieldBuff) × (1 + shieldRate + skinRate), 0)
 *   吸血 = Damage × absorbRate
 *
 * 注意：damageDetail 只含神通技能（BattleSkill_MagicRealm*）伤害，
 *       法宝（武器技能）伤害因 talismanReleaseDetail 在源码注释掉无法直接量化。
 */
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { launchBrowser, recoverToMainView, GAME_URL } = require('./helpers');

function readAccountId() {
  const f = path.join(__dirname, '..', '.smoke_account_id');
  try {
    const raw = fs.readFileSync(f, 'utf8').trim();
    const c = raw.indexOf(':');
    return c > 0 ? raw.slice(c + 1) : null;
  } catch { return null; }
}

let browser, page, accountId;

// ═══════════════════════════════════════════════════════════════════════════
// 战斗数据构造
// ═══════════════════════════════════════════════════════════════════════════

/**
 * 构造战斗数据。
 *
 * 词条放法宝 finalAttr（走 TalismanAttr.calAttr 管道），不走 testAttr 旁路。
 * testAttr 仅在 BT-10 全属性加载检查时使用。
 *
 * @param {Object} opts
 * @param {Object} opts.t1Attr  Talisman_2_1 finalAttr 词条
 * @param {Object} opts.t2Attr  Talisman_3_1 finalAttr 词条
 * @param {Object} opts.testAttr 直注（仅 BT-10）
 * @param {Object} opts.enemyTestAttr 敌方属性覆盖
 */
function makeBattleData({
  t1Attr = {}, t2Attr = {},
  testAttr = {},
  enemyTestAttr = { hp: 20000, shield: 0 },
} = {}) {
  const player = {
    robot: false, rid: '3_301', name: '公式测试', power: 1000,
    roleTag: 'npc_01', realmTag: 'Realm_13',
    talisman: {
      talismanMap: {
        'Talisman_2_1': {
          tag: 'Talisman_2_1', quality: 1, priority: 1,
          finalAttr: { ...t1Attr }, finalAp: 300, ID: 'Talisman_2_1',
        },
        'Talisman_3_1': {
          tag: 'Talisman_3_1', quality: 1, priority: 2,
          finalAttr: { ...t2Attr }, finalAp: 300, ID: 'Talisman_3_1',
        },
      },
      battlePos: { '1': 'Talisman_2_1', '2': 'Talisman_3_1' },
    },
    magic: {
      magicMap: {
        'Magic_1': { tag: 'Magic_1', level: 2 },
        'Magic_2': { tag: 'Magic_2', level: 1 },
        'Magic_3': { tag: 'Magic_3', level: 1 },
        'Magic_4': { tag: 'Magic_4', level: 1 },
      },
      battlePos: { '4': 'Magic_1', '2': 'Magic_2', '3': 'Magic_4', '1': 'Magic_3' },
    },
    mount: {
      mountMap: { 'Mount_1': { mountTag: 'Mount_1', star: 1 } },
      rideMountTag: 'Mount_1',
    },
    inheritInfo: {},
  };
  if (Object.keys(testAttr).length > 0) player.testAttr = testAttr;

  const enemy = {
    robot: false, rid: '3_302', name: '敌方', power: 1000,
    roleTag: 'npc_01', realmTag: 'Realm_13',
    talisman: { talismanMap: {}, battlePos: {} },
    magic: { magicMap: {}, battlePos: {} },
    mount: { mountMap: { 'Mount_1': { mountTag: 'Mount_1', star: 1 } }, rideMountTag: 'Mount_1' },
    inheritInfo: {},
    testAttr: enemyTestAttr,
  };

  return {
    battleType: 100, battleSceneTag: 'BsceneTest_1', battleStageTag: 'Story_1_1',
    randomSeed: 331542, rid: '3_301', roleBattleData: [player, enemy],
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// 计算工具
// ═══════════════════════════════════════════════════════════════════════════

function sumDmg(dd, rid) {
  const bySkill = dd?.damage?.[rid];
  if (!bySkill) return 0;
  return Object.values(bySkill).reduce((s, v) => s + (Number(v?.value) || 0), 0);
}

function perCastDmg(dd, srd, rid, skillTag) {
  const total = dd?.damage?.[rid]?.[skillTag]?.value ?? 0;
  const count = srd?.[rid]?.[skillTag]?.count ?? 1;
  return total / Math.max(1, count);
}

/**
 * 比较两场战斗共有技能的 per-cast 伤害比值。
 * 返回 { tag, ratio (boosted/base), base, boost } 数组。
 */
function calcRatios(base, boosted) {
  const rid = base.selfRid;
  const skillsBase    = base.damageDetail?.damage?.[rid]    ?? {};
  const skillsBoosted = boosted.damageDetail?.damage?.[rid] ?? {};
  const ratios = [];
  for (const tag of Object.keys(skillsBoosted)) {
    if (!(tag in skillsBase)) continue;
    const bPC  = perCastDmg(boosted.damageDetail, boosted.skillReleaseDetail, rid, tag);
    const bsPC = perCastDmg(base.damageDetail,    base.skillReleaseDetail,    rid, tag);
    if (bsPC > 0 && bPC > 0) ratios.push({ tag, ratio: bPC / bsPC, base: bsPC, boost: bPC });
  }
  return ratios;
}

// ═══════════════════════════════════════════════════════════════════════════
// runBattle
// ═══════════════════════════════════════════════════════════════════════════

async function runBattle(p, battleData, timeoutMs = 60000) {
  await p.evaluate(() => {
    window.__battleCapture = null;
    const btf = window._G?.gameInstance?.getInjector?.()?.getInstance?.('BattleTestFacade');
    if (!btf) return;
    if (!window.__realBtfDispatch) window.__realBtfDispatch = btf.dispatch;
    btf.dispatch = function hookedDispatch(evt) {
      try {
        if (typeof evt?.getView === 'function' && evt.getView() === 'battleRootLayer') {
          const payload = evt.getPayload?.();
          if (payload?.afterBattleCallback) {
            const origCb = payload.afterBattleCallback;
            payload.afterBattleCallback = function(result, logicData) {
              delete btf.dispatch;
              try {
                const sRole = logicData?.roleBattleData?.[0];
                const eRole = logicData?.roleBattleData?.[1];

                // 从运行时 troop model 读属性
                let selfAttr = null, enemyAttr = null;
                try {
                  const uiCtx = window._G?.gameInstance?.getInjector?.()?.getInstance?.('UIBattleContext');
                  const lCtx  = uiCtx?.getBattleContext?.();
                  const tm    = lCtx?.getInstance?.('BattleTroopModule');
                  const home  = tm?.getHomeSideTeams?.()[0];
                  const other = tm?.getOtherTeams?.()[0];
                  if (home?.teamBoss?._model?._attrs)  selfAttr  = Object.assign({}, home.teamBoss._model._attrs);
                  if (other?.teamBoss?._model?._attrs) enemyAttr = Object.assign({}, other.teamBoss._model._attrs);
                } catch(e2) {}
                if (!selfAttr)  selfAttr  = sRole?.fighterValue?.attr ? Object.assign({}, sRole.fighterValue.attr) : null;
                if (!enemyAttr) enemyAttr = eRole?.fighterValue?.attr ? Object.assign({}, eRole.fighterValue.attr) : null;

                // 法宝词条贡献：AttrDataPrepare 对比（全量 - 忽略 talisman）
                let talismanAttrContrib = null;
                try {
                  const ge   = window.gameExport;
                  const sD   = logicData.roleBattleData[0];
                  const bT   = logicData.battleType;
                  const all  = ge.AttrDataPrepare.getBattleAttr(bT, sD, null);
                  const noT  = ge.AttrDataPrepare.getBattleAttr(bT, sD, null, { talisman: true });
                  const contrib = {};
                  for (const k in all) {
                    const diff = (all[k] || 0) - (noT[k] || 0);
                    if (Math.abs(diff) > 0.0001) contrib[k] = diff;
                  }
                  talismanAttrContrib = contrib;
                } catch(e3) { talismanAttrContrib = { error: String(e3) }; }

                // 为 BT-12 保存原始数据引用（magicAttrContrib 在 BT-12 里单独计算，
                // 避免在 afterBattleCallback 里二次调 getBattleAttr 阻塞 callback）
                try {
                  window.__lastBattleSd = logicData.roleBattleData[0];
                  window.__lastBattleBt = logicData.battleType;
                } catch(e4) {}

                window.__battleCapture = {
                  selfWin:             result?.selfWin,
                  battleTime:          result?.battleTime,
                  damageDetail:        result?.damageDetail,
                  skillReleaseDetail:  result?.skillReleaseDetail,
                  selfAttr, enemyAttr,
                  selfRid:             sRole?.rid,
                  talismanAttrContrib,
                };
              } catch(e) { window.__battleCapture = { captureError: String(e) }; }
              origCb(result, logicData);
            };
          }
        }
      } catch(e) {}
      return window.__realBtfDispatch.call(btf, evt);
    };
  });

  const dr = await p.evaluate((data) => {
    const ge  = window.gameExport;
    const btf = window._G?.gameInstance?.getInjector?.()?.getInstance?.('BattleTestFacade');
    try { btf.dispatch(new ge.GameEvent(ge.EVT_ENTER_TEST_BATTLE, data)); return { ok: true }; }
    catch(e) { return { error: String(e) }; }
  }, battleData);
  if (dr?.error) throw new Error('dispatch 失败: ' + dr.error);

  // 等 battleRootLayer visible 后开启自动战斗（法宝才会自动释放）
  // 双保险：DI 直接设 autoFight + UI 点 btn_auto 按钮
  {
    const autoDeadline = Date.now() + 10000;
    let triggered = false;
    while (Date.now() < autoDeadline && !triggered) {
      triggered = await p.evaluate(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist; while(groot?._parent) groot=groot._parent;
          const battleLayer = groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer');
          if (!battleLayer?.visible) return false;

          // DI 路径：通过 BattleTroopModule.getTeamByRid(rid) 直接设 TalismanComponent.autoFight
          // 等同于游戏内 BattleLogicSystem.executeAutoFightControl({ rid, auto:true })
          try {
            const uiCtx = window._G?.gameInstance?.getInjector?.()?.getInstance?.('UIBattleContext');
            const lCtx  = uiCtx?.getBattleContext?.();
            const tm    = lCtx?.getInstance?.('BattleTroopModule');
            const team  = tm?.getTeamByRid?.('3_301');
            const tc    = team?.teamBoss?.getComponent?.('TalismanComponent');
            if (tc) tc.autoFight = true;
          } catch(e) {}

          return true;
        } catch(e) { return false; }
      });
      if (!triggered) await p.waitForTimeout(300);
    }
  }

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const cap = await p.evaluate(() => window.__battleCapture);
    if (cap !== null && cap !== undefined) return cap;
    await p.waitForTimeout(500);
  }
  throw new Error(`runBattle 超时 ${timeoutMs}ms`);
}

// ═══════════════════════════════════════════════════════════════════════════
// closeBattle
// ═══════════════════════════════════════════════════════════════════════════

async function closeBattle(p) {
  // 等 battleResultPopup visible && touchable
  const appearDeadline = Date.now() + 15000;
  while (Date.now() < appearDeadline) {
    const ready = await p.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const popup = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
      return !!(popup?.visible && popup?.touchable === true);
    }).catch(() => false);
    if (ready) break;
    await p.waitForTimeout(500);
  }

  await p.evaluate(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist; while(groot?._parent) groot=groot._parent;
    const popup = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
    if (!popup?.visible) return;
    const bg = popup.getChild?.('bg');
    if (bg) { groot.inputProcessor?.simulateClick(bg); return; }
    for (const n of ['btn_close','close','btn_back','btn_ok']) {
      const b = popup.getChild?.(n); if (b) { groot.inputProcessor?.simulateClick(b); return; }
    }
  }).catch(() => {});

  const closeDeadline = Date.now() + 10000;
  while (Date.now() < closeDeadline) {
    const gone = await p.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const popup = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
      return !popup || !popup.visible;
    }).catch(() => true);
    if (gone) break;
    await p.waitForTimeout(500);
  }

  const layerDeadline = Date.now() + 5000;
  while (Date.now() < layerDeadline) {
    const layerGone = await p.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const layer = groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer');
      return !layer || !layer.visible;
    }).catch(() => true);
    if (layerGone) break;
    await p.waitForTimeout(500);
  }
  await p.waitForTimeout(1500);
}

// ═══════════════════════════════════════════════════════════════════════════
// 用例
// ═══════════════════════════════════════════════════════════════════════════

test.describe.serial('战斗公式验证', () => {

  test.beforeAll(async () => {
    ({ browser, page } = await launchBrowser());
    accountId = readAccountId() || process.env.FORMULA_ACCOUNT || 'tzt9nes';
    await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
    await recoverToMainView(page, accountId);
    console.log(`[formula] 主界面就绪 accountId=${accountId}`);
  });

  test.afterAll(async () => { await browser?.close(); });

  // ────────────────────────────────────────────────────────────────────────
  // BT-00: 环境验证
  // ────────────────────────────────────────────────────────────────────────
  test('BT-00: 环境验证（gameExport + BattleTestFacade + AttrDataPrepare）', async () => {
    const info = await page.evaluate(() => {
      const ge  = window.gameExport || {};
      const btf = window._G?.gameInstance?.getInjector?.()?.getInstance?.('BattleTestFacade');
      return {
        hasGameEvent:   typeof ge.GameEvent === 'function',
        hasEVT:         !!ge.EVT_ENTER_TEST_BATTLE,
        btfFound:       !!btf,
        hasAttrDataPrepare: typeof ge.AttrDataPrepare?.getBattleAttr === 'function',
      };
    });
    console.log('[BT-00]', JSON.stringify(info));
    expect(info.hasGameEvent,       'gameExport.GameEvent 缺失').toBe(true);
    expect(info.btfFound,           'BattleTestFacade 未找到').toBe(true);
    expect(info.hasAttrDataPrepare, 'gameExport.AttrDataPrepare.getBattleAttr 缺失').toBe(true);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-01: dispatch 最小战斗（冒烟）
  // ────────────────────────────────────────────────────────────────────────
  test('BT-01: 最小战斗 dispatch 冒烟', async () => {
    const result = await page.evaluate(() => {
      const ge  = window.gameExport;
      const btf = window._G?.gameInstance?.getInjector?.()?.getInstance?.('BattleTestFacade');
      if (!ge?.GameEvent || !ge?.EVT_ENTER_TEST_BATTLE || !btf) return { error: 'missing deps' };
      const data = {
        battleType: 100, battleSceneTag: 'BsceneTest_1', battleStageTag: 'Story_1_1',
        randomSeed: 331542, rid: '3_301',
        roleBattleData: [
          { robot: false, rid: '3_301', name: 'P1', power: 1000, roleTag: 'npc_01', realmTag: 'Realm_13',
            talisman: { talismanMap: {}, battlePos: {} },
            magic: { magicMap: { 'Magic_1': { tag: 'Magic_1', level: 2 } }, battlePos: { '1': 'Magic_1' } },
            mount: { mountMap: { 'Mount_1': { mountTag: 'Mount_1', star: 1 } }, rideMountTag: 'Mount_1' },
            inheritInfo: {} },
          { robot: false, rid: '3_302', name: 'P2', power: 1000, roleTag: 'npc_01', realmTag: 'Realm_13',
            talisman: { talismanMap: {}, battlePos: {} }, magic: { magicMap: {}, battlePos: {} },
            mount: { mountMap: { 'Mount_1': { mountTag: 'Mount_1', star: 1 } }, rideMountTag: 'Mount_1' },
            inheritInfo: {}, testAttr: { hp: 5000, shield: 0 } },
        ],
      };
      try { btf.dispatch(new ge.GameEvent(ge.EVT_ENTER_TEST_BATTLE, data)); return { dispatched: true }; }
      catch(e) { return { error: e.message }; }
    });
    expect(result.error, `dispatch 失败: ${result.error}`).toBeUndefined();

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){if(pl.getChildAt(i).name==='battleResultPopup'&&pl.getChildAt(i).visible)return true;}
      return false;
    }, { timeout: 30000 }).catch(() => {});

    await page.screenshot({ path: 'reports/screenshots/BT-01-result.png' }).catch(() => {});
    console.log('[BT-01] 战斗完成');
    await closeBattle(page);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-10: testAttr 全属性管道验证（调试用，直注非 finalAttr 路径）
  // ────────────────────────────────────────────────────────────────────────
  test('BT-10: testAttr 全属性加载验证', async () => {
    const injected = {
      hp: 200000, attack: 100000, shield: 5000,
      shieldRate: 0.5, skinRate: 0.3,
      ap_playerSkill: 80, ap_weaponSkill: 80,
      apRate_playerSkill: 0.5, apResist_playerSkill: 0.3,
      apRate_weaponSkill: 0.5, apResist_weaponSkill: 0.3,
      apRate: 0.5, apResist: 0.3,
      dmgRate: 0.5, avoidRate: 0.3,
      dmgRate_playerSkill: 0.5, avoidRate_playerSkill: 0.3,
      dmgRate_weaponSkill: 0.5, avoidRate_weaponSkill: 0.3,
      dmgRate_heavy: 0.5, avoidRate_heavy: 0.3,
      dmgRate_combo: 0.5,  avoidRate_combo: 0.3,
      healRate: 0.5, regenRate: 0.3, absorbRate: 0.1,
      ignore_tough: 0.2, avoidRate_tough: 0.2,
    };
    const cap = await runBattle(page, makeBattleData({ testAttr: injected }));
    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const attr = cap.selfAttr ?? {};
    console.log('[BT-10] selfAttr(节选):', JSON.stringify({
      hp: attr.hp, attack: attr.attack, dmgRate: attr.dmgRate,
      ap_playerSkill: attr.ap_playerSkill, ap_weaponSkill: attr.ap_weaponSkill,
    }));
    const toCheck = ['dmgRate','avoidRate','apRate','apResist','ap_playerSkill','ap_weaponSkill',
      'apRate_playerSkill','apResist_playerSkill','apRate_weaponSkill','apResist_weaponSkill',
      'dmgRate_playerSkill','avoidRate_playerSkill','dmgRate_weaponSkill','avoidRate_weaponSkill',
      'dmgRate_heavy','avoidRate_heavy','healRate','regenRate','absorbRate'];
    for (const key of toCheck) {
      expect(attr[key] ?? 0, `${key} 应 >= ${injected[key]}（testAttr 未生效）`)
        .toBeGreaterThanOrEqual(injected[key] - 0.001);
    }
    await closeBattle(page);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-12: 神通属性管道验证（magicAttrContrib 非空）
  //
  // 神通词条来自配置表 lvAttr，无法注入，但可以通过 ignore diff 证明
  // Magic_1~4 的 lvAttr 确实经 MagicAttr.calAttr 注入了 selfAttr
  // ────────────────────────────────────────────────────────────────────────
  test('BT-12: [管道] 神通属性管道验证 → magicAttrContrib非空', async () => {
    const cap = await runBattle(page, makeBattleData());
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);

    // magicAttrContrib 在战斗结束后单独计算，避免在 afterBattleCallback 里二次调用
    // getBattleAttr 阻塞 callback
    const contrib = await page.evaluate(() => {
      try {
        const ge  = window.gameExport;
        const sD  = window.__lastBattleSd;
        const bT  = window.__lastBattleBt;
        if (!ge || !sD || bT == null) return { error: 'no saved battle data' };
        const all  = ge.AttrDataPrepare.getBattleAttr(bT, sD, null);
        const noM  = ge.AttrDataPrepare.getBattleAttr(bT, sD, null, { magic: true });
        const out  = {};
        for (const k in all) {
          const diff = (all[k] || 0) - (noM[k] || 0);
          if (Math.abs(diff) > 0.0001) out[k] = diff;
        }
        return out;
      } catch(e) { return { error: String(e) }; }
    });
    console.log('[BT-12] magicAttrContrib:', JSON.stringify(contrib));

    if (contrib.error) throw new Error('magicAttrContrib 计算出错: ' + contrib.error);

    // Magic_1 level 2 + Magic_2~4 level 1 应至少贡献 1 个属性
    expect(Object.keys(contrib).length,
      '神通 Magic_1~4 的 lvAttr 应至少贡献 1 项属性到 selfAttr').toBeGreaterThan(0);
  });
  //
  // 管道：t1Attr.dmgRate → TalismanAttr.calAttr → talismanAttrContrib.dmgRate
  // 公式：dmgFactor = 1 + dmgRate
  //       expectedRatio = (1 + boostedDmgRate) / (1 + baseDmgRate)
  //       实测 per-cast 比值应在 expectedRatio ±20%
  // ────────────────────────────────────────────────────────────────────────
  test('BT-20: [管道+公式] 法宝dmgRate词条 → 神通伤害按公式比值增大', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({ t1Attr: { dmgRate: 1.0 } }));
    await closeBattle(page);

    if (base.captureError)    throw new Error('base 捕获失败: '    + base.captureError);
    if (boosted.captureError) throw new Error('boosted 捕获失败: ' + boosted.captureError);

    // A. 属性管道验证
    const contrib = boosted.talismanAttrContrib ?? {};
    console.log('[BT-20] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.dmgRate ?? 0, '法宝 finalAttr.dmgRate 未进入 talismanAttrContrib').toBeGreaterThanOrEqual(0.9);

    const baseDmgRate    = base.selfAttr?.dmgRate    ?? 0;
    const boostedDmgRate = boosted.selfAttr?.dmgRate ?? 0;
    console.log(`[BT-20] dmgRate: base=${baseDmgRate.toFixed(3)}, boosted=${boostedDmgRate.toFixed(3)}`);
    expect(boostedDmgRate - baseDmgRate, 'selfAttr.dmgRate 增量应 ≥ 0.9').toBeGreaterThanOrEqual(0.9);

    // B. 公式效果验证：per-cast 比值 ≈ (1+boostedDmgRate)/(1+baseDmgRate)
    const expectedRatio = (1 + boostedDmgRate) / (1 + baseDmgRate);
    const ratios = calcRatios(base, boosted);
    console.log(`[BT-20] expectedRatio=${expectedRatio.toFixed(2)}, ratios:`, JSON.stringify(ratios));
    console.log(`[BT-20] battleTime: base=${base.battleTime?.toFixed(1)}, boosted=${boosted.battleTime?.toFixed(1)}`);

    expect(ratios.length, 'base 与 boosted 无共同技能可比较').toBeGreaterThan(0);
    const inRange = ratios.filter(r => r.ratio >= expectedRatio * 0.8 && r.ratio <= expectedRatio * 1.2);
    expect(inRange.length,
      `期望 per-cast 比值 ≈ ${expectedRatio.toFixed(2)} ±20%，实测: ${JSON.stringify(ratios)}`)
      .toBeGreaterThan(0);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-21: 法宝 apRate 词条 — 属性管道 + 公式比值
  //
  // 公式：威力 *= (1 + max(apRate-apResist,-1))
  //       expectedRatio = (1 + boostedApRate) / (1 + baseApRate)
  // ────────────────────────────────────────────────────────────────────────
  test('BT-21: [管道+公式] 法宝apRate词条 → 神通威力按公式比值增大', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({ t1Attr: { apRate: 1.0 } }));
    await closeBattle(page);

    if (base.captureError || boosted.captureError)
      throw new Error('捕获失败');

    // A. 管道
    const contrib = boosted.talismanAttrContrib ?? {};
    console.log('[BT-21] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.apRate ?? 0, '法宝 finalAttr.apRate 未进入 talismanAttrContrib').toBeGreaterThanOrEqual(0.9);

    const baseApRate    = base.selfAttr?.apRate    ?? 0;
    const boostedApRate = boosted.selfAttr?.apRate ?? 0;
    console.log(`[BT-21] apRate: base=${baseApRate.toFixed(3)}, boosted=${boostedApRate.toFixed(3)}`);
    expect(boostedApRate - baseApRate, 'selfAttr.apRate 增量应 ≥ 0.9').toBeGreaterThanOrEqual(0.9);

    // B. 公式
    const expectedRatio = (1 + boostedApRate) / (1 + baseApRate);
    const ratios = calcRatios(base, boosted);
    console.log(`[BT-21] expectedRatio=${expectedRatio.toFixed(2)}, ratios:`, JSON.stringify(ratios));

    expect(ratios.length, 'base 与 boosted 无共同技能可比较').toBeGreaterThan(0);
    const inRange = ratios.filter(r => r.ratio >= expectedRatio * 0.8 && r.ratio <= expectedRatio * 1.2);
    expect(inRange.length,
      `期望 per-cast 比值 ≈ ${expectedRatio.toFixed(2)} ±20%，实测: ${JSON.stringify(ratios)}`)
      .toBeGreaterThan(0);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-22: 法宝 ap_playerSkill 词条 — 属性管道 + 方向性效果
  //
  // 公式：威力 = atk.attack × (baseAp + ap_playerSkill) / 100 × ... × a + b
  // 注：baseAp 来自技能配置，不可直接得知，故只验证方向（伤害增大）
  // ────────────────────────────────────────────────────────────────────────
  test('BT-22: [管道+方向] 法宝ap_playerSkill词条 → 神通威力增大', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({ t1Attr: { ap_playerSkill: 500 } }));
    await closeBattle(page);

    if (base.captureError || boosted.captureError) throw new Error('捕获失败');

    // A. 管道
    const contrib = boosted.talismanAttrContrib ?? {};
    console.log('[BT-22] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.ap_playerSkill ?? 0,
      '法宝 finalAttr.ap_playerSkill 未进入 talismanAttrContrib').toBeGreaterThanOrEqual(499);

    const baseAp    = base.selfAttr?.ap_playerSkill    ?? 0;
    const boostedAp = boosted.selfAttr?.ap_playerSkill ?? 0;
    console.log(`[BT-22] ap_playerSkill: base=${baseAp}, boosted=${boostedAp}`);
    expect(boostedAp - baseAp, 'selfAttr.ap_playerSkill 增量应 ≥ 499').toBeGreaterThanOrEqual(499);

    // B. 方向（伤害增大）
    const ratios = calcRatios(base, boosted);
    console.log('[BT-22] per-cast ratios:', JSON.stringify(ratios));
    const rid = base.selfRid;
    const dmgBase    = sumDmg(base.damageDetail, rid);
    const dmgBoosted = sumDmg(boosted.damageDetail, rid);
    console.log(`[BT-22] totalDmg: base=${dmgBase}, boosted=${dmgBoosted}`);

    if (ratios.length > 0) {
      const improved = ratios.filter(r => r.ratio > 1.05).length;
      expect(improved, 'ap_playerSkill=500 后至少一个技能 per-cast 伤害应增大').toBeGreaterThan(0);
    } else {
      expect(dmgBoosted, 'ap_playerSkill=500 后总伤害应增大').toBeGreaterThan(dmgBase * 1.05);
    }
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-23: 法宝 dmgRate_playerSkill 词条 — 管道 + 公式比值
  //
  // 公式：神通伤害 *= (1 + max(dmgRate_playerSkill, -1))
  //       expectedRatio = (1 + boosted) / (1 + base)
  // ────────────────────────────────────────────────────────────────────────
  test('BT-23: [管道+公式] 法宝dmgRate_playerSkill词条 → 神通伤害按公式比值增大', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({ t1Attr: { dmgRate_playerSkill: 1.0 } }));
    await closeBattle(page);

    if (base.captureError || boosted.captureError) throw new Error('捕获失败');

    // A. 管道
    const contrib = boosted.talismanAttrContrib ?? {};
    console.log('[BT-23] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.dmgRate_playerSkill ?? 0,
      '法宝 finalAttr.dmgRate_playerSkill 未进入 talismanAttrContrib').toBeGreaterThanOrEqual(0.9);

    const base_v    = base.selfAttr?.dmgRate_playerSkill    ?? 0;
    const boosted_v = boosted.selfAttr?.dmgRate_playerSkill ?? 0;
    console.log(`[BT-23] dmgRate_playerSkill: base=${base_v.toFixed(3)}, boosted=${boosted_v.toFixed(3)}`);
    expect(boosted_v - base_v, 'selfAttr.dmgRate_playerSkill 增量应 ≥ 0.9').toBeGreaterThanOrEqual(0.9);

    // B. 公式
    const expectedRatio = (1 + boosted_v) / (1 + base_v);
    const ratios = calcRatios(base, boosted);
    console.log(`[BT-23] expectedRatio=${expectedRatio.toFixed(2)}, ratios:`, JSON.stringify(ratios));

    expect(ratios.length, '无共同技能').toBeGreaterThan(0);
    const inRange = ratios.filter(r => r.ratio >= expectedRatio * 0.8 && r.ratio <= expectedRatio * 1.2);
    expect(inRange.length,
      `期望 ≈ ${expectedRatio.toFixed(2)} ±20%，实测: ${JSON.stringify(ratios)}`).toBeGreaterThan(0);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-24: 法宝 apRate_playerSkill 词条 — 属性管道 + 公式比值
  //
  // 文档：威力 = attack × (ap + ap_playerSkill) / 100
  //            × (1 + max(apRate-apResist,-1) + max(apRate_playerSkill-apResist_playerSkill,-1)) × a + b
  // apRate_playerSkill 是神通专属的威力系数加成（与通用 apRate 并列叠加）
  // expectedRatio = (1 + apRate_boost + apRate_playerSkill_boost)
  //               / (1 + apRate_base + apRate_playerSkill_base)
  // ────────────────────────────────────────────────────────────────────────
  test('BT-24: [管道+公式] 法宝apRate_playerSkill词条 → 神通威力系数按公式比值增大', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({ t1Attr: { apRate_playerSkill: 1.0 } }));
    await closeBattle(page);

    if (base.captureError || boosted.captureError) throw new Error('捕获失败');

    // A. 属性管道验证
    const contrib = boosted.talismanAttrContrib ?? {};
    console.log('[BT-24] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.apRate_playerSkill ?? 0,
      '法宝 finalAttr.apRate_playerSkill 未进入 talismanAttrContrib').toBeGreaterThanOrEqual(0.9);

    const base_v    = base.selfAttr?.apRate_playerSkill    ?? 0;
    const boosted_v = boosted.selfAttr?.apRate_playerSkill ?? 0;
    console.log(`[BT-24] apRate_playerSkill: base=${base_v.toFixed(3)}, boosted=${boosted_v.toFixed(3)}`);
    expect(boosted_v - base_v, 'selfAttr.apRate_playerSkill 增量应 ≥ 0.9').toBeGreaterThanOrEqual(0.9);

    // B. 公式效果验证
    // apRate_playerSkill 与 apRate 并列叠加进威力系数
    const cumBase    = (base.selfAttr?.apRate    ?? 0) + (base.selfAttr?.apRate_playerSkill    ?? 0);
    const cumBoosted = (boosted.selfAttr?.apRate ?? 0) + (boosted.selfAttr?.apRate_playerSkill ?? 0);
    const expectedRatio = (1 + cumBoosted) / (1 + cumBase);
    const ratios = calcRatios(base, boosted);
    console.log(`[BT-24] cumApRate: base=${cumBase.toFixed(3)}, boosted=${cumBoosted.toFixed(3)}, expectedRatio=${expectedRatio.toFixed(2)}`);
    console.log('[BT-24] per-cast ratios:', JSON.stringify(ratios));

    expect(ratios.length, '无共同技能可比较').toBeGreaterThan(0);
    const inRange = ratios.filter(r => r.ratio >= expectedRatio * 0.8 && r.ratio <= expectedRatio * 1.2);
    expect(inRange.length,
      `期望 per-cast 比值 ≈ ${expectedRatio.toFixed(2)} ±20%，实测: ${JSON.stringify(ratios)}`)
      .toBeGreaterThan(0);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-25: 法宝 ap_weaponSkill + apRate_weaponSkill 词条 — 管道验证
  //
  // 注：法宝伤害不在 damageDetail 里，故只验证属性管道，不验证伤害数值
  // ────────────────────────────────────────────────────────────────────────
  test('BT-25: [管道] 法宝ap_weaponSkill/apRate_weaponSkill词条 → selfAttr正确', async () => {
    const cap = await runBattle(page, makeBattleData({
      t1Attr: { ap_weaponSkill: 300, apRate_weaponSkill: 1.0 },
    }));
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-24] talismanAttrContrib:', JSON.stringify(contrib));
    console.log('[BT-24] selfAttr(武器相关):', JSON.stringify({
      ap_weaponSkill:   cap.selfAttr?.ap_weaponSkill,
      apRate_weaponSkill: cap.selfAttr?.apRate_weaponSkill,
    }));

    expect(contrib.ap_weaponSkill ?? 0,
      'ap_weaponSkill 未从 talisman finalAttr 贡献').toBeGreaterThanOrEqual(299);
    expect(contrib.apRate_weaponSkill ?? 0,
      'apRate_weaponSkill 未从 talisman finalAttr 贡献').toBeGreaterThanOrEqual(0.9);

    expect(cap.selfAttr?.ap_weaponSkill   ?? 0, 'selfAttr.ap_weaponSkill 未加载').toBeGreaterThanOrEqual(299);
    expect(cap.selfAttr?.apRate_weaponSkill ?? 0, 'selfAttr.apRate_weaponSkill 未加载').toBeGreaterThanOrEqual(0.9);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-25: 法宝 dmgRate_weaponSkill 词条 — 管道验证
  // ────────────────────────────────────────────────────────────────────────
  test('BT-26: [管道] 法宝dmgRate_weaponSkill词条 → selfAttr正确', async () => {
    const cap = await runBattle(page, makeBattleData({
      t1Attr: { dmgRate_weaponSkill: 1.0 },
    }));
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-25] talismanAttrContrib:', JSON.stringify(contrib));

    expect(contrib.dmgRate_weaponSkill ?? 0,
      'dmgRate_weaponSkill 未从 talisman finalAttr 贡献').toBeGreaterThanOrEqual(0.9);
    expect(cap.selfAttr?.dmgRate_weaponSkill ?? 0,
      'selfAttr.dmgRate_weaponSkill 未加载').toBeGreaterThanOrEqual(0.9);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-26: 类型增伤族 — 管道验证
  // ────────────────────────────────────────────────────────────────────────
  test('BT-27: [管道] 类型增伤族(heavy/combo/strike等) → selfAttr正确', async () => {
    const injected = {
      dmgRate_heavy: 0.5, avoidRate_heavy: 0.3,
      dmgRate_combo: 0.5, avoidRate_combo: 0.3,
      dmgRate_spreadFire: 0.5, avoidRate_spreadFire: 0.3,
      dmgRate_strike: 0.5, avoidRate_strike: 0.3,
      dmgRate_punch: 0.5, avoidRate_punch: 0.3,
      dmgRate_guard: 0.5, avoidRate_guard: 0.3,
      dmgRate_penetrate: 0.5, avoidRate_penetrate: 0.3,
      dmgRate_breakThrough: 0.5, avoidRate_breakThrough: 0.3,
    };
    const cap = await runBattle(page, makeBattleData({ t1Attr: injected }));
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-26] talismanAttrContrib:', JSON.stringify(contrib));
    const attr = cap.selfAttr ?? {};
    for (const [key, val] of Object.entries(injected)) {
      const actual = attr[key] ?? 0;
      console.log(`[BT-26] ${key}: selfAttr=${actual}, contrib=${contrib[key] ?? 0}`);
      expect(contrib[key] ?? 0,  `${key} 未从 talisman finalAttr 贡献`).toBeGreaterThanOrEqual(val - 0.01);
      expect(actual,             `selfAttr.${key} 未加载`).toBeGreaterThanOrEqual(val - 0.01);
    }
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-27: 护盾公式属性 — 管道验证
  // 公式：shield = MAX((威力 + shieldBuff) × (1 + shieldRate + skinRate厚甲), 0)
  // ────────────────────────────────────────────────────────────────────────
  test('BT-28: [管道] 护盾公式属性(shieldRate/skinRate/shieldBuff) → selfAttr正确', async () => {
    const cap = await runBattle(page, makeBattleData({
      t1Attr: { shieldRate: 0.8, skinRate: 0.5, shieldBuff: 5000 },
    }));
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-27] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.shieldRate ?? 0, 'shieldRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.79);
    expect(contrib.skinRate   ?? 0, 'skinRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.49);
    expect(contrib.shieldBuff ?? 0, 'shieldBuff 未从 talisman 贡献').toBeGreaterThanOrEqual(4999);
    expect(cap.selfAttr?.shieldRate ?? 0, 'selfAttr.shieldRate').toBeGreaterThanOrEqual(0.79);
    expect(cap.selfAttr?.skinRate   ?? 0, 'selfAttr.skinRate').toBeGreaterThanOrEqual(0.49);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-28: 治疗公式属性 — 管道验证
  // 公式：heal = MAX(威力 × (1 + healRate + regenRate), 0)
  // ────────────────────────────────────────────────────────────────────────
  test('BT-29: [管道] 治疗公式属性(healRate/regenRate) → selfAttr正确', async () => {
    const cap = await runBattle(page, makeBattleData({
      t1Attr: { healRate: 1.0, regenRate: 0.5 },
    }));
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-28] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.healRate  ?? 0, 'healRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.9);
    expect(contrib.regenRate ?? 0, 'regenRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.49);
    expect(cap.selfAttr?.healRate  ?? 0, 'selfAttr.healRate').toBeGreaterThanOrEqual(0.9);
    expect(cap.selfAttr?.regenRate ?? 0, 'selfAttr.regenRate').toBeGreaterThanOrEqual(0.49);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-29: 吸血 + 坚韧属性 — 管道验证
  // 公式：吸血 = Damage × absorbRate
  // ────────────────────────────────────────────────────────────────────────
  test('BT-30: [管道] 吸血(absorbRate)和坚韧(ignore_tough) → selfAttr正确', async () => {
    const cap = await runBattle(page, makeBattleData({
      t1Attr: { absorbRate: 0.5, ignore_tough: 0.5, avoidRate_tough: 0.5 },
    }));
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-29] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.absorbRate ?? 0, 'absorbRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.49);
    expect(contrib.ignore_tough ?? 0, 'ignore_tough 未从 talisman 贡献').toBeGreaterThanOrEqual(0.49);
    expect(cap.selfAttr?.absorbRate ?? 0, 'selfAttr.absorbRate').toBeGreaterThanOrEqual(0.49);
    expect(cap.selfAttr?.ignore_tough ?? 0, 'selfAttr.ignore_tough').toBeGreaterThanOrEqual(0.49);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-30: HP/攻击乘率 — 属性管道 + runtime 属性变化
  //
  // 公式：战斗中HP = (战斗加载HP + hpExtra) × (1 + hpRate_a)
  //       hpRate → runtime_hp_max（PropertyRelation 链路）
  // ────────────────────────────────────────────────────────────────────────
  test('BT-31: [管道+链路] HP/攻击乘率(hpRate/attackRate) → runtime属性翻倍', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({
      t1Attr: { hpRate: 1.0, attackRate: 1.0 },
    }));
    await closeBattle(page);

    const baseHpMax  = base.selfAttr?.runtime_hp_max  ?? 0;
    const boostedHpMax = boosted.selfAttr?.runtime_hp_max ?? 0;
    const baseAtk    = base.selfAttr?.runtime_attack   ?? 0;
    const boostedAtk = boosted.selfAttr?.runtime_attack ?? 0;
    console.log(`[BT-30] runtime_hp_max:  base=${baseHpMax}  → boosted=${boostedHpMax}`);
    console.log(`[BT-30] runtime_attack:  base=${baseAtk}    → boosted=${boostedAtk}`);
    console.log('[BT-30] talismanAttrContrib:', JSON.stringify(boosted.talismanAttrContrib));

    const contrib = boosted.talismanAttrContrib ?? {};
    expect(contrib.hpRate    ?? 0, 'hpRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.9);
    expect(contrib.attackRate ?? 0, 'attackRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.9);

    if (baseHpMax > 0) {
      expect(boostedHpMax, 'hpRate=1.0 后 runtime_hp_max 应 > 基线×1.5').toBeGreaterThan(baseHpMax * 1.5);
    }
    if (baseAtk > 0) {
      expect(boostedAtk, 'attackRate=1.0 后 runtime_attack 应 > 基线×1.5').toBeGreaterThan(baseAtk * 1.5);
    }
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-31: 神通伤害 + 法宝伤害来源增伤综合 — 公式比值
  //
  // 同时注入 dmgRate_playerSkill + dmgRate_weaponSkill + apRate，
  // 神通 per-cast 应大幅提升（≥2x），综合验证公式叠加
  // ────────────────────────────────────────────────────────────────────────
  test('BT-32: [管道+公式] 多属性综合（dmgRate_playerSkill+apRate）→ 神通伤害≥2x', async () => {
    const base    = await runBattle(page, makeBattleData());
    await closeBattle(page);
    const boosted = await runBattle(page, makeBattleData({
      t1Attr: { dmgRate_playerSkill: 1.0, apRate: 1.0 },
      t2Attr: { ap_playerSkill: 300 },
    }));
    await closeBattle(page);

    if (base.captureError || boosted.captureError) throw new Error('捕获失败');

    const contrib = boosted.talismanAttrContrib ?? {};
    console.log('[BT-31] talismanAttrContrib:', JSON.stringify(contrib));
    expect(contrib.dmgRate_playerSkill ?? 0, 'dmgRate_playerSkill 未从 talisman 贡献').toBeGreaterThanOrEqual(0.9);
    expect(contrib.apRate ?? 0, 'apRate 未从 talisman 贡献').toBeGreaterThanOrEqual(0.9);
    expect(contrib.ap_playerSkill ?? 0, 'ap_playerSkill 未从 talisman 贡献').toBeGreaterThanOrEqual(299);

    const ratios = calcRatios(base, boosted);
    console.log('[BT-31] per-cast ratios:', JSON.stringify(ratios));
    console.log(`[BT-31] battleTime: base=${base.battleTime?.toFixed(1)}, boosted=${boosted.battleTime?.toFixed(1)}`);
    console.log('[BT-31] boosted selfAttr(关键):', JSON.stringify({
      dmgRate_playerSkill: boosted.selfAttr?.dmgRate_playerSkill,
      apRate: boosted.selfAttr?.apRate,
      ap_playerSkill: boosted.selfAttr?.ap_playerSkill,
    }));

    expect(ratios.length, '无共同技能').toBeGreaterThan(0);
    const bigImproved = ratios.filter(r => r.ratio >= 2.0).length;
    expect(bigImproved, '多属性叠加后至少一个技能 per-cast 伤害应 ≥ 2x').toBeGreaterThan(0);
  });

  // ────────────────────────────────────────────────────────────────────────
  // BT-40: 战力计算验证 — 基线属性读取
  // ────────────────────────────────────────────────────────────────────────
  test('BT-40: 战力基线属性读取（hp/attack/各模块来源）', async () => {
    const cap = await runBattle(page, makeBattleData());
    await closeBattle(page);

    if (cap.captureError) throw new Error('捕获失败: ' + cap.captureError);
    const attr = cap.selfAttr ?? {};
    console.log('[BT-40] selfAttr(全量):', JSON.stringify(attr));
    console.log('[BT-40] talismanAttrContrib(基线法宝空词条):', JSON.stringify(cap.talismanAttrContrib));

    expect(attr.hp     ?? 0, 'hp 应 > 0').toBeGreaterThan(0);
    expect(attr.attack ?? 0, 'attack 应 > 0').toBeGreaterThan(0);

    // 基线法宝无词条，talismanAttrContrib 应为空或极小
    const contrib = cap.talismanAttrContrib ?? {};
    console.log('[BT-40] 基线 talismanAttrContrib（应空）:', JSON.stringify(contrib));
    expect(Object.keys(contrib).length, '基线法宝词条为空时 talismanAttrContrib 应无键').toBe(0);
  });

});
