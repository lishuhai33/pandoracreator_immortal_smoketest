/**
 * Pandora 冒烟测试入口
 *
 * 架构说明：
 *   - 整套用例串行执行，共用同一个浏览器实例（不重启）
 *   - 每个功能的测试逻辑放在 features/ 目录下独立文件中
 *   - 新增功能：在 features/ 创建文件，在下方 register 一行即可
 *
 * 新增功能测试步骤：
 *   1. 在 tests/features/ 创建新文件，导出 register(test, getPage, expect)
 *   2. 在本文件 require 并调用 register
 */
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { launchBrowser, GAME_URL, closeAllPopups, recoverToMainView, setTestInfo, startErrViewWatcher, stopErrViewWatcher, wasErrViewSeen, getLastScreenshotPath } = require('./helpers');

const ACCOUNT_ID_FILE = path.join(__dirname, '..', '.smoke_account_id');
const LOCK_FILE = path.join(__dirname, '..', '.smoke_running');
const ACCOUNT_MAX_AGE_MS = 120 * 60 * 1000; // 2 小时内的文件视为本次测试会话产生（全套测试约 20 分钟）

// 文件格式 "<timestamp_ms>:<accountId>"，用时间戳判断是否同一次测试会话
function readAccountFile() {
  try {
    const raw = fs.readFileSync(ACCOUNT_ID_FILE, 'utf8').trim();
    const colon = raw.indexOf(':');
    if (colon < 1) return null;
    const timestamp = parseInt(raw.slice(0, colon));
    const id = raw.slice(colon + 1);
    if (!id || isNaN(timestamp) || Date.now() - timestamp > ACCOUNT_MAX_AGE_MS) return null;
    return { timestamp, id };
  } catch { return null; }
}

const registerSetup            = require('./features/setup');
const registerAudioSettings    = require('./features/audioSettings');
const registerPopupInspect     = require('./features/popupInspection');
const registerFunctionTrailer  = require('./features/functionTrailer');
const registerGmTools          = require('./features/gmTools');
const registerGmSetRealm       = require('./features/gmSetRealm');
const registerShenyouTaixu     = require('./features/shenyouTaixu');
const registerRealmCultivation = require('./features/realmCultivation');
const registerIdleReward       = require('./features/idleReward');
const registerPlayerRename     = require('./features/playerRename');
const registerTalismanForge    = require('./features/talismanForge');
const registerQuestReward      = require('./features/questReward');
const registerBoxOpen          = require('./features/boxOpen');
const registerChat             = require('./features/chat');
const registerPet             = require('./features/pet');
const registerPetCapture      = require('./features/petCapture');
const registerMainStoryBattle  = require('./features/mainStoryBattle');
const registerTalismanDraw     = require('./features/talismanDraw');
const registerMagic            = require('./features/magic');
const registerMount            = require('./features/mount');
const registerCompanion        = require('./features/companion');
const registerSect             = require('./features/sect');
const registerArena            = require('./features/arena');
const registerClimbingTower    = require('./features/climbingTower');
const registerDemonKing        = require('./features/demonKing');
const registerWorldBoss        = require('./features/worldBoss');
const registerSevenDayLogin    = require('./features/sevenDayLogin');
const registerSuperGiftPack    = require('./features/superGiftPack');
const registerDailyTask        = require('./features/dailyTask');
const registerRushTrail        = require('./features/rushTrail');

// ── 共享浏览器实例 ─────────────────────────────────────────────────────────────
let browser, _page;
let _savedAccountId = null;
const getPage = () => _page;
const setSavedAccountId = (id) => {
  _savedAccountId = id;
  process.env.SMOKE_ACCOUNT_ID = id; // 跨 VM 重置持久化（process.env 不受模块重评估影响）
  try { fs.writeFileSync(ACCOUNT_ID_FILE, `${Date.now()}:${id}`, 'utf8'); } catch {}
};

