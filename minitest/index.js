/**
 * minitest/index.js — 微信云测入口
 *
 * 上传方式：将整个 minitest/ 文件夹打包成 zip 上传。
 * 入口文件选 index.js。
 */
const mini_game_test = require('mini_game_test');
const BaseCase = mini_game_test.BaseCase;
const logger = mini_game_test.logger;

const { run: runFunctionTrailer } = require('./features/functionTrailer');

const FEATURES = [
  { name: 'TC-08 玩法预告', fn: runFunctionTrailer },
  // 后续追加：{ name: 'TC-XX xxx', fn: require('./features/xxx').run },
];

class PandoraSmokeTest extends BaseCase {
  async run(c) {
    logger.info('=== Pandora 云测开始 ===');
    const results = [];

    for (const { name, fn } of FEATURES) {
      logger.info(`▶ ${name}`);
      try {
        await fn(c);
        results.push({ name, pass: true });
        logger.info(`✓ ${name}`);
      } catch (err) {
        results.push({ name, pass: false, error: err.message });
        logger.info(`✗ ${name}: ${err.message}`);
      }
    }

    logger.info('=== 结果汇总 ===');
    for (const r of results) {
      logger.info(`${r.pass ? '✓' : '✗'} ${r.name}${r.error ? ': ' + r.error : ''}`);
    }

    const failed = results.filter(r => !r.pass);
    if (failed.length > 0) {
      throw new Error(`${failed.length} 个用例失败`);
    }
    logger.info('=== 全部通过 ===');
  }
}

const t = new PandoraSmokeTest();
t.start();
