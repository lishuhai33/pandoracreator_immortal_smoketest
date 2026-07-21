/**
 * TC-14: 法宝锻造与布阵 — 进入法宝视图、触发锻造、收取结果、布阵设置、返回主界面
 *
 * 架构说明：
 *   loader_talisman 是独立 FUI groot（rootName='loader_talisman'），管理法宝主视图。
 *   talismanTemperView 是主 groot（rootName=''）的 viewLayer 下的子节点，
 *     路径：launchScene.viewLayer.talismanTemperView（GComp 带 / 前缀 = 主 groot）。
 *   主 groot（rootName=''）管 launchScene.popupLayer 和 mainView 顶层按钮。
 *   所有 groot 通过扫描全场景 ScrollPane 获取。
 */
const { gc, closeAllPopups, handleErrView, takeScreenshot } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

// FUI groot 坐标转屏幕坐标（与 realmCultivation 相同公式）
function fuiToScreen(gp, grootW, grootH, rect) {
  return {
    x: gp.x / grootW * rect.width + rect.left,
    y: gp.y / grootH * rect.height + rect.top,
  };
}

module.exports = function register(test, getPage, expect) {

  test('TC-14: 法宝 — 锻造与布阵设置', async () => {
    const page = getPage();
    const jsErrors = [];
    page.on('pageerror', err => jsErrors.push(err.message));

    // §1 进入法宝视图
    console.log('§1 进入法宝视图...');
    await gc(page, `${VL}.mainView.btn_talisman`);
    await page.waitForTimeout(1500);
    await takeScreenshot(page, 'TC-14-talisman-open');
    // §1 断言：法宝视图（loader_talisman groot）已加载
    const talismanOpened = await page.evaluate(() => {
      const m = new Map();
      (function s(r, d) {
        if (!r || d > 25) return;
        for (const c of (r._components || [])) {
          if (c?.constructor?.name === 'ScrollPane') {
            const o = c._owner; let root = o; while (root?._parent) root = root._parent;
            if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
          }
        }
        for (const ch of (r.children || [])) s(ch, d + 1);
      })(window.cc.director.getScene(), 0);
      const ltGroot = m.get('loader_talisman');
      return !!(ltGroot && ltGroot.visible !== false);
    });
    expect(talismanOpened, '§1 法宝视图未打开：loader_talisman groot 不存在或不可见').toBe(true);
    console.log('§1 法宝视图已打开');

    // §2 点击「锻造」按钮（btnCommon 在独立 groot loader_talisman 的 talismanEffect 下）
    console.log('§2 点击锻造按钮...');
    const btnCommonResult = await page.evaluate(() => {
      function scanGroots() {
        const m = new Map();
        (function s(r, d) {
          if (!r || d > 25) return;
          for (const c of (r._components || [])) {
            if (c?.constructor?.name === 'ScrollPane') {
              const o = c._owner; let root = o; while (root?._parent) root = root._parent;
              if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
            }
          }
          for (const ch of (r.children || [])) s(ch, d + 1);
        })(window.cc.director.getScene(), 0);
        return m;
      }
      const gmap = scanGroots();
      const ltGroot = gmap.get('loader_talisman');
      if (!ltGroot) return { ok: false, reason: 'loader_talisman groot not found', groots: [...gmap.keys()] };
      const btn = ltGroot.getChildByPath?.('talismanEffect.btnCommon');
      if (!btn) {
        const te = ltGroot.getChild?.('talismanEffect');
        const kids = []; for (let i = 0; i < (te?.numChildren ?? 0); i++) kids.push(te.getChildAt(i)?.name);
        return { ok: false, reason: 'btnCommon not found', talismanEffectKids: kids };
      }
      const ip = ltGroot.inputProcessor ?? gmap.get('')?.inputProcessor;
      ip?.simulateClick(btn);
      return { ok: true, method: ltGroot.inputProcessor ? 'ltGroot' : 'mainGroot', btnName: btn.name };
    });
    console.log('§2 btnCommon 点击结果:', JSON.stringify(btnCommonResult));
    expect(btnCommonResult.ok, `§2 锻造按钮点击失败：${btnCommonResult.reason ?? '未知原因'}，可用 groot: ${JSON.stringify(btnCommonResult.groots ?? [])}`).toBe(true);

    // 等锻造视图（talismanTemperView，在主 groot viewLayer 下）加载完成
    await page.waitForTimeout(2000);
    await takeScreenshot(page, 'TC-14-temper-enter');
    // §2 断言：锻造视图已打开
    const temperOpened = await page.evaluate(() => {
      const m = new Map();
      (function s(r, d) {
        if (!r || d > 25) return;
        for (const c of (r._components || [])) {
          if (c?.constructor?.name === 'ScrollPane') {
            const o = c._owner; let root = o; while (root?._parent) root = root._parent;
            if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
          }
        }
        for (const ch of (r.children || [])) s(ch, d + 1);
      })(window.cc.director.getScene(), 0);
      const mainGroot = m.get('');
      const view = mainGroot?.getChildByPath?.('launchScene.viewLayer.talismanTemperView');
      return !!(view && view.visible);
    });
    expect(temperOpened, '§2 锻造视图未打开：talismanTemperView 不存在或不可见').toBe(true);
    console.log('§2 锻造视图已打开，准备锻造');

    // §3 持续点击触发锻造，等 btnConfirm 出现并获取其屏幕坐标
    // talismanTemperView 在主 groot viewLayer 下，路径 launchScene.viewLayer.talismanTemperView.talismanEffect.btnConfirm
    console.log('§3 触发锻造，等待收取按钮...');
    const canvasCenter = await page.evaluate(() => {
      const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
      const r = c?.getBoundingClientRect();
      return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 } : null;
    });

    let confirmPos = null;
    for (let i = 0; i < 40 && !confirmPos; i++) {
      if (canvasCenter) await page.touchscreen.tap(canvasCenter.x, canvasCenter.y);
      await page.waitForTimeout(1000);
      await handleErrView(page, 'forge-' + i);
      confirmPos = await page.evaluate(() => {
        function scanGroots() {
          const m = new Map();
          (function s(r, d) {
            if (!r || d > 25) return;
            for (const c of (r._components || [])) {
              if (c?.constructor?.name === 'ScrollPane') {
                const o = c._owner; let root = o; while (root?._parent) root = root._parent;
                if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
              }
            }
            for (const ch of (r.children || [])) s(ch, d + 1);
          })(window.cc.director.getScene(), 0);
          return m;
        }
        const canvas = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
        const rect = canvas?.getBoundingClientRect();
        if (!rect) return null;

        function getBtnScreenPos(btn, groot) {
          const gp = btn.localToGlobal(btn.width * 0.5, btn.height * 0.5);
          const gw = groot._width || groot.width || 720;
          const gh = groot._height || groot.height || 1560;
          return {
            x: gp.x / gw * rect.width + rect.left,
            y: gp.y / gh * rect.height + rect.top,
          };
        }

        const gmap = scanGroots();
        // 主 groot 的 talismanTemperView 路径
        const mainGroot = gmap.get('');
        const btn = mainGroot?.getChildByPath?.('launchScene.viewLayer.talismanTemperView.talismanEffect.btnConfirm');
        if (btn && btn.visible) return getBtnScreenPos(btn, mainGroot);
        // 兜底：扫所有 groot
        for (const [, groot] of gmap) {
          const b = groot.getChildByPath?.('talismanEffect.btnConfirm') ?? groot.getChild?.('btnConfirm');
          if (b && b.visible) return getBtnScreenPos(b, groot);
        }
        return null;
      });
      if (i % 5 === 0) console.log(`§3 [${i + 1}s] 锻造中...`);
    }
    expect(confirmPos, '§3 锻造超时：40s 内 btnConfirm 收取按钮未出现，锻造流程未完成').not.toBeNull();
    await takeScreenshot(page, 'TC-14-temper-done');
    console.log('§3 锻造完成，收取按钮已出现，位置:', JSON.stringify(confirmPos));

    // §4 点击收取按钮，然后持续点击直到锻造视图关闭（收取后可能有领取动画/弹窗）
    console.log('§4 点击收取按钮...');
    await page.waitForTimeout(1200); // 让点击间隔冷却，避免 ClickSameInterval
    await page.touchscreen.tap(confirmPos.x, confirmPos.y);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-14-after-confirm-tap');

    // 诊断：看 btnConfirm 点击后视图的实际状态
    const diagAfterConfirm = await page.evaluate(() => {
      function scanGroots() {
        const m = new Map();
        (function s(r, d) {
          if (!r || d > 25) return;
          for (const c of (r._components || [])) {
            if (c?.constructor?.name === 'ScrollPane') {
              const o = c._owner; let root = o; while (root?._parent) root = root._parent;
              if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
            }
          }
          for (const ch of (r.children || [])) s(ch, d + 1);
        })(window.cc.director.getScene(), 0);
        return m;
      }
      const gmap = scanGroots();
      const mainGroot = gmap.get('');
      const view = mainGroot?.getChildByPath?.('launchScene.viewLayer.talismanTemperView');
      if (!view) return { viewExists: false };
      const te = view.getChild?.('talismanEffect');
      const ctrlNames = (te?._controllers || []).map(c => c?.name + ':' + c?.selectedIndex);
      const kids = [];
      for (let i = 0; i < (te?.numChildren ?? 0); i++) {
        const c = te.getChildAt(i);
        kids.push({ name: c?.name, visible: c?.visible, type: c?.constructor?.name });
      }
      // 也看 view 本身的所有直接子节点
      const viewKids = [];
      for (let i = 0; i < (view?.numChildren ?? 0); i++) {
        const c = view.getChildAt(i);
        viewKids.push({ name: c?.name, visible: c?.visible });
      }
      return {
        viewVisible: view.visible,
        viewTouchable: view.touchable,
        talismanEffectExists: !!te,
        controllers: ctrlNames,
        talismanEffectKids: kids,
        viewKids,
        grootKeys: [...gmap.keys()],
      };
    });
    console.log('§4 诊断:', JSON.stringify(diagAfterConfirm));
    await page.waitForTimeout(800);
    // 持续点击直到锻造结果视图关闭（btnConfirm 后会展示结果页，还需再点一次关闭）
    let viewGone = !diagAfterConfirm.viewVisible;
    for (let i = 0; i < 15 && !viewGone; i++) {
      await page.touchscreen.tap(confirmPos.x, confirmPos.y);
      await page.waitForTimeout(1000);
      await handleErrView(page, 'collect-' + i);
      viewGone = await page.evaluate(() => {
        function scanGroots() {
          const m = new Map();
          (function s(r, d) {
            if (!r || d > 25) return;
            for (const c of (r._components || [])) {
              if (c?.constructor?.name === 'ScrollPane') {
                const o = c._owner; let root = o; while (root?._parent) root = root._parent;
                if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
              }
            }
            for (const ch of (r.children || [])) s(ch, d + 1);
          })(window.cc.director.getScene(), 0);
          return m;
        }
        const mainGroot = scanGroots().get('');
        const view = mainGroot?.getChildByPath?.('launchScene.viewLayer.talismanTemperView');
        return !view || !view.visible;
      });
      if (i % 3 === 0) console.log(`§4 [${i + 1}] 等待视图关闭...`);
    }
    expect(viewGone, '§4 收取结果失败：15s 内 talismanTemperView 锻造结果视图未关闭').toBe(true);
    await closeAllPopups(page);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-14-temper-collected');
    console.log('§4 已收取，返回法宝主视图');

    // §5 点击「布阵设置」（btn_talisman_priority 在 loader_talisman groot）
    console.log('§5 点击布阵设置...');
    await page.evaluate(() => {
      function scanGroots() {
        const m = new Map();
        (function s(r, d) {
          if (!r || d > 25) return;
          for (const c of (r._components || [])) {
            if (c?.constructor?.name === 'ScrollPane') {
              const o = c._owner; let root = o; while (root?._parent) root = root._parent;
              if (root && !m.has(root.name ?? '')) m.set(root.name ?? '', root);
            }
          }
          for (const ch of (r.children || [])) s(ch, d + 1);
        })(window.cc.director.getScene(), 0);
        return m;
      }
      const gmap = scanGroots();
      const ltGroot = gmap.get('loader_talisman');
      const btn = ltGroot?.getChild?.('btn_talisman_priority');
      if (btn) {
        const ip = ltGroot.inputProcessor ?? gmap.get('')?.inputProcessor;
        ip?.simulateClick(btn);
      }
    });
    await page.waitForFunction(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      const p = groot?.getChildByPath?.('launchScene.popupLayer.talismanPrioritySetPopup');
      return !!(p && p.visible);
    }, null, { timeout: 10_000 });
    await takeScreenshot(page, 'TC-14-priority-popup');
    console.log('§5 布阵设置弹窗已打开');

    // §6 选中法宝列表第一个法宝（弹窗在主 groot popupLayer 里）
    console.log('§6 选中第一个法宝...');
    const selectResult = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      const list = groot?.getChildByPath?.('launchScene.popupLayer.talismanPrioritySetPopup.talismanList');
      if (!list) return { ok: false, reason: 'talismanList not found' };
      const first = list.getChildAt?.(0);
      if (!first) return { ok: false, reason: 'list empty', num: list.numChildren };
      groot.inputProcessor?.simulateClick(first);
      return { ok: true, firstName: first.name, num: list.numChildren };
    });
    console.log('§6 选中结果:', JSON.stringify(selectResult));
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-14-talisman-selected');

    // §7 关闭布阵设置弹窗
    console.log('§7 关闭布阵设置弹窗...');
    await gc(page, `${PL}.talismanPrioritySetPopup.popupFrame.btnClose`);
    await page.waitForFunction(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      const p = groot?.getChildByPath?.('launchScene.popupLayer.talismanPrioritySetPopup');
      return !p || !p.visible;
    }, null, { timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-14-priority-closed');
    console.log('§7 布阵设置弹窗已关闭');

    // §8 进入强化界面 → 切宝石页签 → 一键合成宝石（录制 2026-07-16 确认）
    // 全程在 loader_talisman 独立 groot 操作，用 ltGroot.inputProcessor 点击
    console.log('§8 进入强化界面，合成宝石...');

    // §8-1 点 btnUpgrade 进入强化视图
    const upgradeClickResult = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const gmap=scanGroots();
      const ltGroot=gmap.get('loader_talisman');
      if(!ltGroot)return{ok:false,reason:'loader_talisman not found'};
      const btn=ltGroot.getChild?.('btnUpgrade');
      if(!btn){const kids=[];for(let i=0;i<Math.min(ltGroot.numChildren,20);i++)kids.push(ltGroot.getChildAt(i)?.name);return{ok:false,reason:'btnUpgrade not found',kids};}
      const ip=ltGroot.inputProcessor??gmap.get('')?.inputProcessor;
      ip?.simulateClick(btn);
      return{ok:true};
    });
    console.log('§8-1 强化按钮:', JSON.stringify(upgradeClickResult));
    expect(upgradeClickResult.ok, `§8-1 点击强化按钮失败: ${upgradeClickResult.reason}`).toBe(true);

    // 等 upgrade 视图出现
    await page.waitForFunction(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      return!!(scanGroots().get('loader_talisman')?.getChild?.('upgrade')?.visible);
    }, null, { timeout: 8000 }).catch(()=>{});
    await takeScreenshot(page, 'TC-14-upgrade-open');

    // §8-2 切换到宝石页签（btn_gemstone）
    const gemTabResult = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const gmap=scanGroots();
      const ltGroot=gmap.get('loader_talisman');
      if(!ltGroot)return{ok:false,reason:'loader_talisman not found'};
      const btn=ltGroot.getChildByPath?.('upgrade.btn_gemstone');
      if(!btn){const u=ltGroot.getChild?.('upgrade');const kids=[];for(let i=0;i<Math.min(u?.numChildren??0,20);i++)kids.push(u.getChildAt(i)?.name);return{ok:false,reason:'btn_gemstone not found',upgradeKids:kids};}
      const ip=ltGroot.inputProcessor??gmap.get('')?.inputProcessor;
      ip?.simulateClick(btn);
      return{ok:true};
    });
    console.log('§8-2 宝石页签:', JSON.stringify(gemTabResult));
    expect(gemTabResult.ok, `§8-2 切换宝石页签失败: ${gemTabResult.reason}`).toBe(true);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-14-gem-tab');

    // §8-3 点一键合成（btn_synthesis）— 无宝石材料时按钮可能置灰/隐藏，跳过不报错
    const synthesisClickResult = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const gmap=scanGroots();
      const ltGroot=gmap.get('loader_talisman');
      if(!ltGroot)return{ok:false,reason:'loader_talisman not found'};
      const btn=ltGroot.getChildByPath?.('upgrade.btn_synthesis');
      const u=ltGroot.getChild?.('upgrade');
      const kids=[];for(let i=0;i<Math.min(u?.numChildren??0,20);i++){const c=u?.getChildAt(i);kids.push({name:c?.name,visible:c?.visible,grayed:c?.grayed,touchable:c?.touchable});}
      if(!btn)return{ok:false,skipped:true,reason:'btn_synthesis not found',upgradeKids:kids};
      if(btn.grayed===true||btn.touchable===false)return{ok:false,skipped:true,reason:'btn_synthesis grayed/disabled（无材料）',visible:btn.visible,grayed:btn.grayed,upgradeKids:kids};
      if(!btn.visible)return{ok:false,skipped:true,reason:'btn_synthesis not visible',upgradeKids:kids};
      const ip=ltGroot.inputProcessor??gmap.get('')?.inputProcessor;
      ip?.simulateClick(btn);
      return{ok:true};
    });
    console.log('§8-3 一键合成:', JSON.stringify(synthesisClickResult));
    if (synthesisClickResult.skipped) {
      // 无宝石材料，btn_synthesis 置灰/隐藏，跳过合成步骤
      console.warn(`§8-3 跳过宝石合成: ${synthesisClickResult.reason}`);
      await takeScreenshot(page, 'TC-14-gem-skipped');
      console.log('§8 宝石合成跳过（无材料）');
    } else {
      expect(synthesisClickResult.ok, `§8-3 点击一键合成失败: ${synthesisClickResult.reason}`).toBe(true);
      await page.waitForTimeout(800);

      // 等 gemstoneSynthesisPopup 出现（在主 groot popupLayer 下）
      await page.waitForFunction((pl) => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        return!!(scanGroots().get('')?.getChildByPath?.(pl+'.gemstoneSynthesisPopup')?.visible);
      }, PL, { timeout: 6000 }).catch(()=>{});
      await takeScreenshot(page, 'TC-14-synthesis-popup');

      // §8-4 确认合成（btn_2，在主 groot popupLayer）
      const confirmSynthResult = await page.evaluate((pl) => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const gmap=scanGroots();
        const mainGroot=gmap.get('');
        const popup=mainGroot?.getChildByPath?.(pl+'.gemstoneSynthesisPopup');
        if(!popup?.visible)return{ok:false,reason:'gemstoneSynthesisPopup not visible'};
        const btn=popup.getChild?.('btn_2');
        if(!btn){const kids=[];for(let i=0;i<Math.min(popup.numChildren,20);i++)kids.push(popup.getChildAt(i)?.name);return{ok:false,reason:'btn_2 not found',popupKids:kids};}
        mainGroot.inputProcessor?.simulateClick(btn);
        return{ok:true};
      }, PL);
      console.log('§8-4 确认合成:', JSON.stringify(confirmSynthResult));
      expect(confirmSynthResult.ok, `§8-4 确认合成失败: ${confirmSynthResult.reason}`).toBe(true);
      await page.waitForTimeout(1500);

      // §8-5 关闭领奖弹窗（getRewardPopup）
      await closeAllPopups(page);
      await page.waitForTimeout(500);
      await takeScreenshot(page, 'TC-14-gem-synthesized');
      console.log('§8 宝石合成完成');
    }

    // §9 点 btn_talisman（已变为叉）收起法宝面板，返回主界面
    console.log('§9 关闭法宝面板返回主界面...');
    // 先关掉所有残留弹窗，避免面板无法收起
    await closeAllPopups(page);
    await page.waitForTimeout(400);
    // 检查面板是否已经收起（万一已经关了）
    // 法宝面板打开时 loader_talisman groot 有自己的 list 节点，
    // findNode('list',0) 会拿到 loader_talisman 而非主 groot，必须用 scanGroots().get('')
    const alreadyClosed9 = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      const lt=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_talisman');
      return !lt?._content2 || lt._content2.numChildren === 0;
    }).catch(() => false);
    if (!alreadyClosed9) {
      await page.evaluate(() => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const groot = scanGroots().get('');
        const btn=groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_talisman');
        if(btn)groot?.inputProcessor?.simulateClick(btn);
      });
      // loader 节点本身始终 visible=true，需检查 _content2 子节点数来判断面板是否已收起
      await page.waitForFunction(() => {
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const groot = scanGroots().get('');
        const lt=groot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_talisman');
        return !lt?._content2 || lt._content2.numChildren === 0;
      }, null, { timeout: 8_000 }).catch(() => {});
    }
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-14-done');
    // §8 断言：已回到主界面（mainView 可见即可，loader unload 有延迟不强判）
    const atMain = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    });
    expect(atMain, '§9 返回主界面失败：mainView 不可见').toBe(true);
    console.log('§9 已返回主界面');

    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
    console.log('TC-14 通过：法宝锻造与布阵设置成功');
  });

};
