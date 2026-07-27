/**
 * 共享工具函数，供所有 spec 文件复用。
 */
const { chromium } = require('@playwright/test');
const fs = require('fs');

const GAME_URL = process.env.GAME_URL || 'http://localhost:7456';

// 当前用例的 testInfo，由 smoke.spec.js beforeEach 通过 setTestInfo 注入
let _testInfo = null;
let _lastScreenshotPath = null;
function setTestInfo(ti) { _testInfo = ti; _lastScreenshotPath = null; }
function getLastScreenshotPath() { return _lastScreenshotPath; }

// ── errview 后台轮询 watcher ─────────────────────────────────────────────────
// 每个用例前启动，afterEach 后停止。
// 发现 errview 立即截图 attach 报告 + 尝试关闭；关不掉的记录到 _errviewUnresolved。
let _watcherActive = false;
let _errviewUnresolved = false; // 供 recoverToMainView 判断是否需要重载
let _errviewSeen = false;       // 当前用例期间是否出现过 errview（不论能否关闭）

function startErrViewWatcher(page) {
  _watcherActive = true;
  _errviewUnresolved = false;
  _errviewSeen = false;
  _runErrViewWatcher(page);
}

function stopErrViewWatcher() {
  _watcherActive = false;
}

function hasUnresolvedErrView() {
  return _errviewUnresolved;
}

function wasErrViewSeen() {
  return _errviewSeen;
}

async function _runErrViewWatcher(page) {
  let seq = 0;
  while (_watcherActive) {
    await new Promise(r => setTimeout(r, 2000));
    if (!_watcherActive) break;
    try {
      const visible = await page.evaluate(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          const pl=groot?.getChildByPath?.('launchScene.popupLayer');
          for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.name==='errview'&&c.visible)return true;}
          return false;
        } catch{return false;}
      }).catch(()=>false);

      if (!visible) { _errviewUnresolved = false; continue; }

      // errview 出现：标记 + 截图 attach 报告
      _errviewSeen = true;
      seq++;
      const label = `errview-watcher-${seq}`;
      console.warn(`[ErrWatcher] errview 出现（seq=${seq}），截图中...`);
      await attachScreenshot(page, label);

      // 尝试关闭（优先找 X 按钮，兜底点弹窗本身）
      const closeDbg = await page.evaluate(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          // FUI 节点 children 属性可能为空，用 getChildAt 版兜底
          function findNodeGC(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;const cnt=r.numChildren||0;for(let i=0;i<cnt;i++){const c=r.getChildAt(i);if(!c)continue;const f=findNodeGC(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          const pl=groot?.getChildByPath?.('launchScene.popupLayer');
          for(let i=0;i<(pl?.numChildren||0);i++){
            const child=pl.getChildAt(i);
            if(child.name!=='errview'||!child.visible)continue;
            const kids=[];for(let k=0;k<(child.numChildren||0);k++){const kc=child.getChildAt(k);kids.push(kc.name);}
            for(const n of['closeBtn','btn_close','btnClose','close_btn','btn_x','btnX','x_btn','closeButton','close','btn_ok','btnOk','btnConfirm','btn_confirm','btn_cancel','btnCancel','confirm','cancel']){
              const btn=findNodeGC(child,n,0);
              if(btn){groot.inputProcessor?.simulateClick(btn);return {clicked:n,kids};}
            }
            groot.inputProcessor?.simulateClick(child);
            return {clicked:'self',kids};
          }
          return {clicked:'none'};
        } catch(e){return {err:e.message};}
      }).catch(e=>({err:e.message}));
      console.warn(`[ErrWatcher] 关闭尝试结果: ${JSON.stringify(closeDbg)}`);

      await new Promise(r => setTimeout(r, 1000));

      const stillVisible = await page.evaluate(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          const pl=groot?.getChildByPath?.('launchScene.popupLayer');
          for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.name==='errview'&&c.visible)return true;}
          return false;
        } catch{return false;}
      }).catch(()=>false);

      if (stillVisible) {
        console.warn(`[ErrWatcher] errview 无法关闭，标记 unresolved，等待 recoverToMainView 重载页面`);
        _errviewUnresolved = true;
      } else {
        console.warn(`[ErrWatcher] errview 已关闭`);
        _errviewUnresolved = false;
      }
    } catch { /* page 关闭或导航中，忽略 */ }
  }
}

/**
 * 截图存文件（不进报告），用于日常步骤存档。
 */
