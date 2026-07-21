# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# 运行完整冒烟测试（需游戏已在 http://localhost:7456 运行）
npx playwright test

# 只跑某个 feature 文件（注意：必须全套跑，单跑会因 TC-06 登录缺失导致 accountId=null 报错）
npx playwright test --grep "TC-18"

# 全流程流水线（SVN 更新 → 配置导出 → git pull → 等待预览服务 → 跑测试）
bash pipeline.sh
bash pipeline.sh --skip-svn --skip-mtool --skip-git   # 跳过更新步骤

# 查看 HTML 报告
open reports/smoke-report.html
open reports/playwright-report/index.html
```

游戏预览服务地址通过 `GAME_URL` 环境变量覆盖，默认 `http://localhost:7456`（CocosCreator 预览端口）。

---

## 架构

### 测试组织

所有用例在同一个浏览器实例中**串行**执行，共享单个 page 对象（`getPage()`）。入口是 `tests/smoke.spec.js`，每个功能是 `tests/features/` 下的独立文件，导出 `register(test, getPage, expect)`。

新增功能测试：在 `tests/features/` 创建文件 → 在 `smoke.spec.js` 顶部 `require` → 在 `describe` 块里调用 `register`。

**已激活用例（smoke.spec.js 中未注释）：**
TC-01~06（登录）、TC-09（GM资源）、TC-GM-REALM（境界）、TC-23（爬塔）、TC-24（妖王挑战）、TC-25（世界Boss）

### 用例失败恢复机制

- `afterEach`：停止 errview watcher → 失败时截图 attach 报告
- `beforeEach`：`recoverToMainView` → 检测战斗层/errview/unresolved → `page.goto` 重载 → 重新登录 → 等主界面稳定 → 启动新一轮 errview watcher

---

## FUI / GRoot 节点访问

游戏使用 FairyGUI，节点不在普通 DOM 里，必须通过 JS `page.evaluate()` 操作。

### 获取主 groot

```js
function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
let groot = glist; while (groot?._parent) groot = groot._parent;
// 之后用 groot.getChildByPath('launchScene.viewLayer.xxx')
```

部分独立 groot（如 `loader_talisman`）需要扫描全场景所有 `ScrollPane`，参见 `talismanForge.js` 中的 `scanGroots()` 模式。

### 点击节点

```js
groot.inputProcessor.simulateClick(node)  // 不能用 DOM click
```

`helpers.js` 的 `gc(page, path)` 是对主 groot 点击的快捷封装，点后自动调 `handleErrView`。

**禁止用 `page.mouse.click()` 连续点击**：FairyGUI 有点击冷却（>200ms），第一次触发后短间隔点击被忽略。始终用 `simulateClick` 或 `touchscreen.tap` + 至少 800ms 间隔。

### 深度查找（含 GLoader 穿透）

`getChildByPath` 不能跨 GLoader 边界，`loader_realm` 等节点内的按钮需用以下方式：

```js
// ① deepFUI（含 GLoader _content2 穿透）
function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}

// ② deepSearch（遍历 content/_content，最全面）
function deepSearch(gobj,name,depth){if(!gobj||depth>25)return null;if(gobj.name===name)return gobj;const n=typeof gobj.numChildren==='number'?gobj.numChildren:0;for(let i=0;i<n;i++){const child=gobj.getChildAt?.(i);if(!child)continue;const f=deepSearch(child,name,depth+1);if(f)return f;const inner=child.content||child._content;if(inner&&inner!==child){const f2=deepSearch(inner,name,depth+1);if(f2)return f2;}}return null;}
```

点击时统一用 `groot.inputProcessor?.simulateClick(btn)`。

### 弹窗关闭：两种类型不能混用

**类型A：有关闭按钮（btnClose / closeBtn / btn_close）**
- 用 `simulateClick(btn)` 关闭

**类型B："点击空白处关闭"（stage-level 监听器）**
- `simulateClick` 无效，必须用 `page.touchscreen.tap(x, y)` 真实 touch 事件
- 点击位置：底部安全区 `y = canvas.top + canvas.height * 0.9`，不要点中央（有内容会误触）
- 例：`petGet`（获得宠物弹窗）、`mountGet`（坐骑激活弹窗）

```js
// 类型B标准关闭写法
const cr = await page.evaluate(() => {
  const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
  const r = c?.getBoundingClientRect();
  return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.9 } : null;
});
if (cr) await page.touchscreen.tap(cr.x, cr.y).catch(() => {});
await page.waitForFunction((pl) => { /* groot.getChildByPath(pl+'.mountGet')?.visible === false */ }, PL, { timeout: 6000 }).catch(() => {});
```

