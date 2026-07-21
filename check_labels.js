const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({ headless: false, channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  await page.goto('http://localhost:7456', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => {
    const splash = document.getElementById('splash');
    if (!splash) return true;
    const s = window.getComputedStyle(splash);
    return s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0';
  }, { timeout: 90_000 });
  // 等 btnStart active
  await page.waitForFunction(() => {
    function find(r, n, d) {
      if (!r || d > 12) return null;
      if (r.name === n) return r;
      for (const c of (r.children || [])) { const f = find(c, n, d + 1); if (f) return f; }
      return null;
    }
    const btn = find(window.cc?.director?.getScene(), 'btnStart', 0);
    return btn?.active;
  }, { timeout: 60_000 });
  // scrollBottom
  await page.evaluate(() => {
    function findNode(r, n, d) {
      if (!r || d > 12) return null;
      if (r.name === n) return r;
      for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; }
      return null;
    }
    const sp = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane');
    if (sp) sp.scrollBottom(false);
  });
  await page.waitForTimeout(500);
  // dump all labels
  const labels = await page.evaluate(() => {
    const scene = window.cc.director.getScene();
    const result = [];
    function scan(node, d) {
      if (!node || d > 20 || result.length > 200) return;
      for (const c of (node._components || [])) {
        const name = c?.constructor?.name;
        if ((name === 'Label' || name === 'RichText') && c.string?.trim()) {
          const wp = node.worldPosition;
          result.push({ compName: name, nodeName: node.name, text: c.string.substring(0, 40), wp: wp ? { x: Math.round(wp.x), y: Math.round(wp.y) } : null });
        }
      }
      for (const ch of (node.children || [])) scan(ch, d + 1);
    }
    scan(scene, 0);
    return result;
  });
  console.log(JSON.stringify(labels.filter(l => l.wp && l.wp.y > 0 && l.wp.y < 1400), null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
