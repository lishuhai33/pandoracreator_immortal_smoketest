/**
 * probe_battle_sim.js — 探查 GM 战斗模拟器 UI 结构
 *
 * 前提：游戏服务器在运行（http://localhost:7456）
 * 用法：node probe_battle_sim.js
 *       ACCOUNT_ID=tzc1fvn node probe_battle_sim.js
 *
 * 目的：
 *   1. 找到 GM 战斗测试面板的打开方式
 *   2. 扫描面板节点树，记录各字段名称
 *   3. 探查战斗结果/战报数据存储位置
 *   4. 为 formula.spec.js 提供节点路径依据
 */
const fs = require('fs');
const path = require('path');
const { launchBrowser, recoverToMainView, GAME_URL } = require('./tests/helpers');

const ACCOUNT_ID_FILE = path.join(__dirname, '.smoke_account_id');
function readAccountId() {
  try {
    const raw = fs.readFileSync(ACCOUNT_ID_FILE, 'utf8').trim();
    const colon = raw.indexOf(':');
    return colon > 0 ? raw.slice(colon + 1) : null;
  } catch { return null; }
}

async function step(label, fn) {
  console.log(`\n${'─'.repeat(60)}\n▶ ${label}`);
  try {
    const r = await fn();
    if (r !== undefined) console.log(JSON.stringify(r, null, 2));
    return r;
  } catch(e) {
    console.error(`  ERROR: ${e.message}`);
    return null;
  }
}