// 非 serial 模式：一个用例失败不会连带跳过后续，workers:1 保证顺序执行
test.describe('Immotal 冒烟测试', () => {

  test.beforeAll(async () => {
    // Worker 重启有两种情况：
    //   有锁文件 → worker crash 重启，ACCOUNT_ID_FILE 完好，直接复用
    //   无锁文件但 ACCOUNT_ID_FILE 极新（5分钟内） → afterAll 已清锁、但属于本轮 worker 干净重启
    //   无锁文件且账号不新鲜 → 真正的新一轮测试会话
    const isWorkerRestart = fs.existsSync(LOCK_FILE);
    if (isWorkerRestart) {
      console.log('[BeforeAll] Worker 重启恢复（锁文件存在），保留 accountId 继续上轮会话');
    } else {
      const RECENT_MS = ACCOUNT_MAX_AGE_MS; // 2小时内均视为本轮会话（防 worker 重启后账号文件被误删）
      let preserved = false;
      try {
        const raw = fs.readFileSync(ACCOUNT_ID_FILE, 'utf8').trim();
        const colon = raw.indexOf(':');
        if (colon > 0) {
          const ts = parseInt(raw.slice(0, colon));
          const id = raw.slice(colon + 1);
          if (id && !isNaN(ts) && Date.now() - ts < RECENT_MS) {
            preserved = true;
            console.log('[BeforeAll] Worker 干净重启（账号2小时内），复用 accountId:', id);
          }
        }
      } catch {}
      if (!preserved) {
        try { fs.unlinkSync(ACCOUNT_ID_FILE); } catch {}
        console.log('[BeforeAll] 新测试会话开始，清除上轮 accountId');
      }
    }
    fs.writeFileSync(LOCK_FILE, `${Date.now()}`, 'utf8');

    // 清理上轮截图（只保留本轮）
    const ssDir = path.join(__dirname, '..', 'reports', 'screenshots');
    if (fs.existsSync(ssDir)) {
      for (const f of fs.readdirSync(ssDir)) {
        try { fs.unlinkSync(path.join(ssDir, f)); } catch {}
      }
    }
    ({ browser, page: _page } = await launchBrowser());
    // 监听页面主框架导航，追踪意外页面跳转
    _page.on('framenavigated', (frame) => {
      if (frame === _page.mainFrame()) {
        console.log(`[NAV] 主框架导航: ${frame.url()}`);
      }
    });
    await _page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
  });

  test.afterAll(async () => {
    try { fs.unlinkSync(LOCK_FILE); } catch {}
    await browser.close();
  });

  // ── 失败时：停止 watcher + 截图 + 打印游戏状态；恢复统一由下一个用例的 beforeEach 负责 ──────────
  test.afterEach(async ({ }, testInfo) => {
    stopErrViewWatcher();

    // 若用例断言通过，但期间出现过 errview（已被 watcher 关闭），标记为「异常」
    if (testInfo.status === 'passed' && wasErrViewSeen()) {
      testInfo.annotations.push({ type: 'errview', description: '测试期间出现游戏错误弹窗，已自动关闭，结果标记为「异常」' });
      console.warn(`[AfterEach] "${testInfo.title}" 出现 errview，断言通过但标记为异常`);
      return; // 不需要走失败截图流程
    }

    if (testInfo.status !== 'passed' && testInfo.status !== 'skipped') {
      console.log(`\n[AfterEach] "${testInfo.title}" accountId=${_savedAccountId}`);
      const page = getPage();
      if (!page) return;
      const screenshot = await page.screenshot({ fullPage: false }).catch(() => null);
      if (screenshot) {
        await testInfo.attach('failure-screenshot', { body: screenshot, contentType: 'image/png' });
      } else {
        // 页面已崩溃/关闭时，用最后一次 takeScreenshot 保存的文件兜底
        const lastPath = getLastScreenshotPath();
        if (lastPath && fs.existsSync(lastPath)) {
          try {
            const buf = fs.readFileSync(lastPath);
            await testInfo.attach('failure-screenshot-last', { body: buf, contentType: 'image/png' });
            console.log(`[AfterEach] 页面已关闭，使用最后步骤截图: ${path.basename(lastPath)}`);
          } catch {}
        }
      }
      // 打印失败时游戏状态，方便排查
      const gameState = await page.evaluate(() => {
        try {
          function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
          const glist = findNode(window.cc?.director?.getScene?.(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
          let groot = glist; while (groot?._parent) groot = groot._parent;
          const vl = groot?.getChildByPath?.('launchScene.viewLayer');
          const pl = groot?.getChildByPath?.('launchScene.popupLayer');
          const views = []; for (let i = 0; i < (vl?.numChildren ?? 0); i++) { const c = vl.getChildAt(i); if (c.visible) views.push(c.name); }
          const popups = []; for (let i = 0; i < (pl?.numChildren ?? 0); i++) { const c = pl.getChildAt(i); if (c.visible) popups.push(c.name); }
          const mainViewVisible = !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
          return { mainViewVisible, views, popups, grootFound: !!groot };
        } catch (e) { return { error: e.message }; }
      }).catch(e => ({ error: e.message }));
      console.log(`\n[AfterEach] "${testInfo.title}" 失败 | 游戏状态: ${JSON.stringify(gameState)}`);
      console.log(`[AfterEach] 不重启浏览器，由下一个用例的 beforeEach 恢复游戏状态`);
    }
  });

  // ── 每个用例前兜底：始终调用 recoverToMainView 确认游戏在稳定的主界面 ──────────
  test.beforeEach(async ({ }, testInfo) => {
    setTestInfo(testInfo);
    // 若模块变量被 Playwright VM 上下文重置，从 process.env / 磁盘文件恢复
    if (!_savedAccountId) {
      const envId = process.env.SMOKE_ACCOUNT_ID;
      if (envId) {
        _savedAccountId = envId;
        console.log(`[BeforeEach] accountId 从 process.env 恢复: ${envId}`);
      } else {
        const rec = readAccountFile();
        if (rec?.id) {
          _savedAccountId = rec.id;
          console.log(`[BeforeEach] accountId 从文件恢复: ${rec.id}`);
        }
      }
    }
    console.log(`[BeforeEach] "${testInfo.title}" accountId=${_savedAccountId} hasPage=${!!getPage()}`);
    if (!_savedAccountId) return; // TC-01~06 登录前不检查
    const page = getPage();
    if (!page) return;
    console.log(`[PreTest] "${testInfo.title}" 前检查游戏状态...`);
    await recoverToMainView(page, _savedAccountId);
    console.log(`[PreTest] "${testInfo.title}" 游戏就绪`);
    startErrViewWatcher(page);
  });


  // ── 注册各功能测试 ─────────────────────────────────────────────────────────
  // TC-01~06: 基础环境 — 页面 200、引擎启动、Canvas 渲染、无 404、可交互、登录选服
  registerSetup(test, getPage, expect, (id) => { setSavedAccountId(id); });
  // TC-06b: 音频设置 — 进入设置关闭背景音乐，避免测试过程音乐干扰
  registerAudioSettings(test, getPage, expect);
  // TC-07: 弹窗结构巡检 — 遍历已知弹窗，验证节点结构完整
  registerPopupInspect(test, getPage, expect);
  // TC-08: 功能预告弹窗 — 打开功能预告、验证内容展示、关闭
  registerFunctionTrailer(test, getPage, expect);
  // TC-09: GM 工具 — 添加钻石 10 万、灵石 10 万、修炼经验 9999，为后续用例备资源
  registerGmTools(test, getPage, expect);
  // TC-10: 炼器抽奖 — 进入炼器界面、单抽、十连抽、查看概率、切换卡池、返回主界面
  registerTalismanDraw(test, getPage, expect);
  // // TC-11: 神游太虚 — 打开神识升级界面、点击升级、验证升级成功弹窗、返回主界面
  // registerShenyouTaixu(test, getPage, expect);
  // TC-12: 境界修炼 — 单点修炼填满经验条、渡劫到炼气期、长按修炼升到炼气三层
  registerRealmCultivation(test, getPage, expect);
  // TC-GM-REALM: GM 直接设置境界到 Realm_30（调试高境界用例时取消注释）
  registerGmSetRealm(test, getPage, expect);
    // TC-18: 神通 — GM 添加 → 解锁 → 上阵 → 突破 → 切换炼体 → 返回主界面
  registerMagic(test, getPage, expect);
  // TC-13: 法宝锻造与布阵 — 进入法宝视图、触发锻造、收取结果、布阵设置、返回主界面
  registerTalismanForge(test, getPage, expect);
  // TC-19: 道侣 — GM 添加 → 解锁 → 上阵 → 传功 → 赠礼 → 突破 → 切磋 → 返回主界面
  registerCompanion(test, getPage, expect);
  // TC-20: 宠物 — GM添加 → 布阵 → 养成(升级+洗髓) → 合宠 → 炼宠 → 重置 → 放生 → 返回
  registerPet(test, getPage, expect);
  // TC-11: 主线战斗 — 连打两次关卡（第二次为境界前置）
  registerMainStoryBattle(test, getPage, expect);
  // TC-14: 玩家改名 — 输入新名、扣钻石费、PlayerFacade model 及弹窗 UI 同步验证
  registerPlayerRename(test, getPage, expect);
  // TC-15: 任务奖励领取 — 打开任务面板、领取已完成任务奖励、关闭面板
  registerQuestReward(test, getPage, expect);
  // TC-16: 宝箱开启 — 打开宝箱面板、开启宝箱、关闭奖励弹窗、关闭面板
  registerBoxOpen(test, getPage, expect);
  // TC-17: 聊天界面 — 打开聊天、发送测试消息、关闭界面
  registerChat(test, getPage, expect);
  // TC-32: 坐骑 — GM 添加 item_mount_1 x10 → 解锁 → 骑乘 → 升星 → 切换 → 返回
  registerMount(test, getPage, expect);
  // TC-21: 宠物捕捉 — GM加道具 → 捕捉页签 → 免费刷新 → 普通刷新 → 第三葫芦捕捉×2 → 返回
  registerPetCapture(test, getPage, expect);
  // TC-23: 宗门 — 创建→捐献→商店→委托→大厅→挑战→排行→返回
  registerSect(test, getPage, expect);
  // TC-24: 竞技场 — 挑战→商店→奖励→战报→玩家详情→切磋→返回
  registerArena(test, getPage, expect);
  // TC-25: 爬塔 — 挑战→排行榜→成就→记录→返回
  registerClimbingTower(test, getPage, expect);
  // TC-26: 妖王挑战 — 挑战→扫荡→右箭头→返回
  registerDemonKing(test, getPage, expect);
  // TC-27: 世界Boss — 讨伐→退出→结算→宝箱→奖励→排行→怪物→返回
  registerWorldBoss(test, getPage, expect);
  // TC-28: 七日登录 — 点击七日登录按钮，领取第1天奖励，关闭弹窗
  registerSevenDayLogin(test, getPage, expect);
  // TC-29: 超值礼包 — 点开礼包列表，逐个基金查看，有可领奖励则一键领取
  registerSuperGiftPack(test, getPage, expect);
  // TC-31: 日常任务奖励领取 — 打开任务面板、领取所有可领取奖励、关闭面板
  registerDailyTask(test, getPage, expect);
  // TC-30: 挂机奖励 — 领取挂机奖励 + 快速扫荡
  registerIdleReward(test, getPage, expect);
  // TC-33: 游历 — 转盘2次→领广告次数用2次→天赋→成就→进度奖励→地图→返回
  registerRushTrail(test, getPage, expect);

});