async function takeScreenshot(page, name) {
  const filePath = `reports/screenshots/${name}.png`;
  try { await page.screenshot({ path: filePath }); _lastScreenshotPath = filePath; } catch {}
}

/**
 * 截图并 attach 到报告，仅在异常时调用。
 */
async function attachScreenshot(page, name) {
  const filePath = `reports/screenshots/${name}.png`;
  try {
    await page.screenshot({ path: filePath });
    if (_testInfo) {
      const buf = fs.readFileSync(filePath);
      await _testInfo.attach(name, { body: buf, contentType: 'image/png' });
    }
  } catch {}
}

async function handleErrView(page, label) {
  const visible = await page.evaluate(() => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.name==='errview'&&c.visible)return true;}
      return false;
    } catch{return false;}
  }).catch(()=>false);
  if (!visible) return;

  // errview 出现：标记（供 afterEach wasErrViewSeen() 使用）
  _errviewSeen = true;
  const ssName = `errview-${(label||'').replace(/[/.]/g,'-') || 'unknown'}`;
  await attachScreenshot(page, ssName);
  console.warn(`[ErrView] 游戏错误弹窗出现 [${label||''}]，截图已 attach 到报告`);

  const closeDbg = await page.evaluate(() => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      function findNodeGC(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;const cnt=r.numChildren||0;for(let i=0;i<cnt;i++){const c=r.getChildAt(i);if(!c)continue;const f=findNodeGC(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){
        const child=pl.getChildAt(i);
        if(child.name!=='errview'||!child.visible)continue;
        const kids=[];for(let k=0;k<(child.numChildren||0);k++){const kc=child.getChildAt(k);kids.push(kc.name);}
        for(const n of['closeBtn','btn_close','btnClose','close_btn','btn_x','btnX','x_btn','closeButton','close','btn_ok','btnOk','btnConfirm','btn_confirm','btn_cancel','btnCancel','confirm','cancel']){
          const btn=findNodeGC(child,n,0);
          if(btn){groot.inputProcessor?.simulateClick(btn);return {clicked:n,kids};}
        }
        groot.inputProcessor?.simulateClick(child);
        return {clicked:'self',kids};
      }
      return {clicked:'none'};
    } catch(e){return {err:e.message};}
  }).catch(e=>({err:e.message}));
  console.warn(`[ErrView] 关闭尝试: ${JSON.stringify(closeDbg)}`);
  await page.waitForTimeout(800);

  const stillVisible = await page.evaluate(() => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.name==='errview'&&c.visible)return true;}
      return false;
    } catch{return false;}
  }).catch(()=>false);
  if (stillVisible) {
    console.warn(`[ErrView] 错误弹窗无法关闭 [${label||''}]，继续执行（WorldBoss 等持续性错误）`);
    return;
  }
  console.warn(`[ErrView] 错误弹窗已关闭，继续执行`);
}

async function gc(page, path) {
  await page.evaluate((p) => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const gobj = groot?.getChildByPath?.(p);
    if (gobj) groot.inputProcessor?.simulateClick(gobj);
  }, path);
  await handleErrView(page, path.split('.').pop());
}

async function isVisible(page, popupPath) {
  return page.evaluate((pp) => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const p = groot?.getChildByPath?.(pp);
    return !!(p && p.visible);
  }, popupPath);
}

async function closePopup(page, popupPath) {
  await page.evaluate((pp) => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const popup = groot?.getChildByPath?.(pp);
    if (!popup) return;
    const btn = popup.getChildByPath?.('popupFrame.btnClose')
      || popup.getChildByPath?.('commonBg.btnClose')
      || popup.getChild?.('btnClose')
      || popup.getChild?.('btn_close');
    if (btn) groot.inputProcessor?.simulateClick(btn);
  }, popupPath);
}

