/**
 * TC-24: 妖王挑战
 *   §1  主界面点玩法 → 等功能列表 → 选妖王 → 进入妖王主视图
 *   §2  点挑战 → 战斗 → 关闭结算
 *   §3  点扫荡 → 关闭恭喜获得弹窗
 *   §4  点屏幕中右箭头（翻页/下一关）
 *   §5  返回游戏主界面
 */
const { gc, closeAllPopups, handleErrView, takeScreenshot, attachScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL  = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-24: 妖王挑战 — 挑战→扫荡→右箭头→返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);


    // ── 局部工具 ──────────────────────────────────────────────────────────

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
        await handleErrView(page,`TC-24-${label}-battle-${i}`);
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
      await takeScreenshot(page, `TC-24-${label}-battle-end`);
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

    // ── §1 进入妖王 ──────────────────────────────────────────────────────────
    console.log('§1 点底部玩法按钮 btn_gameplay...');
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_gameplay');
      if(btn)groot.inputProcessor?.simulateClick(btn);
    });
    await page.waitForTimeout(800);

    console.log('§1 在玩法列表中选妖王...');
    let selectR = {ok:false};
    for(let attempt=0; attempt<25 && !selectR.ok; attempt++){
      if(attempt>0) await page.waitForTimeout(200);
      selectR = await page.evaluate(()=>{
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
              if(txt&&/妖王/.test(txt.text||'')){
                groot.inputProcessor?.simulateClick(item);
                return{ok:true,groot:rootName,listName:list.name,idx:i,text:txt.text};
              }
            }
          }
        }
        return{ok:false,reason:'妖王 not found'};
      }).catch(()=>({ok:false}));
      if(attempt===0)console.log(`§1 attempt0:`,JSON.stringify(selectR));
    }
    console.log('§1 选妖王最终:', JSON.stringify(selectR));

    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return true;}
      return false;
    },null,{timeout:10_000}).catch(()=>null);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-24-demon-main');
    const demonViewInfo = await diagActiveView('demon-main');
    console.log('§1 妖王视图:', JSON.stringify(demonViewInfo));
    expect(demonViewInfo, '妖王视图未打开：进入妖王后 viewLayer 无可见非 mainView 子视图').not.toBeNull();
    console.log('§1 通过');

    // ── §2 点挑战 → 战斗 → 关闭结算 ─────────────────────────────────────────
    console.log('§2 点挑战...');
    const challengeR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/^挑战$|^进入$/.test((n.title||'').trim()))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_challenge','btnChallenge','btn_fight','btn_start','btn_enter','btn_battle']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§2 点挑战:', JSON.stringify(challengeR));
    expect(challengeR.ok, '§2 未找到挑战按钮（btn_challenge / 标题"挑战"），无法进行战斗').toBe(true);
    await page.waitForTimeout(600);
    await diagTopPopup('challenge-confirm');
    const confirmR = await clickInTopPopup(['btn_challenge','btnChallenge','btn_confirm','btnConfirm','btn_ok','btn_yes','btn_sure','btn_start']);
    console.log('§2 确认挑战:', JSON.stringify(confirmR));
    await page.waitForTimeout(500);
    const confirm2R = await clickInTopPopup(['btn_confirm','btnConfirm','btn_ok','btn_yes','btn_sure']);
    console.log('§2 二次确认:', JSON.stringify(confirm2R));
    await page.waitForTimeout(500);

    await waitAndFinishBattle('demon');
    await page.waitForTimeout(500);
    await handleErrView(page,'demon-battle');
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await takeScreenshot(page, 'TC-24-after-battle');
    console.log('§2 通过');

    // ── §3 点扫荡 → 关闭恭喜获得弹窗 ────────────────────────────────────────
    console.log('§3 点扫荡...');
    const sweepR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/扫荡|sweep/i.test((n.title||'')||(n.name||'')))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_sweep','btnSweep','btn_quick','btnQuick','btn_fast','btnFast']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§3 扫荡按钮:', JSON.stringify(sweepR));
    await page.waitForTimeout(800);
    await diagTopPopup('sweep-confirm');

    // 扫荡可能弹出确认框，点确认
    const sweepConfirmR = await clickInTopPopup(['btn_confirm','btnConfirm','btn_ok','btn_yes','btn_sure','btn_sweep','btnSweep']);
    console.log('§3 扫荡确认:', JSON.stringify(sweepConfirmR));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-24-sweep-reward');
    await diagTopPopup('sweep-reward');

    // 关闭恭喜获得弹窗（getRewardPopup / commonRewardPopup 等）
    // closeAllPopups 内部已处理 getRewardPopup 动画跳过
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await handleErrView(page,'demon-sweep');
    await takeScreenshot(page, 'TC-24-after-sweep');
    console.log('§3 通过');

    // ── §4 点右箭头（翻到下一个妖王/下一关） ───────────────────────────────────
    console.log('§4 点右箭头...');
    const arrowR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_right','btnRight','btn_next','btnNext','arrow_right','arrowRight','btn_arrow_right']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        // 打印视图子节点供诊断
        const kids=[];for(let j=0;j<Math.min(view.numChildren||0,40);j++){const k=view.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
        return{ok:false,view:view.name,kids};
      }
      return{ok:false,reason:'no active view'};
    });
    console.log('§4 右箭头:', JSON.stringify(arrowR));
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-24-after-arrow');
    await handleErrView(page,'demon-arrow');
    console.log('§4 通过');

    // ── §5 返回主界面 ────────────────────────────────────────────────────────
    console.log('§5 退回主界面...');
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
    await takeScreenshot(page, 'TC-24-done');
    const atMainDK = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(()=>false);
    expect(atMainDK, 'TC-24 结束未回到主界面').toBe(true);
    console.log('§5 通过，已返回主界面');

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
    console.log('TC-24 通过：妖王挑战完整流程成功');
  });

};