判断是哪种类型：手动点能关、`simulateClick` 关不掉 → 类型B。

### 洞府（loader_home）入口

`loader_home` 是 mainView 下的 GLoader（不是独立 groot），内容在 `_content2` 里：

```js
const lhNode = groot?.getChildByPath?.(vl + '.mainView.loader_home');
const btn = lhNode._content2?.getChild?.('btn_2'); // 坐骑
// btn_3 = 宠物/道侣，btn_4 = 神通
const comTouch = btn.getChild?.('comTouch') ?? btn;
groot.inputProcessor?.simulateClick(comTouch);
```

禁止：扫 ScrollPane 找名叫 `loader_home` 的独立 groot（找不到）。

### 视图层级

- `launchScene.viewLayer` — 全屏功能视图（每次只有 1~2 个 visible）
- `launchScene.popupLayer` — 弹窗（可叠加多个）
- 独立 groot（`loader_talisman`、`loader_shenyou` 等）— 部分功能用独立 FUI groot 渲染

---

## 工具函数（tests/helpers.js）

| 函数 | 说明 |
|------|------|
| `gc(page, path)` | 点击主 groot 中指定路径节点，点后自动调 handleErrView |
| `closeAllPopups(page, excludeName?)` | 关闭 popupLayer 所有可见弹窗（两遍扫，处理 getRewardPopup 动画） |
| `closePopup(page, popupPath)` | 关闭指定路径弹窗 |
| `isVisible(page, path)` | 检查节点是否可见 |
| `takeScreenshot(page, name)` | 截图存 reports/screenshots/，不进 HTML 报告（避免体积过大） |
| `attachScreenshot(page, name)` | 截图存文件并 attach 到 HTML 报告（只在异常时用） |
| `handleErrView(page, label)` | 检测 errview 弹窗，截图 attach，尝试关闭 |
| `startErrViewWatcher(page)` | 启动后台 2s 轮询，全程监控 errview，发现立刻截图+尝试关闭 |
| `stopErrViewWatcher()` | 停止 watcher（afterEach 调用） |
| `hasUnresolvedErrView()` | 返回 watcher 是否标记了无法关闭的 errview |
| `gmAddReward(page, params)` | 通过 `DataModificationDS` 后端接口添加资源，返回 `{ok:true}` |
| `gmDispatch(page, opCode, debugType, jsonParam)` | 发 GM 数据包（境界等） |
| `getGameCount(page, type, tag)` | 读游戏内资源数量，用于 GM 前后对比。失败返回 null |
| `recoverToMainView(page, accountId)` | 确保回到稳定主界面（beforeEach 自动调） |
| `launchBrowser()` | 启动 720×1280 Touch 模式的 Chromium |

**closeAllPopups 细节：**
- 第一遍：getRewardPopup 点 listRelic 跳动画，其余找 popupFrame.btnClose / backFrame.btnBack / btnClose / btn_back 关闭
- 等 600ms 后第二遍：再处理 getRewardPopup（动画跳过后真正关闭）
- `excludeName`：排除不想关的弹窗（如 `closeAllPopups(page, 'towerRecord')`）
- **只处理 popupLayer，不处理 viewLayer 里叠加的新视图**

---

## 新增用例规范

### 核心规则

- **每步必须有 `expect` 断言**，禁止只打 log 就说"通过"（教训：TC-23 所有步骤返回 ok:false 却全部"通过"）
- **禁止 safeSection / try-catch 软失败**，出错就抛，Playwright 自动标记 failed
- `afterEach` 失败时自动截图 attach 报告，`beforeEach` 自动 `recoverToMainView`

### 三级断言策略

**硬断言**（进入视图 / 核心操作 / 返回主界面）：
```js
expect(viewOpen, '§1 功能视图未打开').toBe(true);
expect(result.ok, '§2 操作失败: ' + JSON.stringify(result)).toBe(true);
```

**软提示**（排行榜 / 成就 / 记录 / 商店列表等子功能）：
```js
if (!rankR.ok) console.warn('§3 排行榜按钮未找到，跳过');
```