/** 关闭 popupLayer 里所有可见弹窗，excludeName 的弹窗保留 */
async function closeAllPopups(page, excludeName = '') {
  // 第一次扫描：先跳过动画（getRewardPopup 需点一次跳过动画）
  await page.evaluate((excl) => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const popupLayer = groot?.getChildByPath?.('launchScene.popupLayer');
    if (!popupLayer) return;
    for (let i = 0; i < (popupLayer.numChildren || 0); i++) {
      const child = popupLayer.getChildAt(i);
      if (!child || !child.visible || child.name === excl) continue;
      if (child.name === 'getRewardPopup') {
        // 点 listRelic 跳过动画（若动画未完成）或直接关闭
        const list = child.getChild?.('listRelic');
        if (list) groot.inputProcessor?.simulateClick(list);
        continue;
      }
      if (child.name === 'petGet') {
        // stage-level touch 监听器，simulateClick 无效，跳过留给外部 touchscreen.tap
        continue;
      }
      if (child.name === 'storyChapterUnlock') {
        // 「稍等片刻」按钮名为 btn_cancel，「即刻前往」为 btn_confirm（不能点）
        const btn = child.getChild?.('btn_cancel');
        if (btn) groot.inputProcessor?.simulateClick(btn);
        continue;
      }
      const closeBtn = child.getChildByPath?.('popupFrame.btnClose')
        || child.getChildByPath?.('commonBg.btnClose')
        || child.getChildByPath?.('backFrame.btnBack')
        || child.getChildByPath?.('backFrame.btnClose')
        || child.getChild?.('btnClose')
        || child.getChild?.('btn_close')
        || child.getChild?.('btn_back')
        || child.getChild?.('btnBack')
        || child.getChild?.('btn_ok')
        || child.getChild?.('btnOk');
      if (closeBtn) groot.inputProcessor?.simulateClick(closeBtn);
    }
  }, excludeName);
  // 读取 storyChapterUnlock 诊断数据（若存在）
  const storyDiag = await page.evaluate(() => { const d = window.__storyChapterDiag; window.__storyChapterDiag = null; return d; }).catch(() => null);
  if (storyDiag) console.log('[closeAllPopups] storyChapterUnlock nodes:', JSON.stringify(storyDiag.slice(0, 30)));
  await page.waitForTimeout(600);
  // 第二次扫描：getRewardPopup 若还在则再点一次（动画已跳过，这次真正关闭）
  await page.evaluate((excl) => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const popupLayer = groot?.getChildByPath?.('launchScene.popupLayer');
    if (!popupLayer) return;
    for (let i = 0; i < (popupLayer.numChildren || 0); i++) {
      const child = popupLayer.getChildAt(i);
      if (!child || !child.visible || child.name === excl) continue;
      if (child.name === 'getRewardPopup') {
        const list = child.getChild?.('listRelic');
        if (list) groot.inputProcessor?.simulateClick(list);
      }
    }
  }, excludeName);
  await page.waitForTimeout(400);
}

/**
 * GM 工具：通过 DataModificationDS 直接调后端接口。
 * opType: 'addRewardItem'
 * params: { tag, num, type }
 */
async function gmAddReward(page, params) {
  return page.evaluate((params) => {
    return new Promise((resolve) => {
      try {
        const ds = _G?.gameInstance?.getInjector?.()?.getInstance?.('DataModificationDS');
        if (!ds) return resolve({ error: 'DataModificationDS not found' });
        ds.requestTestWithCall(
          'addRewardItem', params,
          () => resolve({ ok: true }),
          (code) => resolve({ error: `server error code=${code}` })
        );
      } catch (e) { resolve({ error: e.message }); }
    });
  }, params);
}

/**
 * GM 前置批量辅助：串行执行一组 GM 操作，任意一步失败直接 throw。
 * 每个 item 支持两种格式：
 *   { tag, num, type }                       → gmAddReward
 *   { opCode, debugType, jsonParam? }         → gmDispatch
 */
async function gmSetup(page, items) {
  for (const item of items) {
    let r;
    if (item.opCode !== undefined) {
      r = await gmDispatch(page, item.opCode, item.debugType, item.jsonParam ?? {});
    } else {
      r = await gmAddReward(page, item);
    }
    if (!r.ok) throw new Error(`GM setup 失败: ${JSON.stringify(item)} → ${r.error}`);
  }
}

/**
 * GM 工具：直接发送 opCode 数据包（用于 setRealmLv 等非 addRewardItem 类 GM 指令）。
 * opCode:   数值协议号，如 190101
 * debugType: GM 调试类型字符串，如 'setRealmLv'
 * jsonParam: 传给 debugType 的参数对象，如 { realmTag: 'Realm_30' }
 */
