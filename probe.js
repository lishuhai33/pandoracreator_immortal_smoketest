const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: false });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 720, height: 1280 });

  const logs = [];
  page.on('console', msg => {
    const t = msg.text().replace(/%c%s%s%s:%s\s+\S+\s+/,'').trim();
    if (/GComp|视图|select|server|注册|register|panel|打开|loginMain|enterGame|账号|登录|login|registerView|mainView/i.test(t) && !/FairyGUI|ResLoader|atlas/i.test(t)) logs.push(t);
  });

  await page.goto('http://localhost:7456');
  await page.waitForFunction(() => typeof cc !== 'undefined' && cc.director?.getScene()?.name, { timeout: 60000 });
  await page.waitForTimeout(6000);

  // 设计分辨率 720×1280，canvas CSS 位置 left=172.5, top=239, 375x812
  // worldX ∈ [0,720], worldY ∈ [0,1280]，原点左下
  // page.x = 172.5 + worldX * (375/720)
  // page.y = 239   + (1280 - worldY) * (812/1280)
  const CL=172.5, CT=239, scaleX=375/720, scaleY=812/1280;
  function dp(wx, wy) {   // design-space coords to page coords
    return { x: Math.round(CL + wx * scaleX), y: Math.round(CT + (1280-wy) * scaleY) };
  }

  // worldPosition 是设计坐标系吗？验证：Canvas worldPos=(360,640)
  // dp(360,640) = { x: 172.5+360*0.521=359.6≈360, y: 239+(1280-640)*0.634=644.8≈645 }
  // 页面中央应该是 (360, 645)，canvas 中心是 (172.5+375/2, 239+812/2) = (360, 645) ✓

  console.log('验证 Canvas 中心:', dp(360, 640));  // 应 ≈ (360, 645)
  console.log('btnStart dp(360,322):', dp(360, 322));
  console.log('lidongliang1 dp(61,3):', dp(61, 3));

  // 截图验证
  await page.screenshot({ path: 'reports/screenshots/step0_baseline.png' });

  // Step 1: 点 lidongliang1
  const srvPos = dp(61, 3);
  console.log('\nStep1: 点击 lidongliang1 at', srvPos);
  await page.mouse.click(srvPos.x, srvPos.y);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'reports/screenshots/step1_server.png' });

  const after1 = await page.evaluate(() => {
    const base = 'Canvas/GRoot/Container/launchScene/launchScene_ContainerGC/viewLayer/viewLayer_ContainerGC/loginMainView/loginMainView_ContainerGC';
    const sel = cc.find(base + '/btnSelectServer');
    const nameNode = cc.find(base + '/btnSelectServer/btnSelectServer_ContainerGC/name');
    const lbl = nameNode?._components?.find(c=>c?.constructor?.name==='Label');
    return { btnActive: sel?.active, serverName: lbl?.string };
  });
  console.log('After server click:', after1);

  // Step 2: 点 START
  const startPos = dp(360, 322);
  console.log('\nStep2: 点击 START at', startPos);
  await page.mouse.click(startPos.x, startPos.y);
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'reports/screenshots/step2_start.png' });

  // 探注册/登录界面
  const after2 = await page.evaluate(() => {
    function getLabels(node, max=40) {
      const r = [];
      function walk(n, d=0) {
        if (d>8||r.length>=max) return;
        for (const c of (n._components||[])) {
          if (c?.constructor?.name==='Label' && c.string) r.push({ name: n.name, text: c.string, wx: Math.round(n.worldPosition?.x), wy: Math.round(n.worldPosition?.y) });
          if (c?.constructor?.name==='MyEditBox') r.push({ name: n.name, type: 'EditBox', wx: Math.round(n.worldPosition?.x), wy: Math.round(n.worldPosition?.y) });
        }
        for (const ch of (n.children||[])) walk(ch, d+1);
      }
      walk(node); return r;
    }
    const layers = ['popupLayer', 'viewLayer', 'customLayer'];
    const result = {};
    for (const layer of layers) {
      const node = cc.find(`Canvas/GRoot/Container/launchScene/launchScene_ContainerGC/${layer}/${layer}_ContainerGC`);
      result[layer] = node?.children?.map(n => ({ name: n.name, active: n.active, content: getLabels(n) })) ?? [];
    }
    return result;
  });
  console.log('Popup/view after START:', JSON.stringify(after2, null, 2));
  console.log('\n--- logs ---');
  logs.forEach(l => console.log(l));
  await browser.close();
})();
