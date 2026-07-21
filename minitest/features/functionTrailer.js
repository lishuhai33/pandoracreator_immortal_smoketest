/**
 * TC-08-cloud: 玩法预告
 *
 * 步骤：
 *   1. 等游戏主界面就绪（主界面入口按钮出现）
 *   2. 点击功能预告入口按钮
 *   3. 等弹窗出现并断言
 *   4. 关闭弹窗并断言
 *
 * TODO: 所有 PATH_* 常量需要用 Game Inspector 扫出真实值后替换。
 *       开发者工具 → 调试 → Game Inspector → 选取工具 → 点击目标节点 → 复制 Path。
 */
const { waitForNode, isVisible, tap, assert, logger } = require('../framework');

// ─── 用 Game Inspector 扫出的 path，填入后删除 TODO 注释 ──────────────────────

// 主界面上打开功能预告的入口按钮
const PATH_ENTRY_BTN = 'TODO: Game Inspector 扫主界面功能预告入口按钮';

// 功能预告弹窗本身
const PATH_POPUP = 'TODO: Game Inspector 扫 functionTrailer 弹窗根节点';

// 弹窗关闭按钮
const PATH_CLOSE_BTN = 'TODO: Game Inspector 扫弹窗关闭按钮';

// ─────────────────────────────────────────────────────────────────────────────

async function run(c) {
  logger.info('[TC-08] 玩法预告 开始');

  // §1 等主界面入口按钮出现（确认游戏已加载完成）
  logger.info('§1 等待主界面就绪...');
  await waitForNode(c, PATH_ENTRY_BTN, 60_000);
  logger.info('§1 通过');

  // §2 点击入口按钮打开弹窗
  logger.info('§2 打开功能预告弹窗...');
  await tap(c, PATH_ENTRY_BTN);
  await c.sleep(1000);

  // §3 等弹窗出现
  await waitForNode(c, PATH_POPUP, 15_000);
  assert(await isVisible(c, PATH_POPUP), '功能预告弹窗未打开');
  await c.snapshot();
  logger.info('§3 通过：弹窗已打开');

  // §4 关闭弹窗
  logger.info('§4 关闭弹窗...');
  await tap(c, PATH_CLOSE_BTN);
  await c.sleep(800);
  assert(!await isVisible(c, PATH_POPUP), '功能预告弹窗未关闭');
  await c.snapshot();
  logger.info('§4 通过：弹窗已关闭');

  logger.info('[TC-08] 玩法预告 通过');
}

module.exports = { run };
