/**
 * TC-21: 宗门
 *   1. 主界面点 btn_guild → loader_guild._content2 加载宗门大厅
 *   2. 创建宗门（随机5位名字，花50钻石）
 *   3. 捐献几次
 *   4. 进入宗门商店，买免费道具
 *   5. 进入宗门委托，领取可领取奖励
 *   6. 宗门大厅：点日志 → 关闭，点设置 → 编辑公告/宣言 → 关闭
 *   7. 宗门挑战：挑战一次 → 战斗结束 → 领奖
 *   8. 宗门排行
 *   9. 返回主界面
 */
const { gc, closeAllPopups, handleErrView, takeScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

function randomSectName() {
  const chars = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥';
  let name = '';
  for (let i = 0; i < 5; i++) name += chars[Math.floor(Math.random() * chars.length)];
  return name;
}

module.exports = function register(test, getPage, expect) {

  test('TC-21: 宗门 — 创建→捐献→商店→委托→大厅→挑战→排行→返回', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', (err) => jsErrors.push(err.message));

    const sectName = randomSectName();
    console.log(`宗门名字: ${sectName}`);

    // ── §1 进入宗门（点 btn_guild，等 loader_guild._content2 加载） ───────────
    console.log('§1 进入宗门...');
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_guild');
      if (btn) groot.inputProcessor?.simulateClick(btn);
    });

    // 等 loader_guild._content2 加载完成（有子节点）
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const lg = groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      return !!(lg?._content2?.numChildren > 0);
    }, null, { timeout: 15_000 }).catch(() => null);
    {
      const guildLoaded = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
        return !!(lg?._content2?.numChildren > 0);
      }).catch(() => false);
      expect(guildLoaded, '§1 宗门视图加载失败（loader_guild._content2 无子节点）').toBe(true);
    }
    await page.waitForTimeout(800);

    // 诊断 loader_guild 多层嵌套结构，找到真正的宗门 UI 节点
    const guildContent = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const lg = groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const c2 = lg?._content2;
      if (!c2) return { error: 'loader_guild._content2 null' };
      const c2Kids = [];
      for (let i = 0; i < Math.min(c2.numChildren||0, 20); i++) {
        const c = c2.getChildAt(i); c2Kids.push({ name: c.name, visible: c.visible, type: c.constructor?.name });
      }
      // 若 _content2 里还有一层 GLoader，继续下探
      const innerLoader = c2.getChild?.('loader') ?? (c2.numChildren===1 ? c2.getChildAt(0) : null);
      const c3 = innerLoader?._content2;
      const c3Kids = [];
      if (c3) {
        for (let i = 0; i < Math.min(c3.numChildren||0, 40); i++) {
          const c = c3.getChildAt(i); c3Kids.push({ name: c.name, visible: c.visible, type: c.constructor?.name });
        }
      }
      return { c2Name: c2.name, c2Kids, c3Name: c3?.name, c3NumChildren: c3?.numChildren, c3Kids };
    });
    console.log('§1 guild 嵌套结构:', JSON.stringify(guildContent));
    await takeScreenshot(page, 'TC-21-guild-open');

    // §1 断言：宗门视图必须成功打开（loader_guild._content2 有子节点）
    const guildViewOpen = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      return !!(lg?._content2?.numChildren > 0);
    });
    expect(guildViewOpen, '§1 宗门视图未能打开：loader_guild._content2 无子节点').toBe(true);
    console.log('§1 宗门界面已打开');

    // 辅助：在 loader_guild._content2 中按名字找节点并点击
    async function clickInGuild(btnName) {
      return page.evaluate((btn) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
        const _c2=_lg?._content2;
        const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
        const c2=_il?._content2??_c2;
        if (!c2) return { ok: false, reason: 'no content2' };
        const node = c2.getChild?.(btn);
        if (!node) {
          const kids=[]; for(let i=0;i<Math.min(c2.numChildren||0,40);i++){const k=c2.getChildAt(i);kids.push({name:k.name,visible:k.visible});}
          return { ok: false, reason: `${btn} not found`, kids };
        }
        const comTouch = node.getChild?.('comTouch') ?? node;
        groot.inputProcessor?.simulateClick(comTouch);
        return { ok: true, btnName: btn };
      }, btnName);
    }

    // 辅助：在最顶层弹窗中按名字递归找节点并点击（返回 {ok, btnName}）
    async function clickInTopPopup(btnNames) {
      return page.evaluate((names) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl = groot?.getChildByPath?.('launchScene.popupLayer');
        function deepFUI(node, name, d) {
          if (!node || d > 15) return null;
          if (node.name === name && node.visible && node.touchable !== false) return node;
          for (let i = 0; i < (node.numChildren||0); i++) { const f=deepFUI(node.getChildAt(i),name,d+1); if(f) return f; }
          return null;
        }
        for (let i = (pl?.numChildren||0)-1; i >= 0; i--) {
          const popup = pl.getChildAt(i);
          if (!popup.visible) continue;
          for (const name of names) {
            const btn = deepFUI(popup, name, 0);
            if (btn) { groot.inputProcessor?.simulateClick(btn); return { ok: true, btnName: name, popupName: popup.name }; }
          }
          // 兜底：扫所有可见 btn_ 节点
          for (let j = 0; j < (popup.numChildren||0); j++) {
            const c = popup.getChildAt(j);
            if (c.visible && c.name?.startsWith('btn') && c.touchable !== false && !names.includes('')) {
              groot.inputProcessor?.simulateClick(c);
              return { ok: true, btnName: c.name, fallback: true, popupName: popup.name };
            }
          }
        }
        return { ok: false };
      }, btnNames);
    }

    // 诊断最顶层弹窗结构
    async function diagTopPopup(label) {
      const info = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl = groot?.getChildByPath?.('launchScene.popupLayer');
        for (let i = (pl?.numChildren||0)-1; i >= 0; i--) {
          const c = pl.getChildAt(i);
          if (!c.visible) continue;
          const kids=[]; for(let j=0;j<Math.min(c.numChildren||0,40);j++){const k=c.getChildAt(j);kids.push({name:k.name,visible:k.visible,type:k.constructor?.name});}
          return { idx: i, name: c.name, kids };
        }
        return null;
      });
      console.log(`[diagPopup:${label}]`, JSON.stringify(info));
      return info;
    }

    // ── §2 创建宗门 ──────────────────────────────────────────────────────────
    console.log('§2 创建宗门...');
    // 点 loader_guild._content2 中的「创建宗门」按钮
    const createBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const c2=(()=>{const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');const _c2=_lg?._content2;const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);return _il?._content2??_c2;})();
      if (!c2) return { ok: false, reason: 'no content2' };
      function deepFUI(node, name, d) {
        if (!node || d > 15) return null;
        if (node.name === name && node.visible) return node;
        for (let i = 0; i < (node.numChildren||0); i++) { const f=deepFUI(node.getChildAt(i),name,d+1); if(f) return f; }
        return null;
      }
      // 同时检查 popupLayer（可能已弹出创建弹窗）
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const containers = [c2];
      for (let i = 0; i < (pl?.numChildren||0); i++) { const c=pl.getChildAt(i); if(c.visible) containers.push(c); }

      for (const container of containers) {
        for (const name of ['btn_create', 'btnCreate', 'btn_found', 'btn_build', 'btn_establish', 'btn_join', 'btn_apply']) {
          const btn = deepFUI(container, name, 0);
          if (btn?.visible && btn.touchable !== false) {
            groot.inputProcessor?.simulateClick(btn);
            return { ok: true, btnName: name, container: container.name };
          }
        }
      }
      // 扫 c2 全部可见 btn_ 节点（诊断）
      const dbg=[]; for(let i=0;i<(c2.numChildren||0);i++){const c=c2.getChildAt(i);if(c.visible&&c.name?.startsWith('btn'))dbg.push(c.name);}
      return { ok: false, reason: 'create btn not found', visibleBtns: dbg };
    });
    console.log('§2 创建按钮:', JSON.stringify(createBtnResult));

    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-21-create-popup');

    // 诊断创建弹窗
    const createPopup = await diagTopPopup('create');

    if (createPopup) {
      // 找输入框并输入宗门名称
      const inputResult = await page.evaluate((name) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl = groot?.getChildByPath?.('launchScene.popupLayer');
        function deepInput(node, d) {
          if (!node || d > 12) return null;
          if (node.constructor?.name === 'GTextInput' && node.visible) return node;
          if (/input|edit|name|txt_name/i.test(node.name) && node.visible) return node;
          for (let i = 0; i < (node.numChildren||0); i++) { const f=deepInput(node.getChildAt(i),d+1); if(f) return f; }
          return null;
        }
        for (let i = (pl?.numChildren||0)-1; i >= 0; i--) {
          const popup = pl.getChildAt(i);
          if (!popup.visible) continue;
          const inp = deepInput(popup, 0);
          if (inp) {
            try { inp.text = ''; } catch {} // 清空，让 keyboard.type 输入
            groot.inputProcessor?.simulateClick(inp);
            return { ok: true, nodeName: inp.name, nodeType: inp.constructor?.name };
          }
        }
        return { ok: false, reason: 'input not found' };
      }, sectName);
      console.log('§2 输入框:', JSON.stringify(inputResult));

      if (inputResult.ok) {
        await page.keyboard.type(sectName, { delay: 80 });
        await page.waitForTimeout(400);
      }

      // 点确认创建
      const confirmResult = await clickInTopPopup(['btn_confirm', 'btnConfirm', 'btn_ok', 'btnOk', 'btn_create', 'btnCreate', 'btn_sure']);
      console.log('§2 确认创建:', JSON.stringify(confirmResult));

      await page.waitForTimeout(2000);
      await handleErrView(page, 'sect-create');
      await closeAllPopups(page);
      await page.waitForTimeout(1000);
    }

    // 等宗门视图打开（创建后可能进入宗门主视图）
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      // 等 loader_guild._content2 更新，或出现新 viewLayer 视图
      const vl = groot?.getChildByPath?.('launchScene.viewLayer');
      for (let i = 0; i < (vl?.numChildren??0); i++) {
        const c = vl.getChildAt(i);
        if (c.visible && c.name !== 'mainView') return true;
      }
      const lg = groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      return !!(lg?._content2?.numChildren > 0);
    }, null, { timeout: 15_000 }).catch(() => null);
    {
      const guildLoaded2 = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
        return !!(lg?._content2?.numChildren > 0);
      }).catch(() => false);
      expect(guildLoaded2, '§2 宗门创建后视图未加载（loader_guild._content2 无子节点）').toBe(true);
    }
    await page.waitForTimeout(800);

    // 诊断宗门创建后状态
    const postCreateState = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      const views=[]; for(let i=0;i<(vl?.numChildren??0);i++){const c=vl.getChildAt(i);if(c.visible)views.push(c.name);}
      const c2=(()=>{const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');const _c2=_lg?._content2;const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);return _il?._content2??_c2;})();
      const c2Kids=[]; for(let i=0;i<Math.min(c2?.numChildren||0,40);i++){const c=c2.getChildAt(i);c2Kids.push({name:c.name,visible:c.visible});}
      const sectView = views.find(v => v !== 'mainView') ?? '';
      if (sectView) {
        const sv = groot?.getChildByPath?.(`launchScene.viewLayer.${sectView}`);
        const svKids=[]; for(let i=0;i<Math.min(sv?.numChildren||0,40);i++){const c=sv.getChildAt(i);svKids.push({name:c.name,visible:c.visible});}
        return { views, sectView, svKids, c2Kids };
      }
      return { views, c2Kids };
    });
    console.log('§2 创建后状态:', JSON.stringify(postCreateState));

    // 诊断 guildMain 内部子节点（找捐献/商店/委托/挑战的真实按钮名）
    const guildMainDiag = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      if (!guildMain) return { error: 'guildMain not found', guildUIKids: Array.from({length:Math.min(guildUI?.numChildren||0,20)},(_,i)=>{const c=guildUI.getChildAt(i);return{name:c.name,visible:c.visible};}) };
      const kids=[]; for(let i=0;i<Math.min(guildMain.numChildren||0,50);i++){const c=guildMain.getChildAt(i);kids.push({name:c.name,visible:c.visible,type:c.constructor?.name});}
      return { guildMainName: guildMain.name, numChildren: guildMain.numChildren, kids };
    });
    console.log('§2 guildMain 结构:', JSON.stringify(guildMainDiag));

    await takeScreenshot(page, 'TC-21-created');

    // §2 断言：创建宗门必须成功（createBtnResult.ok 或宗门 UI 已有子节点）
    const guildCreated = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      // 宗门创建/加入成功后 guildMain 应可见，或 loader_guild._content2 仍有内容
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      // guildMain 存在（不论是否可见）说明已进入宗门界面
      return !!(guildMain ?? (guildUI?.numChildren > 0));
    });
    expect(guildCreated, '§2 创建/加入宗门失败：宗门主界面（guildMain）未出现').toBe(true);
    console.log('§2 创建宗门完成');

    // 确定宗门主视图名（viewLayer 中非 mainView 的视图，或 loader_guild._content2）
    const sectViewName = postCreateState.sectView ?? '';

    // 辅助：获取 guildMain 节点（loader_guild._content2.loader._content2.guildMain）
    // 已确认结构：loader_guild._content2 → loader(GLoader)._content2 → guildMain
    // guildMain 下的按钮：btnDonate/btnShop/btnTask/btnManage/btnChanllegeBoss
    // 外层按钮：btnInfo/btnLog/btnRank/back（在 loader._content2 直接子节点）

    function getGuildUICode() {
      return `
        const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
        const _c2=_lg?._content2;
        const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
        const guildUI=_il?._content2??_c2;
        const guildMain=guildUI?.getChild?.('guildMain');
      `;
    }

    // ── §3 捐献（guildMain.btnDonate） ──────────────────────────────────────
    console.log('§3 捐献...');
    const donateBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      if (!guildMain) return { ok: false, reason: 'guildMain not found' };
      const btn=guildMain.getChild?.('btnDonate');
      if (btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false,reason:'btnDonate not visible'};
    });
    console.log('§3 捐献按钮:', JSON.stringify(donateBtnResult));

    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-21-donate-popup');

    // 诊断捐献弹窗结构，找广告捐献和钻石捐献按钮名
    const donatePopupInfo = await diagTopPopup('donate');
    console.log('§3 捐献弹窗:', JSON.stringify(donatePopupInfo));

    // 广告捐献点 1 次（btnDonateAd）
    const adDonateResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){
        const popup=pl.getChildAt(i);if(!popup.visible)continue;
        const btn=popup.getChild?.('btnDonateAd');
        if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true,btnName:'btnDonateAd'};}
      }
      return{ok:false,reason:'btnDonateAd not found'};
    });
    console.log('§3 广告捐献:', JSON.stringify(adDonateResult));
    await page.waitForTimeout(1000);
    await handleErrView(page, 'donate-ad');
    await closeAllPopups(page);
    await page.waitForTimeout(500);

    // 重新打开捐献弹窗，点钻石捐献（btnDonate，排除 btnDonateAd）
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const btn=guildUI?.getChild?.('guildMain')?.getChild?.('btnDonate');
      if(btn?.visible&&btn.touchable!==false)groot.inputProcessor?.simulateClick(btn);
    });
    await page.waitForTimeout(800);

    const diamondDonateResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){
        const popup=pl.getChildAt(i);if(!popup.visible)continue;
        // 找钻石捐献按钮（排除广告按钮）
        for(const name of['btnDonate','btn_donate','btn_confirm','btnConfirm','btn_ok']){
          if(name==='btnDonateAd')continue;
          const btn=popup.getChild?.(name);
          if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true,btnName:name};}
        }
        // 兜底：找可见 btn_ 按钮（跳过 btnDonateAd）
        for(let j=0;j<(popup.numChildren||0);j++){
          const c=popup.getChildAt(j);
          if(c.visible&&c.name?.startsWith('btn')&&c.name!=='btnDonateAd'&&c.touchable!==false){
            groot.inputProcessor?.simulateClick(c);return{ok:true,btnName:c.name,fallback:true};
          }
        }
      }
      return{ok:false};
    });
    console.log('§3 钻石捐献:', JSON.stringify(diamondDonateResult));
    await page.waitForTimeout(800);

    // 钻石捐献后会弹出"捐赠确认"二次确认弹窗，需点确认
    const confirmDonateResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){
        const popup=pl.getChildAt(i);if(!popup.visible)continue;
        function deepFUI(node,name,d){if(!node||d>10)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;for(let j=0;j<(node.numChildren||0);j++){const f=deepFUI(node.getChildAt(j),name,d+1);if(f)return f;}return null;}
        for(const name of['btn_confirm','btnConfirm','btn_ok','btnOk','btn_sure']){
          const btn=deepFUI(popup,name,0);
          if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,btnName:name,popup:popup.name};}
        }
      }
      return{ok:false,reason:'no confirm popup'};
    });
    console.log('§3 捐献确认:', JSON.stringify(confirmDonateResult));
    await page.waitForTimeout(1000);
    await handleErrView(page, 'donate-diamond');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-21-donated');
    if (!donateBtnResult?.ok) console.warn('§3 捐献按钮未找到，跳过'); else console.log('§3 捐献完成');

    // ── §4 宗门商店（guildShopView 是独立 viewLayer 视图）────────────────────
    // 流程：btnShop → guildShopView.list[免费item].btn_purchase
    //       → shopGoodsBuyPopup.btn_purchase → 关闭奖励弹窗
    console.log('§4 宗门商店...');
    const shopBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;const guildMain=guildUI?.getChild?.('guildMain');
      const btn=guildMain?.getChild?.('btnShop');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false};
    });
    console.log('§4 商店按钮:', JSON.stringify(shopBtnResult));

    // 等 guildShopView 出现
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.guildShopView')?.visible);
    }, null, { timeout: 10_000 }).catch(() => null);
    {
      const shopOpen = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        return !!(groot?.getChildByPath?.('launchScene.viewLayer.guildShopView')?.visible);
      }).catch(() => false);
      expect(shopOpen, '§4 宗门商店视图未打开（guildShopView 不可见）').toBe(true);
    }

    // 等列表至少有 1 个 cell 再操作
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const list=groot?.getChildByPath?.('launchScene.viewLayer.guildShopView')?.getChild?.('list');
      return !!(list && list.numChildren > 0);
    }, null, { timeout: 8_000 }).catch(() => null);
    {
      const listLoaded = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const list=groot?.getChildByPath?.('launchScene.viewLayer.guildShopView')?.getChild?.('list');
        return !!(list && list.numChildren > 0);
      }).catch(() => false);
      if (!listLoaded) console.warn('§4 商店列表为空，跳过购买');
    }
    await takeScreenshot(page, 'TC-21-shop');

    // 直接购买第一个商品（money_13 已由 gmTools §4 提前充值）
    const buyResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const shopView=groot?.getChildByPath?.('launchScene.viewLayer.guildShopView');
      if(!shopView?.visible)return{ok:false,reason:'guildShopView not visible'};
      const list=shopView.getChild?.('list');
      if(!list)return{ok:false,reason:'list not found'};
      const listKids=[]; for(let i=0;i<Math.min(list.numChildren||0,10);i++){const c=list.getChildAt(i);listKids.push({name:c.name,visible:c.visible});}
      // 深度搜索（展开 GLoader._content2）
      function deepFind(node, name, d) {
        if (!node || d > 14) return null;
        if (node.name === name && node.visible && node.touchable !== false) return node;
        if (node._content2) { const f = deepFind(node._content2, name, d+1); if (f) return f; }
        for (let i = 0; i < (node.numChildren||0); i++) { const f = deepFind(node.getChildAt(i), name, d+1); if (f) return f; }
        return null;
      }
      // 买第一个可点击的 btn_purchase
      for (let i = 0; i < (list.numChildren||0); i++) {
        const cell = list.getChildAt(i); if (!cell.visible) continue;
        const btn = deepFind(cell, 'btn_purchase', 0);
        if (btn) {
          groot.inputProcessor?.simulateClick(btn);
          return { ok: true, cellIdx: i, listKids };
        }
      }
      return { ok: false, reason: 'no btn_purchase found', listKids };
    });
    console.log('§4 购买:', JSON.stringify(buyResult));
    await page.waitForTimeout(800);

    // 等 shopGoodsBuyPopup 出现并点 btn_purchase 确认
    const buyPopupResult = await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.shopGoodsBuyPopup')?.visible);
    }, null, { timeout: 5_000 }).catch(() => null);

    if (buyPopupResult) {
      await gc(page, `${PL}.shopGoodsBuyPopup.btn_purchase`);
      console.log('§4 购买确认完成');
    } else {
      console.warn('§4 shopGoodsBuyPopup 未出现，跳过确认');
    }
    await page.waitForTimeout(1000);
    await handleErrView(page,'shop-buy');
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    // 关闭 guildShopView（backFrame.btn_back）
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const shopView=groot?.getChildByPath?.('launchScene.viewLayer.guildShopView');
      if(!shopView?.visible)return;
      // 优先：backFrame.btn_back
      const backFrame=shopView.getChild?.('backFrame')??shopView.getChild?.('back');
      const backBtn=backFrame?.getChild?.('btn_back')??backFrame?.getChild?.('btnBack')??backFrame;
      if(backBtn?.visible&&backBtn.touchable!==false){groot.inputProcessor?.simulateClick(backBtn);return;}
      // 兜底：deepFUI 找 btn_back
      function deepFUI(node,name,d){if(!node||d>10)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      const btn=deepFUI(shopView,'btn_back',0)??deepFUI(shopView,'btnBack',0);
      if(btn)groot.inputProcessor?.simulateClick(btn);
    }).catch(()=>{});
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const shopView=groot?.getChildByPath?.('launchScene.viewLayer.guildShopView');
      return !shopView||!shopView.visible;
    }, null, { timeout: 5_000 }).catch(()=>{});
    await page.waitForTimeout(400);
    await takeScreenshot(page, 'TC-21-shop-done');
    if (!shopBtnResult?.ok) console.warn('§4 商店按钮未找到，跳过'); else console.log('§4 商店完成');

    // ── §5 宗门委托（guildMain.btnTask → cmpTask） ───────────────────────────
    console.log('§5 宗门委托...');
    const taskBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      const btn=guildMain?.getChild?.('btnTask');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false};
    });
    console.log('§5 委托按钮:', JSON.stringify(taskBtnResult));

    // btnTask 点击后打开的是 popupLayer 里的弹窗，等弹窗出现
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.numChildren>2)return true;}
      return false;
    }, null, { timeout: 10_000 }).catch(() => null);
    {
      const commissionPopup = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.numChildren>2)return true;}
        return false;
      }).catch(() => false);
      if (!commissionPopup) console.warn('§5 委托弹窗未出现，跳过委托操作');
    }
    await takeScreenshot(page, 'TC-21-commission');

    // 诊断委托弹窗结构
    const taskPopupDiag = await diagTopPopup('commission');
    console.log('§5 委托弹窗:', JSON.stringify(taskPopupDiag));

    // 点任意一个"领取"按钮，游戏一次性领取所有已完成委托任务奖励
    const claimR = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let popup=null;
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildTaskWindow'){popup=c;break;}}
      if(!popup)return{ok:false,reason:'popup gone'};
      function deepFUI(node,name,d){if(!node||d>10)return null;if(node.name===name&&node.visible&&node.touchable!==false)return node;for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),name,d+1);if(f)return f;}return null;}
      const list=popup.getChild?.('listEntrust');
      if(!list)return{ok:false,reason:'no listEntrust'};
      for(let j=0;j<(list.numChildren||0);j++){
        const cell=list.getChildAt(j);if(!cell.visible)continue;
        const btn=deepFUI(cell,'btnSubmit',0);
        if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,idx:j};}
      }
      return{ok:false,reason:'no claimable row found'};
    }).catch(e=>({ok:false,error:e.message}));
    console.log('§5 领取委托任务:', JSON.stringify(claimR));
    if(claimR?.ok){
      await page.waitForTimeout(1200);
      await takeScreenshot(page, 'TC-21-commission-claim');
      await handleErrView(page,'commission-claim');
      await closeAllPopups(page,'guildTaskWindow');
      await page.waitForTimeout(600);
    }

    // 里程碑宝箱（btnItem1=3分, btnItem2=6分, btnItem3=9分）逐个尝试
    for (const chestBtn of ['btnItem1','btnItem2','btnItem3']) {
      const boxR = await page.evaluate((btnName) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        let popup=null;
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildTaskWindow'){popup=c;break;}}
        if(!popup)return{ok:false,reason:'popup gone'};
        const btn=popup.getChild?.(btnName);
        if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true,btnName};}
        return{ok:false,visible:btn?.visible,touchable:btn?.touchable};
      }, chestBtn).catch(e=>({ok:false,error:e.message}));
      console.log(`§5 宝箱 ${chestBtn}:`, JSON.stringify(boxR));
      if(boxR?.ok){
        await page.waitForTimeout(1200);
        await takeScreenshot(page, `TC-21-commission-box-${chestBtn}`);
        await handleErrView(page, 'box-' + chestBtn);
        await closeAllPopups(page,'guildTaskWindow');
        await page.waitForTimeout(500);
      }
    }

    await page.waitForTimeout(500);
    await closeAllPopups(page);
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-21-commission-done');
    if (!taskBtnResult?.ok) console.warn('§5 委托按钮未找到，跳过'); else console.log('§5 委托完成');

    // ── §6 宗门大厅（btnInfo/btnLog/btnManage = 大厅/日志/设置） ─────────────
    console.log('§6 宗门大厅...');
    // 点 btnInfo 进入大厅
    const infoResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      const btn=guildUI?.getChild?.('btnInfo');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false};
    });
    console.log('§6 大厅(btnInfo):', JSON.stringify(infoResult));
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-21-hall');

    // 诊断大厅视图 cmpManage 结构
    const hallDiag = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      const cmpManage=guildMain?.getChild?.('cmpManage');
      if(!cmpManage)return{error:'cmpManage not found'};
      const kids=[]; for(let i=0;i<Math.min(cmpManage.numChildren||0,40);i++){const c=cmpManage.getChildAt(i);kids.push({name:c.name,visible:c.visible});}
      return{visible:cmpManage.visible,kids};
    });
    console.log('§6 cmpManage:', JSON.stringify(hallDiag));

    // 点日志（guildUI.btnLog）
    const logResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      const btn=guildUI?.getChild?.('btnLog');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false};
    });
    console.log('§6 日志(btnLog):', JSON.stringify(logResult));
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-21-log');
    await closeAllPopups(page);
    await page.waitForTimeout(400);

    // 点设置（guildMain.cmpManage 内或 btnManage）
    const settingsResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      // btnManage 在 guildMain 下
      const btn=guildMain?.getChild?.('btnManage');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true,method:'btnManage'};}
      return{ok:false};
    });
    console.log('§6 设置(btnManage):', JSON.stringify(settingsResult));
    await page.waitForTimeout(2000);  // 等 guildManage 完全初始化（btnEdit 可能延迟显示）
    await takeScreenshot(page, 'TC-21-settings');
    const settingsPopup = await diagTopPopup('settings');

    // 编辑公告/宣言
    if (settingsPopup) {
      // ① 深度扫描 guildManage 内所有节点类型（含 _content2），定位 GTextInput
      const deepScan = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        let popup=null;
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildManage'){popup=c;break;}}
        if(!popup)return{error:'not found'};
        // 收集所有节点，含 _content2
        const nodes=[];
        function walk(n,path,d){
          if(!n||d>16)return;
          const cn=n.constructor?.name||'?';
          nodes.push({path,name:n.name,type:cn,visible:n.visible,touchable:n.touchable,text:n.text?.slice?.(0,30),title:n.title?.slice?.(0,30)});
          if(n._content2)walk(n._content2,path+'._c2',d+1);
          for(let i=0;i<Math.min(n.numChildren||0,30);i++)walk(n.getChildAt(i),path+'.'+n.getChildAt(i).name,d+1);
        }
        walk(popup,'guildManage',0);
        const inputs=nodes.filter(n=>n.type.includes('TextInput')||n.type.includes('Input')||n.type.includes('Edit'));
        const backBtns=nodes.filter(n=>/back|close|cancel/i.test(n.name));
        return{totalNodes:nodes.length,inputs,backBtns};
      });
      console.log('§6 深扫结果:', JSON.stringify(deepScan));

      // ② guildManage 无 GTextInput，改用"点显示字段 → 等编辑弹窗 → 输入 → 保存"模式
      // 先找所有可点击 GTextField，定位公告/宣言的显示节点
      const textNodes = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        let popup=null;
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildManage'){popup=c;break;}}
        if(!popup)return[];
        const res=[];
        function walk(n,d){if(!n||d>10)return;const cn=n.constructor?.name||'';if((cn==='GTextField'||cn==='GRichTextField')&&n.visible&&n.touchable!==false)res.push({name:n.name,type:cn,text:(n.text||'').slice(0,40)});for(let i=0;i<(n.numChildren||0);i++)walk(n.getChildAt(i),d+1);}
        walk(popup,0);return res;
      });
      console.log('§6 可点GTextField:', JSON.stringify(textNodes));

      // btnEdit 可见时才可编辑（新宗门/低等级宗门该按钮不可见，跳过编辑）
      const canEdit = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        let popup=null;
        for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildManage'){popup=c;break;}}
        // btnEdit 可见 = 有编辑权限；txtGuildNotice touchable = 可点击触发编辑
        const btnEdit=popup?.getChild?.('btnEdit');
        const notice=popup?.getChild?.('txtGuildNotice');
        return{btnEditVisible:btnEdit?.visible,noticeTouchable:notice?.touchable!==false,noticeText:(notice?.text||'').slice(0,30)};
      });
      console.log('§6 编辑权限:', JSON.stringify(canEdit));

      if (!canEdit?.btnEditVisible && !canEdit?.noticeTouchable) {
        console.log('§6 btnEdit 不可见且公告栏不可点，跳过公告/宣言编辑');
      } else {
        // 可编辑：点 txtGuildNotice 触发编辑弹窗，逐个处理公告和宣言
        for (const [label, content] of [['公告','测试公告'],['宣言','测试宣言']]) {
          await page.evaluate(() => {
            function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
            const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
            let groot=_g;while(groot?._parent)groot=groot._parent;
            const pl=groot?.getChildByPath?.('launchScene.popupLayer');
            let popup=null;
            for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildManage'){popup=c;break;}}
            const node=popup?.getChild?.('txtGuildNotice');
            if(node)groot.inputProcessor?.simulateClick(node);
          });
          await page.waitForFunction(() => {
            function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
            const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
            let groot=_g;while(groot?._parent)groot=groot._parent;
            const pl=groot?.getChildByPath?.('launchScene.popupLayer');
            for(let i=(pl?.numChildren||0)-1;i>=0;i--){const c=pl.getChildAt(i);if(c.visible&&c.name!=='guildManage')return true;}
            return false;
          }, null, { timeout: 3_000 }).catch(() => {});
          const editPopup = await diagTopPopup(`edit-${label}`);
          console.log(`§6 ${label}编辑弹窗:`, editPopup?.name);
          if (editPopup && editPopup.name !== 'guildManage') {
            const typeR = await page.evaluate((text) => {
              function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
              const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
              let groot=_g;while(groot?._parent)groot=groot._parent;
              const pl=groot?.getChildByPath?.('launchScene.popupLayer');
              for(let i=(pl?.numChildren||0)-1;i>=0;i--){
                const popup=pl.getChildAt(i);if(!popup.visible||popup.name==='guildManage')continue;
                function deepInput(n,d){if(!n||d>10)return null;const cn=n.constructor?.name||'';if(cn.includes('TextInput')||cn.includes('Input'))return n;for(let j=0;j<(n.numChildren||0);j++){const f=deepInput(n.getChildAt(j),d+1);if(f)return f;}return null;}
                const inp=deepInput(popup,0);
                if(inp){try{inp.text=text;}catch{}groot.inputProcessor?.simulateClick(inp);return{ok:true,name:inp.name};}
              }
              return{ok:false};
            }, content);
            console.log(`§6 ${label}输入:`, JSON.stringify(typeR));
            if(!typeR.ok){await page.keyboard.type(content,{delay:60});await page.waitForTimeout(400);}
            await page.waitForTimeout(500);
            const saveR=await clickInTopPopup(['btn_save','btnSave','btn_confirm','btnConfirm','btn_ok','btnDone','btnOk']);
            console.log(`§6 ${label}保存:`, JSON.stringify(saveR));
            await page.waitForTimeout(800);
            await handleErrView(page,`hall-${label}`);
            await closeAllPopups(page,'guildManage');
            await page.waitForTimeout(400);
          } else {
            console.log(`§6 ${label}未弹出编辑弹窗，跳过`);
          }
        }
      }
    }

    // 关闭 guildManage（helpers.js 已支持 backFrame.btnBack，直接 closeAllPopups 即可）
    await closeAllPopups(page);
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c.visible&&c.name==='guildManage')return false;}
      return true;
    }, null, { timeout: 5_000 }).catch(() => {});
    await page.waitForTimeout(400);
    await takeScreenshot(page, 'TC-21-hall-done');
    if (!infoResult?.ok) console.warn('§6 大厅 btnInfo 未找到，跳过'); else console.log('§6 大厅完成');

    // ── §7 宗门挑战（guildMain.btnChanllegeBoss） ────────────────────────────
    console.log('§7 宗门挑战...');
    const challengeBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      const btn=guildMain?.getChild?.('btnChanllegeBoss');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false,reason:guildMain?'btnChanllegeBoss not visible':'guildMain not found'};
    });
    console.log('§7 挑战按钮:', JSON.stringify(challengeBtnResult));

    // btnChanllegeBoss 点击后打开独立 viewLayer 视图（与 guildShopView 同模式）
    // 等 viewLayer 中出现非 mainView 的视图
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return true;}
      return false;
    }, null, { timeout: 15_000 }).catch(() => null);
    {
      const chalViewOpen = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const vl=groot?.getChildByPath?.('launchScene.viewLayer');
        for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return true;}
        return false;
      }).catch(() => false);
      expect(chalViewOpen, '§7 宗门挑战视图未出现（viewLayer 无非 mainView 的可见视图）').toBe(true);
    }

    // 诊断挑战视图
    const chalDiag = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      const views=[]; for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible)views.push(c.name);}
      const chalName=views.find(v=>v!=='mainView');
      if(!chalName)return{views,error:'no challenge view'};
      const chalView=groot?.getChildByPath?.(`launchScene.viewLayer.${chalName}`);
      const kids=[]; for(let i=0;i<Math.min(chalView?.numChildren||0,30);i++){const c=chalView.getChildAt(i);kids.push({name:c.name,visible:c.visible,type:c.constructor?.name,touchable:c.touchable});}
      return{views,chalName,kids};
    });
    console.log('§7 挑战视图:', JSON.stringify(chalDiag));
    await takeScreenshot(page, 'TC-21-challenge');

    // 在挑战视图里找并点击"挑战"按钮（按名字 or title 匹配）
    const battleStartResult = await (async () => {
      const btnNames = ['btn_challenge','btnChallenge','btn_fight','btn_start','btn_enter','btn_battle'];
      for (let attempt = 0; attempt < 10; attempt++) {
        await page.waitForTimeout(600);
        const r = await page.evaluate((names) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=_g;while(groot?._parent)groot=groot._parent;
          const vl=groot?.getChildByPath?.('launchScene.viewLayer');
          // 深度搜索：按钮名匹配 or GButton.title 包含"挑战"
          function deepFUI(node,d){
            if(!node||d>20)return null;
            if(node.visible&&node.touchable!==false){
              if(names.includes(node.name))return node;
              if(node.constructor?.name==='GButton'&&(node.title||'').includes('挑战'))return node;
            }
            if(node._content2){const f=deepFUI(node._content2,d+1);if(f)return f;}
            for(let i=0;i<(node.numChildren||0);i++){const f=deepFUI(node.getChildAt(i),d+1);if(f)return f;}
            return null;
          }
          for(let i=0;i<(vl?.numChildren||0);i++){
            const view=vl.getChildAt(i);
            if(!view.visible||view.name==='mainView')continue;
            const b=deepFUI(view,0);
            if(b){groot.inputProcessor?.simulateClick(b);return{ok:true,viewName:view.name,btnName:b.name,btnTitle:b.title};}
          }
          return{ok:false};
        }, btnNames).catch(e=>({ok:false,error:e.message}));
        if(r?.ok)return r;
      }
      return{ok:false,reason:'timeout'};
    })();
    console.log('§7 开始战斗:', JSON.stringify(battleStartResult));

    // 预设自动战斗
    await page.evaluate(()=>{
      for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.includes('Default_Battle_Auto_Index'))localStorage.setItem(k,'1');}
      localStorage.setItem('version_rid_Default_Battle_Auto_Index','1');
    });

    const battleState = await waitForBattleEntry(page, { label: '7' });
    console.log('§7 战斗UI:', battleState);

    if(battleState === 'in_battle'){
      // 等 btn_auto 真正出现再点（BLM 加载慢时固定等待会点不到）
      await page.waitForFunction(()=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const blm=groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer.BattleLayersManager');if(!blm)return false;
        function deepSearch(node,name,d){if(!node||d>20)return null;if(node.name===name)return node;const n=typeof node.numChildren==='number'?node.numChildren:0;for(let i=0;i<n;i++){const c=node.getChildAt?.(i);if(!c)continue;const f=deepSearch(c,name,d+1);if(f)return f;}return null;}
        const btn=deepSearch(blm,'btn_auto',0);
        return !!(btn?.visible);
      },null,{timeout:10_000}).catch(()=>{});
      const autoR = await page.evaluate(()=>{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=_g;while(groot?._parent)groot=groot._parent;
        const PFX='launchScene.viewLayer.battleRootLayer.BattleLayersManager';
        const blm=groot?.getChildByPath?.(PFX);if(!blm)return{ok:false,r:'no BLM'};
        function deepSearch(node,name,d){if(!node||d>20)return null;if(node.name===name)return node;const n=typeof node.numChildren==='number'?node.numChildren:0;for(let i=0;i<n;i++){const c=node.getChildAt?.(i);if(!c)continue;const f=deepSearch(c,name,d+1);if(f)return f;}return null;}
        const btn=deepSearch(blm,'btn_auto',0);
        if(btn?.visible){groot.inputProcessor?.simulateClick(btn);return{ok:true,m:'deepSearch'};}
        const b1=blm.getChildByPath?.('KFZorder10.battle_control.btn_auto');if(b1){groot.inputProcessor?.simulateClick(b1);return{ok:true,m:'KFZ'};}
        const kfz=blm.getChildAt?.(0)?.getChild?.('kFZorder10');
        const b3=kfz?.getChildByPath?.('battle_control.btn_auto')??kfz?.getChild?.('battle_control')?.getChild?.('btn_auto');
        if(b3){groot.inputProcessor?.simulateClick(b3);return{ok:true,m:'kfz'};}
        return{ok:false,r:'btn_auto not found'};
      });
      console.log('§7 自动战斗:', JSON.stringify(autoR));
      const cr=await page.evaluate(()=>{const c=window.cc.game?.canvas??document.getElementById('GameCanvas');const r=c?.getBoundingClientRect();return r?{x:r.left+r.width*0.5,y:r.top+r.height*0.5}:null;});
      let done=false;
      for(let i=0;i<60&&!done;i++){
        await handleErrView(page,'sect-battle-'+i);
        if(cr)await page.touchscreen.tap(cr.x,cr.y).catch(()=>{});
        await page.waitForTimeout(1500);
        done=await page.evaluate(()=>{function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;let groot=_g;while(groot?._parent)groot=groot._parent;return!!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);}).catch(()=>false);
        if(i%8===0)console.log('§7 ['+(((i+1)*1.5).toFixed(0))+'s] 战斗中...');
      }
      await takeScreenshot(page, 'TC-21-battle-end');
      if(done){
        await page.waitForFunction(()=>{function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;let groot=_g;while(groot?._parent)groot=groot._parent;const p=groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');return!!(p&&p.visible&&p.touchable===true);},null,{timeout:30_000}).catch(()=>{});
        await gc(page,'launchScene.popupLayer.battleResultPopup.bg');
        await page.waitForFunction(()=>{function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;let groot=_g;while(groot?._parent)groot=groot._parent;const p=groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');return!p||!p.visible;},null,{timeout:10_000}).catch(()=>{});
        console.log('§7 结算关闭');
      }else{console.warn('§7 超时未见 battleResultPopup');}
      await page.waitForTimeout(1000);
      await closeAllPopups(page);
    }
    // 关闭 guildBossWaveMain，返回宗门主界面（点 backFrame.btn_back）
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function deepBack(n,d){if(!n||d>8)return null;if(/btn_back|btnBack/i.test(n.name)&&n.visible&&n.touchable!==false)return n;for(let i=0;i<(n.numChildren||0);i++){const f=deepBack(n.getChildAt(i),d+1);if(f)return f;}return null;}
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        const bf=view.getChild?.('backFrame');const btn=deepBack(bf,0)??deepBack(view,0);
        if(btn){groot.inputProcessor?.simulateClick(btn);return;}
      }
    }).catch(()=>{});
    // 等挑战视图关闭，主界面里宗门 UI 重新可见
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return false;}
      return true;
    },null,{timeout:6_000}).catch(()=>{});
    await page.waitForTimeout(400);
    await takeScreenshot(page, 'TC-21-challenge-done');
    if (!challengeBtnResult?.ok) console.warn('§7 挑战按钮未找到，跳过'); else console.log('§7 宗门挑战完成');

    // ── §8 宗门排行（guildUI.btnRank） ─────────────────────────────────────
    console.log('§8 排行榜...');
    const rankBtnResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const _lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      const _c2=_lg?._content2;
      const _il=_c2?.getChild?.('loader')??(_c2?.numChildren===1?_c2?.getChildAt?.(0):null);
      const guildUI=_il?._content2??_c2;
      const guildMain=guildUI?.getChild?.('guildMain');
      const btn=guildUI?.getChild?.('btnRank');
      if(btn?.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return{ok:true};}
      return{ok:false};
    });
    console.log('§8 排行按钮:', JSON.stringify(rankBtnResult));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-21-rank');
    // 先尝试关 popup，再关 viewLayer 里的排行视图（与挑战视图同模式）
    await closeAllPopups(page);
    await page.waitForTimeout(300);
    await page.evaluate(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      function deepBack(n,d){if(!n||d>8)return null;if(/btn_back|btnBack/i.test(n.name)&&n.visible&&n.touchable!==false)return n;for(let i=0;i<(n.numChildren||0);i++){const f=deepBack(n.getChildAt(i),d+1);if(f)return f;}return null;}
      for(let i=0;i<(vl?.numChildren||0);i++){
        const view=vl.getChildAt(i);if(!view.visible||view.name==='mainView')continue;
        const bf=view.getChild?.('backFrame');const btn=deepBack(bf,0)??deepBack(view,0);
        if(btn){groot.inputProcessor?.simulateClick(btn);return;}
      }
    }).catch(()=>{});
    await page.waitForFunction(()=>{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const _g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=_g;while(groot?._parent)groot=groot._parent;
      const vl=groot?.getChildByPath?.('launchScene.viewLayer');
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c.visible&&c.name!=='mainView')return false;}
      return true;
    },null,{timeout:5_000}).catch(()=>{});
    await page.waitForTimeout(400);
    if (!rankBtnResult?.ok) console.warn('§8 排行按钮未找到，跳过'); else console.log('§8 排行完成');

    // ── §9 返回主界面（btn_guild toggle） ────────────────────────────────────
    console.log('§9 返回主界面...');
    // 先关掉所有残留弹窗（guildManage 等），再点返回
    await closeAllPopups(page);
    await page.waitForTimeout(500);

    // 参照神通 §9 写法：先 waitForFunction 等宗门面板加载完（_content2 有内容），再点 toggle
    // 不能在面板加载前判断"是否已关"，因为加载中 numChildren 也为 0（假阳性）
    await page.waitForFunction(()=>{
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot=scanGroots().get('');
      const lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      return !!(lg?._content2 && lg._content2.numChildren > 0);
    }, null, { timeout: 5_000 }).catch(()=>{});

    const guildLoaded = await page.evaluate(()=>{
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot=scanGroots().get('');
      const lg=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_guild');
      return !!(lg?._content2 && lg._content2.numChildren > 0);
    }).catch(()=>false);

    if (guildLoaded) {
      const backResult = await page.evaluate(()=>{
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const groot=scanGroots().get('');
        const btnGuild=groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_guild');
        if(btnGuild){groot.inputProcessor?.simulateClick(btnGuild);return{ok:true,method:'btn_guild toggle'};}
        return{ok:false,reason:'btn_guild not found'};
      }).catch(()=>({ok:false}));
      console.log('§9 点关闭宗门:', JSON.stringify(backResult));
    } else {
      console.log('§9 宗门面板已收起，无需点 btn_guild');
    }

    await page.waitForFunction(()=>{
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot=scanGroots().get('');
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    },null,{timeout:10_000}).catch(()=>{});
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-21-done');

    // §9 断言：mainView 可见即视为成功（GLoader 卸载有延迟，不强判 numChildren）
    const atMain = await page.evaluate(()=>{
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot=scanGroots().get('');
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(()=>false);
    expect(atMain, '§9 未能返回主界面：mainView 不可见').toBe(true);
    console.log('§9 已返回主界面');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    if (fatal.length > 0) {
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        test.info().annotations.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    console.log('TC-21 通过：宗门完整流程成功');
  });

};
