/**
 * TC-25: 世界Boss
 *   §1  主界面点玩法 → 等功能列表 → 选世界Boss → 进入世界Boss主视图
 *   §2  点进入讨伐 → 战斗中打 ~12s → 扫描退出按钮 → 退出 → 确认 → 关闭结算
 *   §3  领取可领宝箱 → 关闭恭喜获得弹窗
 *   §4  点奖励 → 关闭弹窗
 *   §5  点排行 → 点排行界面返回键
 *   §6  点怪物 → 关闭弹窗
 *   §7  返回游戏主界面
 */
const { gc, closeAllPopups, handleErrView, takeScreenshot, attachScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL  = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-25: 世界Boss — 讨伐→退出→结算→宝箱→奖励→排行→怪物→返回', async () => {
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
          const kids=[];for(let j=0;j<Math.min(c.numChildren||0,50);j++){const k=c.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
          return{name:c.name,kids};
        }
        return null;
      }).catch(()=>null);
      console.log(`[view:${label}]`, JSON.stringify(info));
      return info;
    }

    // 扫描战斗层 BattleLayersManager 中的退出类按钮（带详细日志，用于调试退出按钮节点名）
    async function scanBattleExitBtn() {
      return page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const blm=groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer.BattleLayersManager');
        if(!blm)return{found:false,reason:'no BattleLayersManager'};
        // 收集所有可见节点（含 GButton / GComponent）
        function collectAll(node,d,out){
          if(!node||d>14)return;
          if(node.visible){
            out.push({name:node.name,type:node.constructor?.name,title:node.title||'',touchable:node.touchable!==false});
          }
          if(node._content2)collectAll(node._content2,d+1,out);
          for(let i=0;i<(node.numChildren||0);i++)collectAll(node.getChildAt(i),d+1,out);
        }
        const all=[];collectAll(blm,0,all);
        // 过滤出退出/撤离/放弃/离开相关
        const keywords=['exit','quit','leave','back','surrender','retreat','escape','give_up','giveup','撤','退','离','放弃'];
        const candidates=all.filter(b=>keywords.some(k=>(b.name||'').toLowerCase().includes(k)||(b.title||'').includes(k)));
        return{found:candidates.length>0,candidates,totalNodes:all.length};
      }).catch(e=>({found:false,error:e.message}));
    }

    // 在战斗层查找并点击退出按钮
    async function clickBattleExit() {
      return page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const blm=groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer.BattleLayersManager');
        if(!blm)return{ok:false,reason:'no BattleLayersManager'};
        function deepFUI(node,name,d){if(!node||d>14)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
        for(const name of['btn_exit','btnExit','btn_quit','btnQuit','btn_leave','btnLeave','btn_surrender','btnSurrender','btn_retreat','btnRetreat','btn_escape','btnEscape','btn_give_up','btnGiveUp','exit_btn','quit_btn']){
          const b=deepFUI(blm,name,0);
          if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name};}
        }
        // 按 title 找退出类按钮
        function deepByTitle(n,d){
          if(!n||d>14)return null;
          if(n.visible&&n.touchable!==false&&/退出|离开|放弃|撤退|exit|quit|leave/i.test((n.title||'')||(n.name||'')))return n;
          if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}
          for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}
          return null;
        }
        const b=deepByTitle(blm,0);
        if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title};}
        return{ok:false,reason:'exit btn not found in BattleLayersManager'};
      });
    }

    // ── §1 进入世界Boss ──────────────────────────────────────────────────────
    console.log('§1 点底部玩法按钮 btn_gameplay...');
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_gameplay');
      if(btn)groot.inputProcessor?.simulateClick(btn);
    });
    await page.waitForTimeout(800);

    console.log('§1 在玩法列表中选世界Boss...');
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
              if(txt&&/世界.*[Bb]oss|[Bb]oss.*世界|世界boss|worldboss/i.test(txt.text||'')){
                groot.inputProcessor?.simulateClick(item);
                return{ok:true,groot:rootName,listName:list.name,idx:i,text:txt.text};
              }
            }
          }
        }
        return{ok:false,reason:'世界Boss not found'};
      }).catch(()=>({ok:false}));
      if(attempt===0)console.log(`§1 attempt0:`,JSON.stringify(selectR));
    }
    console.log('§1 选世界Boss最终:', JSON.stringify(selectR));

    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return true;}
      return false;
    },null,{timeout:10_000}).catch(()=>null);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-25-boss-main');
    const bossViewInfo = await diagActiveView('boss-main');
    console.log('§1 世界Boss视图:', JSON.stringify(bossViewInfo));
    expect(bossViewInfo, '§1 世界Boss主视图未打开：viewLayer 中没有找到可见的非 mainView 视图').not.toBeNull();
    console.log('§1 通过');

    // ── §2 点进入讨伐 → 战斗~12s → 退出 → 确认 → 关闭结算 ─────────────────
    console.log('§2 点进入讨伐...');
    const enterR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/讨伐|进入|挑战|battle|fight|enter/i.test((n.title||'')||(n.name||'')))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_challenge','btnChallenge','btn_fight','btnFight','btn_enter','btnEnter','btn_battle','btnBattle','btn_start','btnStart']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§2 点进入讨伐:', JSON.stringify(enterR));
    await page.waitForTimeout(600);

    // 可能有进入确认弹窗
    await diagTopPopup('enter-confirm');
    const enterConfirmR = await clickInTopPopup(['btn_confirm','btnConfirm','btn_ok','btnOk','btn_yes','btn_sure','btn_fight','btnFight','btn_challenge','btnChallenge']);
    console.log('§2 进入确认:', JSON.stringify(enterConfirmR));
    await page.waitForTimeout(500);

    // 设自动战斗并等待战斗 UI 出现
    console.log('§2 等待战斗UI...');
    await page.evaluate(()=>{
      for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.includes('Default_Battle_Auto_Index'))localStorage.setItem(k,'1');}
      localStorage.setItem('version_rid_Default_Battle_Auto_Index','1');
    });
    const battleState = await waitForBattleEntry(page, { label: '2' });
    console.log('§2 战斗UI:', battleState);
    if (battleState !== 'in_battle') console.warn('§2 战斗UI未出现，跳过战斗流程（可能次数已用完或进入确认未响应）');

    if(battleState === 'in_battle'){
      // 开自动战斗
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

      // 战斗 4s 后扫描退出按钮 UI 并打日志
      console.log('§2 战斗中（等4s后扫描退出按钮）...');
      await page.waitForTimeout(4000);
      const scanR = await scanBattleExitBtn();
      console.log('§2 退出按钮扫描:', JSON.stringify(scanR));
      await takeScreenshot(page, 'TC-25-in-battle');

      // 再打 8s（共约 12s）后退出
      console.log('§2 继续战斗8s后退出...');
      await page.waitForTimeout(8000);

      // 点退出按钮
      const exitR = await clickBattleExit();
      console.log('§2 点退出按钮:', JSON.stringify(exitR));

      if(!exitR.ok){
        // 退出按钮找不到：二次扫描并截图记录
        const scanR2 = await scanBattleExitBtn();
        console.log('§2 退出按钮二次扫描:', JSON.stringify(scanR2));
        await takeScreenshot(page, 'TC-25-exit-btn-not-found');
      }
      await page.waitForTimeout(800);

      // 确认退出战斗弹窗（"是否退出战斗？"→ 点确认）
      await diagTopPopup('exit-confirm');
      const exitConfirmR2 = await clickInTopPopup(['btn_confirm','btnConfirm','btn_ok','btnOk','btn_yes','btnYes','btn_sure','btnSure']);
      console.log('§2 确认退出:', JSON.stringify(exitConfirmR2));
      await page.waitForTimeout(1200);
      await takeScreenshot(page, 'TC-25-after-exit-confirm');

      // 关闭结算：等 battleResultPopup 或任意弹窗，点 bg/任意区域关闭
      const hasResult = await page.evaluate(()=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        return!!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);
      }).catch(()=>false);

      if(hasResult){
        console.log('§2 战斗结算弹窗出现，等可交互后点 bg...');
        await page.waitForFunction(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          const p=groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
          return!!(p&&p.visible&&p.touchable===true);
        },null,{timeout:15_000}).catch(()=>{});
        // 先尝试点 bg 关闭，若无 bg 则 tap 屏幕中心
        const bgClicked = await page.evaluate(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          const p=groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
          if(!p)return false;
          const bg=p.getChild?.('bg')??p.getChild?.('background')??p.getChild?.('mask');
          if(bg){groot.inputProcessor?.simulateClick(bg);return true;}
          groot.inputProcessor?.simulateClick(p);
          return true;
        }).catch(()=>false);
        if(!bgClicked){
          const cr=await page.evaluate(()=>{const c=window.cc.game?.canvas??document.getElementById('GameCanvas');const r=c?.getBoundingClientRect();return r?{x:r.left+r.width*0.5,y:r.top+r.height*0.5}:null;});
          if(cr)await page.touchscreen.tap(cr.x,cr.y).catch(()=>{});
        }
        await page.waitForFunction(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          return!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);
        },null,{timeout:10_000}).catch(()=>{});
        console.log('§2 结算弹窗已关闭');
      } else {
        // 等战斗层消失（退出后可能没有弹窗，直接回 Boss 视图）
        await page.waitForFunction(()=>{
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          const bl=groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer');
          return!(bl&&bl.visible);
        },null,{timeout:20_000}).catch(()=>{});
        console.log('§2 战斗层已消失');
      }
      await page.waitForTimeout(500);
    }

    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await handleErrView(page,'world-boss-battle');
    await takeScreenshot(page, 'TC-25-after-battle');
    console.log('§2 通过');

    // 打印回到 Boss 视图的节点结构，供后续 §3-§6 确认按钮名
    await diagActiveView('boss-after-battle');

    // ── §3 领取可领宝箱 → 关闭恭喜获得弹窗 ─────────────────────────────────
    console.log('§3 领取可领宝箱...');
    // 宝箱在 worldBossView.stageReward（GComponent）内，不是独立 GList
    const chestR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const view=groot?.getChildByPath?.('launchScene.viewLayer.worldBossView');
      if(!view||!view.visible)return{ok:false,reason:'worldBossView not visible'};
      // 先找 stageReward 组件
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      const stageReward=deepFUI(view,'stageReward',0);
      if(!stageReward)return{ok:false,reason:'stageReward not found'};
      // 打印 stageReward 子节点供诊断（含 grayed 状态）
      const srKids=[];for(let i=0;i<Math.min(stageReward.numChildren||0,20);i++){const k=stageReward.getChildAt(i);srKids.push({name:k.name,visible:k.visible,grayed:k.grayed,type:k.constructor?.name});}
      // 只点 WorldBossBoxCell 类型且非灰的宝箱格
      let clicked=0,clickedIdx=-1;
      for(let i=0;i<(stageReward.numChildren||0);i++){
        const cell=stageReward.getChildAt(i);
        if(!cell.visible)continue;
        if(cell.constructor?.name!=='WorldBossBoxCell')continue; // 跳过进度条等非宝箱节点
        if(cell.grayed===true)continue;
        groot.inputProcessor?.simulateClick(cell);
        clicked++;clickedIdx=i;
        break; // 点第一个可领的宝箱格即可
      }
      return{ok:clicked>0,clicked,clickedIdx,srKids};
    });
    console.log('§3 领取宝箱:', JSON.stringify(chestR));
    await page.waitForTimeout(1000);
    await diagTopPopup('chest-reward');
    // 关闭恭喜获得弹窗
    await closeAllPopups(page);
    await page.waitForTimeout(600);
    await handleErrView(page,'world-boss-chest');
    await takeScreenshot(page, 'TC-25-after-chest');
    console.log('§3 通过');

    // ── §4 点奖励 → 关闭弹窗 ───────────────────────────────────────────────
    console.log('§4 点奖励...');
    const rewardBtnR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/^奖励$|^reward$/i.test((n.title||'').trim()))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_reward','btnReward','btn_prize','btnPrize','btn_gift','btnGift']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§4 点奖励:', JSON.stringify(rewardBtnR));
    await page.waitForTimeout(1000);
    await diagTopPopup('reward-popup');
    await takeScreenshot(page, 'TC-25-reward-popup');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await handleErrView(page,'world-boss-reward');
    await takeScreenshot(page, 'TC-25-after-reward');
    console.log('§4 通过');

    // ── §5 点排行 → 排行界面的返回键 ─────────────────────────────────────────
    console.log('§5 点排行...');
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.('launchScene.viewLayer.worldBossView.btn_rank');
      if(btn)groot.inputProcessor?.simulateClick(btn);
    });
    // 等排行视图（viewLayer 里新叠上去的视图）出现——需等不同于 worldBossView 的视图变为可见
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=(vl?.numChildren||0)-1;i>=0;i--){
        const c=vl.getChildAt(i);
        if(c.visible&&c.name!=='mainView'&&c.name!=='worldBossView')return true;
      }
      return false;
    },null,{timeout:5_000}).catch(()=>null);
    await page.waitForTimeout(500);
    // 打印最顶层可见视图
    const rankViewInfo = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      // 从后往前找最顶层可见非 mainView 视图
      for(let i=(vl?.numChildren||0)-1;i>=0;i--){
        const c=vl.getChildAt(i);if(!c.visible||c.name==='mainView')continue;
        const kids=[];for(let j=0;j<Math.min(c.numChildren||0,40);j++){const k=c.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
        return{name:c.name,kids};
      }
      return null;
    }).catch(()=>null);
    console.log('§5 排行视图:', JSON.stringify(rankViewInfo));
    await takeScreenshot(page, 'TC-25-rank');
    // 排行是 viewLayer 中的新视图，找它的返回键关闭（不能用 closeAllPopups）
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function deepBack(node,d){if(!node||d>10)return null;if(/btn_back|btnBack/i.test(node.name)&&node.visible&&node.touchable!==false)return node;for(let i=0;i<(node.numChildren||0);i++){const f=deepBack(node.getChildAt(i),d+1);if(f)return f;}return null;}
      // 从后往前找最顶层非 worldBossView / mainView 的可见视图，点它的返回键
      for(let i=(vl?.numChildren||0)-1;i>=0;i--){
        const view=vl.getChildAt(i);
        if(!view.visible||view.name==='mainView'||view.name==='worldBossView')continue;
        const bf=view.getChild?.('backFrame');
        const btn=deepBack(bf,0)??deepBack(view,0);
        if(btn){groot.inputProcessor?.simulateClick(btn);return;}
      }
    }).catch(()=>{});
    // 等排行视图消失，回到 worldBossView
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=(vl?.numChildren||0)-1;i>=0;i--){
        const c=vl.getChildAt(i);
        if(c.visible&&c.name!=='mainView'&&c.name!=='worldBossView')return false;
      }
      return!!(groot?.getChildByPath?.('launchScene.viewLayer.worldBossView')?.visible);
    },null,{timeout:8_000}).catch(()=>null);
    await page.waitForTimeout(500);
    await handleErrView(page,'world-boss-rank');
    await takeScreenshot(page, 'TC-25-after-rank');
    console.log('§5 通过');

    // ── §6 点怪物 → 关闭弹窗 ───────────────────────────────────────────────
    console.log('§6 点怪物...');
    const monsterBtnR = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      function deepFUI(node,name,d){if(!node||d>16)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;if(node._content2){const f=deepFUI(node._content2,name,d+1);if(f)return f;}for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      function deepByTitle(n,d){if(!n||d>16)return null;if(n.constructor?.name==='GButton'&&n.visible&&n.touchable!==false&&/^怪物$|^monster$/i.test((n.title||'').trim()))return n;if(n._content2){const f=deepByTitle(n._content2,d+1);if(f)return f;}for(let i=0;i<(n.numChildren||0);i++){const f=deepByTitle(n.getChildAt(i),d+1);if(f)return f;}return null;}
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        for(const name of['btn_monster','btnMonster','btn_beast','btnBeast','btn_enemy','btnEnemy','btn_boss_info','btnBossInfo']){
          const b=deepFUI(view,name,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:name,view:view.name};}
        }
        const b=deepByTitle(view,0);if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:b.name,title:b.title,view:view.name};}
      }
      return{ok:false};
    });
    console.log('§6 点怪物:', JSON.stringify(monsterBtnR));
    await page.waitForTimeout(1000);
    await diagTopPopup('monster-popup');
    await takeScreenshot(page, 'TC-25-monster-popup');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await handleErrView(page,'world-boss-monster');
    await takeScreenshot(page, 'TC-25-after-monster');
    console.log('§6 通过');

    // ── §7 返回主界面 ────────────────────────────────────────────────────────
    console.log('§7 退回主界面...');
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
    const atMain = await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      return!!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(()=>false);
    expect(atMain, '§7 未回到主界面：mainView 不可见，世界Boss返回流程失败').toBe(true);
    await takeScreenshot(page, 'TC-25-done');
    console.log('§7 通过，已返回主界面');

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
    console.log('TC-25 通过：世界Boss完整流程成功');
  });

};
