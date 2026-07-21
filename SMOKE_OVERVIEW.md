# Pandora 冒烟测试 — 技术文档

## 技术栈

| 层次 | 技术 |
|------|------|
| 测试框架 | Playwright `^1.60.0` |
| 运行时 | Node.js + CommonJS |
| 浏览器 | Chromium（Chrome channel）headless=false，720×1280 Touch 模式 |
| 游戏引擎 | CocosCreator（通过 `window.cc` 访问）|
| UI 框架 | FairyGUI（节点不在 DOM，必须通过 `page.evaluate` 操作）|
| 配置工具 | mtool（`mtl cfg`，pyenv 3.6.5 下安装）|
| 版本控制 | SVN（美术/配置资源）+ Git（客户端代码）|
| 通知 | 钉钉 Webhook（Markdown 消息 + HMAC 签名）|

---

## 架构说明

### 测试组织

所有用例在同一个浏览器实例中**串行**执行，共享单个 `page` 对象（`getPage()`）。入口是 `tests/smoke.spec.js`，每个功能是 `tests/features/` 下的独立文件，导出 `register(test, getPage, expect)`。

新增功能测试：在 `tests/features/` 创建文件 → 在 `smoke.spec.js` 顶部 `require` → 在 `describe` 块里调用 `register`。

### Playwright 配置（`playwright.config.js`）

| 配置项 | 值 | 说明 |
|--------|-----|------|
| `workers` | 1 | 单进程串行，不并行 |
| `fullyParallel` | false | 禁止并行 |
| `timeout` | 300s | 单个用例超时 |
| `expect.timeout` | 30s | 断言超时 |
| `retries` | 0 | 不自动重试（失败继续跑下一个）|
| `reporter` | list + html + 自定义 | 三路报告同时输出 |
| `GAME_URL` | `http://localhost:7456` | 可通过环境变量覆盖 |

### 视图层级

- `launchScene.viewLayer` — 全屏功能视图（每次只有 1~2 个 visible）
- `launchScene.popupLayer` — 弹窗（可叠加多个）
- 独立 groot（`loader_talisman`、`loader_shenyou` 等）— 部分功能用独立 FUI groot 渲染

---

## FairyGUI 节点访问

游戏 UI 不在普通 DOM 里，所有操作都通过 `page.evaluate()` 在游戏 JS 上下文中执行。

### 获取主 groot

```js
function findNode(r, n, d) {
  if (!r || d > 14) return null;
  if (r.name === n) return r;
  for (const c of (r.children || [])) { const f = findNode(c, n, d+1); if (f) return f; }
  return null;
}
const glist = findNode(window.cc.director.getScene(), 'list', 0)
  ?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
let groot = glist;
while (groot?._parent) groot = groot._parent;
```

### 路径访问 & 点击

```js
const node = groot.getChildByPath('launchScene.viewLayer.mainView.btn_gameplay');
groot.inputProcessor.simulateClick(node);  // FUI 点击，不能用 DOM click
```

### 获取独立 groot（扫描全场景所有 ScrollPane）

部分功能（`loader_talisman`、`loader_shenyou` 等）使用独立 groot 渲染，需扫描全场景：

```js
const m = new Map();
(function s(r, d) {
  if (!r || d > 25) return;
  for (const c of (r._components || [])) {
    if (c?.constructor?.name === 'ScrollPane') {
      const o = c._owner; let root = o;
      while (root?._parent) root = root._parent;
      if (root) m.set(root.name ?? '', root);
    }
  }
  for (const ch of (r.children || [])) s(ch, d+1);
})(window.cc.director.getScene(), 0);
// m 中包含所有 groot，按 name 取对应的独立 groot
```

---

## 工具函数详解（`tests/helpers.js`）

### `launchBrowser()`
启动 Chrome，创建 720×1280 Touch 上下文，返回 `{ browser, context, page }`。整套用例共用同一实例，不重启。