async function gmDispatch(page, opCode, debugType, jsonParam) {
  return page.evaluate(({ opCode, debugType, jsonParam }) => {
    return new Promise((resolve) => {
      try {
        const ds = _G?.gameInstance?.getInjector?.()?.getInstance?.('DataModificationDS');
        if (!ds) return resolve({ error: 'DataModificationDS not found' });

        const innerParam = { ...jsonParam, debugType };
        const params = {
          data: JSON.stringify({ debugType, jsonParam: JSON.stringify(innerParam) }),
          modifyClientData: [],
        };

        // 优先：requestTestWithCall 传入 debugType 作为方法名
        if (typeof ds.requestTestWithCall === 'function') {
          ds.requestTestWithCall(
            debugType, innerParam,
            () => resolve({ ok: true, method: 'requestTestWithCall' }),
            (code) => {
              // 备选：带完整 params 再试一次
              if (typeof ds.requestByOpCode === 'function') {
                ds.requestByOpCode(opCode, params,
                  () => resolve({ ok: true, method: 'requestByOpCode' }),
                  (c2) => resolve({ error: `code=${c2}`, method: 'requestByOpCode' })
                );
              } else {
                resolve({ error: `requestTestWithCall failed code=${code}` });
              }
            }
          );
          return;
        }

        // 兜底：枚举可能的 opCode 方法名
        for (const m of ['requestByOpCode', 'requestGm', 'sendGM', 'sendDebug']) {
          if (typeof ds[m] === 'function') {
            ds[m](opCode, params,
              () => resolve({ ok: true, method: m }),
              (c) => resolve({ error: `code=${c}`, method: m })
            );
            return;
          }
        }
        resolve({ error: 'no suitable method', available: Object.keys(ds).filter(k => typeof ds[k] === 'function') });
      } catch (e) { resolve({ error: e.message }); }
    });
  }, { opCode, debugType, jsonParam });
}

/** 等待游戏 splash 消失、引擎就绪 */
async function waitForGameReady(page) {
  await page.waitForSelector('#GameCanvas', { state: 'attached', timeout: 60_000 });
  await page.waitForFunction(() => {
    const splash = document.getElementById('splash');
    if (!splash) return true;
    const s = window.getComputedStyle(splash);
    return s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0';
  }, { timeout: 90_000 });
}

/**
 * 等待游戏回到主界面（含选服/登录流程）。
 *
 * 调用前页面必须已经在 GAME_URL（可以是初次加载，也可以是 page.goto 后）。
 * 游戏不会自行重载页面，所有重载均由测试代码的 page.goto 触发。
 * Step 5 稳定期：若暂时未在主界面则重置计时，不触发重新登录。
 */
