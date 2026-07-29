/**
 * TC-28: 超值礼包 — 点开礼包列表 → 逐个进入基金详情 → 有"一键领取"则点击 → 关闭弹窗
 */
const { closeAllPopups, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-28: 超值礼包 — 查看所有基金，领取可领奖励', async () => {
    const page = getPage();

    // §1 找超值礼包按钮并点击（在 functionListLeft 里）
    console.log('§1 找超值礼包按钮...');

    // 等按钮可见
    await page.waitForFunction(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const mv=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
        if(!mv)return false;
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        // 扫 functionList 和 functionListLeft 两个列表
        for(const listPath of ['functionList.list','functionListLeft.list']){
          const fl=mv.getChildByPath?.(listPath)??findNodeFUI(mv,listPath.split('.')[0],0);
          if(!fl)continue;
          for(let i=0;i<fl.numChildren;i++){
            const cell=fl.getChildAt(i);
            const allTxt=[];
            (function gT(n){if(!n)return;if(n._text)allTxt.push(n._text);if(n._rawText)allTxt.push(n._rawText);for(let j=0;j<(n.numChildren||0);j++)gT(n.getChildAt(j));})(cell);
            if(allTxt.join('').includes('超值礼包')){
              const btn=cell.getChild?.('btn');
              const target=btn??cell;
              return !!(target&&target.visible&&target.touchable!==false);
            }
          }
        }
        return false;
      } catch{return false;}
    }, null, { timeout: 15_000 });

    // 取屏幕坐标用 touchscreen.tap
    const btnPos = await page.evaluate(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const mv=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        let target=null,cellName='';
        for(const listPath of ['functionList.list','functionListLeft.list']){
          const flName=listPath.split('.')[0];
          const fl=mv?.getChildByPath?.(listPath)??findNodeFUI(mv,flName,0)?.getChild?.('list');
          if(!fl)continue;
          for(let i=0;i<fl.numChildren;i++){
            const cell=fl.getChildAt(i);
            const allTxt=[];
            (function gT(n){if(!n)return;if(n._text)allTxt.push(n._text);if(n._rawText)allTxt.push(n._rawText);for(let j=0;j<(n.numChildren||0);j++)gT(n.getChildAt(j));})(cell);
            if(allTxt.join('').includes('超值礼包')){
              target=cell.getChild?.('btn')??cell;
              cellName=cell.name;
              break;
            }
          }
          if(target)break;
        }
        if(!target)return{found:false};
        let absX=target.x+target.width/2,absY=target.y+target.height/2;
        let p=target.parent;while(p&&p!==groot){absX+=p.x;absY+=p.y;p=p.parent;}
        const canvas=window.cc.game?.canvas??document.getElementById('GameCanvas');
        const rect=canvas?.getBoundingClientRect();
        if(!rect)return{found:false};
        return{found:true,cellName,x:rect.left+(absX/groot.width)*rect.width,y:rect.top+(absY/groot.height)*rect.height};
      } catch{return{found:false};}
    });
    console.log('§1 超值礼包坐标:', JSON.stringify(btnPos));
    expect(btnPos.found, '§1 找不到超值礼包按钮').toBe(true);

    await page.touchscreen.tap(btnPos.x, btnPos.y);

    // §2 waitForFunction 等弹窗出现
    console.log('§2 等超值礼包弹窗...');
    const opened = await page.waitForFunction(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)return true;}
        return false;
      } catch{return false;}
    }, null, { timeout: 10_000 }).catch(() => null);

    // tap 未触达则 gc 兜底
    if (!opened) {
      console.log('§2 tap 未触发，gc 兜底...');
      await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const mv=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        for(const listPath of ['functionList.list','functionListLeft.list']){
          const flName=listPath.split('.')[0];
          const fl=mv?.getChildByPath?.(listPath)??findNodeFUI(mv,flName,0)?.getChild?.('list');
          if(!fl)continue;
          for(let i=0;i<fl.numChildren;i++){
            const cell=fl.getChildAt(i);
            const allTxt=[];
            (function gT(n){if(!n)return;if(n._text)allTxt.push(n._text);if(n._rawText)allTxt.push(n._rawText);for(let j=0;j<(n.numChildren||0);j++)gT(n.getChildAt(j));})(cell);
            if(allTxt.join('').includes('超值礼包')){
              const btn=cell.getChild?.('btn')??cell;
              groot.inputProcessor?.simulateClick(btn);
              return;
            }
          }
        }
      });
      await page.waitForFunction(() => {
        try {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          const pl=groot?.getChildByPath?.('launchScene.popupLayer');
          for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name)return true;}
          return false;
        } catch{return false;}
      }, null, { timeout: 15_000 });
    }

    // 等 commercialActivitiesMain.list 数据加载完并稳定（numItems 连续两次相同且 > 0）
    await page.waitForFunction(() => {
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        for(let i=0;i<(pl?.numChildren||0);i++){
          const c=pl.getChildAt(i);
          if(!c.visible||!c.name)continue;
          function findNodeFUI(scope,n,d){if(!scope||d>8)return null;if(scope.name===n)return scope;for(let j=0;j<(scope.numChildren||0);j++){const f=findNodeFUI(scope.getChildAt(j),n,d+1);if(f)return f;}return null;}
          const l=findNodeFUI(c,'list',0);
          if(l&&l.numChildren>0)return true;
        }
        return false;
      } catch{return false;}
    }, null, { timeout: 15_000 });
    // 额外等待让所有基金数据全部加载（list.numItems 可能延迟填充）
    await page.waitForTimeout(2000);

    // 诊断：扫描 popup 下所有 list 节点
    const diagLists = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let popup=null;
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name){popup=c;break;}}
      if(!popup)return{ok:false};
      const lists=[];
      (function scan(node,path,d){
        if(!node||d>12)return;
        if(node.name==='list'||node.name?.startsWith('list')){
          const numItems=node.numItems??node._list?._items?.length??null;
          const cell0ctor=node.numChildren>0?node.getChildAt(0)?.constructor?.name??'?':'(empty)';
          lists.push({path,numChildren:node.numChildren,numItems,cell0ctor,scrollable:!!(node.scrollPane)});
        }
        for(let i=0;i<(node.numChildren||0);i++)scan(node.getChildAt(i),path+'.'+node.getChildAt(i).name,d+1);
      })(popup,popup.name,0);
      return{ok:true,popName:popup.name,lists};
    });
    console.log('§2 诊断lists:', JSON.stringify(diagLists));

    // 获取弹窗信息
    const listInfo = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let popup=null,popName='';
      for(let i=0;i<(pl?.numChildren||0);i++){
        const c=pl.getChildAt(i);
        if(!c.visible||!c.name)continue;
        const allTxt=[];
        (function gT(n){if(!n)return;if(n._text)allTxt.push(n._text);if(n._rawText)allTxt.push(n._rawText);for(let j=0;j<(n.numChildren||0);j++)gT(n.getChildAt(j));})(c);
        const joined=allTxt.join('');
        if(joined.includes('基金')||joined.includes('超值')||joined.includes('礼包')){popup=c;popName=c.name;break;}
        if(!popup){popup=c;popName=c.name;}
      }
      if(!popup)return{ok:false,reason:'no popup found'};
      function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      let list=null;
      for(const n of ['list','list_gift','itemList','giftList']){
        const l=findNodeFUI(popup,n,0);if(l){list=l;break;}
      }
      if(!list)return{ok:false,reason:'no list in popup',popName};
      const numItems=list.numItems??list.numChildren;
      return{ok:true,popName,listName:list.name,count:numItems,numChildren:list.numChildren,numItems:list.numItems??null};
    });
    console.log('§2 礼包列表:', JSON.stringify(listInfo));
    expect(listInfo.ok, '§2 礼包列表弹窗未找到: '+JSON.stringify(listInfo)).toBe(true);
    await takeScreenshot(page, 'TC-28-mainlist');

    const { popName, listName, count } = listInfo;

    // §3 逐个打开基金详情
    console.log(`§3 遍历 ${count} 个基金...`);
    for (let idx = 0; idx < count; idx++) {
      console.log(`  §3[${idx}] 打开第 ${idx+1} 个基金...`);
      const openResult = await page.evaluate(({popName, listName, idx}) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        const popup=pl?.getChild?.(popName);
        if(!popup?.visible)return{ok:false,reason:'list popup not visible'};
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        const list=findNodeFUI(popup,listName,0);
        if(!list)return{ok:false,reason:'list not found'};
        const listCount=list.numItems??list.numChildren??0;
        if(idx>=listCount)return{ok:false,reason:'idx out of range: '+idx+'/'+listCount};
        let cell;
        try { cell=list.getChildAt(idx); } catch(e) { return{ok:false,reason:'getChildAt('+idx+') threw: '+e.message}; }
        if(!cell)return{ok:false,reason:'cell'+idx+' not found'};
        groot.inputProcessor?.simulateClick(cell);
        return{ok:true,cellName:cell.name,ctor:cell.constructor?.name};
      }, {popName, listName, idx});
      console.log(`  §3[${idx}] 点击:`, JSON.stringify(openResult));
      if (!openResult.ok) continue;
      await page.waitForTimeout(1000);
      await takeScreenshot(page, `TC-28-fund-${idx}`);

      // §3a 找"一键领取"按钮
      const claimResult = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        // 找最顶层可见弹窗（非主列表弹窗）
        let detailPopup=null;
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){
          const c=pl.getChildAt(i);
          if(c.visible&&c.name){detailPopup=c;break;}
        }
        if(!detailPopup)return{ok:false,reason:'no detail popup'};
        function findNodeFUI(scope,n,d){if(!scope||d>10)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
        // 找"一键领取"按钮（名称或文本匹配）
        for(const n of ['btn_oneKeyReceive','btn_receive','btn_claim','btn_getAll','btn_oneClick']){
          const b=findNodeFUI(detailPopup,n,0);
          if(b?.visible&&b?.touchable!==false){
            const allTxt=[];
            (function gT(n){if(!n)return;if(n._text)allTxt.push(n._text);for(let j=0;j<(n.numChildren||0);j++)gT(n.getChildAt(j));})(b);
            groot.inputProcessor?.simulateClick(b);
            return{ok:true,method:'name',btn:n,txt:allTxt.join('')};
          }
        }
        // 文本匹配"一键领取"
        let found=null;
        (function scan(node,d){
          if(!node||d>10)return;
          if((node.constructor?.name||'').match(/GButton|CommonBtn/)){
            const allTxt=[];
            (function gT(n){if(!n)return;if(n._text)allTxt.push(n._text);for(let j=0;j<(n.numChildren||0);j++)gT(n.getChildAt(j));})(node);
            const txt=allTxt.join('');
            if(txt.includes('一键领取')&&node.visible&&node.touchable!==false){found=node;}
          }
          for(let i=0;i<(node.numChildren||0);i++)scan(node.getChildAt(i),d+1);
        })(detailPopup,0);
        if(found){groot.inputProcessor?.simulateClick(found);return{ok:true,method:'text',popup:detailPopup.name};}
        return{ok:false,reason:'no 一键领取 btn',popup:detailPopup.name};
      });
      console.log(`  §3[${idx}] 一键领取:`, JSON.stringify(claimResult));
      if (claimResult.ok) {
        await page.waitForTimeout(1000);
        // 关闭奖励弹窗（恭喜获得），保留详情弹窗
        await closeAllPopups(page, popName);
        await page.waitForTimeout(500);
      }

      // §3b 关闭详情弹窗，回到列表
      const closeDetail = await page.evaluate((popName) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        // 关掉所有弹窗（除主列表弹窗）
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){
          const c=pl.getChildAt(i);
          if(!c.visible||!c.name||c.name===popName)continue;
          function findNodeFUI(scope,n,d){if(!scope||d>8)return null;if(scope.name===n)return scope;for(let j=0;j<(scope.numChildren||0);j++){const f=findNodeFUI(scope.getChildAt(j),n,d+1);if(f)return f;}return null;}
          const closeBtn=c.getChildByPath?.('popupFrame.btnClose')
            ??c.getChildByPath?.('commonBg.btnClose')
            ??findNodeFUI(c,'btnClose',0)??findNodeFUI(c,'btn_close',0);
          if(closeBtn?.visible){groot.inputProcessor?.simulateClick(closeBtn);return{ok:true,closed:c.name};}
        }
        return{ok:true,reason:'no extra popup'};
      }, popName);
      console.log(`  §3[${idx}] 关闭详情:`, JSON.stringify(closeDetail));
      await page.waitForTimeout(600);
    }

    await takeScreenshot(page, 'TC-28-all-done');

    // §4 关闭主礼包弹窗
    console.log('§4 关闭超值礼包弹窗...');
    const closeMain = await page.evaluate((popName) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      const popup=pl?.getChild?.(popName);
      if(!popup?.visible)return{ok:true,reason:'already closed'};
      const closeBtn=popup.getChildByPath?.('popupFrame.btnClose')
        ??popup.getChildByPath?.('commonBg.btnClose')
        ??popup.getChildByPath?.('backFrame.btnClose');
      if(closeBtn){groot.inputProcessor?.simulateClick(closeBtn);return{ok:true};}
      function findNodeFUI(scope,n,d){if(!scope||d>8)return null;if(scope.name===n)return scope;for(let i=0;i<(scope.numChildren||0);i++){const f=findNodeFUI(scope.getChildAt(i),n,d+1);if(f)return f;}return null;}
      for(const n of ['btnClose','btn_close','closeBtn','btnX']){
        const b=findNodeFUI(popup,n,0);if(b?.visible){groot.inputProcessor?.simulateClick(b);return{ok:true,btn:n};}
      }
      return{ok:false,reason:'no close btn'};
    }, popName);
    console.log('§4 关闭:', JSON.stringify(closeMain));
    await page.waitForTimeout(800);

    const closed = await page.evaluate((popName) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !(groot?.getChildByPath?.('launchScene.popupLayer')?.getChild?.(popName)?.visible);
    }, popName).catch(()=>false);
    expect(closed, '§4 礼包弹窗未关闭').toBe(true);

    console.log('TC-28 通过：超值礼包基金全部查看完毕');
  });

};
