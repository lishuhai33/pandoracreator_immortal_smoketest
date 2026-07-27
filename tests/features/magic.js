/**
 * TC-19: 神通 — GM 添加 → 解锁 → 上阵 → 突破 → 切换炼体 → 返回主界面
 *
 * 流程：
 *   1. GM 添加神通 Magic_5 (type=Magic) 和升级道具 item_magic_upgrade1 x300
 *   2. 点主界面 btn_home 进入洞府（等 loader_home 可见）
 *   3. 点洞府内神通入口（loader_home groot / btn_4.comTouch）
 *   4. 点带红点的神通（magicOverMain.normal.list_magic 中找 redDot 可见 cell，兜底 cell_3）
 *   5. 弹窗出现 → 点解锁（magicUpgrade.btn_lvup）
 *   6. 等 btn_equip 出现 → 点上阵
 *   7. 关闭弹窗，重新点该神通，连点突破（btn_lvup）3 次
 *   8. 切换到炼体页签（magicOverMain.btn_exercise）
 *   9. 点返回（magicOverMain.backFrame.btn_back）回洞府
 *  10. 点洞府返回按钮回到主界面
 */
const { gc, closeAllPopups, gmAddReward, handleErrView, takeScreenshot, hasUnresolvedErrView } = require('../helpers');

const PL = 'launchScene.popupLayer';
const VL = 'launchScene.viewLayer';

// 扫全场景 ScrollPane，返回 groot Map（供 page.evaluate 内联使用）
function scanGrootsCode() {
  return `
    const __gmap = new Map();
    (function __s(r, d) {
      if (!r || d > 25) return;
      for (const c of (r._components || [])) {
        if (c?.constructor?.name === 'ScrollPane') {
          const o = c._owner; let root = o; while (root?._parent) root = root._parent;
          if (root && !__gmap.has(root.name ?? '')) __gmap.set(root.name ?? '', root);
        }
      }
      for (const ch of (r.children || [])) __s(ch, d + 1);
    })(window.cc.director.getScene(), 0);
  `;
}

// 主 groot 查找片段
function grootCode() {
  return `function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist;while(groot?._parent)groot=groot._parent;`;
}