(async () => {
  const { browser, page } = await launchBrowser();

  page.on('console', m => {
    const t = m.text();
    if (/battle|Battle|gm|GM|test|Test/i.test(t) && !t.includes('atlas') && !t.includes('Atlas')) {
      console.log('[game]', t.slice(0, 200));
    }
  });

  const accountId = readAccountId() || process.env.ACCOUNT_ID || 'tzc1fvn';
  console.log(`连接游戏: ${GAME_URL}  accountId=${accountId}`);
  await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
  await recoverToMainView(page, accountId);
  console.log('✓ 主界面就绪');
  await page.screenshot({ path: 'reports/screenshots/bsim_00_main.png' });

  // ── STEP 1: DI Injector 全量 model 名称 ────────────────────────────────────
  await step('DI Injector 全量 model 名称', async () => {
    return page.evaluate(() => {
      const ctxInj = window._G?.gameInstance?._context?._injector;
      if (!ctxInj) return { error: 'no injector' };
      const names = new Set();
      for (const ic of (ctxInj._singletonArr || [])) {
        try {
          const res = ic._result;
          if (!res) continue;
          for (const rk of Object.getOwnPropertyNames(res)) {
            const n = res[rk]?.constructor?.name;
            if (n && !['Object','Array'].includes(n)) names.add(n);
          }
        } catch {}
      }
      return [...names].sort();
    });
  });

  // ── STEP 2: 找 GM/battle/debug 相关 DI services ───────────────────────────
  await step('GM/Battle 相关 DI services（方法列表）', async () => {
    return page.evaluate(() => {
      const injector = window._G?.gameInstance?.getInjector?.();
      if (!injector) return { error: 'no injector' };
      const candidates = [
        'GmView','GmFacade','GmPanel','GmMain','GmService',
        'BattleTestView','BattleTestFacade','BattleTestPanel','BattleTestService',
        'BattleDebugView','DebugView','TestBattleView',
        'FunctionListFacade','DevToolFacade',
      ];
      const found = [];
      for (const name of candidates) {
        try {
          const inst = injector.getInstance?.(name);
          if (inst) {
            found.push({ name, methods: Object.getOwnPropertyNames(Object.getPrototypeOf(inst)||{}).filter(k=>typeof inst[k]==='function').slice(0,20) });
          }
        } catch {}
      }
      return found;
    });
  });

  // ── STEP 3: DataModificationDS 可用方法 ──────────────────────────────────
  await step('DataModificationDS 方法列表', async () => {
    return page.evaluate(() => {
      const ds = window._G?.gameInstance?.getInjector?.()?.getInstance?.('DataModificationDS');
      if (!ds) return { error: 'not found' };
      const proto = Object.getPrototypeOf(ds) || {};
      return { methods: Object.getOwnPropertyNames(proto).filter(k=>typeof ds[k]==='function') };
    });
  });

  // ── STEP 4: FUI scene 全扫描 — gm/debug/test 节点 ────────────────────────
  await step('FUI scene — gm/debug/test 相关节点', async () => {
    return page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const results = [];
      function scan(node, path, depth) {
        if (!node || depth > 12) return;
        const n = node.name || '';
        if (/gm|debug|test|GM|Debug|Test|battle|Battle/i.test(n)) {
          results.push({ path, visible: node.visible, ctor: node.constructor?.name });
        }
        const cnt = node.numChildren || 0;
        for (let i = 0; i < cnt; i++) {
          const c = node.getChildAt(i);
          if (c) scan(c, `${path}.${c.name||'?'}`, depth + 1);
        }
      }
      scan(groot, 'groot', 0);
      return results;
    });
  });

  // ── STEP 5: mainView 所有顶层子节点 ──────────────────────────────────────
  await step('mainView 顶层子节点', async () => {
    return page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const mv = groot?.getChildByPath?.('launchScene.viewLayer.mainView');
      if (!mv) return { error: 'no mainView' };
      const children = [];
      for (let i=0; i<mv.numChildren; i++) {
        const c = mv.getChildAt(i);
        children.push({ i, name: c.name, visible: c.visible, ctor: c.constructor?.name, numChildren: c.numChildren });
      }
      return children;
    });
  });

  // ── STEP 6: 全场景 Component 名扫描 ─────────────────────────────────────
  await step('全场景 Component — gm/debug/battle/test 相关', async () => {
    return page.evaluate(() => {
      const results = new Set();
      function scan(node, depth) {
        if (!node || depth > 14) return;
        for (const c of (node._components || [])) {
          const name = c?.constructor?.name ?? '';
          if (/gm|Gm|GM|debug|Debug|test|Test|battle|Battle|fight|Fight/i.test(name)
              && !['GButton','GLabel','GTextField','GComponent','GObject'].includes(name)) {
            results.add(name);
          }
        }
        for (const child of (node.children || [])) scan(child, depth+1);
      }
      scan(window.cc.director.getScene(), 0);
      return [...results].sort();
    });
  });

  // ── STEP 7: 键盘快捷键尝试 ───────────────────────────────────────────────
  await step('尝试键盘快捷键打开 GM 面板', async () => {
    for (const key of ['g', 'G', '`', 'F1', 'F2']) {
      await page.keyboard.press(key);
      await page.waitForTimeout(200);
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'reports/screenshots/bsim_01_hotkey.png' });

    return page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const vl = groot?.getChildByPath?.('launchScene.viewLayer');
      const popups = [], views = [];
      for (let i=0; i<(pl?.numChildren||0); i++) { const c=pl.getChildAt(i); if(c.visible) popups.push(c.name); }
      for (let i=0; i<(vl?.numChildren||0); i++) { const c=vl.getChildAt(i); if(c.visible) views.push(c.name); }
      return { popups, views };
    });
  });

  // ── STEP 8: 尝试 cc.game canvas 长按（某些 GM 面板用长按触发）─────────────
  await step('尝试 canvas 特定角落长按（GM 触发手势）', async () => {
    const canvas = await page.evaluate(() => {
      const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
      const r = c?.getBoundingClientRect();
      return r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    });
    if (!canvas) return { error: 'no canvas' };

    // 尝试左上角、右上角、左下角长按
    for (const [fx, fy] of [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.5, 0.5]]) {
      const x = canvas.left + canvas.width * fx;
      const y = canvas.top + canvas.height * fy;
      await page.touchscreen.tap(x, y);
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'reports/screenshots/bsim_02_tap.png' });

    return page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const popups = [];
      for (let i=0; i<(pl?.numChildren||0); i++) { const c=pl.getChildAt(i); if(c.visible) popups.push(c.name); }
      return { popups };
    });
  });

  // ── STEP 9: 尝试通过 _G 直接调用 GM 入口 ────────────────────────────────
  await step('尝试 _G / window 全局 GM 相关对象', async () => {
    return page.evaluate(() => {
      const found = [];
      for (const key of Object.keys(window)) {
        if (/gm|GM|battle|Battle|debug|Debug|test|Test/i.test(key)) {
          found.push({ key, type: typeof window[key] });
        }
      }
      // _G 内部
      const gKeys = Object.keys(window._G || {});
      // 看看 _G.gameInstance 上有什么
      const giKeys = Object.keys(window._G?.gameInstance || {}).slice(0, 20);
      return { windowMatches: found.slice(0, 20), _G: gKeys, gameInstance: giKeys };
    });
  });

  // ── STEP 10: 如果已经有 GM 面板打开，dump 其节点树 ─────────────────────
  await step('dump 当前所有可见 popupLayer 节点树（若 GM 已打开）', async () => {
    return page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist; while(groot?._parent) groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const result = [];
      for (let i=0; i<(pl?.numChildren||0); i++) {
        const p = pl.getChildAt(i);
        if (!p.visible) continue;
        const children = [];
        for (let j=0; j<p.numChildren; j++) {
          const c = p.getChildAt(j);
          children.push({ name: c.name, visible: c.visible, ctor: c.constructor?.name, numChildren: c.numChildren });
        }
        result.push({ name: p.name, ctor: p.constructor?.name, children });
      }
      return result;
    });
  });

  // ── STEP 11: 尝试找 BattleModel / BattleResult ─────────────────────────
  await step('BattleModel / BattleResult 相关 DI model', async () => {
    return page.evaluate(() => {
      const ctxInj = window._G?.gameInstance?._context?._injector;
      if (!ctxInj) return { error: 'no injector' };
      const results = [];
      for (const ic of (ctxInj._singletonArr || [])) {
        try {
          const res = ic._result;
          if (!res) continue;
          for (const rk of Object.getOwnPropertyNames(res)) {
            const v = res[rk];
            const name = v?.constructor?.name ?? '';
            if (/battle|Battle|fight|Fight|combat|Combat|result|Result|log|Log/i.test(name)) {
              const keys = Object.getOwnPropertyNames(v).slice(0, 20);
              results.push({ name, keys });
            }
          }
        } catch {}
      }
      return results;
    });
  });

  await page.screenshot({ path: 'reports/screenshots/bsim_final.png' });
  console.log('\n✓ 探查完毕，截图在 reports/screenshots/bsim_*.png');
  console.log('注意：若 GM 面板没有通过代码打开，需要手动告知打开方式（按钮位置或调用路径）');

  await page.waitForTimeout(5000);
  await browser.close();
})().catch(e => { console.error('FATAL:', e); process.exit(1); });