### `waitForGameReady(page)`
等 `#GameCanvas` 挂载，再等 splash 遮罩消失（`display:none` / `opacity:0`），确保 HTML 层就绪。

### `recoverToMainView(page, savedAccountId)`
每个用例 `beforeEach` 的核心恢复函数，五步走：

1. 调用 `waitForGameReady` 等 HTML 层就绪
2. 检测是否在战斗层或 errview 全屏覆盖——是则强制 `page.goto` 重载
3. 等 `cc` 可用，且主界面或服务器列表之一出现
4. 若在选服界面：选 `lidongliang1` → START → 等登录弹窗 → 填账号 → 调用 `DevLogin.requestLogin` → 点进入游戏
5. 等 `functionList` 有子节点，稳定持续 1.5s 后调用 `closeAllPopups` 清理残留弹窗

### `gc(page, path)`
最常用点击封装：通过 groot `getChildByPath` 定位节点 → `inputProcessor.simulateClick` → 点击后自动调用 `handleErrView` 检查游戏错误弹窗。

### `closeAllPopups(page, excludeName?)`
两遍扫描关闭所有可见弹窗：
- 第一遍：`getRewardPopup` 先点 `listRelic` 跳过动画，其他弹窗找关闭按钮点击
- 等 600ms 动画完成
- 第二遍：再关一遍仍残留的 `getRewardPopup`

### `gmAddReward(page, params)`
通过游戏内 `DataModificationDS.requestTestWithCall('addRewardItem', params)` 调用后端 GM 接口添加资源，参数格式 `{ tag, num, type }`。

### `gmDispatch(page, opCode, debugType, jsonParam)`
更底层的 GM 接口，支持 `setRealmLv` 等非 addRewardItem 类指令。优先走 `requestTestWithCall`，失败后降级到 `requestByOpCode`，再兜底枚举 `requestGm / sendGM / sendDebug`。

### `getGameCount(page, type, tag)`
通过 `CommonFacade.getCountByTypeAndTag(type, tag)` 读取游戏内资源数量，用于 GM 操作前后数值对比断言。

### `startErrViewWatcher(page)` / `stopErrViewWatcher()`
每个用例开始时启动后台轮询（每 2s 一次）：
- 检测到 `errview` 弹窗 → 截图 attach 报告 → 尝试点关闭按钮
- 关不掉则标记 `_errviewUnresolved=true`，下一个用例 `recoverToMainView` 时强制重载页面
- 用例通过但出现过 errview → 标记 annotation `type:'errview'`，在报告中显示为「异常」而非失败

### `handleErrView(page, label)`
单次主动检查 errview，点击关闭并截图 attach 报告，在 `gc()` 内和战斗循环中调用。

### `takeScreenshot` / `attachScreenshot`
- `takeScreenshot(page, name)`：保存到 `reports/screenshots/TC-XX-step.png`，步骤存档
- `attachScreenshot(page, label)`：同时内嵌到 Playwright 报告（`testInfo.attach`），仅异常时调用

---

## 账号持久化机制

账号 ID 保存在 `.smoke_account_id` 文件，格式 `<timestamp_ms>:<accountId>`。

- Worker crash 重启（锁文件 `.smoke_running` 存在）→ 从文件恢复 accountId 继续上轮会话
- Worker 干净重启（账号文件 5 分钟内）→ 从 `process.env.SMOKE_ACCOUNT_ID` 或文件恢复
- 新测试会话 → 清除旧文件，TC-06 登录后写入新 accountId

---

## 失败恢复流程

```
用例失败
  ↓ afterEach：停 watcher → 截图 attach 报告 → 打印游戏状态（viewLayer + popupLayer）
  ↓ 不重启浏览器，不跳过后续用例
  ↓ 下一个用例 beforeEach
  ↓ recoverToMainView()
    ├─ 在战斗层 / errview 全屏 → page.goto 重载 → 重新登录 → 回主界面
    └─ 在主界面或弹窗态 → closeAllPopups → 稳定确认后继续
```

