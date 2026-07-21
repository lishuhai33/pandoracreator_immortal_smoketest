/**
 * minitest/framework.js
 *
 * 对 mini_game_test 的薄封装，对齐 helpers.js 的函数名风格。
 * 这里没有 c.evaluate()，所有交互只能通过节点树完成。
 *
 * path 格式：{className[attr=val|attr2=val2]}.{子孙节点} 或 {父节点}>{直接子节点}
 * 具体 path 值需要从 Game Inspector 插件中复制。
 */

const mini_game_test = require('mini_game_test');
const logger = mini_game_test.logger;

/**
 * 等待节点出现并返回 NodeSelector，不存在时抛出。
 * @param {CaseContext} c
 * @param {string} path
 * @param {number} timeout   ms，默认 30000
 * @param {number} interval  轮询间隔 ms，默认 1000
 */
async function waitForNode(c, path, timeout = 30_000, interval = 1000) {
  const num = Math.ceil(timeout / interval);
  const ns = await c.waitForNode(path, interval, num);
  if (ns.isEmpty()) throw new Error(`waitForNode 超时: ${path}`);
  return ns;
}

/**
 * 检查节点是否可见（存在且不为空）
 * @param {CaseContext} c
 * @param {string} path
 */
async function isVisible(c, path) {
  const ns = await c.findPath(path);
  return !ns.isEmpty();
}

/**
 * 找到节点并点击，找不到时抛出。
 * @param {CaseContext} c
 * @param {string} path
 */
async function tap(c, path) {
  const ns = await c.findPath(path);
  if (ns.isEmpty()) throw new Error(`tap: 节点未找到: ${path}`);
  await ns.tap();
}

/**
 * 简单断言
 */
function assert(cond, msg) {
  if (!cond) throw new Error(`断言失败: ${msg}`);
}

module.exports = { waitForNode, isVisible, tap, assert, logger };