**业务数据前后对比**（GM 添加资源）：
```js
const before = await getGameCount(page, 'Money', 'money_1');
const r = await gmAddReward(page, { tag: 'money_1', num: 100000, type: 'Money' });
expect(r.ok, 'GM 添加失败').toBe(true);
await page.waitForTimeout(2000);
const after = await getGameCount(page, 'Money', 'money_1');
if (before !== null && after !== null)
  expect(after >= before + 100000, `资源未增加: ${before}→${after}`).toBe(true);
```

### `.catch()` 不能丢弃结果

```js
// 坏写法：超时后盲目继续
await page.waitForFunction(..., { timeout: 15_000 }).catch(() => null);

// 好写法：捕获后再 evaluate 验证
const viewOpen = await page.evaluate(() => !!node?.visible).catch(() => false);
expect(viewOpen, '§X 视图未打开').toBe(true);
```

### 每个 TC 末尾固定三件事

```js
// 1. 返回主界面断言
expect(atMain, 'TC-XX 结束未回到主界面').toBe(true);

// 2. JS 崩溃检查
const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);

// 3. 停止监听
page.off('pageerror', onPageError);
```

### 文件模板

```js
const { gc, closeAllPopups, handleErrView, takeScreenshot, getGameCount, gmAddReward } = require('../helpers');
const PL = 'launchScene.popupLayer';
const VL  = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {
  test('TC-XX: 功能名 — 步骤摘要', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 进入功能视图——硬断言
    // §2 核心操作——硬断言
    // §N 子功能——软提示
    // §末 返回主界面——硬断言

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m) && !/getStageConfig/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    page.off('pageerror', onPageError);
  });
};
```

### 玩法抽屉进入

点 `mainView.btn_gameplay` → 循环扫所有 groot 的 GList，找 `txt_title` 匹配文字的 item 并点击 → `waitForFunction` 等非 mainView 的视图出现。参考 `tests/features/demonKing.js` §1。

### 战斗模式

- **打完**：用 `waitAndFinishBattle(label)`，等 `battleResultPopup` 出现后点 `bg` 关闭。
- **中途退出**（如世界Boss）：等 BattleLayersManager → 设自动战斗 → 等 N 秒 → `scanBattleExitBtn()` → `clickBattleExit()` → 确认弹窗 → 等结算。参考 `worldBoss.js` §2。

### 排行榜关闭——区分两种情况

- **popupLayer 弹窗**（如爬塔排行 `rankArchiveMainView`）：`closeAllPopups(page)` 即可
- **viewLayer 新视图**（如世界Boss排行 `worldBossRank`）：从后往前遍历 viewLayer，找最顶层视图，点其 `backFrame` 的返回键，等该视图消失

---

## 关键节点速查

### 玩法抽屉入口

| 功能 | txt_title 匹配 | 视图名 |
|------|--------------|--------|
| 爬塔 | `/爬塔\|试炼\|天梯/` | `towerMain` |
| 妖王挑战 | `/妖王/` | `genieBossView` |
| 世界Boss | `/世界.*[Bb]oss/` | `worldBossView` |

### TC-23 爬塔

- 挑战：`btn_challenge`，排行：`btn_rank`（popupLayer `rankArchiveMainView`，有 `backFrame`）
- 成就：`btn_achievement`（popupLayer `towerAchievement`，有 `popupFrame`）
- 记录：`btn_report`（popupLayer `towerRecord`，找 `btn_detail`）
- 返回：`backFrame.btn_back`
- 关闭排行/成就/记录后**不能接 `clickInActiveView(['btn_back'])`**，否则会退出爬塔视图

### TC-24 妖王挑战

- 视图：`genieBossView`，挑战：`btn_challenge`（直接进战斗，无确认弹窗）
- 扫荡：`btn_sweep` → 直接弹 `getRewardPopup`，`closeAllPopups` 处理
- 返回：`back.btn_back`

### TC-25 世界Boss

- 视图：`worldBossView`，讨伐：`btn_crusade`，返回：`btn_back`
- 战斗退出：`BattleLayersManager` 里 `iconQuit`（GImage，关键词扫描）
- 宝箱：`stageReward` GComponent，子节点第 0 是 `GProgressBar`（跳过），其余是 `WorldBossBoxCell`（name 为空）
- 排行：`btn_rank` → viewLayer 新视图 `worldBossRank`（需点 `backFrame` 返回键）

### 战斗层

- 路径：`launchScene.viewLayer.battleRootLayer.BattleLayersManager`
- 自动战斗：`KFZorder10.battle_control.btn_auto`
- 结算弹窗：`launchScene.popupLayer.battleResultPopup`，点 `bg` 关闭

