/**
 * TC-11: 主线战斗 — 进入关卡、开启自动战斗、战斗结束、关闭结果弹窗
 *
 * 流程：
 *   1. 获取当前主线关卡 tag（StoryFacade.getCurStageTag）
 *   2. 预写 RMS 开启自动战斗（localStorage）
 *   3. 打开关卡详情弹窗（storyMain popup）
 *   4. 点「挑战」进入战斗
 *   5. 等战斗 UI 出现 → 点自动战斗按钮
 *      路径：launchScene.viewLayer.battleRootLayer.BattleLayersManager → findNode(kFZorder10) → battle_control.btn_auto
 *   6. 等战斗结束（kFZorderMax 有内容）→ 点击 kFZorderMax 打开结算
 *   7. 等 battleResultPopup 出现且 touchable → 点 bg 关闭
 *   8. 等 storyMain 重新打开 → 关闭
 */
const { gc, isVisible, closePopup, closeAllPopups, handleErrView, takeScreenshot, hasUnresolvedErrView, waitForBattleEntry } = require('../helpers');

const PL = 'launchScene.popupLayer';

// 在 GRoot 子树内按名字搜索，跳过无名中间节点
function _findNodeCode() {
  return `function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }`;
}
function _grootCode() {
  return `${_findNodeCode()} const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner; let groot = glist; while (groot?._parent) groot = groot._parent;`;
}