async function recoverToMainView(page, savedAccountId) {
  // 先等游戏 HTML 层就绪（处理 page navigation 黑屏/加载中阶段）
  // 已在主界面时条件立即通过，无额外耗时
  await waitForGameReady(page).catch(() => {});

  // Step 0: 若检测到战斗层、游戏错误弹窗、或 watcher 标记的无法关闭 errview，强制重载页面
  const inBattleOrError = await page.evaluate(() => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if(!groot)return false;
      const vl=groot.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.name==='battleRootLayer'&&c.visible)return true;}
      const pl=groot.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.name==='errview'&&c.visible)return true;}
      return false;
    } catch{return false;}
  }).catch(()=>false);

  if (inBattleOrError) {
    console.log('[recoverToMainView] 检测到战斗层/游戏错误弹窗，强制重载页面...');
    _errviewUnresolved = false;
    await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
    // 等引擎完全初始化（splash 消失），确保选服界面已就绪
    await waitForGameReady(page);
    await page.waitForTimeout(500);
  }

  // Step 1: 等 cc 可用，同时等主界面或服务器列表之一出现
  await page.waitForFunction(() => {
    try {
      if (!window.cc?.director?.getScene) return false;
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if (groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible) return true;
      if (glist?.numItems > 0) return true;
      return false;
    } catch { return false; }
  }, null, { timeout: 90_000 });

  // Step 2: 判断当前在哪个界面
  const { atMain, hasServerList } = await page.evaluate(() => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return {
        atMain: !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible),
        hasServerList: !!(glist?.numItems > 0),
      };
    } catch { return { atMain: false, hasServerList: false }; }
  }).catch(() => ({ atMain: false, hasServerList: false }));

  // Step 3: 若需要登录
  if (!atMain && hasServerList && savedAccountId) {
    console.log(`[recoverToMainView] ⚑ 游戏重启后重新登录老账号: ${savedAccountId}`);
    await page.waitForFunction(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        if(!glist?.numItems)return false;
        for(let i=0;i<glist.numItems;i++){if(glist.getChildAt(i)?.getChild?.('name')?.text==='lidongliang1')return true;}
        return false;
      } catch { return false; }
    }, null, { timeout: 30_000 });

    // 选服 lidongliang1（最多重试 3 次，每次验证是否真的选中）
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        for(let i=0;i<(glist?.numItems||0);i++){const item=glist.getChildAt(i);if(item?.getChild?.('name')?.text==='lidongliang1'){item._node.emit('fui_click',item._node);return;}}
      });
      await page.waitForTimeout(800);
      const sel = await page.evaluate(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const sp=findNode(window.cc.director.getScene(),'serverPanel',0);
          return findNode(findNode(sp,'n4',0),'name',0)?._components?.find(c=>c?.constructor?.name==='Label')?.string??null;
        } catch{return null;}
      }).catch(()=>null);
      if (sel === 'lidongliang1') { console.log('[recoverToMainView] 选服已确认'); break; }
      console.warn(`[recoverToMainView] 选服验证失败(当前=${sel})，重试 attempt=${attempt+1}`);
    }
    await page.waitForTimeout(200);

    // 点 START
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      glist?._parent?._parent?.getChild?.('btnStart')?._node?.emit('fui_click');
    });
    await page.waitForTimeout(2000);

    // 等登录弹窗
    await page.waitForFunction(() => {
      try {
        if (!window.cc?.director?.getScene) return false;
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const inp=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
        return inp&&inp.width>10;
      } catch { return false; }
    }, null, { timeout: 60_000 });

    // 填账号
    await page.evaluate((acctId) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const inp=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
      if(inp)inp.text=acctId;
    }, savedAccountId);
    await page.waitForTimeout(1500);

    // 登录
    const loginResult = await page.evaluate((acctId) => {
      const devLogin=_G?.gameInstance?.getInjector?.()?.getInstance?.('DevLogin');
      if(!devLogin)return{error:'no devLogin'};
      if(typeof devLogin.requestLogin==='function'){devLogin.requestLogin({accountId:acctId,password:'1'});return{ok:true,method:'requestLogin'};}
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const popup=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup');
      for(const name of['btnLogin','btn_login','btnConfirm','btnOk']){const btn=findNode(popup,name,0);if(btn&&btn.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true,method:'btn:'+name};}}
      return{error:'login method not found'};
    }, savedAccountId);
    console.log('[recoverToMainView] 登录结果:', JSON.stringify(loginResult));

    // 等登录弹窗关闭
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>30)return null;if(r.name===n&&r.active)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      return !findNode(window.cc?.director?.getScene(),'inputName',0);
    }, null, { timeout: 60_000 });

    // 点进入游戏
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      glist?._parent?._parent?.getChild?.('btnEnterGame')?._node?.emit('fui_click');
    });
  }

  // Step 4: 等主界面出现
  await page.waitForFunction(() => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const mainView=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
      if(!mainView?.visible)return false;
      const funcList=mainView.getChildByPath?.('functionList.list');
      return funcList?funcList.numChildren>0:false;
    } catch { return false; }
  }, null, { timeout: 60_000 });

  // Step 5: 稳定期 — 主界面持续 1.5s 才继续；若暂时离开主界面则重置计时
  // 面板关闭只做一次（在进入循环前），避免每 200ms 重复 toggle 导致面板被来回打开
  let panelCloseAttempted = false;
  let stableStart = null;
  for (let i = 0; i < 300; i++) { // 最长 60s
    await page.waitForTimeout(200);
    const atMainNow = await page.evaluate(() => {
      try {
        if (!window.cc?.director?.getScene) return false;
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const mainView=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
        const funcList=mainView?.getChildByPath?.('functionList.list');
        return !!(mainView?.visible && funcList?.numChildren > 0);
      } catch { return false; }
    }).catch(() => false);

    if (atMainNow) {
      // 面板关闭仅执行一次：主界面首次出现时关闭所有展开的 loader_* 子面板
      // 不能在每次循环都关——会导致面板被反复 toggle（打开→关→打开→关）
      if (!panelCloseAttempted) {
        panelCloseAttempted = true;
        await page.evaluate(() => {
          try {
            function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
            const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
            let groot=glist;while(groot?._parent)groot=groot._parent;
            if(!groot)return;
            const mv = groot.getChildByPath?.('launchScene.viewLayer.mainView');
            if(!mv)return;
            const toggleMap = {
              loader_home:     'btn_home',
              loader_guild:    'btn_guild',
              loader_realm:    'btn_realm',
              loader_talisman: 'btn_talisman',
            };
            for(const [loaderName, btnName] of Object.entries(toggleMap)){
              // toggle 按钮 selected=true 表示面板已展开，比检查 _content2.numChildren 可靠
              // （GLoader 延迟卸载期间 numChildren 仍>0，会误判为"需要关闭"，反而把面板打开）
              const btn = mv.getChild?.(btnName);
              if(btn?.selected === true){
                groot.inputProcessor?.simulateClick(btn);
              }
            }
          } catch {}
        }).catch(() => {});
        await page.waitForTimeout(600); // 等关闭动画，再重新采样稳定性
        stableStart = null; // 重置计时，等面板收起后再开始计稳定时间
        continue;
      }

      if (!stableStart) stableStart = Date.now();
      if (Date.now() - stableStart >= 1500) {
        // 主界面稳定后清理残留弹窗，避免干扰下一个用例
        await closeAllPopups(page);
        await page.waitForTimeout(400);
        return;
      }
    } else {
      stableStart = null; // 重置计时，继续等待
    }
  }
  throw new Error('recoverToMainView: stability check timed out');
}