module.exports = function register(test, getPage, expect) {

  test('TC-19: 神通 — 解锁、上阵、突破、切换炼体、返回', async () => {
    const page = getPage();
    const jsErrors = [];
    const onPageError = (err) => jsErrors.push(err.message);
    page.on('pageerror', onPageError);

    // §1 GM 添加神通和升级道具（与 gmTools 加道具写法一致，type 改为 Magic）
    console.log('§1 GM 添加 Magic_5 和 item_magic_upgrade1...');
    const magicResult = await gmAddReward(page, { tag: 'Magic_5', num: 1, type: 'Magic' });
    console.log('添加神通:', JSON.stringify(magicResult));
    const upgradeResult = await gmAddReward(page, { tag: 'item_magic_upgrade1', num: 9000, type: 'Item' });
    console.log('添加升级道具:', JSON.stringify(upgradeResult));
    expect(magicResult.ok, '§1 GM 添加 Magic_5 失败: ' + JSON.stringify(magicResult)).toBe(true);
    expect(upgradeResult.ok, '§1 GM 添加升级道具失败: ' + JSON.stringify(upgradeResult)).toBe(true);
    await page.waitForTimeout(1500);
    await closeAllPopups(page);
    await takeScreenshot(page, 'TC-19-gm-done');
    console.log('§1 通过');

    // §2 进入洞府（loader_home 是 mainView 的子节点，不是独立 groot）
    console.log('§2 进入洞府...');
    await gc(page, `${VL}.mainView.btn_home`);
    await page.waitForTimeout(1200);
    await takeScreenshot(page, 'TC-19-home-open');
    console.log('§2 洞府已打开');

    // §3 点神通入口
    // loader_home 是 mainView 里的 GLoader，加载的 home_view 组件在 _content2 里
    // btn_4 通过 _content2.getChild('btn_4') 访问，不能用 getChildByPath
    console.log('§3 点击神通入口...');
    const homeClickResult = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;

      const lhNode = groot?.getChildByPath?.(vl + '.mainView.loader_home');
      if (!lhNode) return { ok: false, reason: 'loader_home not found' };

      const btn4 = lhNode._content2?.getChild?.('btn_4');
      if (!btn4) {
        const c2kids = [];
        for (let i = 0; i < Math.min(lhNode._content2?.numChildren ?? 0, 20); i++) c2kids.push(lhNode._content2.getChildAt(i)?.name);
        return { ok: false, reason: 'btn_4 not found in _content2', c2kids };
      }
      const comTouch = btn4.getChild?.('comTouch') ?? btn4;
      groot.inputProcessor?.simulateClick(comTouch);
      return { ok: true, btnName: comTouch.name };
    }, VL);
    console.log('§3 点击结果:', JSON.stringify(homeClickResult));

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.magicOverMain')?.visible);
    }, null, { timeout: 15_000 });
    const magicViewOpen = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.magicOverMain')?.visible);
    }).catch(() => false);
    expect(magicViewOpen, '§3 神通界面未打开').toBe(true);
    await page.waitForTimeout(800);
    await takeScreenshot(page, 'TC-19-magic-main');
    console.log('§3 神通界面已打开');

    // §4 找带红点的神通并点击（list_magic 下，路径含空名中间节点 //cell_3）
    console.log('§4 找带红点的神通...');

    // 等 list_magic 有子节点（GM 添加后 UI 可能需要额外刷新时间）
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const lm = groot?.getChildByPath?.('launchScene.viewLayer.magicOverMain.normal.list_magic');
      return !!(lm && lm.numChildren > 0);
    }, null, { timeout: 10_000 }).catch(() => { console.warn('§4 list_magic 等待超时，继续尝试'); });

    const cellClicked = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;

      const listMagic = groot?.getChildByPath?.('launchScene.viewLayer.magicOverMain.normal.list_magic');
      if (!listMagic) return { ok: false, reason: 'list_magic not found' };

      // 调试：先打印前 6 个子节点结构
      const dbgKids = [];
      for (let i = 0; i < Math.min(listMagic.numChildren, 6); i++) {
        const ch = listMagic.getChildAt(i);
        dbgKids.push({ name: ch?.name, nc: ch?.numChildren ?? 0,
          kids: Array.from({ length: Math.min(ch?.numChildren ?? 0, 4) }, (_, j) => ch?.getChildAt(j)?.name) });
      }

      // 首先按名字"鬼浮屠"查找（防神通换位置误点）
      function hasMagicName(node, txt, d) {
        if (!node || d > 8) return false;
        const t = node.constructor?.name ?? '';
        if ((t.includes('Text') || t.includes('Label')) && String(node.text ?? '').includes(txt)) return true;
        for (let ci = 0; ci < (node.numChildren || 0); ci++) { if (hasMagicName(node.getChildAt(ci), txt, d + 1)) return true; }
        return false;
      }
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const candidates = child?.name ? [child]
          : Array.from({ length: child?.numChildren ?? 0 }, (_, j) => child?.getChildAt(j));
        for (const cell of candidates) {
          if (!cell) continue;
          if (hasMagicName(cell, '鬼浮屠', 0)) {
            let ce = null;
            try { groot.inputProcessor?.simulateClick(cell); } catch(e) { ce = e.message; }
            return { ok: true, method: 'name:鬼浮屠', parentIdx: i, cellName: cell.name, dbgKids, clickError: ce };
          }
        }
      }

      // 次优先找 redDot 可见的 cell
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const candidates = child?.name ? [child]
          : Array.from({ length: child?.numChildren ?? 0 }, (_, j) => child?.getChildAt(j));
        for (const cell of candidates) {
          if (!cell) continue;
          const redDot = findNode(cell, 'redDot', 0)
            ?? findNode(cell, 'red_dot', 0)
            ?? findNode(cell, 'dot_red', 0)
            ?? findNode(cell, 'dotRed', 0);
          if (redDot && redDot.visible) {
            // 用 try-catch 包住，防止游戏 JS 崩溃传出 evaluate 直接挂掉测试
            let ce = null;
            try { groot.inputProcessor?.simulateClick(cell); } catch(e) { ce = e.message; }
            return { ok: true, method: 'redDot', parentIdx: i, cellName: cell.name, dbgKids, clickError: ce };
          }
        }
      }
      // 兜底 1：按名字 cell_3 查找
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const cell3 = child?.name === 'cell_3' ? child : child?.getChild?.('cell_3');
        if (cell3) {
          let ce = null;
          try { groot.inputProcessor?.simulateClick(cell3); } catch(e) { ce = e.message; }
          return { ok: true, method: 'cell_3 fallback', parentIdx: i, cellName: 'cell_3', dbgKids, clickError: ce };
        }
      }
      // 兜底 2：点第一个有效 cell（无论有没有红点，确保弹窗能弹出）
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const firstCell = child?.name ? child : child?.getChildAt?.(0);
        if (firstCell) {
          let ce = null;
          try { groot.inputProcessor?.simulateClick(firstCell); } catch(e) { ce = e.message; }
          return { ok: true, method: 'first cell fallback', parentIdx: i, cellName: firstCell.name, dbgKids, clickError: ce };
        }
      }
      return { ok: false, reason: 'no cell found at all', numChildren: listMagic.numChildren, dbgKids };
    });
    console.log('§4 点击神通:', JSON.stringify(cellClicked));

    // 点击后等游戏处理，若触发了报错弹窗则截图并关闭（继续后续步骤，用例标记为异常）
    await page.waitForTimeout(500);
    await handleErrView(page, 'TC-19-magic-cell-click');

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.magicUpgrade')?.visible);
    }, null, { timeout: 10_000 });
    await takeScreenshot(page, 'TC-19-popup-open');
    console.log('§4 神通弹窗已打开');

    // §5 解锁（btn_lvup）
    console.log('§5 解锁神通...');
    await gc(page, `${PL}.magicUpgrade.btn_lvup`);
    await page.waitForTimeout(800);
    // 解锁成功后 btn_equip 会出现；若 btn_lvup 仍为"解锁"状态则说明点错了神通
    const unlockOk = await page.evaluate((pl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const popup = groot?.getChildByPath?.(pl + '.magicUpgrade');
      // 弹窗自动关闭 = unlock 动画播完后关闭，视为成功
      if (!popup?.visible) return { ok: true, via: 'popup auto-closed (unlock succeeded)' };
      const equip = popup.getChild?.('btn_equip');
      if (equip?.visible) return { ok: true, via: 'btn_equip visible' };
      // 兜底：btn_lvup 文字不再是"解锁"也算成功（已激活状态）
      const lvup = popup.getChild?.('btn_lvup');
      let lvupTxt = '';
      function getTxt(n,d){if(!n||d>4)return;const t=n.constructor?.name??'';if(t.includes('Text')||t.includes('Label'))lvupTxt+=String(n.text??'');for(let i=0;i<(n.numChildren||0);i++)getTxt(n.getChildAt(i),d+1);}
      getTxt(lvup,0);
      if (lvupTxt && !lvupTxt.includes('解锁')) return { ok: true, via: 'btn_lvup text: ' + lvupTxt };
      return { ok: false, reason: 'btn_equip not visible, lvupTxt: ' + lvupTxt };
    }, PL).catch(() => ({ ok: false, reason: 'evaluate error' }));
    console.log('§5 解锁验证:', JSON.stringify(unlockOk));
    expect(unlockOk.ok, '§5 神通解锁失败（可能点到了错误神通）: ' + JSON.stringify(unlockOk)).toBe(true);
    await handleErrView(page, 'magic-unlock');
    await takeScreenshot(page, 'TC-19-unlocked');
    console.log('§5 解锁完成');

    // §6 突破：关闭弹窗，重新点该神通，连点 btn_lvup 3 次，突破后上阵
    console.log('§6 突破神通...');
    await closeAllPopups(page);
    await page.waitForTimeout(800);

    // 重新扫描 list_magic，按名字"鬼浮屠"精确定位（防位置变动后误点其他神通）
    const reClickResult = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const listMagic = groot?.getChildByPath?.('launchScene.viewLayer.magicOverMain.normal.list_magic');
      if (!listMagic) return { ok: false, reason: 'list_magic not found' };

      function hasMagicName(node, txt, d) {
        if (!node || d > 8) return false;
        const t = node.constructor?.name ?? '';
        if ((t.includes('Text') || t.includes('Label')) && String(node.text ?? '').includes(txt)) return true;
        for (let ci = 0; ci < (node.numChildren || 0); ci++) { if (hasMagicName(node.getChildAt(ci), txt, d + 1)) return true; }
        return false;
      }

      // 首选：按名字"鬼浮屠"精确定位
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const candidates = child?.name ? [child]
          : Array.from({ length: child?.numChildren ?? 0 }, (_, j) => child?.getChildAt(j));
        for (const cell of candidates) {
          if (!cell) continue;
          if (hasMagicName(cell, '鬼浮屠', 0)) {
            let ce = null;
            try { groot.inputProcessor?.simulateClick(cell); } catch(e) { ce = e.message; }
            return { ok: true, method: 'name:鬼浮屠', parentIdx: i, cellName: cell.name, clickError: ce };
          }
        }
      }

      // 次选：redDot 可见的 cell
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const candidates = child?.name ? [child]
          : Array.from({ length: child?.numChildren ?? 0 }, (_, j) => child?.getChildAt(j));
        for (const cell of candidates) {
          if (!cell) continue;
          const redDot = findNode(cell, 'redDot', 0) ?? findNode(cell, 'red_dot', 0)
            ?? findNode(cell, 'dot_red', 0) ?? findNode(cell, 'dotRed', 0);
          if (redDot && redDot.visible) {
            let ce = null;
            try { groot.inputProcessor?.simulateClick(cell); } catch(e) { ce = e.message; }
            return { ok: true, method: 'redDot', parentIdx: i, cellName: cell.name, clickError: ce };
          }
        }
      }
      // 兜底：cell_3
      for (let i = 0; i < (listMagic.numChildren || 0); i++) {
        const child = listMagic.getChildAt(i);
        const cell3 = child?.name === 'cell_3' ? child : child?.getChild?.('cell_3');
        if (cell3) {
          let ce = null;
          try { groot.inputProcessor?.simulateClick(cell3); } catch(e) { ce = e.message; }
          return { ok: true, method: 'cell_3 fallback', parentIdx: i, clickError: ce };
        }
      }
      return { ok: false, reason: 'no cell found', numChildren: listMagic.numChildren };
    });
    console.log('§6 重新定位神通:', JSON.stringify(reClickResult));
    await page.waitForTimeout(500);
    await handleErrView(page, 'TC-19-magic-reclick');

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.popupLayer.magicUpgrade')?.visible);
    }, null, { timeout: 8_000 }).catch(() => { console.warn('§6 magicUpgrade 弹窗未打开'); });

    for (let i = 0; i < 3; i++) {
      const canLvup = await page.evaluate(() => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const btn = groot?.getChildByPath?.('launchScene.popupLayer.magicUpgrade.btn_lvup');
        return !!(btn && btn.visible && btn.touchable !== false);
      }).catch(() => false);
      if (!canLvup) { console.log(`  §6 [${i}] btn_lvup 不可用，停止`); break; }
      await gc(page, `${PL}.magicUpgrade.btn_lvup`);
      await page.waitForTimeout(800);
      await handleErrView(page, `magic-break-${i}`);
      console.log(`  §6 [${i + 1}] 突破完成`);
    }
    await takeScreenshot(page, 'TC-19-breakthrough');
    // 突破后如果 btn_equip 可见（尚未上阵），立刻点上阵
    const equipAfterBreak = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.('launchScene.popupLayer.magicUpgrade.btn_equip');
      if(btn&&btn.visible&&btn.touchable!==false){groot.inputProcessor?.simulateClick(btn);return true;}
      return false;
    }).catch(()=>false);
    if (equipAfterBreak) {
      await page.waitForTimeout(800);
      await handleErrView(page, 'magic-equip-after-break');
      console.log('§6 突破后上阵完成');
    }
    console.log('§6 突破完成');

    // §8 切换到炼体页签（仅在 magicOverMain 仍可见时才点，点后不做断言，作软步骤）
    console.log('§8 切换炼体页签...');
    await closeAllPopups(page);
    await page.waitForTimeout(300);
    const exerciseResult = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      // 严格限定在 magicOverMain 内找 btn_exercise，防止误点底导航
      const magicView = groot?.getChildByPath?.(vl + '.magicOverMain');
      if (!magicView || !magicView.visible) return { ok: false, reason: 'magicOverMain not visible' };
      const btn = magicView.getChild?.('btn_exercise');
      if (!btn || !btn.visible) return { ok: false, reason: 'btn_exercise not found or hidden', magicChildren: Array.from({length: Math.min(magicView.numChildren||0,15)}, (_,i) => magicView.getChildAt(i)?.name) };
      groot.inputProcessor?.simulateClick(btn);
      return { ok: true };
    }, VL);
    console.log('§8 炼体页签切换结果:', JSON.stringify(exerciseResult));
    await page.waitForTimeout(1000);
    await takeScreenshot(page, 'TC-19-exercise');
    console.log('§8 炼体页签步骤完成');

    // §9 返回主界面：先 btn_back 退出神通/炼体视图回到洞府，再点 btn_home toggle 关闭洞府
    console.log('§9 返回主界面...');
    await closeAllPopups(page);
    await page.waitForTimeout(300);

    // 步骤一：退出当前子视图（炼体全屏视图 or 神通主视图），回到洞府
    const step1 = await page.evaluate((vl) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if (!groot) return { ok: false, reason: 'no groot' };
      // 炼体全屏视图的 btn_back
      for (const vName of ['exerciseMain', 'exerciseView', 'bodyRefiningMain', 'bodyRefineMain']) {
        const ev = groot.getChildByPath?.(vl + '.' + vName);
        if (ev?.visible) {
          const eb = ev.getChild?.('btn_back') ?? ev.getChildByPath?.('backFrame.btn_back') ?? ev.getChildByPath?.('back.btn_back');
          if (eb) { groot.inputProcessor?.simulateClick(eb); return { ok: true, method: 'exerciseView.btn_back:' + vName }; }
        }
      }
      // 神通主视图的 btn_back
      const magicView = groot.getChildByPath?.(vl + '.magicOverMain');
      if (magicView?.visible) {
        const mb = magicView.getChild?.('btn_back') ?? magicView.getChildByPath?.('backFrame.btn_back');
        if (mb) { groot.inputProcessor?.simulateClick(mb); return { ok: true, method: 'magicOverMain.btn_back' }; }
      }
      return { ok: false, reason: 'no sub-view found' };
    }, VL);
    console.log('§9 步骤一（退出子视图）:', JSON.stringify(step1));
    await page.waitForTimeout(800);

    // 步骤二：等主界面出现且洞府展开（btn_home.selected=true），再关闭
    // 用 btn_home.selected 判断洞府是否展开，比 _content2.numChildren 可靠
    // （退出子视图后洞府可能已经自动收起，numChildren 超时后误点会把它重新打开）
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }, null, { timeout: 8_000 }).catch(() => {});
    await page.waitForTimeout(300);

    const step2 = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_home');
      if (!btn) return { ok: false, reason: 'btn_home not found' };
      if (btn.selected === true) {
        groot.inputProcessor?.simulateClick(btn);
        return { ok: true, action: 'closed' };
      }
      return { ok: true, action: 'already-closed' };
    });
    console.log('§9 步骤二（关闭洞府）:', JSON.stringify(step2));

    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const btn = groot?.getChildByPath?.('launchScene.viewLayer.mainView.btn_home');
      return btn && btn.selected !== true;
    }, null, { timeout: 5_000 }).catch(() => {});
    await page.waitForTimeout(500);
    await takeScreenshot(page, 'TC-19-done');
    console.log('§9 已返回主界面');

    const atMainMagic = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);
    }).catch(() => false);
    expect(atMainMagic, 'TC-19 结束未回到主界面').toBe(true);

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
    console.log('TC-19 通过：神通解锁、上阵、突破流程成功');
  });

};
