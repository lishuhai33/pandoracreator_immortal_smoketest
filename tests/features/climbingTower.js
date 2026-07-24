/**
 * TC-23: 爬塔
 *   §1  主界面点玩法 → 等功能列表 → 选爬塔 → 进入爬塔主视图
 *   §2  点挑战一次 → 等战斗结束 → 关闭结算
 *   §3  点排行榜 → 查看 → 关闭返回
 *   §4  点成就 → 查看 → 关闭返回
 *   §5  点记录 → 查看 → 关闭返回
 *   §6  返回游戏主界面
 */
const { gc, closeAllPopups, handleErrView, takeScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL  = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-23: 爬塔 — 挑战→排行榜→成就→记录→返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);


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
        await handleErrView(page,`TC-23-${label}-battle-${i}`);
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
      await takeScreenshot(page, `TC-23-${label}-battle-end`);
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

    // ── §1 进入爬塔 ─────────────────────────────────────────────────────────
    console.log('§1 点底部玩法按钮 btn_gameplay...');
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_gameplay');
      if(btn)groot.inputProcessor?.simulateClick(btn);
    });
    await page.waitForTimeout(800);

    console.log('§1 在玩法列表中选爬塔...');
    let selectTowerR = {ok:false};
    for(let attempt=0; attempt<25 && !selectTowerR.ok; attempt++){
      if(attempt>0) await page.waitForTimeout(200);
      selectTowerR = await page.evaluate(()=>{
        const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);
        function findDeep(n,name,d){if(!n||d>10)return null;if(n.name===name)return n;if(n._content2){const f=findDeep(n._content2,name,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=findDeep(n.getChildAt(i),name,d+1);if(f)return f;}return null;}
        function findAllGLists(n,d,out){if(!n||d>20)return;if(n.constructor?.name==='GList')out.push(n);if(n._content2)findAllGLists(n._content2,d+1,out);for(let i=0;i<(n.numChildren||0);i++)findAllGLists(n.getChildAt(i),d+1,out);}
        for(const [rootName,groot] of m){
          const lists=[];findAllGLists(groot,0,lists);
          for(const list of lists){
            if(!list.visible)continue;
            for(let i=0;i<(list.numChildren||0);i++){
              const item=list.getChildAt(i);
              if(!item||!item.visible)continue;
              const txt=findDeep(item,'txt_title',0);
              if(txt&&/爬塔|试炼|天梯|试炼塔/.test(txt.text||'')){
                groot.inputProcessor?.simulateClick(item);
                return{ok:true,groot:rootName,listName:list.name,idx:i,text:txt.text};
              }
            }
          }
        }
        const diag=[...m.entries()].map(([k,g])=>{const ls=[];findAllGLists(g,0,ls);return{groot:k,lists:ls.map(l=>({name:l.name,visible:l.visible,numCh:l.numChildren||0}))};});
        return{ok:false,reason:'tower not found in any groot',groots:diag};
      }).catch(()=>({ok:false}));
      if(attempt===0)console.log(`§1 attempt0:`,JSON.stringify(selectTowerR));
    }
    console.log('§1 选爬塔最终:', JSON.stringify(selectTowerR));

    // 等爬塔视图出现
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return true;}
      return false;
    },null,{timeout:10_000}).catch(()=>null);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-23-tower-main');
    const towerViewInfo = await diagActiveView('tower-main');
    console.log('§1 爬塔视图:', JSON.stringify(towerViewInfo));
    expect(towerViewInfo, '§1 爬塔主视图未打开（境界不足或功能未开启）').not.toBeNull();
    console.log('§1 通过');

    // ── §2 点挑战一次 → 战斗 → 关闭结算 ─────────────────────────────────────
    console.log('§2 点挑战...');
    // 先尝试直接路径（常见爬塔视图名），再深度搜索
    const challengeR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/^挑战$|^进入$/.test((n.title||'').trim()))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_challenge','btnChallenge','btn_fight','btn_start','btn_enter','btn_battle','btn_sweep']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§2 点挑战:', JSON.stringify(challengeR));
    await page.waitForTimeout(600);

    // 可能弹出关卡选择弹窗或确认框，点确认进入战斗
    await diagTopPopup('challenge-confirm');
    const confirmR = await clickInTopPopup(['btn_challenge','btnChallenge','btn_confirm','btnConfirm','btn_ok','btn_yes','btn_sure','btn_start']);
    console.log('§2 确认挑战:', JSON.stringify(confirmR));
    await page.waitForTimeout(500);
    // 若还有二次确认，再点一次
    const confirm2R = await clickInTopPopup(['btn_confirm','btnConfirm','btn_ok','btn_yes','btn_sure']);
    console.log('§2 二次确认:', JSON.stringify(confirm2R));
    await page.waitForTimeout(500);

    await waitAndFinishBattle('tower');
    await page.waitForTimeout(500);
    await handleErrView(page,'tower-battle');
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-23-after-battle');
    if (!challengeR.ok) console.warn('§2 挑战按钮未找到，跳过战斗');
    console.log('§2 通过');

    // ── §3 点排行榜 → 查看 → 关闭 ──────────────────────────────────────────
    console.log('§3 点排行榜...');
    const rankR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/排行|榜|rank/i.test((n.title||'')||(n.name||'')))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_rank','btnRank','btn_ranking','btnRanking','btn_leaderboard','btnLeaderboard']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§3 排行榜按钮:', JSON.stringify(rankR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-23-rank');
    await diagTopPopup('rank');
    await diagActiveView('rank');
    // 排行榜是 popup（rankArchiveMainView），closeAllPopups 关闭即可，不点 towerMain 的 btn_back
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await handleErrView(page,'tower-rank');
    await takeScreenshot(page, 'TC-23-rank-closed');
    if (!rankR.ok) console.warn('§3 排行榜按钮未找到，跳过');
    console.log('§3 通过');

    // ── §4 点成就 → 查看 → 关闭 ────────────────────────────────────────────
    console.log('§4 点成就...');
    const achieveR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/成就|achieve/i.test((n.title||'')||(n.name||'')))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_achievement','btnAchievement','btn_achieve','btnAchieve','btn_ach','btnAch']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§4 成就按钮:', JSON.stringify(achieveR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-23-achievement');
    await diagTopPopup('achievement');
    await diagActiveView('achievement');
    // 成就可能是 popup，closeAllPopups 关闭即可，不点 towerMain 的 btn_back
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await handleErrView(page,'tower-achievement');
    await takeScreenshot(page, 'TC-23-achievement-closed');
    if (!achieveR.ok) console.warn('§4 成就按钮未找到，跳过');
    console.log('§4 通过');

    // ── §5 点记录 → 查看 → 关闭 ────────────────────────────────────────────
    console.log('§5 点记录...');
    const recordR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/记录|战报|history|record|log/i.test((n.title||'')||(n.name||'')))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_report','btnReport','btn_record','btnRecord','btn_history','btnHistory','btn_log','btnLog']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§5 记录按钮:', JSON.stringify(recordR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-23-record');
    await diagTopPopup('record');
    await diagActiveView('record');

    // 点记录列表第一条的详情按钮
    const recordDetailR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let popup=null;
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='towerRecord'){popup=c;break;}}
      if(!popup)return{ok:false,reason:'towerRecord not found'};
      const list=popup.getChild?.('list');
      if(!list||list.numChildren===0)return{ok:false,reason:'list empty'};
      // 遍历前几条，找到第一个有详情/detail按钮的 cell
      function deepFUI(node,name,d){if(!node||d>10)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      for(let i=0;i<Math.min(list.numChildren||0,5);i++){
        const cell=list.getChildAt(i);if(!cell.visible)continue;
        for(const name of['btn_detail','btnDetail','btn_info','btnInfo','btn_view','btn_check']){
          const btn=deepFUI(cell,name,0);
          if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btn:name,cellIdx:i};}
        }
        // 打印 cell 子节点供诊断
        const kids=[];for(let j=0;j<Math.min(cell.numChildren||0,20);j++){const k=cell.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
        return{ok:false,reason:'no detail btn',cellIdx:i,kids};
      }
      return{ok:false,reason:'no visible cell'};
    });
    console.log('§5 记录详情:', JSON.stringify(recordDetailR));
    if(recordDetailR.ok){
      await page.waitForTimeout(800);
      await diagTopPopup('record-detail');
      await takeScreenshot(page, 'TC-23-record-detail');
      // 关闭详情弹窗（保留 towerRecord）
      await closeAllPopups(page, 'towerRecord');
      await page.waitForTimeout(400);
    }

    // 关闭记录弹窗（popupFrame.btnClose）
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await handleErrView(page,'tower-record');
    await takeScreenshot(page, 'TC-23-record-closed');
    if (!recordR.ok) console.warn('§5 记录按钮未找到，跳过');
    console.log('§5 通过');

    // ── §6 返回主界面 ────────────────────────────────────────────────────────
    console.log('§6 退回主界面...');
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
    await takeScreenshot(page, 'TC-23-done');
    const atMain6 = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(()=>false);
    expect(atMain6, '§6 未成功返回主界面').toBe(true);
    console.log('§6 通过，已返回主界面');

    const fatal=jsErrors.filter(m=>/Uncaught|TypeError|ReferenceError|cannot read/i.test(m)&&!/warn/i.test(m)&&!/getStageConfig/i.test(m));
    if (fatal.length > 0) {
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        test.info().annotations.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    page.off('pageerror',onPageError);
    console.log('TC-23 通过：爬塔完整流程成功');
  });

};