/**
 * 读取游戏内资源数量（用于 GM 操作前后对比）
 * type: 'Money' | 'Item' | 'Magic' | ...
 * tag:  资源 tag，如 'money_1'（钻石）, 'money_3'（灵石）, 'item_realmExp' 等
 */
/**
 * 等待进入战斗（处理中间关卡详情弹窗需要再点一次的情况）
 * 返回值: 'in_battle' | 'detail_popup'(已点击,继续等) | 'timeout'
 * 调用方在返回 'in_battle' 后可直接开始自动战斗逻辑；非 'in_battle' 时应跳过或 expect 失败。
 */
async function waitForBattleEntry(page, { timeout = 60_000, label = 'battle' } = {}) {
  const deadline = Date.now() + timeout;
  let state = 'waiting';
  let tick = 0;
  while (Date.now() < deadline) {
    await page.waitForTimeout(1000);
    state = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if (!groot) return 'waiting';
      if (groot.getChildByPath?.('launchScene.viewLayer.battleRootLayer.BattleLayersManager')) return 'in_battle';
      // 检测中间弹窗（关卡详情），若有战斗入口按钮则点击
      const pl = groot.getChildByPath?.('launchScene.popupLayer');
      for (let j = (pl?.numChildren ?? 0) - 1; j >= 0; j--) {
        const popup = pl.getChildAt(j);
        if (!popup?.visible) continue;
        for (const n of ['btn_challenge', 'btn_start', 'btn_fight', 'btn_enter']) {
          const btn = popup.getChild?.(n);
          if (btn?.visible && btn.touchable !== false) {
            groot.inputProcessor?.simulateClick(btn);
            return 'detail_popup';
          }
        }
      }
      return 'waiting';
    }).catch(() => 'waiting');
    if (state === 'in_battle') break;
    if (tick % 10 === 0) console.log(`[waitForBattleEntry:${label}] ${tick}s 状态=${state}`);
    tick++;
  }
  return state === 'in_battle' ? 'in_battle' : 'timeout';
}

async function getGameCount(page, type, tag) {
  return page.evaluate(({ type, tag }) => {
    try {
      const injector = _G?.gameInstance?.getInjector?.();
      const val = injector?.getInstance?.('CommonFacade')?.getCountByTypeAndTag?.(type, tag);
      return (typeof val === 'number') ? val : null;
    } catch { return null; }
  }, { type, tag });
}

/** 启动浏览器（整套用例共用一个实例） */
async function launchBrowser() {
  const browser = await chromium.launch({ channel: 'chrome', headless: false });
  const context = await browser.newContext({ viewport: { width: 720, height: 1280 }, hasTouch: true });
  const page = await context.newPage();
  return { browser, context, page };
}

module.exports = {
  GAME_URL,
  launchBrowser,
  waitForGameReady,
  recoverToMainView,
  setTestInfo,
  takeScreenshot,
  attachScreenshot,
  gc,
  isVisible,
  closePopup,
  closeAllPopups,
  gmAddReward,
  gmDispatch,
  gmSetup,
  getGameCount,
  handleErrView,
  startErrViewWatcher,
  stopErrViewWatcher,
  hasUnresolvedErrView,
  wasErrViewSeen,
  getLastScreenshotPath,
  waitForBattleEntry,
};
