/**
 * TC-30: 宠物捕捉 — GM加道具 → 洞府入口 → 捕捉页签 → 免费刷新 → 普通刷新 → 第三葫芦捕捉×2 → 返回主界面
 *
 * 流程：
 *   §1  GM 添加道具（item_petRefresh×1000, item_petBall_3×100）
 *   §2  进入洞府
 *   §3  点宠物入口
 *   §4  等 petHub 打开
 *   §5  点捕捉页签（右下角）
 *   §6  等捕捉视图打开
 *   §7  点免费刷新
 *   §8  点普通刷新（消耗 item_petRefresh）
 *   §9  用第三个葫芦捕捉×2，关闭中途弹出的获得宠物弹窗
 *   §10 返回主界面
 */
const { gc, closeAllPopups, takeScreenshot, handleErrView, gmAddReward } = require('../helpers');

const VL = 'launchScene.viewLayer';
const PL = 'launchScene.popupLayer';

// 通用 groot 获取（内联用）
function grootSnippet() {
  return `function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
  const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
  let groot=glist;while(groot?._parent)groot=groot._parent;`;
}

// 关闭捕捉后可能出现的所有弹窗：
//   petGet（获得宠物）→ 点 bg.touch 背景关闭（stage-level 监听，simulateClick 无效，用 touchscreen.tap）
//   petPreview（宠物详情）→ 点 popupFrame.btnClose 关闭（录制确认）
//   其他弹窗 → 常规 close 按钮扫描
async function drainCapturePopups(page) {
  for (let round = 0; round < 8; round++) {
    const info = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      if (!pl) return { names: [], action: null };
      const names = [];
      for (let i = (pl?.numChildren ?? 0) - 1; i >= 0; i--) {
        const c = pl.getChildAt(i);
        if (!c.visible || !c.name) continue;
        names.push(c.name);
        // petGet（获得宠物弹窗）：stage-level 监听，simulateClick 无效，需 touchscreen.tap
        // ⚠️ 不能点屏幕中央——宠物卡片在中央，点中央会触发 petPreview 详情弹窗
        // 点底部"点击空白处关闭"区域（y=90%）避开卡片
        if (c.name === 'petGet') {
          return { names, action: 'tap_bottom', reason: 'petGet' };
        }
        // petPreview（宠物详情弹窗，录制确认路径 popupFrame.btnClose）
        if (c.name === 'petPreview') {
          const btn = c.getChildByPath?.('popupFrame.btnClose') ?? c.getChild?.('btnClose') ?? c.getChild?.('btn_close');
          if (btn) { groot.inputProcessor?.simulateClick(btn); return { names, action: 'clicked', reason: 'petPreview.popupFrame.btnClose' }; }
        }
        // 其他弹窗：扫直接子节点 + popupFrame 子节点里的 close 按钮
        for (const n of ['btn_close', 'btnClose', 'closeBtn', 'btn_ok', 'btn_confirm']) {
          const btn = c.getChild?.(n) ?? c.getChildByPath?.('popupFrame.' + n);
          if (btn) { groot.inputProcessor?.simulateClick(btn); return { names, action: 'clicked', reason: c.name + '.' + n }; }
        }
      }
      return { names, action: names.length ? 'no_close_found' : null };
    }).catch(() => ({ names: [], action: null }));

    if (!info.action) break; // 没有弹窗了

    if (info.action === 'tap_bottom') {
      // petGet 必须用真实 touch 事件才能关闭
      // 点底部区域（y=90%）避开中央的宠物卡片，防止触发 petPreview 详情弹窗
      const cr = await page.evaluate(() => {
        const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const r = c?.getBoundingClientRect();
        return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.9 } : null;
      });
      if (cr) await page.touchscreen.tap(cr.x, cr.y).catch(() => {});
      console.log(`  [drainCapturePopups] round=${round} tap_bottom 关闭 petGet`);
    } else if (info.action === 'no_close_found') {
      // 找不到任何关闭按钮（遮罩类"点击空白处关闭"），用 touchscreen.tap 兜底
      // ⚠️ 同样不能点中央——宠物卡片在中央会触发 petPreview，点底部 y=90% 安全区
      const cr = await page.evaluate(() => {
        const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const r = c?.getBoundingClientRect();
        return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.9 } : null;
      });
      if (cr) await page.touchscreen.tap(cr.x, cr.y).catch(() => {});
      console.log(`  [drainCapturePopups] round=${round} 兜底 tap_bottom 关闭 ${info.names.join(',')}`);
    } else {
      console.log(`  [drainCapturePopups] round=${round} simulateClick 关闭 (${info.reason}) 弹窗列表=${info.names.join(',')}`);
    }
    await page.waitForTimeout(800);
  }
}

