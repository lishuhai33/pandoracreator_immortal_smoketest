/**
 * TC-26: 宠物 — GM添加 → 洞府入口 → 布阵一键补齐 → 养成(升级×2+洗髓) →
 *         合宠 → 炼宠(洗练) → 重置 → 放生 → 返回主界面
 *
 * 流程：
 *   §1  GM 添加宠物 + 道具
 *   §2  进入洞府
 *   §3  点宠物入口（扫描 loader_home._content2 按钮）
 *   §4  等 petHub 打开
 *   §5  点"暂无装配"中位槽 → 布阵弹窗
 *   §6  一键补齐 → 确定 → 回 petHub
 *   §7  选已生效第一个宠物 → 进入养成视图
 *   §8  勾选提升10级 → 升级×2
 *   §9  放大镜 → 洗髓 → 确定
 *   §10 合宠 tab → + → 勾选3只 → 确定 → 确认合宠 → 关弹窗
 *   §11 炼宠 tab → 全部锁定 → 全部解锁 → 锁一技能 → 洗练 → 保存结果 → 确认
 *   §12 返回 petHub（养成视图 back button）
 *   §13 选未生效宠物 → 养成视图 → 升级1次
 *   §14 重置 → 确认 → 关弹窗
 *   §15 放生 → 确认 → 关弹窗
 *   §16 返回主界面
 */
const { gc, closeAllPopups, takeScreenshot, handleErrView, gmAddReward } = require('../helpers');

const VL = 'launchScene.viewLayer';
const PL = 'launchScene.popupLayer';

// groot 获取 snippet（inline 用）
const GROOT_SNIPPET = `
  function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
  const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
  let groot=glist;while(groot?._parent)groot=groot._parent;
`;

// petGet / 升星成功 等"点击任意空白区域关闭"的弹窗，需要真实 touch 事件
async function drainPetPopups(page) {
  for (let round = 0; round < 10; round++) {
    const info = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const names = [];
      let hasTapToClose = false;
      for (let i=0;i<(pl?.numChildren??0);i++){
        const c=pl.getChildAt(i);
        if(!c.visible||!c.name)continue;
        names.push(c.name);
        // 检测"点击任意空白区域关闭"类弹窗（petGet、升星成功等）
        function hasText(node,txt,d){if(!node||d>8)return false;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return true;for(let i=0;i<(node.numChildren||0);i++){if(hasText(node.getChildAt(i),txt,d+1))return true;}return false;}
        if(hasText(c,'点击任意',0)||hasText(c,'任意区域',0)){hasTapToClose=true;}
      }
      return {names, hasTapToClose};
    }).catch(() => ({names:[], hasTapToClose:false}));

    if (!info.names.length) {
      await page.waitForTimeout(1500);
      const n2 = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl = groot?.getChildByPath?.('launchScene.popupLayer');
        const out = [];
        for (let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)out.push(c.name);}
        return out;
      }).catch(() => []);
      if (!n2.length) break;
    }
    console.log(`  drainPetPopups[${round}] 残留: ${info.names.join(',')}`);

    // petGet 或含"点击任意空白"文字的弹窗 → tap 屏幕中央关闭
    if (info.names.includes('petGet') || info.hasTapToClose) {
      const rect = await page.evaluate(()=>{const c=window.cc.game?.canvas??document.getElementById('GameCanvas');const r=c?.getBoundingClientRect?.();return r?{left:r.left,top:r.top,width:r.width,height:r.height}:null;});
      if (rect) { await page.touchscreen.tap(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5); await page.waitForTimeout(600); }
    }
    await closeAllPopups(page);
    await page.waitForTimeout(500);
  }
}

