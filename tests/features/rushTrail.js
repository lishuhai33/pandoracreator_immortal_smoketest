/**
 * TC-33: 游历（前置需先跑 TC-09 GM 工具准备钻石等资源）
 *   §1  主界面点游历按钮 → 进入 rushMain
 *   §2  用已有体力转盘 2 次（btn_rush，wheel 只是展示组件不接收点击），每次转盘后检测/处理随机事件（成就、天赋），再关闭其余弹窗
 *   §3  点广告按钮（adRush.btn_ad）领 1 次广告奖励，再用 2 次（btn_rush，同样检测/处理随机事件）
 *   §4  点开天赋弹窗（btnTalent），查看天赋详情（二级弹窗 rushTalentUpgrade），确认两级弹窗都关闭
 *   §5  点开成就弹窗（btnAchm），查看成就详情，领成就奖励，确认弹窗关闭
 *   §6  点进度奖励入口（stepReward.btnReward），查看进度奖励（rushStepReward），关弹窗
 *   §7  点开地图弹窗（btnMapInfo），查看地图详情（rushMapEvent），关弹窗
 *   §8  返回主界面
 *
 * 关键发现（来自 reports/recorded_2026-07-27T07-52-19.json 录制 + 现网 rushMain 节点树 dump）：
 *   rushMain 直接子节点除 adRush / btn_rush / globalPower / loaderBg / txt_realm / wheel 外，
 *   还有 btnTalent / btnAchm / btnMapInfo / stepReward 四个确定性入口按钮，分别打开
 *   rushTalent / rushAchievement / rushMapEvent / rushStepReward 弹窗，无需依赖转盘随机触发。
 *   但 rushAchievement、rushTalent 仍可能被转盘随机触发（地图事件），所以 §2/§3 转盘循环里
 *   仍需在每次转盘后立刻检测/处理，不能等到§4/§5 才统一处理（否则 closePopups() 会把随机弹出的
 *   实例当普通弹窗提前关掉）。§4/§5 的确定性入口复用同一套 handleTalentPopup/handleAchievementPopup。
 *   adRush 是容器，真正可点的按钮是子节点 btn_ad（GButton），点容器本身录制里不生效。
 *
 * 弹窗关闭原则：popupLayer 里叠了多个弹窗时，只有最顶层（最后一个可见子节点）能实际接收点击，
 *   下层弹窗即使点了关闭按钮也可能无效。closePopups() 每次只找并关最顶层那一个，确认它变为
 *   不可见后再处理下一层，直到 popupLayer 清空。每个模块（天赋/成就等）自己的一级+二级弹窗，
 *   要在其处理函数里显式等到两层都不可见，才能进入下一个模块的入口按钮。
 */
const { takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-33: 游历 — 转盘2次→广告按钮点1次→天赋→成就→进度奖励→地图→返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // ── 局部工具 ──────────────────────────────────────────────────────────────

    async function gcRush(path) {
      return page.evaluate((path) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        if(!groot)return{ok:false,reason:'no groot'};
        const node=groot.getChildByPath?.(path);
        if(!node)return{ok:false,reason:'not found: '+path};
        groot.inputProcessor?.simulateClick(node);
        return{ok:true};
      }, path);
    }

    // 转盘点击后，"获奖表演动画+角色寻路结算"是否已真正结束，游戏内有明确的可判断信号：
    // 框架 MediatorMap.registerMediator()（framework/core/legs/mvcs/MediatorMap.ts）会把
    // mediator 实例直接挂到对应 fgui 视图节点的 .mediator 上；RushMainView.canOperate()
    // （游历模块 RushMainView.ts）就是 onRushClicked 内部判断"这次点击是否会被响应"的真实条件：
    // 角色未在寻路 && 本轮游历已结算完 && 转盘演示动画已播完（_demoRouletteFlag===false）。
    // 能读到 mediator 就精确轮询这个状态，比猜测固定延时准确；读不到（异常情况）则返回 null，
    // 由调用方回退固定延时兜底。
    //
    // 陷阱（v26 复现：两次转盘只播了一次动画）：点击 btn_rush 后 canOperate() 不会立刻变
    // false——要等服务端响应回来、demoRush() 被调用先 setDemoRouletteFlag(true) 才会变 false，
    // 中间有一段网络往返空档。若第一次轮询正好卡在这个空档里，读到的 true 其实是"动画还没
    // 开始"，不是"动画已经播完"，会被误判直接放行，导致第二次点击把第一次动画顶掉。
    // 修复：必须先观察到 canOperate()===false（真正进入动画中）才认为"已开始"，
    // 之后再等它变回 true 才能返回 true；没等到"已开始"就一直是 true，说明还在开始前的
    // 空档里，不能直接放行，继续轮询直到看见 false 或超时。
    async function waitRushOperable(maxWaitMs) {
      const start = Date.now();
      let sawMediator = false;
      let sawBusy = false;
      while (Date.now() - start < maxWaitMs) {
        const r = await page.evaluate((VL) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const node=groot?.getChildByPath?.(VL+'.rushMain');
          const mediator=node?.mediator;
          if(!mediator||typeof mediator.canOperate!=='function')return{hasMediator:false};
          return{hasMediator:true,canOperate:!!mediator.canOperate()};
        }, VL);
        if (!r.hasMediator) { return null; }
        sawMediator = true;
        if (!r.canOperate) sawBusy = true;
        if (r.canOperate && sawBusy) return true;
        // 还没观察到"已进入动画中"之前，用更短的间隔轮询，减少错过这段空档的概率
        await page.waitForTimeout(sawBusy ? 300 : 100);
      }
      return sawMediator ? false : null;
    }

    // petGet / mountGet / itemDetailPopup 是"点击空白处关闭"类弹窗（stage-level 监听器），
    // simulateClick 无效，必须用 touchscreen.tap 真实 touch 事件点底部安全区关闭
    const TAP_BLANK_TO_CLOSE = ['petGet', 'mountGet', 'itemDetailPopup'];

    // rushEventChance（游历随机事件"选择机缘"）是两阶段弹窗：
    // ①选择阶段——两个选项按钮（选项1/选项2），必须先点其中一个才能进入下一阶段，
    //   空白处点击对这一阶段完全无效（曾导致 §2/§3 转盘后卡死，兜底重试20次仍关不掉）；
    // ②奖励展示阶段——选完后展示获得的奖励，这时才是"点击空白处关闭"。
    // 用通用按钮扫描处理①（任选一个选项即可，冒烟测试不关心具体选择结果），
    // 扫描不到按钮时说明已经是②，走空白tap关闭。
    //
    // 选项按钮出现即可见/可点，但弹窗内部的 rushMapTag 等状态是异步就绪的——
    // 出现后立刻点击过一次，服务端报 PARAM_ERROR（resCode:100002，rushMapTag 为空），
    // 触发 errview 卡死整条 TC。先探测按钮存在，等待结算，再重新取节点点击。
    async function handleEventChancePopup() {
      // 只处理选择阶段（type controller selectedIndex=1）：找 btnOption_1/btnOption_2 随机点一个。
      // type=0（奖励展示阶段）返回 ok:false，交给 handleEventChanceRewardStage 处理。
      // 之前扫全部按钮随机点，会在选择阶段点到 popupFrame.btnClose，导致弹窗未完成事件就关闭，
      // 服务端返回 PARAM_ERROR，触发 errview（v16 复现了9次）。
      const probe = await page.evaluate((PL) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pop=groot?.getChildByPath?.(PL+'.rushEventChance');
        if(!pop?.visible)return{ok:false,reason:'not visible'};
        const typeCtl=pop.getController?.('type');
        if(typeCtl?.selectedIndex!==1)return{ok:false,reason:'not choice phase'};
        // 选择阶段：只找 btnOption_1/btnOption_2，不碰 btnClose
        const opts=[];
        for(const name of['btnOption_1','btnOption_2']){
          const btn=pop.getChild?.(name);
          if(btn?.visible)opts.push(btn);
        }
        return{ok:opts.length>0,count:opts.length};
      }, PL);
      if (!probe.ok) return probe;

      // 选项按钮出现即可见/可点，但弹窗内部的 rushMapTag 等状态是异步就绪的——
      // 出现后立刻点击过一次，服务端报 PARAM_ERROR（resCode:100002，rushMapTag 为空），
      // 触发 errview 卡死整条 TC。先探测按钮存在，等待结算，再重新取节点点击。
      await page.waitForTimeout(1000);

      return page.evaluate((PL) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pop=groot?.getChildByPath?.(PL+'.rushEventChance');
        if(!pop?.visible)return{ok:false,reason:'closed during settle wait'};
        if(pop.getController?.('type')?.selectedIndex!==1)return{ok:false,reason:'no longer choice phase after settle'};
        const opts=[];
        for(const name of['btnOption_1','btnOption_2']){
          const btn=pop.getChild?.(name);
          if(btn?.visible)opts.push(btn);
        }
        if(!opts.length)return{ok:false,reason:'no option buttons after settle'};
        const pick=opts[Math.floor(Math.random()*opts.length)];
        groot.inputProcessor?.simulateClick(pick);
        return{ok:true,count:opts.length};
      }, PL);
    }

    // rushEventChance 的奖励展示阶段（type controller selectedIndex=0）：
    // 真实关闭动作是先点完奖励列表里每一个 loaderIcon（各点一次），再点空白处才关闭
    // （录制 recorded_2026-07-27T07-52-19.json seq62~65 确认：2个不同 loaderIcon 各点1次
    // → 2次空白tap才关闭）。选择阶段（type=1）已由 handleEventChancePopup 处理，此函数只处理 type=0。
    //
    // 之前的写法固定用"找第一个 loaderIcon"重复点击：奖励只有1个时凑巧管用，但奖励>=2个时
    // 第一个图标点过一次后已"处理完毕"，再点同一个图标会命中"查看详情"而不是处理下一个奖励，
    // 弹出二级 itemDetailPopup；随后又循环点回同一个图标，陷入"关详情→再点同一图标→又弹详情"
    // 的死循环，永远碰不到该点的第二个图标或空白关闭区。改为一次性枚举所有 loaderIcon 节点，
    // 每个只点一次，避免重复点已处理过的图标。
    async function collectRewardIcons() {
      return page.evaluate((PL) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pop=groot?.getChildByPath?.(PL+'.rushEventChance');
        if(!pop?.visible)return{ok:false,reason:'not visible'};
        function collectByName(node,name,out,d){
          if(!node||d>12)return;
          if(node.name===name){out.push(node);return;} // 命中即止，不再往图标内部钻
          const n=node.numChildren??0;
          for(let i=0;i<n;i++)collectByName(node.getChildAt?.(i),name,out,d+1);
        }
        const found=[];
        collectByName(pop,'loaderIcon',found,0);
        return{ok:found.length>0,count:found.length};
      }, PL);
    }

    async function clickRewardIconAt(idx) {
      return page.evaluate(({ PL, idx }) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pop=groot?.getChildByPath?.(PL+'.rushEventChance');
        if(!pop?.visible)return{ok:false,reason:'popup closed early'};
        function collectByName(node,name,out,d){
          if(!node||d>12)return;
          if(node.name===name){out.push(node);return;}
          const n=node.numChildren??0;
          for(let i=0;i<n;i++)collectByName(node.getChildAt?.(i),name,out,d+1);
        }
        const found=[];
        collectByName(pop,'loaderIcon',found,0);
        const icon=found[idx];
        if(!icon)return{ok:false,reason:'icon index missing: '+idx};
        groot.inputProcessor?.simulateClick(icon);
        return{ok:true};
      }, { PL, idx });
    }

    async function handleEventChanceRewardStage() {
      const icons = await collectRewardIcons();
      if (!icons.ok) return icons;

      for (let i = 0; i < icons.count; i++) {
        if (!(await isPopupVisible('rushEventChance'))) break; // 已提前关闭，不必再点剩余图标
        const clickR = await clickRewardIconAt(i);
        if (!clickR.ok) break;
        await page.waitForTimeout(900);
        // 命中"查看详情"条目会弹出二级 itemDetailPopup，先关掉才能继续处理下一个图标
        if (await isPopupVisible('itemDetailPopup')) {
          await tapBottomSafeZone();
          await page.waitForTimeout(400);
        }
      }

      // 所有奖励图标都点过一遍后，真正的关闭动作是点弹窗空白处（录制确认）
      for (let i = 0; i < 4 && (await isPopupVisible('rushEventChance')); i++) {
        if (await isPopupVisible('itemDetailPopup')) {
          await tapBottomSafeZone();
          await page.waitForTimeout(400);
          continue;
        }
        await tapBottomSafeZone();
        await page.waitForTimeout(600);
      }

      // 领完奖励后加1秒间隔，确认真的没有残留弹窗（rushEventChance 本身或
      // 误触发的 itemDetailPopup）才能进入下一步，避免关闭动画/结算还没
      // 完成就被误判为"已关闭"
      await page.waitForTimeout(1000);
      const leftover = await getTopVisiblePopupName();
      if (leftover) return { ok: false, reason: 'leftover after reward collect: ' + leftover };
      return { ok: true };
    }

    async function tapBottomSafeZone() {
      const rect = await page.evaluate(() => {
        const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const r = c?.getBoundingClientRect();
        return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.9 } : null;
      });
      if (rect) await page.touchscreen.tap(rect.x, rect.y).catch(() => {});
    }

    // 返回 popupLayer 当前最上层（最后一个可见子节点）的弹窗名，没有则返回 null
    async function getTopVisiblePopupName() {
      return page.evaluate((PL) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.(PL);
        if(!pl)return null;
        for(let i=(pl.numChildren||0)-1;i>=0;i--){
          const c=pl.getChildAt(i);
          if(c&&c.visible)return c.name;
        }
        return null;
      }, PL);
    }

    // 只关闭当前最上层弹窗一个，关闭后等它真正消失再返回。多个弹窗叠加时，
    // 下层弹窗此刻还接收不到点击，必须先把上层这一个关掉，才能轮到下一层。
    async function closeTopPopup() {
      const name = await getTopVisiblePopupName();
      if (!name) return false;

      if (name === 'rushEventChance') {
        // 选择阶段点了选项按钮后会转入奖励展示阶段（弹窗本身仍可见，只是内容变了），
        // 不能套用"等 pop.visible 变 false"的通用等待，否则每次都要空等 4s 超时；
        // 点完选项就直接返回，让下一轮 closePopups 循环再来判断是否已到可 tap-close 的阶段
        const choiceR = await handleEventChancePopup();
        if (choiceR.ok) {
          await page.waitForTimeout(700);
          return true;
        }
        // 无选项按钮 = 已在③奖励展示阶段（或事件直接跳过选择阶段），
        // 优先点奖励图标本身（录制确认的真实关闭动作），找不到再退回空白tap兜底。
        // 注意：这两种操作预期都会真正关闭弹窗，不能像选择阶段那样提前 return true——
        // 必须走到下面统一的"等 pop 变不可见"确认，否则点了没关掉也会被误判为成功，
        // 导致 closePopups 循环耗尽次数却从未真正清掉弹窗（曾复现：§4 重试5轮全部失败）。
        const rewardR = await handleEventChanceRewardStage();
        if (!rewardR.ok) await tapBottomSafeZone();
      } else if (TAP_BLANK_TO_CLOSE.includes(name)) {
        await tapBottomSafeZone();
      } else if (name === 'getRewardPopup') {
        // 领奖动画：先点 listRelic 跳过动画，跳完后再点一次才是真正关闭
        await page.evaluate((PL) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const pop=groot?.getChildByPath?.(PL+'.getRewardPopup');
          const list=pop?.getChild?.('listRelic');
          if(list)groot.inputProcessor?.simulateClick(list);
        }, PL);
      } else if (name === 'storyChapterUnlock') {
        await page.evaluate((PL) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const pop=groot?.getChildByPath?.(PL+'.storyChapterUnlock');
          const btn=pop?.getChild?.('btn_cancel');
          if(btn)groot.inputProcessor?.simulateClick(btn);
        }, PL);
      } else if (name === 'rushEventTalentChoose') {
        // 天赋赐福弹窗：state=0 需先随机选一个天赋再点确认按钮，state=1/2 直接点关闭
        await page.evaluate((PL) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const pop=groot?.getChildByPath?.(PL+'.rushEventTalentChoose');
          if(!pop?.visible)return;
          const state=pop.getController?.('state')?.selectedIndex??-1;
          if(state===0){
            // 选择模式：随机点 opitionList 中一个选项，再点 btnCommon 确认
            const list=pop.getChild?.('opitionList');
            const n=list?.numChildren??0;
            if(n>0){
              const item=list.getChildAt(Math.floor(Math.random()*n));
              if(item)groot.inputProcessor?.simulateClick(item);
            }
            const confirm=pop.getChild?.('btnCommon');
            if(confirm)groot.inputProcessor?.simulateClick(confirm);
          } else {
            // state=1/2：直接关闭
            const closeBtn=pop.getChildByPath?.('popupFrame.btnClose')??pop.getChild?.('btnClose');
            if(closeBtn)groot.inputProcessor?.simulateClick(closeBtn);
          }
        }, PL);
      } else {
        await page.evaluate(({ PL, name }) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const pop=groot?.getChildByPath?.(PL+'.'+name);
          if(!pop?.visible)return;
          const closeBtn=pop.getChildByPath?.('popupFrame.btnClose')
            ?? pop.getChildByPath?.('commonBg.btnClose')
            ?? pop.getChildByPath?.('bg.btnClose')
            ?? pop.getChildByPath?.('backFrame.btnBack')
            ?? pop.getChildByPath?.('backFrame.btnClose')
            ?? pop.getChild?.('btnClose')
            ?? pop.getChild?.('btn_close')
            ?? pop.getChild?.('btn_back')
            ?? pop.getChild?.('btnBack')
            ?? pop.getChild?.('btn_ok')
            ?? pop.getChild?.('btnOk');
          groot.inputProcessor?.simulateClick(closeBtn ?? pop);
        }, { PL, name });
      }

      await page.waitForFunction(({ PL, name }) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pop=groot?.getChildByPath?.(PL+'.'+name);
        return !pop||!pop.visible;
      }, { PL, name }, { timeout: 4_000 }).catch(() => {});
      await page.waitForTimeout(300);
      return true;
    }

    // 从最上层开始依次关闭 popupLayer 里所有可见弹窗，直到清空
    async function closePopups() {
      for (let i = 0; i < 10; i++) {
        const closed = await closeTopPopup();
        if (!closed) break;
      }
      await page.waitForTimeout(300);
    }

    // 关闭指定名字的弹窗（点常见关闭按钮），并等它真正消失才返回。
    // 用于模块自己的一级/二级弹窗需要按精确顺序逐层关闭、且必须确认关闭结果的场景。
    async function closePopupByName(name) {
      const visible = await isPopupVisible(name);
      if (!visible) return true;
      if (TAP_BLANK_TO_CLOSE.includes(name)) {
        await tapBottomSafeZone();
      } else {
        await page.evaluate(({ PL, name }) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const pop=groot?.getChildByPath?.(PL+'.'+name);
          if(!pop?.visible)return;
          const closeBtn=pop.getChildByPath?.('popupFrame.btnClose')
            ?? pop.getChildByPath?.('commonBg.btnClose')
            ?? pop.getChildByPath?.('bg.btnClose')
            ?? pop.getChild?.('btnClose')
            ?? pop.getChild?.('btn_close');
          groot.inputProcessor?.simulateClick(closeBtn ?? pop);
        }, { PL, name });
      }
      await page.waitForFunction(({ PL, name }) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const pop=groot?.getChildByPath?.(PL+'.'+name);
        return !pop||!pop.visible;
      }, { PL, name }, { timeout: 4_000 }).catch(() => {});
      await page.waitForTimeout(300);
      return !(await isPopupVisible(name));
    }

    async function rushMainVisible() {
      return page.evaluate((VL) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        return groot?.getChildByPath?.(VL+'.rushMain')?.visible===true;
      }, VL);
    }

    async function isPopupVisible(name) {
      return page.evaluate(({ PL, name }) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        return groot?.getChildByPath?.(PL+'.'+name)?.visible===true;
      }, { PL, name });
    }

    // 处理成就事件弹窗：遍历 iconList，点开详情，能领的领掉，最后关闭
    async function handleAchievementPopup() {
      for (let i = 0; i < 10; i++) {
        const itemR = await page.evaluate(({ PL, idx }) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const iconList=groot?.getChildByPath?.(PL+'.rushAchievement.iconList');
          if(!iconList)return{ok:false,reason:'no iconList'};
          const count=iconList.numItems??iconList.numChildren??0;
          if(idx>=count)return{ok:false,reason:'idx out of range: '+idx+'/'+count};
          const item=iconList.getChildAt?.(idx);
          if(!item||!item.visible)return{ok:false,reason:'no item at '+idx};
          groot.inputProcessor?.simulateClick(item);
          return{ok:true};
        }, { PL, idx: i });
        if (!itemR.ok) break;
        await page.waitForTimeout(600);
        const detailR = await page.evaluate((PL) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=g;while(groot?._parent)groot=groot._parent;
          const detail=groot?.getChildByPath?.(PL+'.rushAchievementDetail');
          if(!detail?.visible)return{ok:false};
          const btn=detail.getChildByPath?.('btnCommon');
          if(!btn||!btn.visible||btn.grayed===true)return{ok:false,reason:'btn not available'};
          groot.inputProcessor?.simulateClick(btn);
          return{ok:true};
        }, PL);
        if (detailR.ok) {
          await page.waitForTimeout(800);
          // 二级弹窗（详情）关掉后才能继续下一个 icon，否则点击落到详情上而不是列表
          const detailClosed = await closePopupByName('rushAchievementDetail');
          if (!detailClosed) {
            await page.evaluate((PL) => {
              function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
              const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
              let groot=g;while(groot?._parent)groot=groot._parent;
              const detail=groot?.getChildByPath?.(PL+'.rushAchievementDetail');
              if(detail?.visible)groot.inputProcessor?.simulateClick(detail);
            }, PL);
            await page.waitForTimeout(400);
          }
        } else {
          await closePopupByName('rushAchievementDetail');
        }
      }
      // 一级成就弹窗（此时二级详情已确认关闭，才轮到关它）
      await closePopupByName('rushAchievement');
    }

    // 处理天赋事件弹窗：随机挑一个天赋看详情（不固定每次都点同一个），再关闭
    //
    // 天赋格子（RushTalentCell）点击后是否弹出详情取决于其"state"controller：
    // 0=lock（未解锁）、1=unlock（可升级）、2=upgrade。只有 1/2 才会 dispatch rushTalentUpgrade，
    // 0（含空槽位，tag 为空同样落在 selectedIndex=0）点击是纯无效点击、无任何反馈。
    // 之前按"visible && touchable!==false"随机选，会选到锁着的格子导致点了却没弹详情——
    // 必须按 state controller 过滤到真正可点开详情的格子，且点击后要硬断言详情弹窗确实打开。
    async function handleTalentPopup() {
      const pickR = await page.evaluate((PL) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=g;while(groot?._parent)groot=groot._parent;
        const talent=groot?.getChildByPath?.(PL+'.rushTalent.talent');
        if(!talent)return{ok:false,reason:'no talent node'};
        // 天赋分两组（talentGroup1/2），只收集 state controller selectedIndex 为 1(unlock)/2(upgrade) 的格子
        const items=[];
        for(const gName of ['talentGroup1','talentGroup2']){
          const group=talent.getChildByPath?.(gName);
          const n=group?.numChildren||0;
          for(let i=0;i<n;i++){
            const child=group.getChildAt?.(i);
            if(!child?.visible||child.touchable===false)continue;
            const state=child.getController?.('state')?.selectedIndex;
            if(state===1||state===2)items.push(child);
          }
        }
        if(!items.length)return{ok:false,reason:'no clickable(unlock/upgrade) talent cell'};
        const idx=Math.floor(Math.random()*items.length);
        groot.inputProcessor?.simulateClick(items[idx]);
        return{ok:true,picked:idx,total:items.length};
      }, PL);
      if (pickR.ok) {
        await page.waitForTimeout(800);
        const detailOpen = await isPopupVisible('rushTalentUpgrade');
        expect(detailOpen, '§4 点击天赋格子后详情弹窗未打开: ' + JSON.stringify(pickR)).toBe(true);
        // 二级弹窗（天赋详情）先确认关闭，再关一级弹窗 rushTalent
        await closePopupByName('rushTalentUpgrade');
      } else {
        // 当前地图所有天赋都还锁着（尚无可查看详情的格子），是合法的进度状态，不是点击失败
        console.warn(`§4 无可查看详情的天赋格子，跳过详情查看: ${pickR.reason}`);
      }
      // 一级天赋弹窗
      await closePopupByName('rushTalent');
    }

    const eventCounts = { achievement: 0, talent: 0 };

    // 每次转盘后调用：先处理随机事件弹窗（成就/天赋），再走通用弹窗清理，
    // 返回收尾后仍残留可见的弹窗名（没有则 null），交给调用方硬断言必须已关闭
    // （energyMainPopup 除外——它由调用方专门处理并结束循环，不算"未关闭"）
    async function handleSpinResult(label) {
      if (await isPopupVisible('rushAchievement')) {
        console.log(`${label} 触发成就事件`);
        eventCounts.achievement++;
        await handleAchievementPopup();
      }
      if (await isPopupVisible('rushTalent')) {
        console.log(`${label} 触发天赋事件`);
        eventCounts.talent++;
        await handleTalentPopup();
      }
      await closePopups();
      let remaining = await getTopVisiblePopupName();
      if (remaining && remaining !== 'energyMainPopup') {
        console.warn(`${label} 转盘后仍有未识别弹窗 ${remaining}，兜底重试关闭`);
        await closePopups();
        remaining = await getTopVisiblePopupName();
      }
      return remaining;
    }

    // §1 进入游历主视图 ────────────────────────────────────────────────────
    // btn_travel 通常在独立 groot loader_story 的 combination 下（录制确认），
    // 但该 groot 可能异步加载，且备选路径同 mainStoryBattle.js 的 btn_challenge 探测逻辑
    async function clickTravelBtn() {
      return page.evaluate(() => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const gmap=scanGroots();
        const groot=gmap.get('');
        if(!groot)return{ok:false,reason:'no main groot',groots:[...gmap.keys()]};

        // ① 独立 groot loader_story：combination.btn_travel 或直接子节点 btn_travel
        const lsGroot=gmap.get('loader_story');
        if(lsGroot){
          const btn=lsGroot.getChildByPath?.('combination.btn_travel') ?? lsGroot.getChild?.('btn_travel');
          if(btn?.visible){lsGroot.inputProcessor?.simulateClick(btn);return{ok:true,method:'loader_story.btn_travel'};}
        }

        // ② 主 groot 中 loader_story GLoader 节点的 _content2
        const ls=groot.getChildByPath?.('launchScene.viewLayer.mainView.loader_story');
        if(ls?._content2){
          const c2=ls._content2;
          const combo=c2.getChild?.('combination');
          if(combo?.visible){
            const btnC=combo.getChild?.('btn_travel');
            if(btnC?.visible){groot.inputProcessor?.simulateClick(btnC);return{ok:true,method:'_content2.combination.btn_travel'};}
          }
          const btn2=c2.getChild?.('btn_travel');
          if(btn2?.visible){groot.inputProcessor?.simulateClick(btn2);return{ok:true,method:'_content2.btn_travel'};}
        }

        // ③ 兜底：扫所有 groot 找直接子节点 btn_travel
        for(const [gname,gr] of gmap){
          if(gr===groot)continue;
          const btn=gr.getChild?.('btn_travel');
          if(btn?.visible){gr.inputProcessor?.simulateClick(btn);return{ok:true,method:`groot:${gname}.btn_travel`};}
        }

        // ④ 终极兜底：按文字"游历"找按钮
        function findBtnByText(node,txt,d){
          if(!node||d>12)return null;
          const t=node.constructor?.name??'';
          if((t==='GButton'||t==='CommonBtn')&&node.visible){
            let nodeText='';
            function gt(n,dd){if(!n||dd>4)return;const tt=n.constructor?.name??'';if(tt.includes('Text')||tt.includes('Label'))nodeText+=String(n.text??'');for(let i=0;i<(n.numChildren||0);i++)gt(n.getChildAt(i),dd+1);}
            gt(node,0);
            if(nodeText.includes(txt))return node;
          }
          for(let i=0;i<(node.numChildren||0);i++){const f=findBtnByText(node.getChildAt(i),txt,d+1);if(f)return f;}
          return null;
        }
        const mainView=groot.getChildByPath?.('launchScene.viewLayer.mainView');
        if(mainView){
          const btn=findBtnByText(mainView,'游历',0);
          if(btn){groot.inputProcessor?.simulateClick(btn);return{ok:true,method:'mainView text:游历',btnName:btn.name};}
        }
        for(const [gname,gr] of gmap){
          if(gr===groot)continue;
          const btn=findBtnByText(gr,'游历',0);
          if(btn){gr.inputProcessor?.simulateClick(btn);return{ok:true,method:`groot:${gname} text:游历`,btnName:btn.name};}
        }

        return{ok:false,reason:'btn_travel not found',lsGrootFound:!!lsGroot,loaderStoryFound:!!ls,content2Kids:ls?._content2?.numChildren,groots:[...gmap.keys()]};
      });
    }

    // 检查游历入口按钮（btn_travel）是否可见——用于§8确认返回后不只是回到 mainView，
    // 而是真正回到能再次点游历的入口态（与 clickTravelBtn 的①②路径对应，仅做可见性检查不点击）
    async function travelEntranceVisible() {
      return page.evaluate(() => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const gmap=scanGroots();
        const groot=gmap.get('');
        if(!groot)return false;
        const lsGroot=gmap.get('loader_story');
        if(lsGroot){
          const btn=lsGroot.getChildByPath?.('combination.btn_travel') ?? lsGroot.getChild?.('btn_travel');
          if(btn?.visible)return true;
        }
        const ls=groot.getChildByPath?.('launchScene.viewLayer.mainView.loader_story');
        if(ls?._content2){
          const c2=ls._content2;
          const combo=c2.getChild?.('combination');
          const btnC=combo?.getChild?.('btn_travel');
          if(btnC?.visible)return true;
          const btn2=c2.getChild?.('btn_travel');
          if(btn2?.visible)return true;
        }
        return false;
      });
    }

    let enterR = { ok: false };
    for (let i = 0; i < 15 && !enterR.ok; i++) {
      enterR = await clickTravelBtn();
      if (!enterR.ok) await page.waitForTimeout(1000);
    }
    expect(enterR.ok, '§1 点游历按钮失败: ' + JSON.stringify(enterR)).toBe(true);

    await page.waitForFunction((VL) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=g;while(groot?._parent)groot=groot._parent;
      return groot?.getChildByPath?.(VL+'.rushMain')?.visible===true;
    }, VL, { timeout: 15_000 });

    const inRush = await rushMainVisible();
    expect(inRush, '§1 rushMain 视图未打开').toBe(true);

    // rushMain.visible===true 只代表视图节点已挂载，转盘/按钮的入场动画和数据填充
    // 仍可能未完成——需再等 btn_rush 真正可见且可点（touchable!==false）才算界面就绪，
    // 否则会出现"没等进入游历界面就点了转盘"的问题（点击落空或触发异常状态）。
    await page.waitForFunction((VL) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=g;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.(VL+'.rushMain.btn_rush');
      return !!(btn && btn.visible && btn.touchable!==false);
    }, VL, { timeout: 10_000 });
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-33-01-rush-main');

    // §2 用已有体力转盘 2 次 ────────────────────────────────────────────────
    for (let i = 0; i < 2; i++) {
      // wheel 只是转盘展示组件（RushSpinWheelComponent），不接收点击，
      // 真正触发游历的是 btn_rush（录制确认，见 clicks[50~60]/[193~208]）
      const spinR = await gcRush(VL + '.rushMain.btn_rush');
      if (!spinR.ok) {
        console.warn(`§2 第${i+1}次点转盘失败: ${spinR.reason}，跳过`);
        break;
      }
      // 转盘触发的roulette演示动画+角色寻路结算是否播完，直接轮询 RushMainView.canOperate()
      // （见 waitRushOperable 定义处说明），比固定延时更准确；读不到 mediator 才回退固定延时兜底
      const operable = await waitRushOperable(8000);
      if (operable === null) await page.waitForTimeout(4000);
      // canOperate() 变 true 只代表"逻辑上可以点下一次"，肉眼看表演还需要一点缓冲时间，
      // 否则人工自测时两次转盘之间几乎无间隔，看不清动画，额外停留供观察
      await page.waitForTimeout(1500);
      // 先处理随机事件（成就/天赋），再关闭其余弹窗；转盘触发的弹窗必须已关闭才能继续下一步
      const leftoverPopup = await handleSpinResult(`§2 第${i+1}次`);
      expect(!leftoverPopup || leftoverPopup === 'energyMainPopup',
        `§2 第${i+1}次转盘后弹窗未关闭: ${leftoverPopup}`).toBe(true);
      // 若体力不足弹窗出现则退出循环
      const energyPop = await isPopupVisible('energyMainPopup');
      if (energyPop) {
        console.warn(`§2 第${i+1}次体力不足，关闭弹窗后跳出`);
        await closePopups();
        break;
      }
    }
    await takeScreenshot(page, 'TC-33-02-spin2');

    // §3 广告按钮点 1 次，再用 2 次 ──────────────────────────────────────────
    // 点 adRush 容器下的真正按钮 btn_ad（录制确认容器本身点不动），领 1 次即可，
    // 不需要领完所有广告免费次数
    // 硬断言：广告按钮点击是每个 TC 必须真正执行的核心步骤，不能失败后只打 warn 静默跳过，
    // 否则会出现"没点广告就直接转了盘"的问题
    //
    // 只验证"点击动作执行成功+无残留弹窗"检测不出广告奖励是否真正到账——预览环境无真实广告 SDK，
    // 点击可能被吞掉而不触发发奖。录制确认 btn_ad.txt_times 显示"N/3"格式的剩余次数，
    // 点一次成功会从 N/3 变为 (N-1)/3（见 recorded_2026-07-27T07-52-19.json seq 70→71：3/3→2/3），
    // 用这个数字做前后对比，比对弹窗更能反映广告是否真的被消耗。
    const getAdTimesLeft = () => page.evaluate((VL) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=g;while(groot?._parent)groot=groot._parent;
      const txt=groot?.getChildByPath?.(VL+'.rushMain.adRush.btn_ad.txt_times');
      const m=/^(\d+)\/(\d+)$/.exec(txt?.text ?? '');
      return m?parseInt(m[1],10):null;
    }, VL);

    // 广告按钮点击有游戏内静默拦截条件（RushMainView.canOperate()：转盘演示动画/角色寻路
    // 未播完时点击直接 return，无弹窗无报错）。§2 转盘后短暂等待不足以保证已结算完毕，
    // simulateClick 可能落在拦截窗口内变成空点击。这里改为"点击→等待→核对是否真消耗→
    // 未消耗则重试"，而不是单次点击就断言，兜底覆盖该拦截窗口；仍然保留最终硬断言。
    const adTimesBefore = await getAdTimesLeft();
    let adBtnR = { ok: false };
    let adTimesAfter = adTimesBefore;
    const maxAdAttempts = 5;
    for (let i = 0; i < maxAdAttempts; i++) {
      adBtnR = await gcRush(VL + '.rushMain.adRush.btn_ad');
      expect(adBtnR.ok, '§3 广告按钮未找到: ' + JSON.stringify(adBtnR)).toBe(true);
      await page.waitForTimeout(1500);
      // 领取后可能弹出奖励/确认弹窗，必须确认已关闭，否则后面转盘的点击会落到弹窗上而不生效
      await closePopups();
      adTimesAfter = await getAdTimesLeft();
      if (adTimesBefore === null || adTimesAfter === null) break;
      if (adTimesAfter === adTimesBefore - 1) break;
      console.warn(`§3 第${i + 1}次点击广告按钮未消耗次数(${adTimesBefore}→${adTimesAfter})，可能命中游戏内 canOperate() 拦截窗口，等待后重试`);
      await page.waitForTimeout(1500);
    }
    const adPopupLeftover = await getTopVisiblePopupName();
    expect(!adPopupLeftover, '§3 广告奖励弹窗未关闭: ' + adPopupLeftover).toBe(true);
    if (adTimesBefore !== null && adTimesAfter !== null) {
      expect(adTimesAfter, `§3 广告次数未消耗: ${adTimesBefore}→${adTimesAfter}`).toBe(adTimesBefore - 1);
    } else {
      console.warn(`§3 广告次数文本读取失败，跳过消耗验证: before=${adTimesBefore} after=${adTimesAfter}`);
    }

    // 用广告次数游历 2 次
    for (let i = 0; i < 2; i++) {
      const btnR = await gcRush(VL + '.rushMain.btn_rush');
      if (!btnR.ok) { console.warn(`§3 第${i+1}次btn_rush失败`); break; }
      // 与§2同理，用 canOperate() 精确判断动画是否播完（用广告次数转盘时，第2次点击此前
      // 用固定4秒延时仍复现过落空，说明固定延时不可靠，改为直接轮询真实状态）
      const operable = await waitRushOperable(8000);
      if (operable === null) await page.waitForTimeout(5000);
      // 同§2，逻辑可点≠肉眼看清表演，留一点缓冲方便人工观察
      await page.waitForTimeout(1500);
      const leftoverPopup = await handleSpinResult(`§3 第${i+1}次`);
      expect(!leftoverPopup || leftoverPopup === 'energyMainPopup',
        `§3 第${i+1}次转盘后弹窗未关闭: ${leftoverPopup}`).toBe(true);
      const energyPop = await isPopupVisible('energyMainPopup');
      if (energyPop) { await closePopups(); break; }
    }
    await takeScreenshot(page, 'TC-33-03-ad-spin2');
    console.log(`游历随机事件触发次数: 成就=${eventCounts.achievement}, 天赋=${eventCounts.talent}`);

    // 转盘随机事件（如 rushEventChance）可能仍残留未关，§4 起每个入口点击前先清一次
    await closePopups();

    // §4 天赋 — 点开天赋弹窗（btnTalent），查看天赋详情（二级弹窗），确认两级都关掉 ──
    // btnTalent 点击后 rushTalent 偶尔不会立即挂上（间歇性时序问题，曾在多轮独立运行中复现），
    // 用重试代替单次等待。此外，rushEventChance 等奖励弹窗需连续点击多次（~3.6s）才能
    // 完全关闭，closePopups() 后必须留足够长等待（2s）确保真正清空，否则点击会落在半开的
    // rushEventChance 遮罩上而不是 btnTalent 本身
    let talentBtnR = { ok: false };
    let talentOpen = false;
    for (let i = 0; i < 5 && !talentOpen; i++) {
      // 每轮重试前先彻底清除所有弹窗（特别是 rushEventChance 多段式奖励弹窗）
      await closePopups();
      // 留足等待确保 rushEventChance 完全关闭（4次点击*900ms ≈ 3.6s，留2s兜底）
      await page.waitForTimeout(2000);
      talentBtnR = await gcRush(VL + '.rushMain.btnTalent');
      if (!talentBtnR.ok) { await page.waitForTimeout(500); continue; }
      await page.waitForTimeout(700);
      talentOpen = await isPopupVisible('rushTalent');
      if (!talentOpen) await page.waitForTimeout(500);
    }
    expect(talentBtnR.ok, '§4 天赋按钮未找到: ' + JSON.stringify(talentBtnR)).toBe(true);
    expect(talentOpen, '§4 天赋弹窗未打开').toBe(true);
    await handleTalentPopup();
    await takeScreenshot(page, 'TC-33-04-talent');
    // 硬断言：一级/二级弹窗都已关闭，才能进入下一个模块
    const talentClosed = !(await isPopupVisible('rushTalent')) && !(await isPopupVisible('rushTalentUpgrade'));
    expect(talentClosed, '§4 天赋弹窗（一级或二级）未完全关闭').toBe(true);

    await closePopups();

    // §5 成就 — 点开成就弹窗（btnAchm），查看成就详情，领成就奖励，确认两级都关掉 ──
    const achmBtnR = await gcRush(VL + '.rushMain.btnAchm');
    expect(achmBtnR.ok, '§5 成就按钮未找到: ' + JSON.stringify(achmBtnR)).toBe(true);
    await page.waitForTimeout(600);
    const achmOpen = await isPopupVisible('rushAchievement');
    expect(achmOpen, '§5 成就弹窗未打开').toBe(true);
    await handleAchievementPopup();
    await takeScreenshot(page, 'TC-33-05-achievement');
    const achmClosed = !(await isPopupVisible('rushAchievement')) && !(await isPopupVisible('rushAchievementDetail'));
    expect(achmClosed, '§5 成就弹窗（一级或二级）未完全关闭').toBe(true);

    await closePopups();

    // §6 进度奖励 — 点 stepReward.btnReward 查看进度奖励（rushStepReward） ───
    const stepBtnR = await gcRush(VL + '.rushMain.stepReward.btnReward');
    expect(stepBtnR.ok, '§6 进度奖励按钮未找到: ' + JSON.stringify(stepBtnR)).toBe(true);
    await page.waitForTimeout(600);
    const stepOpen = await isPopupVisible('rushStepReward');
    expect(stepOpen, '§6 进度奖励弹窗未打开').toBe(true);
    // rushStepReward 的 FramePopupFreeComponent 命名为 bg（非常见的 popupFrame），
    // 真正关闭按钮在 bg.btnClose 内，closePopups() 通用兜底已支持该路径
    await closePopups();
    const stepClosed = !(await isPopupVisible('rushStepReward'));
    expect(stepClosed, '§6 进度奖励弹窗未关闭').toBe(true);
    await takeScreenshot(page, 'TC-33-06-step-reward');

    // §7 地图 — 点开地图弹窗（btnMapInfo），查看地图详情，关弹窗 ─────────────
    const mapBtnR = await gcRush(VL + '.rushMain.btnMapInfo');
    expect(mapBtnR.ok, '§7 地图按钮未找到: ' + JSON.stringify(mapBtnR)).toBe(true);
    await page.waitForTimeout(600);
    const mapOpen = await isPopupVisible('rushMapEvent');
    expect(mapOpen, '§7 地图弹窗未打开').toBe(true);
    await closePopups();
    await takeScreenshot(page, 'TC-33-07-map');

    // §8 返回主界面 ────────────────────────────────────────────────────────
    await closePopups();
    const backR = await gcRush(VL + '.rushMain.back.btn_back');
    expect(backR.ok, '§8 返回按钮未找到').toBe(true);

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=g;while(groot?._parent)groot=groot._parent;
      return groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible===true;
    }, { timeout: 10_000 });

    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const g=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=g;while(groot?._parent)groot=groot._parent;
      return groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible===true;
    });
    expect(atMain, 'TC-33 结束未回到主界面').toBe(true);

    // 不只是通用 mainView.visible，还要确认真正回到「游历入口」（btn_travel 可再次点击），
    // 而不是卡在 mainView 下某个其他子视图/加载态
    let travelReady = false;
    for (let i = 0; i < 10 && !travelReady; i++) {
      travelReady = await travelEntranceVisible();
      if (!travelReady) await page.waitForTimeout(500);
    }
    expect(travelReady, 'TC-33 结束未回到游历入口（btn_travel 不可见）').toBe(true);
    await takeScreenshot(page, 'TC-33-08-back-main');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m) && !/getStageConfig/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    page.off('pageerror', onPageError);
  });

};
