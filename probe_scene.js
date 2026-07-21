const { chromium } = require('@playwright/test');

const CL = 172.5, CT = 239, CW = 375, CH = 812;
const DR_W = 720, DR_H = 1280;
function worldToPage(wx, wy) {
  return { x: CL + wx * (CW / DR_W), y: CT + (DR_H - wy) * (CH / DR_H) };
}

(async () => {
  const browser = await chromium.launch({ headless: false, channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });

  const logs = [];
  page.on('console', msg => {
    const t = msg.text();
    if (!t.includes('进度')) logs.push(t.substring(0, 150));
  });

  await page.goto('http://localhost:7456', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#GameCanvas', { timeout: 60000 });
  await page.waitForFunction(() => {
    const splash = document.getElementById('splash');
    if (!splash) return true;
    const s = window.getComputedStyle(splash);
    return s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0';
  }, { timeout: 90_000 });

  // The game takes 3+ minutes to load from scratch (many atlas bundles)
  // Poll every 10s to see if labels > 20
  console.log('Polling for game to load (up to 5 minutes)...');
  let labelCount = 0;
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(10000);
    labelCount = await page.evaluate(() => {
      const cc = window.cc;
      if (!cc) return 0;
      const scene = cc.director.getScene();
      if (!scene) return 0;
      let count = 0;
      function scan(node, depth = 0) {
        if (depth > 15) return;
        for (const c of (node._components || [])) {
          if (c && c.constructor && c.constructor.name === 'Label' && c.string && c.string.trim()) count++;
        }
        for (const child of (node.children || [])) scan(child, depth + 1);
      }
      scan(scene);
      return count;
    });
    console.log(`T+${(i+1)*10}s: ${labelCount} labels`);
    if (labelCount > 20) break;
  }

  if (labelCount <= 20) {
    console.log('Game still not fully loaded. Check recent logs:');
    console.log(logs.slice(-10).join('\n'));
    await browser.close();
    return;
  }

  console.log('Game loaded!');
  await page.waitForTimeout(2000);

  // STEP 1: Scroll list to bottom
  await page.evaluate(() => {
    const cc = window.cc;
    const scene = cc.director.getScene();
    function findNode(root, name, depth = 0) {
      if (depth > 12) return null;
      if (root.name === name) return root;
      for (const c of (root.children || [])) { const r = findNode(c, name, depth + 1); if (r) return r; }
      return null;
    }
    const listNode = findNode(scene, 'list');
    const sp = listNode && (listNode._components || []).find(c => c && c.constructor && c.constructor.name === 'ScrollPane');
    if (sp) sp.scrollBottom(false);
  });
  await page.waitForTimeout(500);

  // STEP 2: Get lidongliang1 worldPos
  const ldlPos = await page.evaluate(() => {
    const cc = window.cc;
    const scene = cc.director.getScene();
    const result = [];
    function scan(node, depth = 0) {
      if (depth > 15) return;
      for (const c of (node._components || [])) {
        if (c && c.constructor && c.constructor.name === 'Label' && c.string === 'lidongliang1') {
          const wp = node.worldPosition;
          result.push({ x: wp.x, y: wp.y });
        }
      }
      for (const child of (node.children || [])) scan(child, depth + 1);
    }
    scan(scene);
    return result.length > 0 ? result[0] : null;
  });

  console.log('lidongliang1 worldPos:', ldlPos);
  if (!ldlPos) {
    console.log('ERROR: lidongliang1 not found');
    await browser.close();
    return;
  }

  // STEP 3: Click the server row
  const clickPos = worldToPage(250, ldlPos.y);
  console.log('Clicking server row at page:', JSON.stringify(clickPos));
  await page.mouse.click(clickPos.x, clickPos.y);
  await page.waitForTimeout(1000);

  const nameLabel = await page.evaluate(() => {
    const cc = window.cc;
    const scene = cc.director.getScene();
    function findNode(root, name, depth = 0) {
      if (depth > 12) return null;
      if (root.name === name) return root;
      for (const c of (root.children || [])) { const r = findNode(c, name, depth + 1); if (r) return r; }
      return null;
    }
    const nameNode = findNode(scene, 'name');
    const lc = nameNode && (nameNode._components || []).find(c => c && c.constructor && c.constructor.name === 'Label');
    return lc ? lc.string : null;
  });
  console.log('Server name label after click:', nameLabel);
  await page.screenshot({ path: '/tmp/after_server_select.png' });

  // STEP 4: Click START button
  const btnStartPos = worldToPage(360, 322);
  console.log('Clicking START at page:', JSON.stringify(btnStartPos));
  await page.mouse.click(btnStartPos.x, btnStartPos.y);
  await page.waitForTimeout(3000);

  const labelsAfterStart = await page.evaluate(() => {
    const cc = window.cc;
    const scene = cc.director.getScene();
    const result = [];
    function scan(node, depth = 0) {
      if (depth > 15 || result.length > 100) return;
      for (const c of (node._components || [])) {
        if (c && c.constructor && c.constructor.name === 'Label' && c.string && node.active) {
          const wp = node.worldPosition;
          result.push({ text: c.string.substring(0, 50), worldPos: wp ? { x: Math.round(wp.x), y: Math.round(wp.y) } : null });
        }
      }
      for (const child of (node.children || [])) scan(child, depth + 1);
    }
    scan(scene);
    return result.filter(l => l.worldPos && l.worldPos.y > 0 && l.worldPos.y < 1400);
  });
  console.log('Labels after START click:', JSON.stringify(labelsAfterStart.slice(0, 25), null, 2));
  await page.screenshot({ path: '/tmp/after_start.png' });

  console.log('\nRecent logs:');
  console.log(logs.slice(-10).join('\n'));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
