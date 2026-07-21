# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# 运行完整冒烟测试（需游戏已在 http://localhost:7456 运行）
npx playwright test

# 只跑某个 feature 文件
npx playwright test --grep "TC-18"

# 全流程流水线（SVN 更新 → 配置导出 → git pull → 等待预览服务 → 跑测试）
bash pipeline.sh
bash pipeline.sh --skip-svn --skip-mtool --skip-git   # 跳过更新步骤

# 查看 HTML 报告
open reports/smoke-report.html
open reports/playwright-report/index.html
```

游戏预览服务地址通过 `GAME_URL` 环境变量覆盖，默认 `http://localhost:7456`（CocosCreator 预览端口）。

## 架构

### 测试组织

所有用例在同一个浏览器实例中**串行**执行，共享单个 page 对象（`getPage()`）。入口是 `tests/smoke.spec.js`，每个功能是 `tests/features/` 下的独立文件，导出 `register(test, getPage, expect)`。

新增功能测试：在 `tests/features/` 创建文件 → 在 `smoke.spec.js` 顶部 `require` → 在 `describe` 块里调用 `register`。

### FUI / GRoot 节点访问

游戏使用 FairyGUI，节点不在普通 DOM 里，必须通过 JS `page.evaluate()` 操作。核心模式：

```js
// 所有 feature 文件都用这个 snippet 找主 groot（rootName=''）
function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
let groot = glist; while (groot?._parent) groot = groot._parent;
// 之后用 groot.getChildByPath('launchScene.viewLayer.xxx')
```

部分独立 groot（如 `loader_talisman`）需要扫描全场景所有 `ScrollPane`，参见 `talismanForge.js` 中的 `scanGroots()` 模式。

点击 FUI 节点用 `groot.inputProcessor.simulateClick(node)`，不是 DOM click。`helpers.js` 的 `gc(page, path)` 是对主 groot 点击的快捷封装。

### 视图层级

- `launchScene.viewLayer` — 全屏功能视图（每次只有 1~2 个 visible）
- `launchScene.popupLayer` — 弹窗（可叠加多个）
- 独立 groot（`loader_talisman`、`loader_shenyou` 等）— 部分功能用独立 FUI groot 渲染

### 工具函数（tests/helpers.js）

| 函数 | 说明 |
|------|------|
| `gc(page, path)` | 点击主 groot 中指定路径节点 |
| `closeAllPopups(page, excludeName?)` | 关闭 popupLayer 所有可见弹窗（两遍扫，处理 getRewardPopup 动画） |
| `closePopup(page, popupPath)` | 关闭指定路径弹窗 |
| `isVisible(page, path)` | 检查节点是否可见 |
| `gmAddReward(page, params)` | 通过 `DataModificationDS` 后端接口添加资源 |
| `launchBrowser()` | 启动 720×1280 Touch 模式的 Chromium |

### 报告

- `tests/reporter.js` — 自定义 HTML 报告，输出 `reports/smoke-report.html`
- 失败用例自动在 `afterEach` 截图并 attach 到报告（`testInfo.attach`），报告中 base64 内嵌展示
- Playwright 内置报告在 `reports/playwright-report/index.html`
- 截图保存在 `reports/screenshots/TC-XX-step.png`

### 关键已知坑

- **mallOpenBoxView 返回按钮**：炼器抽奖结果页（`mallOpenBoxView`）的返回按钮路径是 `mallOpenBoxView.globalPower.btn_back`，不是底层 `talismanDrawMain.back.btn_back`，点底层按钮会触发游戏"非顶层视图"错误
- **等结果渲染完再操作**：`mallOpenBoxView.visible=true` 时动画可能还未完成，需等 `rewardList.numChildren > 0` 再点返回
- **btn_detail 可见性**：炼器结果显示期间 `btn_detail`（概率按钮）会被隐藏，可用它是否可见来判断是否已回到主界面空闲态
- **独立 groot 点击**：`loader_talisman` groot 有自己的 inputProcessor，不能用主 groot 的 ip 去点它的子节点