module.exports = function register(test, getPage, expect) {

  test('TC-11: 主线战斗 — 自动战斗完整流程', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 获取当前关卡 tag（诊断用，不强制）
    console.log('§1 获取当前主线关卡 tag...');
    const stageInfo = await page.evaluate(() => {
      try {
        const sf = _G?.gameInstance?.getInjector?.()?.getInstance?.('StoryFacade');
        if (!sf) return { sfFound: false };
        const tag = sf.getCurStageTag?.();
        const proto = Object.getPrototypeOf(sf);
        const methods = Object.getOwnPropertyNames(proto).filter(k => typeof sf[k] === 'function').slice(0, 30);
        // 尝试其他可能的方法名
        const altTag = sf.getCurChapterTag?.() ?? sf.getCurStoryTag?.() ?? sf.getCurrentStageTag?.() ?? null;
        // 从 loader_story groot 上找 btn_challenge 的 title 文字（格式如"挑战1-1"）
        function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
        const gmap = scanGroots();
        const lsGroot = gmap.get('loader_story');
        const lsBtn = lsGroot?.getChild?.('btn_challenge');
        const btnText = lsBtn?.getChild?.('title')?.text ?? lsBtn?.getChild?.('txt')?.text ?? lsBtn?.text ?? null;
        const mainGroot = gmap.get('');
        const lsInMain = mainGroot?.getChildByPath?.('launchScene.viewLayer.mainView.loader_story');
        const lsInMainBtn = lsInMain?._content2?.getChild?.('btn_challenge');
        const lsInMainBtnText = lsInMainBtn?.getChild?.('title')?.text ?? lsInMainBtn?.text ?? null;
        return {
          sfFound: true, tag, altTag, methods,
          lsGroot: !!lsGroot, lsBtnFound: !!lsBtn, lsBtnVisible: lsBtn?.visible, btnText,
          lsInMain: !!lsInMain, lsInMainBtn: !!lsInMainBtn, lsInMainBtnText,
          allGroots: [...gmap.keys()],
        };
      } catch(e) { return { error: e.message }; }
    });
    console.log('§1 StoryFacade 诊断:', JSON.stringify(stageInfo));
    const stageTag = stageInfo.tag ?? stageInfo.altTag ?? null;
    console.log('当前关卡 tag:', stageTag);
    // stageTag 为 null 时不立即失败——§3 会尝试直接点 btn_challenge
    // 只有在 btn_challenge 也找不到时才真正失败

    // §2 预写 RMS 开启自动战斗（key = version_rid_Default_Battle_Auto_Index）
    console.log('§2 预设自动战斗...');
    await page.evaluate(() => {
      const keys = ['version_rid_Default_Battle_Auto_Index'];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.includes('Default_Battle_Auto_Index')) keys.push(k);
      }
      [...new Set(keys)].forEach(k => localStorage.setItem(k, '1'));
    });

    // §3-§8 封装为单次战斗循环，连打两次关卡
    const doBattle = async (round) => {
    // §3 点击主界面「挑战 x-x」按钮打开 storyMain 弹窗
    // loader_story 是独立 FUI groot（rootName='loader_story'），需用 scanGroots 获取
    console.log(`§3 [第${round}次] 点击主界面挑战按钮...`);
    const challengeClickResult = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const gmap = scanGroots();
      const groot = gmap.get('');
      if (!groot) return { ok: false, reason: 'no main groot', groots: [...gmap.keys()] };

      // ① 优先：loader_story 独立 groot（rootName='loader_story'）的 btn_challenge
      const lsGroot = gmap.get('loader_story');
      if (lsGroot) {
        const btn = lsGroot.getChild?.('btn_challenge');
        if (btn?.visible) {
          lsGroot.inputProcessor?.simulateClick(btn);
          return { ok: true, method: 'loader_story-groot.btn_challenge' };
        }
      }

      // ② 备选：主 groot 中 loader_story GLoader 节点的 _content2，扫所有子节点
      const ls = groot.getChildByPath?.('launchScene.viewLayer.mainView.loader_story');
      if (ls?._content2) {
        const c2 = ls._content2;
        // 诊断：打印所有 _content2 子节点信息
        const c2dbg = [];
        function getNodeTxt(node, d) {
          if (!node || d > 4) return '';
          const t = node.constructor?.name ?? '';
          let txt = '';
          if (t.includes('Text') || t.includes('Label')) txt += String(node.text ?? '');
          for (let i = 0; i < (node.numChildren || 0); i++) txt += getNodeTxt(node.getChildAt(i), d + 1);
          return txt;
        }
        for (let ci = 0; ci < c2.numChildren; ci++) {
          const child = c2.getChildAt(ci);
          c2dbg.push({ i: ci, name: child?.name, ctor: child?.constructor?.name, vis: child?.visible, touch: child?.touchable, txt: getNodeTxt(child, 0).slice(0, 30) });
        }

        // ②-a 精确路径：_content2.combination.btn_challenge（录制确认）
        const combo = c2.getChild?.('combination');
        if (combo?.visible) {
          const btnC = combo.getChild?.('btn_challenge');
          if (btnC?.visible) {
            groot.inputProcessor?.simulateClick(btnC);
            return { ok: true, method: '_content2.combination.btn_challenge', c2dbg };
          }
          // combination 内 btn_challenge 在 index 2，按索引兜底
          const btnByIdx = combo.numChildren > 2 ? combo.getChildAt(2) : null;
          if (btnByIdx?.visible && btnByIdx.name === 'btn_challenge') {
            groot.inputProcessor?.simulateClick(btnByIdx);
            return { ok: true, method: '_content2.combination[2]:btn_challenge', c2dbg };
          }
        }

        // ②-b 直接在 _content2 层找 btn_challenge（非 combination 包裹时）
        const btn2 = c2.getChild?.('btn_challenge');
        if (btn2?.visible) { groot.inputProcessor?.simulateClick(btn2); return { ok: true, method: 'loader_story._content2.btn_challenge', c2dbg }; }

        // ②-c 其他 GButton/CommonBtn（排除 btn_switch）
        for (let ci = 0; ci < c2.numChildren; ci++) {
          const child = c2.getChildAt(ci);
          if (!child?.visible || child.touchable === false) continue;
          if (child.name === 'btn_switch') continue; // 换区按钮，跳过
          const t = child.constructor?.name ?? '';
          if (t === 'GButton' || t === 'CommonBtn') {
            groot.inputProcessor?.simulateClick(child);
            return { ok: true, method: `_content2[${ci}]:GButton:${child.name}`, c2dbg };
          }
        }
        return { ok: false, reason: 'no challenge btn in _content2', c2dbg };
      }

      // ③ 兜底：扫所有 groot，找任意 btn_challenge 可见的
      for (const [gname, gr] of gmap) {
        if (gr === groot) continue; // 主 groot 已在②处理
        const btn = gr.getChild?.('btn_challenge');
        if (btn?.visible) {
          gr.inputProcessor?.simulateClick(btn);
          return { ok: true, method: `groot:${gname}.btn_challenge` };
        }
      }

      // ④ 终极兜底：在主界面区域按文字"挑战"找按钮
      function findBtnByText(node, txt, d) {
        if (!node || d > 12) return null;
        const t = node.constructor?.name ?? '';
        if ((t === 'GButton' || t === 'CommonBtn') && node.visible) {
          let nodeText = '';
          function gt(n, dd) { if (!n || dd > 4) return; const tt = n.constructor?.name ?? ''; if (tt.includes('Text') || tt.includes('Label')) nodeText += String(n.text ?? ''); for (let i = 0; i < (n.numChildren || 0); i++) gt(n.getChildAt(i), dd + 1); }
          gt(node, 0);
          if (nodeText.includes(txt)) return node;
        }
        for (let i = 0; i < (node.numChildren || 0); i++) { const f = findBtnByText(node.getChildAt(i), txt, d + 1); if (f) return f; }
        return null;
      }
      const mainView = groot.getChildByPath?.('launchScene.viewLayer.mainView');
      if (mainView) {
        const btn = findBtnByText(mainView, '挑战', 0);
        if (btn) { groot.inputProcessor?.simulateClick(btn); return { ok: true, method: 'mainView text:挑战', btnName: btn.name }; }
      }
      // 也扫其他 groot 的文字"挑战"
      for (const [gname, gr] of gmap) {
        if (gr === groot) continue;
        const btn = findBtnByText(gr, '挑战', 0);
        if (btn) { gr.inputProcessor?.simulateClick(btn); return { ok: true, method: `groot:${gname} text:挑战`, btnName: btn.name }; }
      }

      return { ok: false, reason: 'btn_challenge not found', lsGrootFound: !!lsGroot, loaderStoryFound: !!ls, content2Kids: ls?._content2?.numChildren, groots: [...gmap.keys()] };
    });
    console.log('§3 挑战按钮点击结果:', JSON.stringify(challengeClickResult));

    if (!challengeClickResult.ok) {
      if (stageTag) {
        // 回退：PopupEvent dispatch（有 tag 时才有意义）
        console.warn('§3 未找到挑战按钮，回退 PopupEvent dispatch');
        await page.evaluate((tag) => {
          _G?.gameInstance?.getInjector?.()?.getInstance('DevLogin')
            ?.dispatch(new gameExport.PopupEvent('storyMain', { stageTag: tag }));
        }, stageTag);
      } else {
        throw new Error(`§3 btn_challenge 未找到且 stageTag 为 null，无法进入主线: ${JSON.stringify(challengeClickResult)}`);
      }
    }

    await page.waitForFunction((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.(pl + '.storyMain');
      return !!(p && p.visible);
    }, PL, { timeout: 60_000 });
    await takeScreenshot(page, 'TC-11-storyMain-open');
    console.log('§3 storyMain 弹窗已打开');

    // §4 点「挑战」进入战斗
    console.log('§4 点击挑战进入战斗...');
    await gc(page, `${PL}.storyMain.btn_challenge`);
    await page.waitForFunction((pl) => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.(pl + '.storyMain');
      return !p || !p.visible;
    }, PL, { timeout: 60_000 }).catch(() => {});
    await page.waitForTimeout(2000);
    await page.evaluate(() => { window.__battleEnterTime = Date.now(); }); // 记录战斗开始时间
    await takeScreenshot(page, 'TC-11-battle-entering');
    console.log('§4 已进入战斗');

    // §5 等战斗 UI 出现，点「自动战斗」按钮
    console.log('§5 等待战斗 UI 出现...');
    const battleState = await waitForBattleEntry(page, { label: '5' });
    console.log('§5 战斗UI:', battleState);
    expect(battleState, '§5 战斗 UI 未出现：BattleLayersManager 节点不存在，战斗未成功进入').toBe('in_battle');
    await page.waitForTimeout(1500);

    // 触发自动战斗（FUI路径来自游戏控制台：BattleLayersManager//KFZorder10/battle_control/btn_auto）
    const autoResult = await page.evaluate(() => {
      function findFUI(r, n, d) { if (!r || d > 20) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findFUI(c, n, d + 1); if (f) return f; } return null; }
      const glist = findFUI(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      if (!groot) return { ok: false, reason: 'no groot' };

      const PFX = 'launchScene.viewLayer.battleRootLayer.BattleLayersManager';

      // ① 完整路径（大写K）
      const btn1 = groot.getChildByPath?.(`${PFX}.KFZorder10.battle_control.btn_auto`);
      if (btn1) { groot.inputProcessor?.simulateClick(btn1); return { ok: true, method: 'path-full' }; }

      // ② 分段
      const blm = groot.getChildByPath?.(PFX);
      if (!blm) return { ok: false, reason: 'no BLM' };

      const btn2 = blm.getChildByPath?.('KFZorder10.battle_control.btn_auto');
      if (btn2) { groot.inputProcessor?.simulateClick(btn2); return { ok: true, method: 'blm.path' }; }

      // ③ BLM 第一个子节点名为 ""（对应路径里的 //），kFZorder10 在它下面（小写k）
      const emptyChild = blm.getChildAt?.(0);
      const kfz = emptyChild?.getChild?.('kFZorder10');
      const btn3 = kfz?.getChildByPath?.('battle_control.btn_auto') ?? kfz?.getChild?.('battle_control')?.getChild?.('btn_auto');
      if (btn3) { groot.inputProcessor?.simulateClick(btn3); return { ok: true, method: 'kFZorder10.battle_control.btn_auto' }; }

      return { ok: false, reason: 'btn_auto not found', kfzFound: !!kfz, kfzNum: kfz?.numChildren };
    });
    console.log('§5 自动战斗触发:', JSON.stringify(autoResult));
    await takeScreenshot(page, 'TC-11-battle-auto');
    console.log('§5 自动战斗已处理');

    // §6 战斗中持续点屏幕，等 battleResultPopup 出现
    // 战斗结束后点击屏幕会关闭奖励福袋并触发结算弹窗，无需单独处理
    console.log('§6 等待战斗结束，持续点击屏幕...');
    const cr6 = await page.evaluate(() => {
      const c = window.cc.game?.canvas ?? document.getElementById('GameCanvas');
      const r = c?.getBoundingClientRect();
      return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5 } : null;
    });

    let battleDone = false;
    for (let i = 0; i < 40 && !battleDone; i++) {
      if (jsErrors.length > 0) break; // 未捕获 JS 异常（兜底）

      // 检测游戏内错误弹窗：截图→尝试关闭→关不掉则抛错中止
      await handleErrView(page, 'battle-' + i);

      if (cr6) await page.touchscreen.tap(cr6.x, cr6.y);
      await page.waitForTimeout(1500);
      battleDone = await page.evaluate(() => {
        function findFUI(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findFUI(c, n, d + 1); if (f) return f; } return null; }
        const glist = findFUI(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
        let groot = glist; while (groot?._parent) groot = groot._parent;
        return !!(groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup')?.visible);
      });
      if (i % 8 === 0) console.log(`§6 [${((i + 1) * 1.5).toFixed(0)}s] 战斗中...`);
    }
    if (!battleDone) {
      page.off('pageerror', onPageError);
      if (jsErrors.length > 0) throw new Error(`§6 游戏内报错，中止战斗: ${jsErrors[0]}`);
      throw new Error('§6 超时：60s内未出现 battleResultPopup');
    }
    expect(battleDone, '§6 战斗结算弹窗 battleResultPopup 未在 60s 内出现，战斗未正常结束').toBe(true);
    await takeScreenshot(page, 'TC-11-battle-end');
    console.log('§6 战斗结束，battleResultPopup 已出现');

    // §7 等 battleResultPopup 出现且 touchable，点 bg 关闭
    console.log('§7 等待战斗结算弹窗...');
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const popup = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
      return !!(popup && popup.visible && popup.touchable === true);
    }, null, { timeout: 60_000 });
    await takeScreenshot(page, 'TC-11-battle-result');
    console.log('§7 战斗结算弹窗已出现');

    await gc(page, `${PL}.battleResultPopup.bg`);
    await page.waitForFunction(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const p = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
      return !p || !p.visible;
    }, { timeout: 10_000 }).catch(() => {});
    await takeScreenshot(page, 'TC-11-result-closed');
    console.log('§7 结算弹窗已关闭');

    // §8 关闭战斗后重新打开的 storyMain、「稍后」弹窗及其他弹窗
    console.log('§8 关闭后续弹窗...');
    await page.waitForTimeout(2000);
    // 先处理「稍后/关闭」类提示弹窗（战斗结束后可能弹出活动/任务提示，含 storyChapterUnlock「稍等片刻」按钮）
    const laterResult = await page.evaluate(() => {
      function scanGroots(){const m=new Map();(function s(r,d){if(!r||d>25)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root&&!m.has(root.name??''))m.set(root.name??'',root);}}for(const ch of(r.children||[]))s(ch,d+1);})(window.cc.director.getScene(),0);return m;}
      const groot = scanGroots().get('');
      const pl = groot?.getChildByPath?.('launchScene.popupLayer');
      const found = [];
      function findNode(r,n,d){if(!r||d>8)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      // 按文字匹配找「稍等/关闭/取消/确定」类按钮（兜底 storyChapterUnlock 等按钮名不规则的弹窗）
      function findBtnByText(r, keywords, d) {
        if (!r || d > 10) return null;
        if (r.visible && r.touchable !== false) {
          // r.title 是 GButton 的 title 属性（直接属性），优先使用
          const txt = r.title ?? r.getChild?.('title')?.text ?? r.getChild?.('txt')?.text ?? r.text ?? '';
          if (txt && keywords.some(k => txt.includes(k))) return r;
        }
        for (const c of (r.children || [])) { const f = findBtnByText(c, keywords, d+1); if (f) return f; }
        return null;
      }
      for (let i = 0; i < (pl?.numChildren || 0); i++) {
        const popup = pl.getChildAt(i);
        if (!popup?.visible) continue;
        // storyChapterUnlock 由 closeAllPopups 统一处理（btn_cancel），这里跳过避免双击
        if (popup.name === 'storyChapterUnlock') continue;
        let clicked = false;
        // ① 优先按钮名匹配
        for (const btnName of ['btn_later', 'btnLater', 'btn_close', 'btnClose', 'btn_cancel', 'btnCancel', 'btn_ok', 'btnOk', 'btn_confirm']) {
          const btn = findNode(popup, btnName, 0);
          if (btn?.visible && btn.touchable !== false) {
            groot.inputProcessor?.simulateClick(btn);
            found.push({ popup: popup.name, btn: btnName });
            clicked = true; break;
          }
        }
        // ② 按文字兜底（如「稍等片刻」「关闭」「取消」「确定」）
        if (!clicked) {
          const btn = findBtnByText(popup, ['稍等', '关闭', '取消', '确定', '知道了'], 0);
          if (btn) {
            const txt = btn.getChild?.('title')?.text ?? btn.getChild?.('txt')?.text ?? btn.text ?? '';
            groot.inputProcessor?.simulateClick(btn);
            found.push({ popup: popup.name, btn: 'text:' + txt });
          }
        }
      }
      return found;
    }).catch(() => []);
    if (laterResult.length > 0) console.log('§8 关闭稍后弹窗:', JSON.stringify(laterResult));
    await page.waitForTimeout(800);
    await closeAllPopups(page);
    await page.waitForTimeout(800);
    // storyMain 战斗后会自动重新打开，通过 popupFrame.btnClose 关闭
    const storyMainOpen = await isVisible(page, `${PL}.storyMain`);
    if (storyMainOpen) {
      await gc(page, `${PL}.storyMain.popupFrame.btnClose`);
      await page.waitForTimeout(500);
    }

    }; // end doBattle

    await doBattle(1);
    await doBattle(2);

    // §9 断言已回到主界面（viewLayer 无战斗相关视图可见）
    console.log('§9 检查是否已回到主界面...');
    const atMain = await page.evaluate(() => {
      function findNode(r, n, d) { if (!r || d > 14) return null; if (r.name === n) return r; for (const c of (r.children || [])) { const f = findNode(c, n, d + 1); if (f) return f; } return null; }
      const glist = findNode(window.cc.director.getScene(), 'list', 0)?._components?.find(c => c?.constructor?.name === 'ScrollPane')?._owner;
      let groot = glist; while (groot?._parent) groot = groot._parent;
      const battleRoot = groot?.getChildByPath?.('launchScene.viewLayer.battleRootLayer');
      const resultPopup = groot?.getChildByPath?.('launchScene.popupLayer.battleResultPopup');
      const battleGone = !battleRoot || !battleRoot.visible;
      const resultGone = !resultPopup || !resultPopup.visible;
      return battleGone && resultGone;
    });
    expect(atMain, '§9 未成功返回主界面：战斗视图或结算弹窗仍然可见').toBe(true);

    page.off('pageerror', onPageError);
    await takeScreenshot(page, 'TC-11-done');
    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError|cannot read/i.test(m) && !/warn/i.test(m));
    if (fatal.length > 0) {
      if (hasUnresolvedErrView()) {
        expect(fatal, `JS 崩溃: ${fatal.join('\n')}`).toHaveLength(0);
      } else {
        test.info().annotations.push({ type: 'anomaly', description: `JS错误(无UI报错/errview已关): ${fatal[0]}` });
        console.warn(`[异常] JS错误: ${fatal[0]}`);
      }
    }
    console.log('TC-11 通过：主线战斗完整流程成功');
  });

};
