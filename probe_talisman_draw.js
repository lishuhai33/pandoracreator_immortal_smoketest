/**
 * 探针：扫 talismanDrawMain 的按钮结构
 * 用法：node probe_talisman_draw.js
 * 前提：游戏已在 http://localhost:7456 运行并已登录进入主界面
 */
const { chromium } = require('@playwright/test');

const GAME_URL = process.env.GAME_URL || 'http://localhost:7456';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 }, hasTouch: true });

  await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#GameCanvas', { timeout: 60_000 });
  await page.waitForFunction(() => {
    const splash = document.getElementById('splash');
    if (!splash) return true;
    const s = window.getComputedStyle(splash);
    return s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0';
  }, { timeout: 90_000 });

  console.log('游戏已加载，等待引擎就绪...');
  // 等 ScrollPane 出现（groot 已建立）
  await page.waitForFunction(() => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
  }, { timeout: 60_000 });

  console.log('主界面就绪，进入炼器...');

  // 点击功能列表里的 talismanDraw 入口
  await page.evaluate(() => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list.talismanDraw.btn');
    if (btn) groot.inputProcessor?.simulateClick(btn);
    else console.log('btn not found');
  });

  // 等 talismanDrawMain 出现
  await page.waitForFunction(() => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    return !!(groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain')?.visible);
  }, { timeout: 15_000 });

  console.log('talismanDrawMain 已打开，扫描结构...\n');

  // 递归扫描节点结构
  const structure = await page.evaluate(() => {
    function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
    const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
    let groot = glist; while (groot?._parent) groot = groot._parent;
    const view = groot?.getChildByPath?.('launchScene.viewLayer.talismanDrawMain');
    if (!view) return { error: 'talismanDrawMain not found' };

    function dumpNode(node, depth, maxDepth) {
      if (depth > maxDepth) return null;
      const info = {
        name: node.name,
        type: node.constructor?.name,
        visible: node.visible,
        touchable: node.touchable,
        numChildren: node.numChildren,
      };
      // 收集 label 文本
      const labels = (node._components || []).filter(c => c?.constructor?.name === 'Label' && c.string).map(c => c.string.trim()).filter(Boolean);
      if (labels.length) info.labels = labels;

      if (node.numChildren > 0 && depth < maxDepth) {
        info.children = [];
        for (let i = 0; i < Math.min(node.numChildren, 30); i++) {
          const child = node.getChildAt(i);
          const childDump = dumpNode(child, depth + 1, maxDepth);
          if (childDump) info.children.push(childDump);
        }
      }
      return info;
    }

    return dumpNode(view, 0, 3);
  });

  console.log('=== talismanDrawMain 结构 (depth≤3) ===');
  console.log(JSON.stringify(structure, null, 2));

  // 额外：截图
  await page.screenshot({ path: 'reports/screenshots/probe_talisman_draw.png' });
  console.log('\n截图已保存: reports/screenshots/probe_talisman_draw.png');

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