---

## 自动化流水线（`pipeline.sh`）

完整流水线：SVN 更新 → 配置导出 → git pull → 等待 CocosCreator 就绪 → 跑测试 → 启动报告服务 → 发钉钉通知

```bash
bash pipeline.sh                                    # 完整流程
bash pipeline.sh --skip-svn --skip-mtool --skip-git # 跳过更新，只跑测试
```

### Step 1：SVN 更新 frontend_xiuxian

```bash
svn revert -R $FRONTEND_XIUXIAN
svn update $FRONTEND_XIUXIAN
```

先 revert 清除本地修改，再 update 拉取美术资源和配置文件。

### Step 2：mtl cfg 导出配置

```bash
LC_ALL=C.UTF-8 LANG=C.UTF-8 $MTL_BIN cfg
```

在 `frontend_xiuxian` 目录执行，通过 pyenv 3.6.5 下安装的 `mtl` 工具将策划表导出为游戏配置文件。

### Step 3：git pull PandoraCreator

```bash
git -C $PANDORA_CREATOR checkout master_xiuxian
git -C $PANDORA_CREATOR pull
```

若分支不对先 checkout；pull 失败（本地有修改）则 `reset --hard` + `clean -fd` 后重试。

### Step 4：等待 CocosCreator 就绪

这是流水线最复杂的部分，需同时满足三个条件连续稳定 **15 秒**才放行：

| 条件 | 检测方式 |
|------|----------|
| 预览服务器响应正常 | `curl -sf http://localhost:7456` |
| CocosCreator 无文件写操作 | `lsof -p <creator_pids>` 统计项目目录下可写文件数 ≤ 3 |
| CocosCreator CPU < 20% | `ps -p <pids> -o %cpu=` 求和 |

阈值设为 15s 是为了跨越资源导入和 TS 编译两个阶段之间 1~2s 的空档期，避免误判为「编译完成」。

具体流程：
1. 若 CocosCreator 已运行 → 通过 `osascript` 激活窗口触发资源热加载
2. 等待写文件活动开始（最多 30s），活动开始说明编译已触发
3. 进入主等待循环（最多 10 分钟），满足三条件 15s 才继续
4. 若 CocosCreator 未运行 → 打开 CocosDashboard，提示手动打开项目后自动继续

### Step 5：运行冒烟测试

```bash
# 清理孤儿 Chrome/Playwright 进程
pkill -f "chrome.*--remote-debugging-port"
pkill -f "node.*playwright/lib/cli"

GAME_URL="$PREVIEW_URL" npx playwright test --output="$REPORT_DIR/test-results"
```

### Step 6：启动报告 HTTP 服务器

```bash
python3 -m http.server 8765 --bind 0.0.0.0
```

通过 `ipconfig getifaddr en0` 获取本机局域网 IP，报告可在内网访问。进程 `disown` 后台运行，主脚本退出后继续。

### Step 7：发送钉钉通知

从 `reports/smoke-summary.json` 读取统计数据（通过/失败数、耗时、失败用例列表），构造 Markdown 消息体，通过 Webhook 发送。若配置了 `DINGTALK_SECRET` 则加 HMAC-SHA256 签名。敏感配置（Webhook URL、Secret）放在 `.env.local`，不提交 git。

---

## 报告系统（`tests/reporter.js`）

自定义 Playwright Reporter，实现 `onBegin / onTestEnd / onEnd` 三个钩子：

- `onTestEnd`：收集每个用例的状态、耗时、日志、失败截图（base64 内嵌）；若 passed 但有 `errview` annotation 则降级为 `warning`
- `onEnd`：生成 `reports/smoke-report.html`（最新始终覆盖），同时存一份带时间戳的历史，只保留最近 7 份；写 `reports/smoke-summary.json` 供 pipeline 读取