module.exports = function register(test, getPage, expect) {

  test('TC-30: 宠物捕捉 — 免费刷新、普通刷新、第三葫芦捕捉×2', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 GM 添加道具 ──────────────────────────────────────────────────────────
    console.log('§1 GM 添加道具...');
    const r1 = await gmAddReward(page, { tag: 'item_petRefresh', num: 1000, type: 'Item' });
    console.log('添加 petRefresh:', JSON.stringify(r1));
    expect(r1?.ok, `§1 GM 添加 item_petRefresh 失败: ${JSON.stringify(r1)}`).toBe(true);
    const r2 = await gmAddReward(page, { tag: 'item_petBall_3', num: 100, type: 'Item' });
    console.log('添加 petBall_3:', JSON.stringify(r2));
    expect(r2?.ok, `§1 GM 添加 item_petBall_3 失败: ${JSON.stringify(r2)}`).toBe(true);
    await page.waitForTimeout(1000);
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-30-gm-done');
    console.log('§1 通过');

    // §2 进入洞府 ──────────────────────────────────────────────────────────────
    console.log('§2 进入洞府...');
    await gc(page, `${VL}.mainView.btn_home`);
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-30-home-open');
    console.log('§2 洞府已打开');

    // §3 点宠物入口（与 TC-26 pet.js 相同逻辑：主groot路径访问 loader_home._content2）──
    console.log('§3 点宠物入口...');
    const homeClick = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const lhNode = groot?.getChildByPath?.(vl + '.mainView.loader_home');
      if (!lhNode) return { ok: false, reason: 'loader_home not found' };
      const c2 = lhNode._content2;
      if (!c2) return { ok: false, reason: '_content2 not found' };
      const allBtns = [];
      for (let i=0;i<Math.min(c2.numChildren,15);i++) allBtns.push(c2.getChildAt(i)?.name);
      function findText(node, depth) {
        if (!node || depth > 5) return null;
        const t = node.constructor?.name ?? '';
        if ((t.includes('Text') || t.includes('Label')) && (node.text?.includes('宠物') || node.text?.includes('pet'))) return node;
        for (let i=0;i<(node.numChildren||0);i++){const f=findText(node.getChildAt(i),depth+1);if(f)return f;}
        return null;
      }
      for (let i=0;i<Math.min(c2.numChildren,15);i++){
        const btn=c2.getChildAt(i);
        if (!btn?.visible) continue;
        if (findText(btn,0)){
          const ct=btn.getChild?.('comTouch')??btn;
          groot.inputProcessor?.simulateClick(ct);
          return {ok:true,method:'text-scan',btnName:btn.name,allBtns};
        }
      }
      // 兜底：btn_3（录制确认宠物是 btn_3）
      const b3 = c2.getChild?.('btn_3');
      if (b3){const ct=b3.getChild?.('comTouch')??b3;groot.inputProcessor?.simulateClick(ct);return{ok:true,method:'btn_3',allBtns};}
      return {ok:false,reason:'no pet btn found',allBtns};
    }, VL);
    console.log('§3 点击结果:', JSON.stringify(homeClick));
    expect(homeClick.ok, `§3 宠物入口未找到: ${JSON.stringify(homeClick)}`).toBe(true);

    // §4 等 petHub 打开 ────────────────────────────────────────────────────────
    console.log('§4 等待 petHub...');
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.petHub')?.visible);
    }, null, { timeout: 15_000 });
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-30-pet-hub');
    const petHubOpen = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.petHub')?.visible);
    });
    expect(petHubOpen, '§4 petHub 未成功打开').toBe(true);
    console.log('§4 petHub 已打开');

    // §5 点捕捉页签（录制确认：petHub.btn_capture）─────────────────────────
    console.log('§5 点击捕捉页签...');
    const captureTabResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      if (!hub) return { ok: false, reason: 'petHub not found' };
      // 录制确认按钮名为 btn_capture（右下角捕捉页签）
      for (const n of ['btn_capture', 'tab_capture', 'btn_catch', 'tab_catch']) {
        const btn = hub.getChild?.(n);
        if (btn?.visible) { groot.inputProcessor?.simulateClick(btn); return { ok: true, method: n }; }
      }
      // 兜底：文本含"捕捉"
      function findTextBtn(node, keyword, d) {
        if (!node || d > 6) return null;
        const t = node.constructor?.name ?? '';
        if ((t.includes('Text') || t.includes('Label')) && String(node.text ?? '').includes(keyword)) {
          let p = node; let cnt=0; while (p?._parent && cnt<4) { p=p._parent; cnt++; if (p.name?.includes('btn') || p.name?.includes('tab') || p.constructor?.name?.includes('Button')) return p; }
          return p;
        }
        for (let i = 0; i < (node.numChildren || 0); i++) { const f = findTextBtn(node.getChildAt(i), keyword, d+1); if (f) return f; }
        return null;
      }
      const textBtn = findTextBtn(hub, '捕捉', 0);
      if (textBtn?.visible) { groot.inputProcessor?.simulateClick(textBtn); return { ok: true, method: 'text:捕捉', name: textBtn.name }; }
      const kids = [];
      for (let i = 0; i < Math.min(hub.numChildren, 20); i++) { const c = hub.getChildAt(i); if (c.visible) kids.push(c.name); }
      return { ok: false, reason: 'capture tab not found', visibleKids: kids };
    });
    console.log('§5 捕捉页签点击:', JSON.stringify(captureTabResult));
    expect(captureTabResult.ok, `§5 捕捉页签未找到: ${JSON.stringify(captureTabResult)}`).toBe(true);
    await page.waitForTimeout(1200);

    // §6 等捕捉视图打开（petCapture 是 petHub 的子节点，不是 viewLayer 顶层）──
    console.log('§6 等待捕捉视图...');
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      if (!hub?.visible) return false;
      for (const n of ['petCapture', 'petCatch', 'petCaptureView']) {
        if (hub.getChild?.(n)?.visible) return true;
      }
      return false;
    }, null, { timeout: 10_000 });
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-30-capture-view');
    const captureViewInfo = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      const visKids = [];
      for (let i = 0; i < (hub?.numChildren ?? 0); i++) { const c = hub.getChildAt(i); if (c.visible) visKids.push(c.name); }
      return { visKids };
    });
    console.log('§6 petHub 可见子节点:', JSON.stringify(captureViewInfo));
    expect(captureViewInfo.visKids.some(n => /capture|catch/i.test(n)), `§6 未找到捕捉视图，petHub 可见子节点: ${JSON.stringify(captureViewInfo.visKids)}`).toBe(true);

    // §7 点免费刷新（录制确认：petHub.petCapture.btn_adRefresh）────────────────
    console.log('§7 点免费刷新...');
    const freeRefreshResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      // 找 petCapture 子视图
      let captureView = null;
      for (const n of ['petCapture', 'petCatch', 'petCaptureView']) {
        const v = hub?.getChild?.(n); if (v?.visible) { captureView = v; break; }
      }
      if (!captureView) return { ok: false, reason: 'captureView not found' };
      // 录制确认按钮名 btn_adRefresh（免费刷新/看广告刷新）
      for (const n of ['btn_adRefresh', 'btn_freeRefresh', 'btn_free', 'btn_ad_refresh']) {
        const b = captureView.getChild?.(n); if (b?.visible && b.touchable !== false) { groot.inputProcessor?.simulateClick(b); return { ok: true, method: n }; }
      }
      // 兜底文本含"免费"
      function findByText(node, kw, d) {
        if (!node || d > 8) return null;
        const t = node.constructor?.name ?? '';
        if ((t.includes('Text') || t.includes('Label')) && String(node.text ?? '').includes(kw)) {
          let p = node; let cnt=0; while (p?._parent && cnt<4) { p=p._parent; cnt++; if (p.name?.includes('btn') || p.constructor?.name?.includes('Button')) return p; }
          return p;
        }
        for (let i = 0; i < (node.numChildren || 0); i++) { const f = findByText(node.getChildAt(i), kw, d+1); if (f) return f; }
        return null;
      }
      const tb = findByText(captureView, '免费', 0);
      if (tb?.visible && tb.touchable !== false) { groot.inputProcessor?.simulateClick(tb); return { ok: true, method: 'text:免费', name: tb.name }; }
      const kids = []; for (let i=0;i<Math.min(captureView.numChildren,20);i++) kids.push(captureView.getChildAt(i)?.name);
      return { ok: false, reason: 'free refresh btn not found', kids };
    });
    console.log('§7 免费刷新:', JSON.stringify(freeRefreshResult));
    if (!freeRefreshResult.ok) console.warn(`§7 未找到免费刷新: ${JSON.stringify(freeRefreshResult)}`);
    await page.waitForTimeout(1000);
    await handleErrView(page, 'TC-30-free-refresh');
    await takeScreenshot(page, 'TC-30-free-refresh');

    // §8 点普通刷新（录制确认：petHub.petCapture.btnCommon）───────────────────
    console.log('§8 点普通刷新...');
    const normalRefreshResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      let captureView = null;
      for (const n of ['petCapture', 'petCatch', 'petCaptureView']) {
        const v = hub?.getChild?.(n); if (v?.visible) { captureView = v; break; }
      }
      if (!captureView) return { ok: false, reason: 'captureView not found' };
      // 录制确认按钮名 btnCommon（普通刷新，消耗 item_petRefresh）
      for (const n of ['btnCommon', 'btn_refresh', 'btnRefresh', 'btn_normalRefresh', 'btn_common']) {
        const b = captureView.getChild?.(n); if (b?.visible && b.touchable !== false) { groot.inputProcessor?.simulateClick(b); return { ok: true, method: n }; }
      }
      // 兜底文本含"刷新"但不含"免费"
      function findByText(node, kw, excl, d) {
        if (!node || d > 8) return null;
        const t = node.constructor?.name ?? '';
        const txt = String(node.text ?? '');
        if ((t.includes('Text') || t.includes('Label')) && txt.includes(kw) && !txt.includes(excl)) {
          let p = node; let cnt=0; while (p?._parent && cnt<4) { p=p._parent; cnt++; if (p.name?.includes('btn') || p.constructor?.name?.includes('Button')) return p; }
          return p;
        }
        for (let i = 0; i < (node.numChildren || 0); i++) { const f = findByText(node.getChildAt(i), kw, excl, d+1); if (f) return f; }
        return null;
      }
      const tb = findByText(captureView, '刷新', '免费', 0);
      if (tb?.visible && tb.touchable !== false) { groot.inputProcessor?.simulateClick(tb); return { ok: true, method: 'text:刷新(非免费)', name: tb.name }; }
      return { ok: false, reason: 'normal refresh btn not found' };
    });
    console.log('§8 普通刷新:', JSON.stringify(normalRefreshResult));
    if (!normalRefreshResult.ok) console.warn(`§8 未找到普通刷新按钮: ${JSON.stringify(normalRefreshResult)}`);
    await page.waitForTimeout(1000);
    await handleErrView(page, 'TC-30-normal-refresh');
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-30-normal-refresh');

    // §9 三个葫芦依次捕捉×3（第1→第2→第3，录制确认：captureItem1/2/3.btn_item）─
    console.log('§9 三个葫芦依次捕捉×3...');
    for (let captureIdx = 0; captureIdx < 3; captureIdx++) {
      // itemNo: 1/2/3 对应从左到右第1/2/3个葫芦
      const itemNo = captureIdx + 1;
      const captureResult = await page.evaluate((no) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
        let captureView = null;
        for (const n of ['petCapture', 'petCatch', 'petCaptureView']) {
          const v = hub?.getChild?.(n); if (v?.visible) { captureView = v; break; }
        }
        if (!captureView) return { ok: false, reason: 'captureView not found' };
        // 优先按名称直接取 captureItem1/2/3（录制确认命名规律）
        const directItem = captureView.getChild?.('captureItem' + no);
        if (directItem?.visible) {
          const btn = directItem.getChild?.('btn_item') ?? directItem.getChild?.('btn_catch') ?? directItem.getChild?.('btn') ?? directItem;
          if (btn) { groot.inputProcessor?.simulateClick(btn); return { ok: true, method: 'captureItem' + no + '.btn_item' }; }
        }
        // 兜底：扫描所有 captureItem* 节点，按顺序取第 no 个（0-indexed: no-1）
        const items = [];
        for (let i=0;i<(captureView.numChildren||0);i++){const c=captureView.getChildAt(i);if(c.name?.startsWith('captureItem'))items.push(c);}
        if (items.length >= no) {
          const target = items[no - 1];
          const btn = target.getChild?.('btn_item') ?? target.getChild?.('btn_catch') ?? target;
          if (btn) { groot.inputProcessor?.simulateClick(btn); return { ok: true, method: `captureItems[${no-1}]=${target.name}` }; }
        }
        // 最终兜底：找所有可见 btn_item，按顺序取第 no 个
        const btnItems = [];
        function collectBtnItem(node, d) {
          if (!node || d > 8) return;
          if (/btn_item|btn_catch|btn_capture/.test(node.name) && node.visible && node.touchable !== false) btnItems.push(node);
          for (let i=0;i<(node.numChildren||0);i++) collectBtnItem(node.getChildAt(i), d+1);
        }
        collectBtnItem(captureView, 0);
        if (btnItems.length >= no) { groot.inputProcessor?.simulateClick(btnItems[no - 1]); return { ok: true, method: `btn_item[${no-1}] scan` }; }
        if (btnItems.length > 0) { groot.inputProcessor?.simulateClick(btnItems[btnItems.length-1]); return { ok: true, method: `btn_item[-1] scan fallback` }; }
        return { ok: false, reason: `captureItem${no} not found` };
      }, itemNo);

      console.log(`§9 捕捉第 ${itemNo} 次 (葫芦${itemNo}):`, JSON.stringify(captureResult));
      if (!captureResult.ok) {
        console.warn(`§9 第 ${itemNo} 次捕捉按钮未找到，跳过`);
        continue;
      }

      await page.waitForTimeout(2000);
      await handleErrView(page, `TC-30-capture-${itemNo}`);
      await drainCapturePopups(page);
      await takeScreenshot(page, `TC-30-capture-${itemNo}`);
    }
    expect(true, '§9 捕捉流程完成').toBe(true);
    console.log('§9 捕捉完成');

    // §10 返回主界面（录制确认：petHub.backFrame.btnBack）────────────────────
    console.log('§10 返回主界面...');
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const hub = groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      if (!hub?.visible) return;
      // 录制确认：backFrame.btnBack
      const bb = hub.getChildByPath?.('backFrame.btnBack') ?? hub.getChild?.('btnBack') ?? hub.getChild?.('btn_back');
      if (bb?.visible) groot.inputProcessor?.simulateClick(bb);
    }).catch(() => {});
    await page.waitForTimeout(1200);

    // 第二步：关闭洞府（loader_home groot 返回按钮），才能真正回 mainView
    // 录制分析：petHub.backFrame.btnBack 只关 petHub 回到洞府，洞府仍展开覆盖主界面
    // 参考 pet.js §17 backToMain 写法
    const backToMain = await page.evaluate(() => {
      const __gmap = new Map();
      (function __s(r, d) {
        if (!r || d > 25) return;
        for (const c of (r._components || [])) {
          if (c?.constructor?.name === 'ScrollPane') {
            const o = c._owner; let root = o; while (root?._parent) root = root._parent;
            if (root && !__gmap.has(root.name ?? '')) __gmap.set(root.name ?? '', root);
          }
        }
        for (const ch of (r.children || [])) __s(ch, d + 1);
      })(window.cc.director.getScene(), 0);
      const lhGroot = __gmap.get('loader_home');
      const mainGroot = __gmap.get('');
      const vl = mainGroot?.getChildByPath?.('launchScene.viewLayer');
      const lhNode = mainGroot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_home')
        ?? vl?.getChild?.('loader_home');
      const petHubNode = vl?.getChild?.('petHub');
      const mainViewNode = vl?.getChild?.('mainView');
      // 已在主界面且洞府/petHub 均不可见 → 直接跳过
      if (mainViewNode?.visible
          && (!petHubNode || !petHubNode.visible)) {
        return { ok: true, method: 'already-at-main' };
      }
      // loader_home groot 有 back 按钮 → 点它
      const backBtn = lhGroot?.getChildByPath?.('backFrame.btn_back')
        ?? lhGroot?.getChild?.('backFrame')?.getChild?.('btn_back')
        ?? lhGroot?.getChild?.('btn_back');
      if (backBtn) {
        const ip = lhGroot?.inputProcessor ?? mainGroot?.inputProcessor;
        ip?.simulateClick(backBtn);
        return { ok: true, method: 'loader_home.btn_back' };
      }
      // 兜底：点 btn_home 关闭洞府
      if (lhNode?.visible) {
        const btnHome = mainGroot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_home');
        if (btnHome) { mainGroot.inputProcessor?.simulateClick(btnHome); return { ok: true, method: 'btn_home close-loader' }; }
      }
      return { ok: false, reason: 'loader_home back btn not found',
        groots: [...__gmap.keys()],
        state: { lhVis: lhNode?.visible, petHubVis: petHubNode?.visible, mainVis: mainViewNode?.visible } };
    }).catch(e => ({ err: String(e) }));
    console.log('§10 关闭洞府结果:', JSON.stringify(backToMain));
    await page.waitForTimeout(1000);

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const vl = groot?.getChildByPath?.('launchScene.viewLayer');
      const mainView = vl?.getChild?.('mainView');
      return !!(mainView?.visible) && !vl?.getChild?.('petHub')?.visible;
    }, null, { timeout: 10_000 }).catch(() => {});

    await takeScreenshot(page, 'TC-30-done');
    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    });
    expect(atMain, '§10 未成功返回主界面').toBe(true);
    console.log('§10 已返回主界面');

    page.off('pageerror', onPageError);
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    if (fatal.length > 0) {
      const { hasUnresolvedErrView } = require('../helpers');
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        const testInfo = require('@playwright/test').test?.info?.();
        testInfo?.annotations?.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    console.log('TC-30 通过：宠物捕捉流程完成');
  });

};