module.exports = function register(test, getPage, expect) {

  test('TC-26: 宠物 — 布阵、养成、合宠、炼宠、重置、放生、返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (msg) => jsErrors.push(msg.message || String(msg));
    page.on('pageerror', onPageError);

    // §1 GM 添加宠物和道具 ─────────────────────────────────────────────────────
    console.log('§1 GM 添加宠物和道具...');
    const petResult = await gmAddReward(page, { tag: 'pet_q6_1_normal', num: 10, type: 'Pet' });
    console.log('添加宠物:', JSON.stringify(petResult));
    expect(petResult.ok, '§1 GM 添加宠物失败: ' + JSON.stringify(petResult)).toBe(true);

    const items = ['item_xiancao','item_jinliulu','item_zizhidan','item_petRefresh','item_petBall_1','item_petBall_2','item_petBall_3'];
    for (const tag of items) {
      const r = await gmAddReward(page, { tag, num: 5000, type: 'Item' });
      console.log(`  ${tag}:`, r.ok);
    }
    await page.waitForTimeout(1500);
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-26-gm-done');
    console.log('§1 通过');

    // §2 进入洞府 ───────────────────────────────────────────────────────────────
    console.log('§2 进入洞府...');
    await gc(page, `${VL}.mainView.btn_home`);
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-26-home-open');
    console.log('§2 洞府已打开');

    // §3 点宠物入口（扫描 _content2 所有按钮，找文本含"宠物"的；兜底 btn_3）───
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
      // 兜底：btn_3
      const b3 = c2.getChild?.('btn_3');
      if (b3){const ct=b3.getChild?.('comTouch')??b3;groot.inputProcessor?.simulateClick(ct);return{ok:true,method:'btn_3',allBtns};}
      return {ok:false,reason:'no pet btn found',allBtns};
    }, VL);
    console.log('§3 点击结果:', JSON.stringify(homeClick));

    // §4 等 petHub 打开 ────────────────────────────────────────────────────────
    console.log('§4 等待 petHub...');
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.petHub')?.visible);
    }, null, { timeout: 15_000 });
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-26-pet-main');
    const petHubOpen = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.petHub')?.visible);
    }).catch(() => false);
    expect(petHubOpen, '§4 petHub 未打开').toBe(true);
    console.log('§4 petHub 已打开');

    // §5 点"暂无装配"中位槽 → 打开布阵（用真实 touch，simulateClick 对 GComponent 无效）──
    console.log('§5 点中位槽打开布阵...');
    const slotStagePos = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pm=groot?.getChildByPath?.(vl+'.petHub');
      if(!pm)return{ok:false,reason:'petHub not found'};
      const sw=groot.width??720, sh=groot.height??1280;
      const topKids=[];for(let i=0;i<Math.min(pm.numChildren,25);i++){const ch=pm.getChildAt(i);topKids.push({name:ch.name,ctor:ch.constructor?.name,vis:ch.visible,nc:ch.numChildren,x:Math.round(ch.x),y:Math.round(ch.y),w:Math.round(ch.width),h:Math.round(ch.height)});}

      // 找命名 slot 节点，取其中心的 stage 坐标
      for(const sn of ['priority_0','priority_1','priority_2','slot_0','slot_1','slot_2','slot_mid','btn_formation']){
        const slot=findNode(pm,sn,0);
        if(slot){const sp=slot.localToGlobal(slot.width/2,slot.height/2);return{ok:true,stageX:sp.x,stageY:sp.y,sw,sh,node:sn,ctor:slot.constructor?.name,topKids};}
      }
      // 按文字找"暂无"节点，向上找可触摸容器的中心坐标
      function findTextStagePos(node,txt,d){
        if(!node||d>12)return null;
        const t=node.constructor?.name??'';
        if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt)){
          let p=node._parent;
          for(let n=0;n<6&&p&&p!==pm;n++){
            if(p.touchable!==false){const sp=p.localToGlobal(p.width/2,p.height/2);return{stageX:sp.x,stageY:sp.y,sw,sh,node:p.name,ctor:p.constructor?.name,topKids};}
            p=p._parent;
          }
          const sp=node.localToGlobal(node.width/2,node.height/2);
          return{stageX:sp.x,stageY:sp.y,sw,sh,node:'text-暂无',topKids};
        }
        for(let i=0;i<(node.numChildren||0);i++){const f=findTextStagePos(node.getChildAt(i),txt,d+1);if(f)return f;}
        return null;
      }
      const tp=findTextStagePos(pm,'暂无',0);
      if(tp)return tp;
      // 最后兜底：petHub 顶部 20% 中心（布阵区通常在上方）
      const sp=pm.localToGlobal(pm.width*0.5,pm.height*0.18);
      return{ok:true,stageX:sp.x,stageY:sp.y,sw,sh,node:'fallback-top',topKids};
    }, VL);
    console.log('§5 slot:', JSON.stringify({...slotStagePos,topKids:undefined}));
    if(slotStagePos?.topKids) console.log('§5 petHub kids:', JSON.stringify(slotStagePos.topKids));

    const _cvs5 = await page.evaluate(()=>{const c=window.cc.game?.canvas??document.getElementById('GameCanvas');const r=c?.getBoundingClientRect?.();return r?{left:r.left,top:r.top,width:r.width,height:r.height}:null;});
    if(_cvs5 && slotStagePos?.sw){
      const tx=_cvs5.left+(slotStagePos.stageX/slotStagePos.sw)*_cvs5.width;
      const ty=_cvs5.top+(slotStagePos.stageY/slotStagePos.sh)*_cvs5.height;
      console.log(`§5 touchscreen.tap (${tx.toFixed(0)},${ty.toFixed(0)})`);
      await page.touchscreen.tap(tx, ty);
    }
    await page.waitForTimeout(1500);
    await takeScreenshot(page, 'TC-26-formation-open');

    // §6 等布阵弹窗出现 → 一键补齐 → 确定 ────────────────────────────────────────────────────────
    console.log('§6 等布阵弹窗...');
    // 先等布阵弹窗/视图出现（最多 5s），再操作
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const pm=groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      function hasFillBtn(scope){
        if(!scope)return false;
        for(const n of['btn_auto','btn_fill','btn_autoFill','btn_one_click','btn_complete']){const b=findNode(scope,n,0);if(b?.visible)return true;}
        function fbt(node,txt,d){if(!node||d>8)return false;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return true;for(let i=0;i<(node.numChildren||0);i++){if(fbt(node.getChildAt(i),txt,d+1))return true;}return false;}
        return fbt(scope,'一键补齐',0)||fbt(scope,'补齐',0);
      }
      for(let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible&&hasFillBtn(c))return true;}
      return !!(pm&&hasFillBtn(pm));
    }, null, {timeout:5_000}).catch(()=>console.warn('§6 布阵弹窗等待超时，继续'));

    // 打印当前弹窗结构（方便排查）
    const formDbg = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const popups=[];for(let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible)popups.push({name:c.name,nc:c.numChildren});}
      const pm=groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      const pmKids=[];if(pm){for(let i=0;i<Math.min(pm.numChildren,20);i++){const ch=pm.getChildAt(i);pmKids.push({name:ch.name,vis:ch.visible,nc:ch.numChildren});}}
      return{popups,pmKids};
    });
    console.log('§6 弹窗结构:', JSON.stringify(formDbg));

    // 截图查看布阵弹窗状态
    await takeScreenshot(page, 'TC-26-formation-popup');
    console.log('§6 一键补齐...');
    const autoFill = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');

      // 用 FUI getChild 直接访问（比 findNode/.children 更可靠）
      const priorityPopup = pl?.getChild?.('petPrioritySetPopup');

      // 扫描弹窗内所有节点（含文本），确认按钮名
      const scanItems = [];
      function scanAll(node, d) {
        if (!node || d > 8) return;
        const t = node.constructor?.name ?? '';
        let txt = '';
        if (t.includes('Text') || t.includes('Label')) txt = String(node.text ?? '');
        if (node.name || txt) scanItems.push({name:node.name,ctor:t,vis:node.visible,text:txt.slice(0,20),nc:node.numChildren||0});
        for (let i = 0; i < (node.numChildren||0); i++) scanAll(node.getChildAt(i), d+1);
      }
      if (priorityPopup) scanAll(priorityPopup, 0);

      function findNodeFUI(scope,n,d){if(!scope||d>8)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}

      if (!priorityPopup?.visible) return {ok:false, reason:'popup not visible', scanItems};

      for (const n of ['btn_auto','btn_fill','btn_autoFill','btn_one_click','btn_complete','btn_quick','btn_one_fill']) {
        const b = findNodeFUI(priorityPopup, n, 0);
        if (b?.visible) { groot.inputProcessor?.simulateClick(b); return {ok:true, name:n, scanItems}; }
      }
      const b = findByText(priorityPopup,'一键补齐',0) ?? findByText(priorityPopup,'补齐',0) ?? findByText(priorityPopup,'自动',0);
      if (b) { groot.inputProcessor?.simulateClick(b); return {ok:true, method:'text:'+String(b.name||'?'), scanItems}; }
      return {ok:false, reason:'no fill button found', scanItems};
    });
    console.log('§6 一键补齐:', JSON.stringify({...autoFill,scanItems:undefined}));
    // §6 scan 内容太多，仅在失败时打印
    if (!autoFill?.ok && autoFill?.scanItems) console.log('§6 popup scan:', JSON.stringify(autoFill.scanItems.slice(0,20)));

    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-26-after-autofill');

    // 点 btn_confirm 确认布阵（游戏日志确认：petPrioritySetPopup/btn_confirm）
    const confirmFill = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const priorityPopup = pl?.getChild?.('petPrioritySetPopup');
      if (!priorityPopup?.visible) return {ok:false, reason:'popup not visible after fill'};
      // 直接用已知按钮名（游戏日志确认）
      const btn = priorityPopup.getChild?.('btn_confirm');
      if (btn?.visible) { groot.inputProcessor?.simulateClick(btn); return {ok:true, method:'btn_confirm'}; }
      // 兜底
      function findNodeFUI(scope,n,d){if(!scope||d>8)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      for (const n of ['btn_ok','btn_sure','btnOk']) { const b=findNodeFUI(priorityPopup,n,0); if(b?.visible){groot.inputProcessor?.simulateClick(b);return{ok:true,method:n};} }
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      const b = findByText(priorityPopup,'确定',0) ?? findByText(priorityPopup,'确认',0);
      if (b) { groot.inputProcessor?.simulateClick(b); return {ok:true, method:'text-确定'}; }
      return {ok:false, reason:'btn_confirm not found'};
    });
    console.log('§6 确定:', JSON.stringify(confirmFill));
    await page.waitForTimeout(1500);
    await handleErrView(page, 'pet-formation');
    await closeAllPopups(page);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-26-formation-done');
    expect(confirmFill.ok, '§6 点确定失败: ' + JSON.stringify(confirmFill)).toBe(true);
    console.log('§6 一键补齐+确定完成 ✓');

    // §7 点已生效第一个宠物 → 养成视图 ─────────────────────────────────────────
    console.log('§7 选已生效第一个宠物...');
    // 游戏日志确认路径：petHub/petList/listPet//cell_0 → petUpgrade 视图打开
    // 用 FUI getChild 链访问（.children 无法穿透 FUI 虚拟列表）
    const cellClick7 = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pm=groot?.getChildByPath?.(vl+'.petHub');
      if(!pm)return{ok:false,reason:'petHub not found'};

      const petList = pm.getChild?.('petList');
      if (!petList) return {ok:false, reason:'petList not found'};
      const listPet = petList.getChild?.('listPet');
      if (!listPet) return {ok:false, reason:'listPet not found', petListNc:petList.numChildren};
      if (listPet.numChildren === 0) return {ok:false, reason:'listPet is empty'};

      const section0 = listPet.getChildAt(0); // 已生效区段（空名节点）
      const secInfo = {secName:section0.name, secNc:section0.numChildren, secCtor:section0.constructor?.name};

      // 路径: listPet//cell_0 → section0.getChild('cell_0')（按名字找，getChildAt(0)是背景图）
      // 也尝试 cell_1, cell_2 等备用，以及 list_item_0 等命名方式
      let cell0 = section0.getChild?.('cell_0') ?? section0.getChild?.('cell_1');
      if (!cell0) {
        // 遍历 section0 的子节点找非 GImage 的第一个可交互节点
        for (let i = 0; i < section0.numChildren; i++) {
          const c = section0.getChildAt(i);
          const t = c.constructor?.name ?? '';
          if (t !== 'GImage' && c.visible) { cell0 = c; break; }
        }
      }
      if (!cell0) {
        const section1 = listPet.numChildren > 1 ? listPet.getChildAt(1) : null;
        if (section1) {
          const fallback = section1.getChild?.('cell_0') ?? section1.getChild?.('cell_1');
          if (fallback) { groot.inputProcessor?.simulateClick(fallback); return {ok:true, via:'section1.cell0-named', cellName:fallback.name, secInfo}; }
        }
        return {ok:false, reason:'cell_0 not found in section0', secInfo};
      }

      const cellInfo = {cellName:cell0.name, cellCtor:cell0.constructor?.name, cellNc:cell0.numChildren};
      groot.inputProcessor?.simulateClick(cell0);
      return {ok:true, via:'getChild→cell0-named', cellInfo, secInfo};
    }, VL);
    console.log('§7 宠物格点击:', JSON.stringify(cellClick7));
    expect(cellClick7.ok, '§7 宠物格点击失败: ' + JSON.stringify(cellClick7)).toBe(true);

    // 等待 petUpgrade 视图打开（游戏日志确认视图名：petUpgrade）
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if (!groot) return false;
      const petUpgrade = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      if (petUpgrade?.visible) return true;
      for (const n of ['petNurture','petGrow','petTraining','petDetail','petLvup','petCultivate']) {
        const v = groot?.getChildByPath?.('launchScene.viewLayer.' + n);
        if (v?.visible) return true;
      }
      return false;
    }, null, { timeout: 10_000 }).catch(() => console.warn('§7 petUpgrade 等待超时'));
    await page.waitForTimeout(800);

    const nurtureDbg = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      const views=[];for(let i=0;i<(vl?.numChildren??0);i++){const c=vl.getChildAt(i);if(c.visible)views.push(c.name);}
      // 专门扫 petUpgrade 内所有可交互节点（含 GCheckBox、GComponent with touchable）
      const petUpgradeNode = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      const upgradeNodes=[];
      function scanAll(node,d){
        if(!node||d>14)return;
        const t=node.constructor?.name??'';
        let txt='';
        function getTxt(n,dd){if(!n||dd>4)return;const tt=n.constructor?.name??'';if(tt.includes('Text')||tt.includes('Label'))txt+=String(n.text??'');for(let i=0;i<(n.numChildren||0);i++)getTxt(n.getChildAt(i),dd+1);}
        getTxt(node,0);
        if(t==='GButton'||t==='CommonBtn'||t==='GCheckBox'||(node.visible&&node.touchable===true)){
          upgradeNodes.push({name:node.name,ctor:t,text:txt.trim().slice(0,20),vis:node.visible});
        }
        for(let i=0;i<(node.numChildren||0);i++)scanAll(node.getChildAt(i),d+1);
      }
      if(petUpgradeNode)scanAll(petUpgradeNode,0);
      return{views,upgradeNodes};
    }).catch(()=>({views:[],upgradeNodes:[]}));
    console.log('§7 视图状态:', JSON.stringify({views:nurtureDbg.views}));
    // §7 upgradeNodes 只在首次运行时打印（用于确认按钮名）
    if (nurtureDbg.upgradeNodes?.length) console.log('§7 upgradeNodes(前10):', JSON.stringify(nurtureDbg.upgradeNodes.slice(0,10)));
    await takeScreenshot(page, 'TC-26-nurture-open');
    console.log('§7 petUpgrade 养成视图已打开');

    // §8 勾选提升10级 → 升级×2 ───────────────────────────────────────────────
    // petUpgrade 内部用自定义组件（PetUpLevelView）—— 必须从 getChildByPath 获取后用 FUI getChildAt 遍历
    console.log('§8 勾选提升10级...');
    const checkLv10 = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // btn_checkbox 是"提升10级"勾选按钮（GButton 类型）
      const box = findNodeFUI(pu,'btn_checkbox',0);
      if(box?.visible){groot.inputProcessor?.simulateClick(box);return{ok:true,name:'btn_checkbox'};}
      return{ok:false,reason:'btn_checkbox not found'};
    });
    console.log('§8 提升10级:', JSON.stringify(checkLv10));
    await page.waitForTimeout(500);

    for (let i = 0; i < 2; i++) {
      console.log(`§8 升级 第${i+1}次...`);
      const r = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        // btnCommon 是"升级"按钮（CommonBtn 类型）
        const b = findNodeFUI(pu,'btnCommon',0);
        if(b?.visible){groot.inputProcessor?.simulateClick(b);return{ok:true,name:'btnCommon'};}
        return{ok:false,reason:'btnCommon not found'};
      });
      console.log(`  升级${i+1}:`, JSON.stringify(r));
      await page.waitForTimeout(800);
      await handleErrView(page, `pet-upgrade-${i+1}`);
      await closeAllPopups(page);
      await page.waitForTimeout(400);
    }
    await takeScreenshot(page, 'TC-26-upgraded');
    console.log('§8 升级×2 完成');

    // §9 放大镜 → 洗髓 → 确定 ─────────────────────────────────────────────────
    // 放大镜在 PetUpLevelView 里，紧挨"普通:2"文字右侧，扫描确认名为 btnRule
    console.log('§9 打开洗髓...');
    const washSoulOpen = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // btnRule 是放大镜/洗髓入口按钮（PetUpLevelView 扫描确认）
      for(const n of ['btnRule','btn_search','btn_detail','btn_wash_soul','btn_washSoul','btn_magnify']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      return{ok:false,reason:'magnify btn not found'};
    });
    console.log('§9 放大镜:', JSON.stringify(washSoulOpen));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-26-washsoul-open');

    // 点洗髓
    const washBtn = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const scope of [pl,vl]){
        if(!scope)continue;
        for(const n of ['btn_wash','btn_washSoul','btn_reset_soul','btn_refine']){
          const b=findNode(scope,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
        }
        const b=findByText(scope,'洗髓',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-洗髓'};}
      }
      return{ok:false};
    });
    console.log('§9 洗髓按钮:', JSON.stringify(washBtn));
    await page.waitForTimeout(800);

    // 点确定（洗髓后按钮替换为确定）
    const washConfirm = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const scope of [pl,vl]){
        if(!scope)continue;
        for(const n of ['btn_ok','btn_confirm','btn_sure','btnOk']){
          const b=findNode(scope,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
        }
        const b=findByText(scope,'确定',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-确定'};}
      }
      return{ok:false};
    });
    console.log('§9 洗髓确定:', JSON.stringify(washConfirm));
    await page.waitForTimeout(800);
    await handleErrView(page, 'pet-washsoul');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-26-washsoul-done');
    console.log('§9 洗髓完成');

    // §10 合宠 tab ────────────────────────────────────────────────────────────
    // 日志确认：合宠 tab = petUpgrade/btn_starUp，合宠子视图名 = starLevel
    console.log('§10 点合宠 tab...');
    const combineTab = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // btn_starUp 是合宠 tab 按钮（扫描确认）
      for(const n of ['btn_starUp','btn_combine','btn_merge','btn_fusion','tab_combine']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      const b=findByText(pu,'合宠',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-合宠'};}
      return{ok:false};
    });
    console.log('§10 合宠 tab:', JSON.stringify(combineTab));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-26-combine-view');

    // 点 + 号（日志确认：petUpgrade/starLevel/btn_choose）
    const addBtn = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // btn_choose 在 starLevel 子视图内
      for(const n of ['btn_choose','btn_add','btn_plus','btn_select','btn_material']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      return{ok:false};
    });
    console.log('§10 + 号:', JSON.stringify(addBtn));
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-26-combine-popup');

    // 弹窗里勾选宠物（petUpStarMaterial，路径：petList//btn_checkbox）
    // 游戏日志确认：petList 的直接子节点（unnamed section）就含 btn_checkbox
    // 不需要再进 cell 一层（多走一层会拿到错误元素）
    const selectPets = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      if(!pl)return{ok:false,reason:'popupLayer not found'};

      const starPopup = pl.getChild?.('petUpStarMaterial');
      const popup = starPopup?.visible ? starPopup : (() => {
        for(let pi=0;pi<pl.numChildren;pi++){const c=pl.getChildAt(pi);if(c.visible&&c.name)return c;}
        return null;
      })();
      if(!popup)return{ok:false,reason:'no visible popup'};

      const petList = popup.getChild?.('petList');
      if(!petList)return{ok:false,reason:'petList not found in '+popup.name,nc:popup.numChildren};

      // 路径 petList//btn_checkbox：每个直接子节点（unnamed section）就含 btn_checkbox
      let clicked=0;
      const dbg=[];
      for(let si=0;si<petList.numChildren&&clicked<3;si++){
        const section = petList.getChildAt(si);
        const cb = section?.getChild?.('btn_checkbox');
        dbg.push({si,name:section?.name,cbVis:cb?.visible,cbTouchable:cb?.touchable});
        if(cb&&cb.visible&&cb.touchable!==false){groot.inputProcessor?.simulateClick(cb);clicked++;}
      }
      return{ok:clicked>0,clicked,popup:popup.name,dbg:dbg.slice(0,6)};
    });
    console.log('§10 勾选宠物:', JSON.stringify(selectPets));
    await page.waitForTimeout(800);

    // 弹窗里点确定
    const popupOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const n of ['btn_ok','btn_confirm','btnOk']){const b=findNode(pl,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}}
      const b=findByText(pl,'确定',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-确定'};}
      return{ok:false};
    });
    console.log('§10 弹窗确定:', JSON.stringify(popupOk));
    await page.waitForTimeout(1200);

    // 点确认合宠
    const confirmCombine = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const scope of [vl,pl]){
        if(!scope)continue;
        for(const n of ['btn_combine_confirm','btn_ok_combine','btn_start','btn_combine']){
          const b=findNode(scope,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
        }
        const b=findByText(scope,'确认合宠',0)??findByText(scope,'开始合宠',0);
        if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-确认合宠'};}
      }
      return{ok:false};
    });
    console.log('§10 确认合宠:', JSON.stringify(confirmCombine));
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-26-combine-result');
    // 关闭升星成功 + petGet 弹窗
    await drainPetPopups(page);
    await takeScreenshot(page, 'TC-26-combine-done');
    const combineOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      // 确认弹窗已清空（没有升星/petGet 弹窗残留），且仍在养成/合宠视图
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let vis=0;for(let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)vis++;}
      return vis===0;
    }).catch(() => false);
    expect(combineOk, '§10 合宠后仍有残留弹窗').toBe(true);
    console.log('§10 合宠完成');

    // §11 炼宠 tab ─────────────────────────────────────────────────────────────
    // 日志确认：炼宠 tab = btn_random，子视图 = PetUpRefineView
    console.log('§11 点炼宠 tab...');
    const refineTab = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // btn_random 是炼宠 tab 按钮（扫描确认）
      for(const n of ['btn_random','btn_refine','tab_refine','btn_smelt']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      const b=findByText(pu,'炼宠',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-炼宠'};}
      return{ok:false};
    });
    console.log('§11 炼宠 tab:', JSON.stringify(refineTab));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-26-refine-view');

    // 全部锁定 / 全部解锁（扫描确认名：btn_allLock / btn_allRelease）
    for (const [action, names] of [
      ['全部锁定', ['btn_allLock','btn_lock_all','btn_lockAll']],
      ['全部解锁', ['btn_allRelease','btn_unlock_all','btn_unlockAll']],
    ]) {
      const r = await page.evaluate((names) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        for(const n of names){
          const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
        }
        return{ok:false};
      }, names);
      console.log(`§11 ${action}:`, JSON.stringify(r));
      await page.waitForTimeout(500);
    }

    // 锁一个技能（点技能下方的锁图标）
    const lockSkill = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findAllLocks(node,d,result){
        if(!node||d>10)return;
        if((node.name==='btn_lock'||node.name==='lock'||node.name==='icon_lock')&&node.visible)result.push(node);
        for(let i=0;i<(node.numChildren||0);i++)findAllLocks(node.getChildAt(i),d+1,result);
      }
      const locks=[];findAllLocks(pu,0,locks);
      if(locks.length){groot.inputProcessor?.simulateClick(locks[0]);return{ok:true,total:locks.length,clicked:locks[0].name};}
      return{ok:false,reason:'no lock icons'};
    });
    console.log('§11 锁技能:', JSON.stringify(lockSkill));
    await page.waitForTimeout(500);

    // 点洗练（按钮名 btnCommon，文字"洗炼"，在 PetUpRefineView 内）
    const refineBtn = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      // 注意：按钮文字是"洗炼"（不是"洗练"）
      const b=findByText(pu,'洗炼',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-洗炼',name:b.name};}
      for(const n of ['btn_wash','btn_refine_skill','btn_wash_skill','btn_roll']){
        const b2=findNodeFUI(pu,n,0);if(b2?.visible&&b2?.touchable!==false){groot.inputProcessor?.simulateClick(b2);return{ok:true,name:n};}
      }
      return{ok:false};
    });
    console.log('§11 洗练:', JSON.stringify(refineBtn));
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-26-refine-popup');

    // 点保存结果
    const saveResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const scope of [pl,vl]){
        if(!scope)continue;
        for(const n of ['btn_save','btn_keep','btn_apply']){const b=findNode(scope,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}}
        const b=findByText(scope,'保存结果',0)??findByText(scope,'保存',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-保存结果'};}
      }
      return{ok:false};
    });
    console.log('§11 保存结果:', JSON.stringify(saveResult));
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-26-refine-save-popup');

    // 诊断：打印确认弹窗里所有 GButton/CommonBtn
    const confirmDbg = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const result=[];
      function scan(node,d){if(!node||d>14)return;const t=node.constructor?.name??'';if(node.visible){if(t==='GButton'||t==='CommonBtn'||t.includes('Btn')){let txt='';function gt(n,dd){if(!n||dd>4)return;const tt=n.constructor?.name??'';if(tt.includes('Text')||tt.includes('Label'))txt+=String(n.text??'');for(let i=0;i<(n.numChildren||0);i++)gt(n.getChildAt(i),dd+1);}gt(node,0);result.push({name:node.name,ctor:t,text:txt.trim().slice(0,20),d});}for(let i=0;i<(node.numChildren||0);i++)scan(node.getChildAt(i),d+1);}};
      if(pl)scan(pl,0);
      return result;
    }).catch(()=>[]);
    console.log('§11 确认弹窗按钮诊断:', JSON.stringify(confirmDbg));

    // 新弹窗：点确认（"保存新天赋会替换掉之前的天赋技能噢，是否确定?"）
    // findByText 返回的是文字节点的 parent，可能是中间容器而非 GButton；
    // 改用 findBtnByText：先找 GButton/CommonBtn 再检查其下是否有匹配文字
    const checkNoPopup = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      if(!pl)return{ok:false};
      function findNodeFUI(scope,n,d){if(!scope||d>12)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      function hasTxt(node,txt,d){if(!node||d>5)return false;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return true;for(let i=0;i<(node.numChildren||0);i++){if(hasTxt(node.getChildAt(i),txt,d+1))return true;}return false;}
      function findBtnByText(scope,txt,d){if(!scope||d>12)return null;const t=scope.constructor?.name??'';if((t==='GButton'||t==='CommonBtn')&&scope.visible&&hasTxt(scope,txt,0))return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findBtnByText(scope.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      // 诊断显示：确认弹窗的按钮是 btnOk("确认")，不是 btn_yes（那个在 petRefineResult 里）
      // 先按名字找，优先 btnOk
      for(const n of ['btnOk','btn_confirm','btn_ok','btn_sure']){
        const b=findNodeFUI(pl,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      const b=findBtnByText(pl,'确认',0)??findBtnByText(pl,'确定',0);
      if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'btnText-确认',name:b.name};}
      return{ok:false,reason:'confirm btn not found'};
    });
    console.log('§11 勾选不再弹出+确认:', JSON.stringify(checkNoPopup));
    await page.waitForTimeout(800);
    await handleErrView(page, 'pet-refine');
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-26-refine-done');

    const refineOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let vis=0;for(let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)vis++;}
      return vis===0;
    }).catch(() => false);
    expect(refineOk, '§11 炼宠洗练后仍有残留弹窗').toBe(true);
    console.log('§11 炼宠洗练完成');

    // §12 返回 petHub（养成视图左下角 back 按钮，扫描确认名：btnBack）────────────────
    console.log('§12 返回 petHub...');
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // btnBack 是养成视图返回按钮（扫描确认）
      for(const n of ['btnBack','btn_back','back','btn_return','backBtn']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return;}
      }
    }).catch(() => {});
    await page.waitForTimeout(1200);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.petHub')?.visible);
    }, null, { timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(500);
    const backToPetMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.petHub')?.visible);
    }).catch(() => false);
    expect(backToPetMain, '§12 未能返回 petHub').toBe(true);
    await takeScreenshot(page, 'TC-26-back-to-petmain');
    console.log('§12 已返回 petHub');

    // §13 选未生效宠物 → 养成视图 ─────────────────────────────────────────────
    console.log('§13 选未生效宠物...');
    // 与 §7 相同路径：listPet.getChildAt(1) = 未生效区段，.getChildAt(0) = cell_0
    const inactiveClick = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pm=groot?.getChildByPath?.(vl+'.petHub');
      if(!pm)return{ok:false,reason:'petHub not found'};

      const petList = pm.getChild?.('petList');
      if (!petList) return {ok:false, reason:'petList not found'};
      const listPet = petList.getChild?.('listPet');
      if (!listPet) return {ok:false, reason:'listPet not found'};

      // section1 = 未生效区段（index=1），cell_0 按名字取（按索引取到的是背景图）
      const nc = listPet.numChildren;
      const section1 = nc > 1 ? listPet.getChildAt(1) : (nc > 0 ? listPet.getChildAt(0) : null);
      if (!section1 || section1.numChildren === 0) return {ok:false, reason:'未生效 section empty', nc};
      let cell0 = section1.getChild?.('cell_0') ?? section1.getChild?.('cell_1');
      if (!cell0) {
        for (let i = 0; i < section1.numChildren; i++) {
          const c = section1.getChildAt(i);
          if ((c.constructor?.name ?? '') !== 'GImage' && c.visible) { cell0 = c; break; }
        }
      }
      if (!cell0) return {ok:false, reason:'cell_0 not found in section1', nc};
      groot.inputProcessor?.simulateClick(cell0);
      return {ok:true, via:'listPet.sec1.cell0-named', cellName:cell0.name, ctor:cell0.constructor?.name, nc};
    }, VL);
    console.log('§13 未生效宠物:', JSON.stringify(inactiveClick));
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if (!groot) return false;
      for(const n of ['petUpgrade','petNurture','petGrow','petTraining','petDetail','petLvup','petCultivate']){
        const v=groot?.getChildByPath?.('launchScene.viewLayer.'+n);if(v?.visible)return true;
      }
      return false;
    }, null, { timeout: 8_000 }).catch(() => console.warn('§13 养成视图等待超时'));
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-26-inactive-nurture');
    console.log('§13 未生效宠物养成视图已打开');

    // §14 升级1次 ──────────────────────────────────────────────────────────────
    // btnCommon = 升级按钮（CommonBtn，scoped to petUpgrade）
    console.log('§14 升级1次...');
    const upgr14 = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      const btn=findNodeFUI(pu,'btnCommon',0);
      if(btn?.visible&&btn?.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true,name:'btnCommon'};}
      return{ok:false};
    });
    console.log('§14 升级:', JSON.stringify(upgr14));
    await page.waitForTimeout(800);
    await handleErrView(page, 'pet-upgrade-inactive');
    await closeAllPopups(page);
    await page.waitForTimeout(400);

    // §15 重置 → 确认 → 关弹窗 ────────────────────────────────────────────────
    // btn_reset 在 petUpgrade（扫描确认）
    console.log('§15 重置...');
    const resetBtn = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      for(const n of ['btn_reset','btn_reborn','btn_rebirth']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      const b=findByText(pu,'重置',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-重置'};}
      return{ok:false};
    });
    console.log('§15 重置:', JSON.stringify(resetBtn));
    await page.waitForTimeout(800);
    // 确认弹窗
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const n of ['btn_ok','btn_confirm','btnOk']){const b=findNode(pl,n,0);if(b?.visible){groot.inputProcessor?.simulateClick(b);return;}}
      const b=findByText(pl,'确定',0);if(b)groot.inputProcessor?.simulateClick(b);
    }).catch(() => {});
    await page.waitForTimeout(1500);
    await drainPetPopups(page);
    await takeScreenshot(page, 'TC-26-reset-done');
    const resetOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let vis=0;for(let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)vis++;}
      return vis===0;
    }).catch(() => false);
    expect(resetOk, '§15 重置后弹窗未清除').toBe(true);
    console.log('§15 重置完成');

    // §16 放生 → 确认 → 关弹窗 ────────────────────────────────────────────────
    // btn_release 在 petUpgrade（扫描确认）
    console.log('§16 放生...');
    const releaseBtn = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      for(const n of ['btn_release','btn_discard','btn_dismiss']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,name:n};}
      }
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      const b=findByText(pu,'放生',0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,method:'text-放生'};}
      return{ok:false};
    });
    console.log('§16 放生:', JSON.stringify(releaseBtn));
    await page.waitForTimeout(800);
    // 确认放生
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      function findByText(node,txt,d){if(!node||d>10)return null;const t=node.constructor?.name??'';if((t.includes('Text')||t.includes('Label'))&&String(node.text??'').includes(txt))return node._parent??node;for(let i=0;i<(node.numChildren||0);i++){const f=findByText(node.getChildAt(i),txt,d+1);if(f)return f;}return null;}
      for(const n of ['btn_ok','btn_confirm','btnOk']){const b=findNode(pl,n,0);if(b?.visible){groot.inputProcessor?.simulateClick(b);return;}}
      const b=findByText(pl,'确定',0);if(b)groot.inputProcessor?.simulateClick(b);
    }).catch(() => {});
    await page.waitForTimeout(1500);
    await drainPetPopups(page);
    await takeScreenshot(page, 'TC-26-release-done');
    const releaseOk = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let vis=0;for(let i=0;i<(pl?.numChildren??0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)vis++;}
      return vis===0;
    }).catch(() => false);
    expect(releaseOk, '§16 放生后弹窗未清除').toBe(true);
    console.log('§16 放生完成');

    // §17 返回主界面（养成/petHub → loader_home → mainView）────────────────
    console.log('§17 返回主界面...');
    // 先退出养成视图回 petHub（btnBack 是养成视图返回按钮，扫描确认）
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pu = groot?.getChildByPath?.('launchScene.viewLayer.petUpgrade');
      if (!pu?.visible) return;
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      for(const n of ['btnBack','btn_back','back','btn_return','backBtn']){
        const b=findNodeFUI(pu,n,0);if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return;}
      }
    }).catch(() => {});
    await page.waitForTimeout(1000);

    // 再退出 petHub 回 mainView（用 FUI findNodeFUI 找 back 按钮）
    const petHubBackResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pm=groot?.getChildByPath?.('launchScene.viewLayer.petHub');
      if(!pm?.visible)return{skip:true};
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      // 诊断：列出 backFrame 的所有直接子节点名
      const backFrame = pm.getChild?.('backFrame');
      const dbgBF = [];
      for(let i=0;i<(backFrame?.numChildren||0);i++){
        const c=backFrame.getChildAt(i);
        dbgBF.push({name:c?.name,ctor:c?.constructor?.name,vis:c?.visible,nc:c?.numChildren});
      }
      // 遍历所有常见 back 按钮名（含 btnBack 驼峰写法，与 petUpgrade 一致）
      for(const n of ['btnBack','btn_back','back','backBtn','btn_return','btn_close']){
        const b=findNodeFUI(pm,n,0);
        if(b?.visible&&b?.touchable!==false){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:n,dbgBF};}
      }
      // 兜底：直接点 backFrame 里第一个可见可点的子节点
      if(backFrame){
        for(let i=0;i<backFrame.numChildren;i++){
          const c=backFrame.getChildAt(i);
          if(c?.visible&&c?.touchable!==false&&(c?.constructor?.name||'').match(/Button|GButton|GComponent/)){
            groot.inputProcessor?.simulateClick(c);return{ok:true,btn:'backFrame['+i+']='+c?.name,dbgBF};
          }
        }
      }
      return{ok:false,reason:'no back btn in petHub',dbgBF};
    }).catch(()=>({err:true}));
    console.log('§17 petHub back:', JSON.stringify(petHubBackResult));
    await page.waitForTimeout(1000);

    // 从 loader_home 回 mainView
    // loader_home 节点在 mainView 内（路径：viewLayer.mainView.loader_home），不是 viewLayer 直接子节点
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
      // loader_home 在 mainView 内部
      const lhNode = mainGroot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_home')
        ?? vl?.getChild?.('loader_home');
      const petHubNode = vl?.getChild?.('petHub');
      const petUpgradeNode = vl?.getChild?.('petUpgrade');
      const mainViewNode = vl?.getChild?.('mainView');
      // 已在主界面：mainView 可见，且 loader_home / petHub / petUpgrade 均不可见
      if (mainViewNode?.visible
          && (!lhNode || !lhNode.visible)
          && (!petHubNode || !petHubNode.visible)
          && (!petUpgradeNode || !petUpgradeNode.visible)) {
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
      // loader_home 可见但没找到 groot → 点 btn_home 关闭
      if (lhNode?.visible || petHubNode?.visible) {
        const btnHome = mainGroot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_home');
        if (btnHome) { mainGroot.inputProcessor?.simulateClick(btnHome); return { ok: true, method: 'btn_home close-loader' }; }
      }
      return { ok: false, reason: 'cannot navigate to main',
        state: { lhVis: lhNode?.visible, petHubVis: petHubNode?.visible, mainVis: mainViewNode?.visible },
        groots: [...__gmap.keys()] };
    });
    console.log('§17 返回方式:', JSON.stringify(backToMain));

    // loader_home 是 mainView 内部持久 GLoader，visible 永远为 true，不能用于判断"洞府是否展开"
    // 只检查 petHub / petUpgrade 是否已关闭
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const vl = groot?.getChildByPath?.('launchScene.viewLayer');
      const mainView = vl?.getChild?.('mainView');
      const petHub = vl?.getChild?.('petHub');
      const petUpgrade = vl?.getChild?.('petUpgrade');
      return !!(mainView?.visible)
        && (!petHub || !petHub.visible)
        && (!petUpgrade || !petUpgrade.visible);
    }, null, { timeout: 10_000 }).catch(() => {});
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-26-done');

    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const vl = groot?.getChildByPath?.('launchScene.viewLayer');
      const mainView = vl?.getChild?.('mainView');
      const petHub = vl?.getChild?.('petHub');
      const petUpgrade = vl?.getChild?.('petUpgrade');
      return !!(mainView?.visible)
        && (!petHub || !petHub.visible)
        && (!petUpgrade || !petUpgrade.visible);
    }).catch(() => false);
    expect(atMain, '§17 未能返回主界面：petHub 或 petUpgrade 仍可见').toBe(true);
    console.log('§17 已返回主界面');

    page.off('pageerror', onPageError);
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-26 通过：宠物完整流程成功');
  });

};
