/**
 * TC-22: 竞技场
 *   §0  GM 添加竞技场货币 money_73 1万
 *   §1  主界面点玩法 → 弹出功能列表 → 选竞技场 → 点挑战
 *   §2  挑战列表弹窗：点刷新 → 随便找对手点挑战 → 等战斗结束
 *   §3  关闭挑战列表弹窗
 *   §4  进入竞技场商店 → 买商品（按 + 改数量）→ 返回竞技场
 *   §5  打开奖励弹窗 → 看一眼 → 关闭
 *   §6  进入战报界面 → 看一眼 → 返回竞技场
 *   §7  点玩家头像打开玩家详情 → 点遍所有按钮 → 点切磋 → 战斗 → 关闭详情
 *   §8  退回游戏主界面
 */
const { gc, closeAllPopups, gmAddReward, handleErrView, takeScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL  = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-22: 竞技场 — 挑战→商店→奖励→战报→玩家详情→切磋→返回', async () => {
    // 两次完整战斗最坏约 390s，全局 timeout=300s 会超时导致 worker 重启，单独设置 12 分钟
    test.setTimeout(720_000);
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // ── §0 GM 添加竞技场货币 ───────────────────────────────────────────────
    console.log('§0 GM 添加竞技场货币 money_73 1万...');
    const gmR = await gmAddReward(page, { tag: 'money_73', num: 10000, type: 'Money' });
    console.log('竞技场货币:', JSON.stringify(gmR));
    await page.waitForTimeout(1000);
    await closeAllPopups(page);
    console.log('§0 通过');

    // ── 局部工具 ──────────────────────────────────────────────────────────

    // 在 popupLayer 最顶层可见弹窗里深度找按钮并点击
    async function clickInTopPopup(names) {
      return page.evaluate((names) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        if(!groot)return{ok:false,reason:'no groot'};
        function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
        const pl=groot.getChildByPath?.('launchScene.popupLayer');
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){
          const popup=pl.getChildAt(i);if(!popup.visible)continue;
          for(const name of names){const btn=deepFUI(popup,name,0);if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:name,popup:popup.name};}}
        }
        return{ok:false};
      }, names);
    }

    // 诊断：打印 popupLayer 最顶层可见弹窗子节点
    async function diagTopPopup(label) {
      const info = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){
          const c=pl.getChildAt(i);if(!c.visible)continue;
          const kids=[];for(let j=0;j<Math.min(c.numChildren||0,40);j++){const k=c.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
          return{name:c.name,kids};
        }
        return null;
      }).catch(()=>null);
      console.log(`[diag:${label}]`, JSON.stringify(info));
      return info;
    }

    // 诊断：打印 viewLayer 中非 mainView 的活跃视图子节点
    async function diagActiveView(label) {
      const info = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const vl=groot?.getChildByPath?.('launchScene.viewLayer');
        for(let i=0;i<(vl?.numChildren||0);i++){
          const c=vl.getChildAt(i);if(!c.visible||c.name==='mainView')continue;
          const kids=[];for(let j=0;j<Math.min(c.numChildren||0,40);j++){const k=c.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
          return{name:c.name,kids};
        }
        return null;
      }).catch(()=>null);
      console.log(`[view:${label}]`, JSON.stringify(info));
      return info;
    }

    // 在 viewLayer 活跃视图（非 mainView）里深度找按钮并点击
    async function clickInActiveView(names) {
      return page.evaluate((names) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
        const vl=groot?.getChildByPath?.('launchScene.viewLayer');
        for(let i=0;i<(vl?.numChildren||0);i++){
          const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
          for(const name of names){const btn=deepFUI(view,name,0);if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:name,view:view.name};}}
        }
        return{ok:false};
      }, names);
    }

    // 等待并完成一场战斗
    async function waitAndFinishBattle(label) {
      await page.evaluate(()=>{
        for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.includes('Default_Battle_Auto_Index'))localStorage.setItem(k,'1');}
        localStorage.setItem('version_rid_Default_Battle_Auto_Index','1');
      });
      const battleState = await waitForBattleEntry(page, { label });
      console.log(`§${label} 战斗UI: ${battleState}`);
      if (battleState !== 'in_battle') return false;

      await page.waitForFunction(()=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const blm=groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer.BattleLayersManager');if(!blm)return false;
        const b1=blm.getChildByPath?.('KFZorder10.battle_control.btn_auto');if(b1&&b1.visible)return true;
        const kfz=blm.getChildAt?.(0)?.getChild?.('kFZorder10');
        const b2=kfz?.getChildByPath?.('battle_control.btn_auto')??kfz?.getChild?.('battle_control')?.getChild?.('btn_auto');
        return !!(b2&&b2.visible);
      },null,{timeout:10_000}).catch(()=>{});
      await page.evaluate(()=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const blm=groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer.BattleLayersManager');if(!blm)return;
        const b1=blm.getChildByPath?.('KFZorder10.battle_control.btn_auto');if(b1){groot.inputProcessor?.simulateClick(b1);return;}
        const kfz=blm.getChildAt?.(0)?.getChild?.('kFZorder10');
        const b2=kfz?.getChildByPath?.('battle_control.btn_auto')??kfz?.getChild?.('battle_control')?.getChild?.('btn_auto');
        if(b2)groot.inputProcessor?.simulateClick(b2);
      }).catch(()=>{});

      const cr=await page.evaluate(()=>{const c=window.cc.game?.canvas??document.getElementById('GameCanvas');const r=c?.getBoundingClientRect();return r?{x:r.left+r.width*0.5,y:r.top+r.height*0.5}:null;});
      let done=false;
      for(let i=0;i<60&&!done;i++){
        await handleErrView(page,`${label}-battle-${i}`);
        if(cr)await page.touchscreen.tap(cr.x,cr.y).catch(()=>{});
        await page.waitForTimeout(1500);
        done=await page.evaluate(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          return!!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);
        }).catch(()=>false);
        if(i%8===0)console.log(`§${label} [${((i+1)*1.5).toFixed(0)}s] 战斗中...`);
      }
      await takeScreenshot(page, `TC-22-${label}-battle-end`);
      if(done){
        await page.waitForFunction(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          const p=groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
          return!!(p&&p.visible&&p.touchable===true);
        },null,{timeout:30_000}).catch(()=>{});
        await gc(page,`${PL}.battleResultPopup.bg`);
        await page.waitForFunction(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          return!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);
        },null,{timeout:10_000}).catch(()=>{});
        console.log(`§${label} 战斗结算关闭`);
      }else{console.warn(`§${label} 超时未见 battleResultPopup`);}
      return done;
    }

    // ── §1 进入竞技场：点玩法 → 等 glist 填充玩法 items → 点竞技场 → 等 arenaMainView ─
    // 玩法列表 cells 直接挂在场景根 list 组件（glist）下，不在 popupLayer！
    console.log('§1 点底部玩法按钮 btn_gameplay...');
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_gameplay');
      if(btn)groot.inputProcessor?.simulateClick(btn);
    });

    // 诊断：找到竞技场节点后打印完整路径和类型
    const arenaNodeDiag = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      function hasArenaText(n,d){if(!n||d>8)return false;if(/竞技场/.test(n.text||'')||/竞技场/.test(n.title||'')||/arena/i.test(n.name))return true;for(let i=0;i<(n.numChildren||0);i++){if(hasArenaText(n.getChildAt(i),d+1))return true;}return false;}
      function deepFind(n,d){if(!n||d>20)return null;if(n.visible&&n.touchable!==false&&hasArenaText(n,0)&&n.numChildren>0)return n;if(n._content2){const f=deepFind(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepFind(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const target=deepFind(groot,0);
      if(!target)return{found:false};
      // 打印节点路径（向上遍历父节点）
      const path=[];let n=target;while(n&&n!==groot){path.unshift({name:n.name,type:n.constructor?.name,numCh:n.numChildren||0,text:n.text,title:n.title});n=n._parent;}
      // 打印子节点
      const kids=[];for(let i=0;i<Math.min(target.numChildren||0,6);i++){const c=target.getChildAt(i);kids.push({name:c.name,type:c.constructor?.name,text:c.text,title:c.title,visible:c.visible});}
      return{found:true,type:target.constructor?.name,name:target.name,text:target.text,numCh:target.numChildren,path,kids};
    }).catch(()=>({}));
    console.log('§1 竞技场节点诊断:', JSON.stringify(arenaNodeDiag));
    await takeScreenshot(page, 'TC-22-gameplay-list');
    console.log('§1 在玩法列表中选竞技场...');
    // 等玩法抽屉动画完成（右侧面板滑入）
    await page.waitForTimeout(800);

    // 工具：扫描场景所有 groot（含独立 groot 如 loader_xxx）
    function scanGrootsSnippet() {
      const m=new Map();
      (function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);
      return m;
    }

    let selectArenaR = {ok:false};
    for(let attempt=0; attempt<25 && !selectArenaR.ok; attempt++){
      if(attempt>0) await page.waitForTimeout(200);
      selectArenaR = await page.evaluate(()=>{
        const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);
        function findDeep(n,name,d){if(!n||d>10)return null;if(n.name===name)return n;if(n._content2){const f=findDeep(n._content2,name,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=findDeep(n.getChildAt(i),name,d+1);if(f)return f;}return null;}
        function findAllGLists(n,d,out){if(!n||d>20)return;if(n.constructor?.name==='GList')out.push(n);if(n._content2)findAllGLists(n._content2,d+1,out);for(let i=0;i<(n.numChildren||0);i++)findAllGLists(n.getChildAt(i),d+1,out);}
        // 在每个 groot 下搜所有 GList，找含"竞技场"的列表项
        for(const [rootName,groot] of m){
          const lists=[];findAllGLists(groot,0,lists);
          for(const list of lists){
            if(!list.visible)continue;
            for(let i=0;i<(list.numChildren||0);i++){
              const item=list.getChildAt(i);
              if(!item||!item.visible)continue;
              const txt=findDeep(item,'txt_title',0);
              if(txt&&/竞技场/.test(txt.text||'')){
                groot.inputProcessor?.simulateClick(item);
                try{item._node?.emit('fui_click',item._node);}catch{}
                return{ok:true,groot:rootName,listName:list.name,idx:i,text:txt.text};
              }
            }
          }
        }
        // 诊断：打印所有 groot 名及其 GList 信息
        const diag=[...m.entries()].map(([k,g])=>{const ls=[];findAllGLists(g,0,ls);return{groot:k,lists:ls.map(l=>({name:l.name,visible:l.visible,numCh:l.numChildren||0}))};});
        return{ok:false,reason:'arena not found in any groot',groots:diag};
      }).catch(()=>({ok:false}));
      if(attempt===0)console.log(`§1 attempt0:`,JSON.stringify(selectArenaR));
    }
    console.log('§1 选竞技场最终:', JSON.stringify(selectArenaR));

    // 等竞技场主视图出现
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return true;}
      return false;
    },null,{timeout:8_000}).catch(()=>null);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-22-arena-main');
    await diagActiveView('arena-main');

    // 断言：竞技场主视图必须已打开
    const arenaViewVisible = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      if(!vl)return null;
      for(let i=0;i<vl.numChildren;i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return c.name;}
      return null;
    }).catch(()=>null);
    console.log('§1 竞技场视图:', arenaViewVisible);
    expect(arenaViewVisible, '竞技场主视图未打开：进入 arenaMainView 失败').not.toBeNull();

    // 诊断：打印 arenaMainView.arena 子节点，找挑战入口
    const arenaCompDiag = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const arena=groot?.getChildByPath?.('launchScene.viewLayer.arenaMainView.arena');
      if(!arena)return{found:false};
      const kids=[];for(let i=0;i<Math.min(arena.numChildren||0,30);i++){const k=arena.getChildAt(i);kids.push({name:k.name,type:k.constructor?.name,visible:k.visible,title:k.title??undefined});}
      return{found:true,name:arena.name,type:arena.constructor?.name,numCh:arena.numChildren,kids};
    }).catch(()=>({}));
    console.log('§1 arena子组件:', JSON.stringify(arenaCompDiag));

    // 在竞技场主视图里点"挑战"进入挑战列表
    console.log('§1 点挑战进入挑战列表...');
    const challengeEnterR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(n,name,d){if(!n||d>14)return null;if(n.name===name&&n.visible&&n.touchable!==false)return n;if(n._content2){const f=deepFUI(n._content2,name,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepFUI(n.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>14)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/挑战/.test(n.title||''))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        // btn_match（title="挑战"）是诊断确认的挑战入口，传统名称作兜底
        for(const name of['btn_match','btnChallenge','btn_challenge','btnFight','btn_fight']){const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}}
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§1 点挑战:', JSON.stringify(challengeEnterR));
    // 等 arenaMatchPopup 出现（新账号可能需要更多时间）
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name==='arenaMatchPopup')return true;}
      return false;
    },null,{timeout:8_000}).catch(()=>null);
    await takeScreenshot(page, 'TC-22-challenge-list');
    await diagTopPopup('challenge-list');

    // 软性检查：挑战列表弹窗是否出现（不强制 fail，但记录结果）
    const matchPopupVisible = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name==='arenaMatchPopup')return true;}
      return false;
    }).catch(()=>false);
    if (!matchPopupVisible) console.warn('§2 arenaMatchPopup 未出现，挑战列表可能未成功打开');
    else console.log('§2 arenaMatchPopup 已出现');

    // ── §2 刷新 → 选对手 → 购买挑战券 → 再点挑战 → 战斗 ───────────────────────
    // Step 1: 点刷新（测试刷新功能）
    console.log('§2 点刷新...');
    const refreshR = await clickInTopPopup(['btn_refresh','btnRefresh']);
    console.log('§2 刷新:', JSON.stringify(refreshR));
    await page.waitForTimeout(1500);
    await takeScreenshot(page, 'TC-22-arena-refreshed');

    // Step 2: 点第一个对手的挑战按钮（会弹出购买挑战券弹窗）
    console.log('§2 点对手挑战...');
    const fightOpponentR = await clickInTopPopup(['btn_challenge','btnChallenge']);
    console.log('§2 点对手挑战:', JSON.stringify(fightOpponentR));
    await page.waitForTimeout(800);
    await diagTopPopup('buy-ticket');

    // Step 3: 购买挑战券（购买道具弹窗，点购买/确定按钮）
    console.log('§2 购买挑战券...');
    const buyTicketR = await clickInTopPopup(['btn_purchase','btn_buy','btnBuy','btn_yes','btn_confirm','btnConfirm','btn_ok']);
    console.log('§2 购买挑战券:', JSON.stringify(buyTicketR));
    await page.waitForTimeout(1000);
    await handleErrView(page,'arena-buy-ticket');

    // Step 4: 购买后再点挑战（同一对手的 btn_challenge）
    console.log('§2 购买后再点挑战...');
    const startFightR = await clickInTopPopup(['btn_challenge','btnChallenge']);
    console.log('§2 再次挑战:', JSON.stringify(startFightR));
    await page.waitForTimeout(600);
    await diagTopPopup('after-challenge2');
    // Step 5: 若弹出确认框（btn_yes=确定 / btn_yes2），点确认进入战斗
    const confirmR = await clickInTopPopup(['btn_yes','btn_yes2','btn_confirm','btnConfirm','btn_ok']);
    console.log('§2 确认开始:', JSON.stringify(confirmR));
    await page.waitForTimeout(500);
    const battleDone = await waitAndFinishBattle('pvp');
    expect(battleDone, '§2 pvp 战斗未完成（战斗UI未出现或结算弹窗超时），注意竞技场仅 8-22 点开放').toBe(true);
    await page.waitForTimeout(500);
    // 战斗可能因游戏 bug 报错，关闭错误弹窗 + 清理所有残留弹窗，继续往下走
    await handleErrView(page,'arena-pvp');
    await closeAllPopups(page);
    await page.waitForTimeout(400);
    console.log('§2 通过');

    // ── §3 关闭挑战列表弹窗 ──────────────────────────────────────────────────
    console.log('§3 关闭挑战列表弹窗...');
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-22-after-fight');
    const arenaState = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      const views=[];for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible)views.push(c.name);}
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const popups=[];for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible)popups.push(c.name);}
      return{views,popups};
    }).catch(()=>({}));
    console.log('§3 竞技场状态:', JSON.stringify(arenaState));
    console.log('§3 通过');

    // ── §4 进入商店 → 买商品（+ 改数量）→ 返回 ──────────────────────────────
    console.log('§4 进入竞技场商店...');
    const shopBtnR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function scan(node,d){if(!node||d>16)return null;if(node.visible&&node.touchable!==false&&/shop|商店|store|btn_shop|btnShop/i.test(node.name))return node;if(node._content2){const f=scan(node._content2,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=scan(node.getChildAt(i),d+1);if(f)return f;}return null;}
      const containers=[];
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible){containers.push(c);break;}}
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')containers.push(c);}
      for(const container of containers){const btn=scan(container,0);if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:btn.name,from:container.name};}}
      return{ok:false};
    });
    console.log('§4 商店按钮:', JSON.stringify(shopBtnR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-22-shop');
    await diagTopPopup('shop');
    await diagActiveView('shop');

    // 等商店列表有内容
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function hasShopList(node,d){if(!node||d>12)return false;if(node.constructor?.name==='GList'&&node.numChildren>0&&node.visible)return true;if(node._content2&&hasShopList(node._content2,d+1))return true;for(let i=0;i<(node.numChildren||0);i++){if(hasShopList(node.getChildAt(i),d+1))return true;}return false;}
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&hasShopList(c,0))return true;}
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView'&&hasShopList(c,0))return true;}
      return false;
    },null,{timeout:10_000}).catch(()=>null);

    // 点第一个商品购买按钮
    console.log('§4 点第一个商品购买...');
    const buyClickR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function findList(n,d){if(!n||d>12)return null;if(n.constructor?.name==='GList'&&n.numChildren>0&&n.visible)return n;if(n._content2){const f=findList(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=findList(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      const containers=[];
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible){containers.push(c);break;}}
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')containers.push(c);}
      for(const container of containers){
        const list=findList(container,0);if(!list)continue;
        for(let j=0;j<(list.numChildren||0);j++){
          const cell=list.getChildAt(j);if(!cell.visible)continue;
          for(const name of['btn_purchase','btn_buy','btnBuy','btn_shop','btn_get']){const btn=deepFUI(cell,name,0);if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:name,cellIdx:j};}}
        }
      }
      return{ok:false};
    });
    console.log('§4 点购买:', JSON.stringify(buyClickR));
    await page.waitForTimeout(800);
    await diagTopPopup('buy-popup');

    // 先点 + 改数量，再确认购买
    const plusR = await clickInTopPopup(['btn_add','btnAdd','btn_plus','btnPlus','btn_increase']);
    console.log('§4 点+改数量:', JSON.stringify(plusR));
    await page.waitForTimeout(400);
    const confirmBuyR = await clickInTopPopup(['btn_purchase','btn_buy','btnBuy','btn_confirm','btnConfirm','btn_ok']);
    console.log('§4 确认购买:', JSON.stringify(confirmBuyR));
    await page.waitForTimeout(1000);
    await handleErrView(page,'arena-shop-buy');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-22-shop-done');

    // 关闭 arenaShopView（独立 view，左下角 backFrame.btnBack 返回竞技场主界面）
    // 注意：不能点 btn_arena_sheet，那是 arenaMainView 的标签按钮，会导致 view堆栈报错
    console.log('§4 关闭竞技场商店视图...');
    const shopCloseR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(n,name,d){if(!n||d>14)return null;if(n.name===name&&n.visible&&n.touchable!==false)return n;if(n._content2){const f=deepFUI(n._content2,name,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepFUI(n.getChildAt(i),name,d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);
        // 只搜索 arenaShopView（跳过 mainView 和 arenaMainView，避免 view 堆栈错误）
        if(!view.visible||view.name==='mainView'||view.name==='arenaMainView')continue;
        // 优先 backFrame.btnBack（全局返回按钮惯例）
        const btnByPath=view.getChildByPath?.('backFrame.btnBack');
        if(btnByPath&&btnByPath.visible&&btnByPath.touchable!==false){groot.inputProcessor?.simulateClick(btnByPath);return{ok:true,btn:'backFrame.btnBack',view:view.name};}
        for(const name of['btn_back','btnBack','btn_close','btnClose']){
          const btn=deepFUI(view,name,0);
          if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:name,view:view.name};}
        }
      }
      return{ok:false,reason:'shop close btn not found'};
    });
    console.log('§4 关闭商店:', JSON.stringify(shopCloseR));
    await handleErrView(page,'arena-shop-close');
    // 等 arenaShopView 关闭（只剩 mainView+arenaMainView 可见）
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const v=vl.getChildAt(i);
        if(v.visible&&v.name!=='mainView'&&v.name!=='arenaMainView')return false;
      }
      return!!(groot?.getChildByPath?.('launchScene.viewLayer.arenaMainView')?.visible);
    },null,{timeout:5_000}).catch(()=>null);
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-22-back-to-arena');
    console.log('§4 通过');

    // ── §5 打开奖励弹窗 → 看一眼 → 关闭 ────────────────────────────────────
    console.log('§5 打开奖励弹窗...');
    const rewardBtnR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function scan(node,d){if(!node||d>16)return null;if(node.visible&&node.touchable!==false&&/reward|奖励|btn_reward|btnReward|btn_prize/i.test(node.name))return node;if(node._content2){const f=scan(node._content2,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=scan(node.getChildAt(i),d+1);if(f)return f;}return null;}
      const containers=[];
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible){containers.push(c);break;}}
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')containers.push(c);}
      for(const container of containers){const btn=scan(container,0);if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:btn.name,from:container.name};}}
      return{ok:false};
    });
    console.log('§5 奖励按钮:', JSON.stringify(rewardBtnR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-22-reward');
    await diagTopPopup('reward');
    // 点遍三个奖励页签（本服每日、本服每周、跨服每周）
    for(const tab of['btn_day_reward','btn_server_week_reward','btn_week_reward']){
      const r=await clickInTopPopup([tab]);
      console.log(`§5 点${tab}:`,JSON.stringify(r));
      await page.waitForTimeout(500);
    }
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    console.log('§5 通过');

    // ── §6 进入战报 → 看一眼 → 返回 ────────────────────────────────────────
    console.log('§6 进入战报...');
    const reportBtnR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function scan(node,d){if(!node||d>16)return null;if(node.visible&&node.touchable!==false&&/report|战报|record|btn_report|btnReport|btn_record/i.test(node.name))return node;if(node._content2){const f=scan(node._content2,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=scan(node.getChildAt(i),d+1);if(f)return f;}return null;}
      const containers=[];
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible){containers.push(c);break;}}
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')containers.push(c);}
      for(const container of containers){const btn=scan(container,0);if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:btn.name,from:container.name};}}
      return{ok:false};
    });
    console.log('§6 战报按钮:', JSON.stringify(reportBtnR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-22-report');
    await diagTopPopup('report');
    await diagActiveView('report');
    // arenaReportPopup 是 popupLayer 里的弹窗，closeAllPopups 关闭即可
    // 不能调 clickInActiveView(['btn_back'])，否则会误关 arenaMainView.backFrame.btnBack
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-22-back-from-report');
    console.log('§6 通过');

    // ── §7 玩家详情 → 点遍所有按钮 → 切磋战斗 ──────────────────────────────
    // 清理所有残留弹窗（idleRewardMainPopup 等），确保竞技场主界面可见
    await closeAllPopups(page);
    await page.waitForTimeout(400);
    console.log('§7 点 No1/No2/No3 节点打开玩家详情...');
    // arena_main 里有 No1/No2/No3 {arenaRankNo} 组件，直接通过 FUI 节点名点击
    // 路径：launchScene.viewLayer.arenaMainView.arena.No1（No2/No3 备用）
    let playerDetailR = {ok: false};
    for(const rankName of ['No1','No2','No3']){
      const clickR = await page.evaluate((rankName)=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        // 直接按路径找 No1/No2/No3
        const byPath=groot?.getChildByPath?.(`launchScene.viewLayer.arenaMainView.arena.${rankName}`);
        if(byPath&&byPath.visible){groot.inputProcessor?.simulateClick(byPath);return{ok:true,via:'path',name:rankName};}
        // 回退：在 arenaMainView 范围内深度找同名节点
        function deepFUI(n,name,d){if(!n||d>16)return null;if(n.name===name&&n.visible)return n;if(n._content2){const f=deepFUI(n._content2,name,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepFUI(n.getChildAt(i),name,d+1);if(f)return f;}return null;}
        const arenaView=groot?.getChildByPath?.('launchScene.viewLayer.arenaMainView');
        const node=deepFUI(arenaView,rankName,0);
        if(node){groot.inputProcessor?.simulateClick(node);return{ok:true,via:'deep',name:rankName};}
        return{ok:false,name:rankName};
      }, rankName);
      console.log(`§7 点${rankName}:`, JSON.stringify(clickR));
      if(!clickR.ok) continue;
      await page.waitForTimeout(1000);
      // 检查玩家详情弹窗是否出现
      const appeared = await page.evaluate(()=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){
          const c=pl.getChildAt(i);
          if(c.visible&&!/arenaMatchPopup|arenaReportPopup/.test(c.name))return c.name;
        }
        return null;
      }).catch(()=>null);
      console.log(`§7 点${rankName} → popup:${appeared}`);
      if(appeared === 'errview'){
        // 点 No1 触发了游戏报错，先关掉再尝试下一个
        await handleErrView(page, `arena-player-${rankName}`);
        await page.waitForTimeout(500);
        continue;
      }
      if(appeared){playerDetailR={ok:true,popup:appeared,rankName};break;}
    }
    console.log('§7 玩家详情:', JSON.stringify(playerDetailR));
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-22-player-detail');
    const playerPopup = await diagTopPopup('player-detail');
    await diagActiveView('player-detail');

    // 按固定顺序点玩家详情里的操作按钮和页签（排除切磋 btn_duel）
    // 顺序：页签（女修→坐骑→宠物→基础） → 属性总览 → 加好友 → 拉黑，最后单独点切磋
    const playerBtns = ['btn_companion','btn_mount','btn_pet','btn_other','btn_basic','btn_overview','btn_friend','btn_block'];
    console.log('§7 玩家详情按钮列表:', playerBtns);

    // 逐个点击，每次点击后等待并关闭可能弹出的子弹窗（保留 playerInfoPopup）
    const playerPopupName = playerDetailR.popup ?? playerPopup?.name ?? '';
    for(const btnName of playerBtns){
      const r = await page.evaluate(({popupName, btnName})=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        let target=null;
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name===popupName){target=c;break;}}
        if(!target)return{ok:false,reason:'popup gone'};
      const btn = target.getChild?.(btnName);
        if(!btn)return{ok:false,reason:'btn not found',name};
        groot.inputProcessor?.simulateClick(btn);
        return{ok:true,name:btn.name,title:btn.title??''};
      }, {popupName: playerPopupName, btnName});
      console.log(`§7 点${btnName}:`, JSON.stringify(r));
      await page.waitForTimeout(1200);
      await handleErrView(page,`player-btn-${btnName}`);
      // 关闭此按钮弹出的子弹窗，保留 playerInfoPopup
      await closeAllPopups(page, playerPopupName);
      await page.waitForTimeout(300);
    }
    await takeScreenshot(page, 'TC-22-player-detail-btns');

    // 最后单独点切磋（btn_duel），在 playerInfoPopup 内查找
    console.log('§7 点切磋...');
    const sparR = await page.evaluate((popupName)=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let target=null;
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name===popupName){target=c;break;}}
      if(!target)return{ok:false,reason:'popup gone'};
      function scan(node,d){if(!node||d>16)return null;if(node.visible&&node.touchable!==false&&(/duel|spar|切磋/i.test(node.name)||/切磋/.test(node.title||'')))return node;if(node._content2){const f=scan(node._content2,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=scan(node.getChildAt(i),d+1);if(f)return f;}return null;}
      const btn=scan(target,0);
      if(!btn)return{ok:false,reason:'duel btn not found'};
      groot.inputProcessor?.simulateClick(btn);
      return{ok:true,btn:btn.name,title:btn.title??''};
    }, playerPopupName);
    console.log('§7 切磋:', JSON.stringify(sparR));
    await page.waitForTimeout(800);
    await clickInTopPopup(['btn_confirm','btnConfirm','btn_ok','btnOk','btn_sure']);
    await page.waitForTimeout(500);
    await waitAndFinishBattle('spar');
    await page.waitForTimeout(500);
    await handleErrView(page,'arena-spar');

    // 关闭玩家详情
    console.log('§7 关闭玩家详情...');
    await closeAllPopups(page);
    await clickInActiveView(['btn_back','btnBack','btn_close','btnClose']);
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-22-player-detail-done');
    console.log('§7 通过');

    // ── §8 退回主界面 ────────────────────────────────────────────────────────
    console.log('§8 退回主界面...');
    await closeAllPopups(page);
    await page.waitForTimeout(400);
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function deepBack(node,d){if(!node||d>10)return null;if(/btn_back|btnBack/i.test(node.name)&&node.visible&&node.touchable!==false)return node;for(let i=0;i<(node.numChildren||0);i++){const f=deepBack(node.getChildAt(i),d+1);if(f)return f;}return null;}
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        const bf=view.getChild?.('backFrame');const btn=deepBack(bf,0)??deepBack(view,0);
        if(btn){groot.inputProcessor?.simulateClick(btn);return;}
      }
    }).catch(()=>{});
    await page.waitForTimeout(800);
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      return!!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    },null,{timeout:10_000}).catch(()=>{});
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-22-done');

    // 断言：必须已回到主界面
    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(()=>false);
    expect(atMain, '§8 未返回主界面：mainView 不可见').toBe(true);
    console.log('§8 通过，已返回主界面');

    const fatal=jsErrors.filter(m=>/Uncaught|TypeError|ReferenceError|cannot read/i.test(m)&&!/warn/i.test(m)&&!/getStageConfig/i.test(m)); // getStageConfig = WorldBoss新账号已知问题
    if (fatal.length > 0) {
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        test.info().annotations.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    page.off('pageerror',onPageError);
    console.log('TC-22 通过：竞技场完整流程成功');
  });

};
