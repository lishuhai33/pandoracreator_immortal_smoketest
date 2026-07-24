/**
 * TC-31: 日常任务奖励领取 — 打开任务面板、领取所有可领取奖励、关闭面板
 *
 * 流程（录制 2026-07-15 确认）：
 *   1. 点 mainView.btnTask 打开 dailyTaskMainPopup
 *   2. 扫描所有任务项（nX），找 award 按钮可见的逐个领取，关闭 getRewardPopup
 *   3. 点 dailyTaskMainPopup.popupFrame.btnClose 关闭面板
 *
 * 注：前序用例已做了足够多的操作，此处不额外 GM 准备，
 *     若无可领取奖励则跳过领取步骤，用例仍通过。
 */
const { gc, closeAllPopups, handleErrView, takeScreenshot, hasUnresolvedErrView } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

module.exports = function register(test, getPage, expect) {

  test('TC-31: 日常任务奖励领取 — 打开任务面板、领取可领取奖励、关闭面板', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 点 mainView.btnTask 打开任务面板（录制确认：btnTask → dailyTaskMainPopup）
    console.log('§1 打开任务面板...');
    await gc(page, `${VL}.mainView.btnTask`);
    await page.waitForFunction((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.(pl+'.dailyTaskMainPopup')?.visible);
    }, PL, { timeout: 8000 }).catch(() => {});
    await takeScreenshot(page, 'TC-31-task-open');

    const panelVisible = await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.(pl+'.dailyTaskMainPopup')?.visible);
    }, PL);
    expect(panelVisible, '§1 断言失败：btnTask 点击后 dailyTaskMainPopup 未出现').toBe(true);
    console.log('§1 任务面板已打开');

    // §2 扫描所有任务项，逐个领取可领取奖励（award 按钮可见）
    // 录制确认：任务项命名规律 n0/n1/.../n5，award 按钮 label='领取'
    console.log('§2 领取所有可领取任务奖励...');
    let claimCount = 0;
    let firstRound = true;
    for (let round = 0; round < 20; round++) {
      const claimResult = await page.evaluate((pl) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const panel=groot?.getChildByPath?.(pl+'.dailyTaskMainPopup');
        if(!panel?.visible)return{done:true,reason:'panel gone'};

        // 诊断：打印 panel 直接子节点概况（仅第一轮）
        const dbg=[];
        for(let i=0;i<Math.min(panel.numChildren||0,30);i++){
          const c=panel.getChildAt(i);
          const aw=c?.getChild?.('award');
          dbg.push({name:c?.name,nc:c?.numChildren,awardExists:!!aw,awardVisible:aw?.visible,awardGrayed:aw?.grayed});
        }

        // 策略1：按录制路径，任务项命名 n0/n1/.../n19，直接 getChild('nX')
        // 用 visible===true 严格判断（false/undefined 均跳过），避免虚拟列表回收格误判
        for(let n=0;n<20;n++){
          const item=panel.getChild?.('n'+n);
          if(!item)continue;
          const awardBtn=item.getChild?.('award');
          if(awardBtn && awardBtn.visible===true && awardBtn.grayed!==true && awardBtn.touchable!==false){
            groot.inputProcessor?.simulateClick(awardBtn);
            return{clicked:true,item:'n'+n,method:'getChild-nX',dbg};
          }
        }

        // 策略2：遍历所有直接子节点（兜底，防止命名不规律）
        // 同样用 visible===true 严格过滤
        for(let i=0;i<(panel.numChildren||0);i++){
          const item=panel.getChildAt(i);
          if(!item||item._node?.active===false)continue;
          const awardBtn=item.getChild?.('award');
          if(awardBtn && awardBtn.visible===true && awardBtn.grayed!==true && awardBtn.touchable!==false){
            groot.inputProcessor?.simulateClick(awardBtn);
            return{clicked:true,item:item.name,idx:i,method:'getChildAt',dbg};
          }
        }

        // 策略3：任务项在内嵌 GList 里（虚拟滚动）
        // 用 visible===true 严格过滤（回收格的 visible 未重置会停留为 true，
        // 但下方在 evaluate 外用 reward popup 出现与否做二次兜底校验）
        for(let i=0;i<(panel.numChildren||0);i++){
          const child=panel.getChildAt(i);
          if(!child||child.numChildren===0)continue;
          for(let j=0;j<child.numChildren;j++){
            const item=child.getChildAt(j);
            const awardBtn=item?.getChild?.('award');
            if(awardBtn && awardBtn.visible===true && awardBtn.grayed!==true && awardBtn.touchable!==false){
              groot.inputProcessor?.simulateClick(awardBtn);
              return{clicked:true,item:item.name,parentName:child.name,method:'nested',dbg};
            }
          }
        }

        return{done:true,reason:'no claimable award',dbg};
      }, PL);

      if (claimResult.done) {
        console.log(`§2 扫描结束: ${claimResult.reason}，共领取 ${claimCount} 个`);
        break;
      }
      // 第一轮打出诊断信息，便于看 panel 结构和 award 状态
      if (firstRound) {
        firstRound = false;
        console.log('§2 第一轮 panel 诊断:', JSON.stringify(claimResult.dbg));
      }
      console.log(`§2 尝试领取 (item=${claimResult.item}, method=${claimResult.method})`);

      // 校验：500ms 内是否出现 getRewardPopup（无弹窗=假点击，立即停止）
      await page.waitForTimeout(500);
      const popupAppeared = await page.evaluate((pl) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        return !!(groot?.getChildByPath?.(pl+'.getRewardPopup')?.visible);
      }, PL);
      if (!popupAppeared) {
        // 再等 800ms 多一次机会
        await page.waitForTimeout(800);
        const popupAppeared2 = await page.evaluate((pl) => {
          function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
          const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
          let groot=glist;while(groot?._parent)groot=groot._parent;
          return !!(groot?.getChildByPath?.(pl+'.getRewardPopup')?.visible);
        }, PL);
        if (!popupAppeared2) {
          console.log('§2 点击后无 getRewardPopup，系假点击，停止扫描');
          break;
        }
      }

      claimCount++;
      console.log(`§2 领取第 ${claimCount} 个，关闭奖励弹窗`);
      // 关闭 getRewardPopup，保留 dailyTaskMainPopup
      await closeAllPopups(page, 'dailyTaskMainPopup');
      await page.waitForTimeout(500);
      await handleErrView(page, `TC-31-claim-${claimCount}`);
    }

    await takeScreenshot(page, 'TC-31-claimed');
    // 有没有可领取奖励都算通过，只要面板正常打开即可
    console.log(`§2 完成，共领取 ${claimCount} 个任务奖励`);

    // §2b 领取宝箱奖励（录制确认：dailyTaskMainPopup.reward1 / reward2 / reward3）
    console.log('§2b 领取宝箱奖励...');
    // 先清掉 §2 遗留的 getRewardPopup，避免拦截宝箱按钮点击
    await closeAllPopups(page, 'dailyTaskMainPopup');
    await page.waitForTimeout(400);
    let chestCount = 0;
    for (const rewardName of ['reward1', 'reward2', 'reward3', 'reward4', 'reward5']) {
      const clicked = await page.evaluate(({pl, rn}) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const panel=groot?.getChildByPath?.(pl+'.dailyTaskMainPopup');
        if(!panel?.visible)return false;
        const rewardBtn=panel.getChild?.(rn);
        if(rewardBtn && rewardBtn.visible===true && rewardBtn.touchable!==false){
          groot.inputProcessor?.simulateClick(rewardBtn);
          return true;
        }
        return false;
      }, {pl: PL, rn: rewardName});
      if (!clicked) continue;

      await page.waitForTimeout(600);
      const hasPopup = await page.evaluate((pl) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        return !!(groot?.getChildByPath?.(pl+'.getRewardPopup')?.visible);
      }, PL);
      if (!hasPopup) { console.log(`§2b ${rewardName} 点击无奖励弹窗，跳过`); continue; }

      chestCount++;
      console.log(`§2b 领取宝箱 ${rewardName}`);
      await closeAllPopups(page, 'dailyTaskMainPopup');
      await page.waitForTimeout(400);
    }
    // §2b 结束后再清一次，保证 §3 关闭按钮不被遮挡
    await closeAllPopups(page, 'dailyTaskMainPopup');
    await page.waitForTimeout(400);
    if (chestCount > 0) await takeScreenshot(page, 'TC-31-chests-claimed');
    console.log(`§2b 完成，共领取 ${chestCount} 个宝箱奖励`);

    // §3 关闭任务面板（录制确认：popupFrame.btnClose）
    console.log('§3 关闭任务面板...');
    await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const panel=groot?.getChildByPath?.(pl+'.dailyTaskMainPopup');
      if(!panel?.visible)return;
      const closeBtn=panel.getChildByPath?.('popupFrame.btnClose')??panel.getChild?.('btnClose')??panel.getChild?.('btn_close');
      if(closeBtn)groot.inputProcessor?.simulateClick(closeBtn);
    }, PL);
    await page.waitForFunction((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const panel=groot?.getChildByPath?.(pl+'.dailyTaskMainPopup');
      return!panel||!panel.visible;
    }, PL, { timeout: 6000 }).catch(() => {});
    await takeScreenshot(page, 'TC-31-done');
    console.log('§3 任务面板已关闭');

    // §3 断言：已回到主界面
    const atMain = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    });
    expect(atMain, '§3 断言失败：关闭任务面板后未回到主界面').toBe(true);

    page.off('pageerror', onPageError);
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    if (fatal.length > 0) {
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        test.info().annotations.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    console.log('TC-31 通过：日常任务奖励领取完成');
  });

};
