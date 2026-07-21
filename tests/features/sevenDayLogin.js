/**
 * TC-27: 七日登录 — 点击主界面七日登录按钮 → 领取第一天奖励 → 关闭弹窗
 */
const fs = require('fs');
const path = require('path');
const { gc, closeAllPopups, takeScreenshot, recoverToMainView, GAME_URL } = require('../helpers');

const ACCOUNT_ID_FILE = path.join(__dirname, '..', '..', '.smoke_account_id');
function readAccountId() {
  try {
    const raw = fs.readFileSync(ACCOUNT_ID_FILE, 'utf8').trim();
    const colon = raw.indexOf(':');
    return colon > 0 ? raw.slice(colon + 1) : null;
  } catch { return null; }
}

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

const CELL_PATH = `${VL}.mainView.functionList.list.activity_cumulativeLogin.btn`;

module.exports = function register(test, getPage, expect) {

  test('TC-27: 七日登录 — 领取第1天奖励，关闭弹窗', async () => {
    const page = getPage();

    // §0 诊断：dump functionList 所有 cell
    const dump0 = await page.evaluate(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const fl=groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list');
        if(!fl)return{found:false,grootFound:!!groot};
        const cells=[];
        for(let i=0;i<fl.numChildren;i++){
          const c=fl.getChildAt(i);
          const btn=c.getChild?.('btn');
          cells.push({name:c.name,visible:c.visible,btnVisible:btn?.visible??null});
        }
        return{found:true,count:fl.numChildren,cells};
      } catch(e){return{error:e.message};}
    });
    console.log('§0 functionList dump:', JSON.stringify(dump0));

    // 七日登录按钮在 auto-popup 被 closeAllPopups 关闭后会从 functionList 消失
    // 若按钮不在列表里，强制重登录一次让按钮重新出现
    const btnInList = dump0?.cells?.some(c => c.name === 'activity_cumulativeLogin' && c.visible);
    if (!btnInList) {
      const accountId = readAccountId();
      console.log('§0 按钮不在 functionList，强制重登录...', accountId);
      await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
      await recoverToMainView(page, accountId);
      console.log('§0 重登录完成');
    }

    // §1 等按钮可见，用 touchscreen.tap 点击（同炼器模式）
    console.log('§1 等七日登录按钮可见...');
    await page.waitForFunction(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list.activity_cumulativeLogin.btn');
        return !!(btn&&btn.visible&&btn.touchable!==false);
      } catch{return false;}
    }, null, { timeout: 15_000 });

    const btnPos = await page.evaluate(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.functionList.list.activity_cumulativeLogin.btn');
        if(!btn)return null;
        let absX=btn.x+btn.width/2,absY=btn.y+btn.height/2;
        let p=btn.parent;while(p&&p!==groot){absX+=p.x;absY+=p.y;p=p.parent;}
        const canvas=window.cc.game?.canvas??document.getElementById('GameCanvas');
        const rect=canvas?.getBoundingClientRect();
        if(!rect)return null;
        return{x:rect.left+(absX/groot.width)*rect.width,y:rect.top+(absY/groot.height)*rect.height};
      } catch{return null;}
    });
    console.log('§1 按钮屏幕坐标:', JSON.stringify(btnPos));
    if (btnPos) {
      await page.touchscreen.tap(btnPos.x, btnPos.y);
    } else {
      await gc(page, CELL_PATH);
    }

    // §2 waitForFunction 等弹窗或视图出现（popupLayer 或 viewLayer 新增可见项）
    console.log('§2 等七日登录弹窗/视图...');
    const openResult = await page.waitForFunction(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        const vl=groot?.getChildByPath?.('launchScene.viewLayer');
        // 检 popupLayer 有无新可见弹窗（非 null 名）
        for(let i=0;i<(pl?.numChildren||0);i++){
          const c=pl.getChildAt(i);
          if(c.visible&&c.name)return{layer:'popup',name:c.name};
        }
        // 检 viewLayer 有无非 mainView 的可见视图
        for(let i=0;i<(vl?.numChildren||0);i++){
          const c=vl.getChildAt(i);
          if(c.visible&&c.name&&c.name!=='mainView')return{layer:'view',name:c.name};
        }
        return null;
      } catch{return null;}
    }, null, { timeout: 10_000 }).catch(() => null);

    // tap 可能没触达，尝试 gc 兜底重试
    if (!openResult) {
      console.log('§2 tap 未触发，改用 gc 重试...');
      await gc(page, CELL_PATH);
      await page.waitForFunction(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          const pl=groot?.getChildByPath?.('launchScene.popupLayer');
          const vl=groot?.getChildByPath?.('launchScene.viewLayer');
          for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)return true;}
          for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name&&c.name!=='mainView')return true;}
          return false;
        } catch{return false;}
      }, null, { timeout: 15_000 });
    }

    const target = await page.evaluate(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        const vl=groot?.getChildByPath?.('launchScene.viewLayer');
        const allTxt=txt=>(function gT(n,a){if(!n)return a;if(n._text)a.push(n._text);if(n._rawText)a.push(n._rawText);for(let i=0;i<(n.numChildren||0);i++)gT(n.getChildAt(i),a);return a;})(txt,[]).join('');
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){
          const c=pl.getChildAt(i);
          if(c.visible&&c.name)return{layer:'popup',name:c.name,txt:allTxt(c).slice(0,60)};
        }
        for(let i=0;i<(vl?.numChildren||0);i++){
          const c=vl.getChildAt(i);
          if(c.visible&&c.name&&c.name!=='mainView')return{layer:'view',name:c.name,txt:allTxt(c).slice(0,60)};
        }
        return null;
      } catch{return null;}
    });
    console.log('§2 打开:', JSON.stringify(target));
    expect(target, '§2 七日登录弹窗/视图未打开').toBeTruthy();
    await takeScreenshot(page, 'TC-27-opened');

    const { layer, name: targetName } = target;

    // §3 点第一天奖励
    console.log('§3 点第一天奖励...');
    const dayClick = await page.evaluate(({layer, targetName}) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const layerNode=groot?.getChildByPath?.(layer==='popup'?'launchScene.popupLayer':'launchScene.viewLayer');
      const container=layerNode?.getChild?.(targetName);
      if(!container)return{ok:false,reason:'container not found'};
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      for(const listN of ['list_day','list','dayList','signList']){
        const list=findNodeFUI(container,listN,0);
        if(list&&list.numChildren>0){
          const cell0=list.getChild?.('cell_0')??list.getChildAt(0);
          if(cell0){groot.inputProcessor?.simulateClick(cell0);return{ok:true,via:listN+'/cell0',name:cell0.name};}
        }
      }
      return{ok:false,reason:'no day list found'};
    }, {layer, targetName});
    console.log('§3 第一天:', JSON.stringify(dayClick));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-27-day1-click');

    // §4 关闭奖励弹窗，保留主弹窗/视图
    console.log('§4 关闭奖励弹窗...');
    if (layer === 'popup') {
      await closeAllPopups(page, targetName);
    } else {
      await closeAllPopups(page);
    }
    await page.waitForTimeout(600);

    // §5 关闭七日登录主弹窗/视图
    console.log('§5 关闭七日登录...');
    const closeResult = await page.evaluate(({layer, targetName}) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const layerNode=groot?.getChildByPath?.(layer==='popup'?'launchScene.popupLayer':'launchScene.viewLayer');
      const container=layerNode?.getChild?.(targetName);
      if(!container?.visible)return{ok:true,reason:'already closed'};
      function findNodeFUI(scope,n,d){if(!scope||d>8)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      const closeBtn=container.getChildByPath?.('popupFrame.btnClose')
        ??container.getChildByPath?.('commonBg.btnClose')
        ??container.getChildByPath?.('backFrame.btnBack')
        ??container.getChildByPath?.('backFrame.btnClose');
      if(closeBtn?.visible){groot.inputProcessor?.simulateClick(closeBtn);return{ok:true,btn:closeBtn.name};}
      for(const n of ['btnClose','btn_close','closeBtn','btnX','btn_x','btnBack','btn_back']){
        const b=findNodeFUI(container,n,0);if(b?.visible){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:n};}
      }
      return{ok:false,reason:'no close button'};
    }, {layer, targetName});
    console.log('§5 关闭:', JSON.stringify(closeResult));
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-27-done');

    // §6 验证关闭
    const closed = await page.evaluate(({layer, targetName}) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const layerNode=groot?.getChildByPath?.(layer==='popup'?'launchScene.popupLayer':'launchScene.viewLayer');
      return !(layerNode?.getChild?.(targetName)?.visible);
    }, {layer, targetName}).catch(() => false);
    expect(closed, '§6 七日登录未关闭').toBe(true);

    console.log('TC-27 通过：七日登录第1天奖励领取完成');
  });

};
