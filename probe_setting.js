/**
 * 探针：扫描主界面子节点 + 打开设置弹窗后扫结构
 */
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const ctx = await browser.newContext({ viewport: { width: 720, height: 1280 } });
  const page = await ctx.newPage();
  await page.goto('http://localhost:7456', { waitUntil: 'domcontentloaded' });

  // 等主界面稳定
  await page.waitForFunction(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc?.director?.getScene?.(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist;while(groot?._parent)groot=groot._parent;
    return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
  }, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1000);

  // 扫 mainView 所有子节点
  const mainKids = await page.evaluate(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist;while(groot?._parent)groot=groot._parent;
    const mv = groot?.getChildByPath?.('launchScene.viewLayer.mainView');
    if (!mv) return { error: 'no mainView' };
    const kids = [];
    for (let i = 0; i < (mv.numChildren||0); i++) {
      const c = mv.getChildAt(i);
      kids.push({ name: c?.name, visible: !!c?.visible, nc: c?.numChildren||0 });
    }
    return kids;
  });
  console.log('\n=== mainView kids ===');
  console.log(JSON.stringify(mainKids, null, 2));

  await browser.close();
})();