---

## 关键已知坑

### GList 虚拟列表三大陷阱

1. **cell 无名字，路径失真**：`getChildByPath` 访问 GList cell 内部节点会生成"看起来合法但短了一层"的路径，实际找不到目标。必须用 `getChildAt(i)` 遍历。
2. **visible 不重置**：GList 回收 cell 时 `visible`/`grayed` 等属性不会重置。用 `visible === true`（严格等于），不要用 `!== false`，否则回收格也会被误判。（TC-31 日常任务反例）
3. **坐标 tap 不稳定**：cell 随列表滚动位移，坐标点击下次运行可能偏移。用 `getChildAt(i) + simulateClick` 代替坐标点击。

### errview 全局弹窗

- 游戏错误弹窗（`popupLayer.errview`）可能在**任意界面、任意用例中途**弹出，不只是战斗场景
- `startErrViewWatcher` 每 2s 后台轮询，发现立刻截图+尝试关闭，关不掉标记 `_errviewUnresolved`，下一个 `beforeEach` 触发 `page.goto` 重载
- errview 关闭按钮名为 `closeBtn`，必须用 `findNodeGC`（基于 `getChildAt` 递归），不能用 `findNode`（基于 `.children`，对 errview 失效返回 null）
- `closeBtn` 的 `.visible` 可能为 false（FUI 内部标记）但实际屏幕可见，**找到即点击，不检查 visible**

### mallOpenBoxView 返回按钮

炼器抽奖结果页返回按钮路径是 `mallOpenBoxView.globalPower.btn_back`，不是底层 `talismanDrawMain.back.btn_back`，点底层按钮会触发游戏"非顶层视图"错误。

### btn_detail 可见性

炼器结果显示期间 `btn_detail`（概率按钮）会被隐藏，可用它是否可见来判断是否已回到主界面空闲态。

### 等结果渲染完再操作

`mallOpenBoxView.visible=true` 时动画可能还未完成，需等 `rewardList.numChildren > 0` 再点返回。

### 独立 groot 点击

`loader_talisman` 等独立 groot 有自己的 inputProcessor，不能用主 groot 的 ip 点它们的子节点。`loader_realm`（主 groot 内的 GLoader）不同，用主 groot 的 ip 即可。

### petHub 返回主界面需两步

点 `petHub.backFrame.btnBack` 只关闭 petHub，回到**洞府**，不是 mainView。还需再点 `loader_home` groot 的 `backFrame.btn_back` 才能真正回主界面。

### 单独跑某个 TC

`npx playwright test --grep "TC-23"` 会跳过 TC-06 登录，accountId=null，导致后续用例报错。必须全套一起跑。

### pipeline.sh 编译空档误判

CocosCreator 编译分两阶段（资源导入 + TS 编译），两阶段间有 1~2s 的文件写操作空档，原来 3s 稳定阈值会误判为编译完成。已修复为 `STABLE_REQUIRED=15`（连续 15s）+ CPU < 20% 双重条件。

---

## 报告

- `tests/reporter.js` — 自定义 HTML 报告，输出 `reports/smoke-report.html`
- 失败用例自动在 `afterEach` 截图并 attach 到报告（`testInfo.attach`），报告中 base64 内嵌展示
- Playwright 内置报告在 `reports/playwright-report/index.html`
- 截图保存在 `reports/screenshots/TC-XX-step.png`
- `reports/smoke-summary.json` — 机器可读摘要，pipeline.sh 读取用于钉钉通知

---

## 录制脚本工作流（record_ui.js）

录制产物路径：`reports/recorded_YYYY-MM-DDTHH-MM-SS.json`

用录制文件写用例时，以下情况需要**手动修正**：

1. **`DebugRoot.*` 路径** = GM 调试工具操作，替换为 `gmAddReward(page, {...})`
2. **`loader_home.*` 路径** = 洞府内按钮，改用 `_content2.getChild('btn_X')` 写法
3. **独立 groot 路径** = `gc()` 找不到，改用 ScrollPane 扫描
4. **子节点路径**（`btn_capture.icon`、`box.background`）= GImage 无点击处理器，修剪为父按钮（`btn_capture`、`box`）

录制文件的价值是**确认真实节点名**，生成代码只作参考。

用户说"跑完录制帮我写用例"时，还需额外告知：TC 编号、gmAddReward 的资源 id/数量、特殊说明（如"捕捉3次"）。
