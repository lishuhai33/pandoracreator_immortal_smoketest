#!/usr/bin/env node
/**
 * UI 操作录制工具 — record_ui.js
 *
 * 使用方式：
 *   node record_ui.js                        # 注册新账号进入游戏
 *   node record_ui.js --account tfuevgr      # 复用已有账号（不需要注册）
 *   node record_ui.js --no-login             # 游戏已在 7456 跑着，直接附加录制（不启动浏览器）
 *
 * 原理：
 *   1. 启动浏览器，完成【选服 → 注册/登录 → 进入游戏】
 *   2. 向游戏注入 Hook，劫持所��� FUI InputProcessor.touchBegan
 *      每次点击自动记录：节点路径、节点名、时间戳、点前/点后弹窗快照
 *   3. 你在游戏里随便操作，脚本每秒打印新增点击记录
 *   4. 按 Enter 结束录制，脚本自动生成 Playwright 用例骨架代码
 *      并保存到 reports/recorded_<timestamp>.js
 *
 * 输出文件：
 *   reports/recorded_<timestamp>.js   — 可直接放入 tests/features/ 的用例骨架
 *   reports/recorded_<timestamp>.json — 完整原始点击记录（含节点结构快照）
 */
'use strict';

const { chromium } = require('@playwright/test');
const fs   = require('fs');
const path = require('path');
const readline = require('readline');

// ── 参数 ─────────────────────────────────────────────────────────
const args      = process.argv.slice(2);
const getArg    = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i+1] : null; };
const hasFlag   = (f) => args.includes(f);
const ACCOUNT_ID  = getArg('--account');
const NO_LOGIN    = hasFlag('--no-login');
const SERVER_NAME = getArg('--server') || 'qa9';
const GAME_URL    = process.env.GAME_URL || 'http://localhost:7456';
const POLL_MS     = 800;   // 多久拉一次点击记录
const OUT_DIR     = path.join(__dirname, 'reports');

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });
const TS       = new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
const OUT_JSON = path.join(OUT_DIR, `recorded_${TS}.json`);
const OUT_JS   = path.join(OUT_DIR, `recorded_${TS}.js`);

// ── 注入到游戏内的 Hook 代码（只注入一次） ────────────────────────
// 双保险策略：
//   策略1 DOM touchstart（必然触发）+ GRoot.hitTest 识别节点
//   策略2 Hook FUI InputProcessor.touchBeginHandler（用 this._owner.hitTest 替代 evt.target）
const INJECT_HOOK = `
(function(){
  if(window.__FUI_RECORDER__) return 'already_injected';
  window.__FUI_RECORDER__ = { clicks: [], seqCounter: 0, domHookOk: false, fuiHookCount: 0 };

  // ── 工具函数 ──────────────────────────────────────────────────────
  function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}

  function getGroot(){
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist;while(groot?._parent)groot=groot._parent;
    return groot||null;
  }

  function getAllGroots(){
    const map=new Map();
    (function scan(r,d){
      if(!r||d>30)return;
      for(const c of(r._components||[])){
        if(c?.constructor?.name==='ScrollPane'){
          const o=c._owner;let root=o;while(root?._parent)root=root._parent;
          if(root)map.set(root.name??'__main__',root);
        }
      }
      for(const ch of(r.children||[]))scan(ch,d+1);
    })(window.cc.director.getScene(),0);
    return map;
  }

  function getFUIPath(node){
    const parts=[];let cur=node;let depth=0;
    while(cur&&depth<30){
      if(cur.name)parts.unshift(cur.name);
      cur=cur.parent;depth++;
    }
    const p=parts.join('.');
    const idx=p.indexOf('launchScene');
    return idx>=0?p.slice(idx):p;
  }

  function snapshotPopups(){
    try{
      const pl=getGroot()?.getChildByPath?.('launchScene.popupLayer');
      const vis=[];
      for(let i=0;i<(pl?.numChildren||0);i++){const c=pl.getChildAt(i);if(c?.visible&&c.name)vis.push(c.name);}
      return vis;
    }catch{return[];}
  }

  function snapshotViews(){
    try{
      const vl=getGroot()?.getChildByPath?.('launchScene.viewLayer');
      const vis=[];
      for(let i=0;i<(vl?.numChildren||0);i++){const c=vl.getChildAt(i);if(c?.visible&&c.name)vis.push(c.name);}
      return vis;
    }catch{return[];}
  }

  function getLabel(node){
    if(!node)return '';
    if(typeof node.title==='string'&&node.title)return node.title;
    if(typeof node.text==='string'&&node.text)return node.text;
    const lbl=node._components?.find(c=>/Label|Text/.test(c?.constructor?.name??''));
    if(lbl){const t=String(lbl.string||lbl.text||lbl._string||'').trim();if(t)return t;}
    for(let i=0;i<Math.min(node.numChildren||0,4);i++){const t=getLabel(node.getChildAt(i));if(t)return t;}
    return '';
  }

  function nodeInfo(node){
    if(!node)return null;
    const type=node._components?.map(c=>c?.constructor?.name).filter(Boolean).join('|')||node.constructor?.name||'';
    // ── 新增：FUI 类名（GButton / GImage / GList / GComponent 等）──────────
    const fuiType=node.constructor?.name||'';
    // 在父节点中的位置（无名节点靠此定位）
    let indexInParent=-1;
    if(node.parent){
      for(let i=0;i<(node.parent.numChildren||0);i++){
        if(node.parent.getChildAt(i)===node){indexInParent=i;break;}
      }
    }
    // ── 新增：检测路径中是否有无名祖先节点（getFUIPath 会静默跳过它们）──
    // 无名节点（如 GList 的 cell）会导致生成的 getChildByPath 路径不完整，
    // 写用例时会以为路径正确，实际运行时 getChild 返回 null
    let unnamedInPath=false;
    let _anc=node.parent;
    for(let _d=0;_d<20&&_anc;_d++,_anc=_anc.parent){
      if(!_anc.name){unnamedInPath=true;break;}
    }
    // ── 新增：检测直接父节点是否为 GList（虚拟列表 cell，路径不稳定）────
    const parentFuiType=node.parent?.constructor?.name||'';
    const inGList=parentFuiType==='GList';
    // ── 新增：检测是否为非交互节点（GImage 等 simulateClick 会静默失败）──
    const NON_INTERACTIVE=/^(GImage|GTextField|GRichTextField|GProgressBar|GGroup|GGraph)$/;
    const isNonInteractive=NON_INTERACTIVE.test(fuiType);
    // 子节点列表
    const children=[];
    for(let i=0;i<Math.min(node.numChildren||0,25);i++){
      const c=node.getChildAt(i);if(!c)continue;
      children.push({name:c.name||'',visible:!!c.visible,label:getLabel(c),
        type:c._components?.map(x=>x?.constructor?.name).filter(Boolean).join('|')||''});
    }
    // 兄弟节点（含无名的，按可见性过滤）
    const siblings=[];
    if(node.parent){
      for(let i=0;i<Math.min(node.parent.numChildren||0,30);i++){
        const s=node.parent.getChildAt(i);
        if(!s?.visible)continue;
        siblings.push({idx:i,name:s.name||'',label:getLabel(s)});
      }
    }
    // 父节点路径（不含自身，帮助无名节点定位）
    const parentPath=node.parent?getFUIPath(node.parent):'';
    return{
      name:node.name||'',
      path:getFUIPath(node),
      parentPath,
      indexInParent,
      type,
      fuiType,          // ← 新增：FUI 类名
      unnamedInPath,    // ← 新增：路径中是否有无名节点被跳过
      inGList,          // ← 新增：是否在 GList 的直接子节点位置
      isNonInteractive, // ← 新增：是否为非交互节点（GImage 等）
      label:getLabel(node),
      visible:!!node.visible,
      touchable:node.touchable,
      w:Math.round(node.width||0),h:Math.round(node.height||0),
      children,siblings,
    };
  }

  function pushClick(nodeOrNull,extra){
    const seq=++window.__FUI_RECORDER__.seqCounter;
    const rec={
      t:Date.now(),seq,
      node:nodeInfo(nodeOrNull),
      popupsBefore:snapshotPopups(),
      viewsBefore:snapshotViews(),
      popupsAfter:null,viewsAfter:null,
      ...extra,
    };
    window.__FUI_RECORDER__.clicks.push(rec);
    setTimeout(()=>{rec.popupsAfter=snapshotPopups();rec.viewsAfter=snapshotViews();},700);
  }

  // ── 策略1：DOM 事件监听（mousedown + touchstart 全覆盖）────────────
  try{
    function onDomInputStart(domEvt){
      try{
        // 300ms 内如果 FUI hook 已录到，跳过防重复
        const last=window.__FUI_RECORDER__.clicks[window.__FUI_RECORDER__.clicks.length-1];
        if(last&&Date.now()-last.t<300&&last.source==='fui')return;

        let clientX,clientY;
        if(domEvt.type==='touchstart'){
          const t=domEvt.changedTouches[0]||domEvt.touches[0];
          if(!t)return;
          clientX=t.clientX;clientY=t.clientY;
        }else{
          // mousedown / pointerdown
          if(domEvt.button!==undefined&&domEvt.button!==0)return; // 只处理左键
          clientX=domEvt.clientX;clientY=domEvt.clientY;
        }

        const canvas=document.getElementById('GameCanvas')||window.cc?.game?.canvas;
        const rect=canvas?.getBoundingClientRect();
        if(!rect)return;
        const sx=clientX-rect.left;
        const sy=clientY-rect.top;

        // 屏幕坐标 → 设计分辨率坐标 → FUI hitTest
        let hitNode=null;
        try{
          const groot=getGroot();
          if(groot){
            const dw=window.cc.view?.getDesignResolutionSize?.()?.width||720;
            const dh=window.cc.view?.getDesignResolutionSize?.()?.height||1280;
            const fx=sx*dw/rect.width;
            const fy=sy*dh/rect.height;
            const pt=new window.cc.Vec2(fx,fy);
            hitNode=groot.hitTest?.(pt,true)??groot.hitTest?.(pt)??groot._hitTest?.(pt,true)??groot._hitTest?.(pt)??null;
          }
        }catch{}

        pushClick(hitNode,{source:'dom',screenXY:{x:Math.round(sx),y:Math.round(sy)}});
      }catch(e){
        window.__FUI_RECORDER__.clicks.push({t:Date.now(),seq:++window.__FUI_RECORDER__.seqCounter,error:domEvt.type+':'+e.message,source:'dom'});
      }
    }
    // 同时监听 touch（触屏）和 mouse（鼠标）
    document.addEventListener('touchstart',onDomInputStart,{capture:true,passive:true});
    document.addEventListener('mousedown',onDomInputStart,{capture:true});
    window.__FUI_RECORDER__.domHookOk=true;
  }catch(e){
    window.__FUI_RECORDER__.domHookError=e.message;
  }

  // ── 策略2：Hook FUI InputProcessor（用 hitTest 替代 evt.target）────
  try{
    const ips=new Set();
    const groots=getAllGroots();
    for(const[,g]of groots){try{const ip=g?.inputProcessor;if(ip)ips.add(ip);}catch{}}

    let hookCount=0;
    for(const ip of ips){
      const proto=Object.getPrototypeOf(ip);
      if(!proto||proto.__FUI_HOOKED__)continue;
      const methodName=['touchBeginHandler','touchBegan','onTouchBegan','_touchBegan'].find(m=>typeof proto[m]==='function');
      if(!methodName)continue;
      const orig=proto[methodName];
      proto.__FUI_HOOKED__=true;
      proto[methodName]=function(evt,...rest){
        try{
          // CC 事件坐标 → GRoot.hitTest → 得到实际被点的 FUI 节点
          const loc=evt?.getLocation?.()??evt?.location??evt?._point??null;
          let hitNode=null;
          if(loc&&this._owner){
            hitNode=this._owner.hitTest?.(loc,true)??this._owner.hitTest?.(loc)??
                    this._owner._hitTest?.(loc,true)??this._owner._hitTest?.(loc)??null;
          }
          // 若 200ms 内已有 DOM 记录，直接升级它（避免重复，且 FUI 节点信息更准确）
          const last=window.__FUI_RECORDER__.clicks[window.__FUI_RECORDER__.clicks.length-1];
          if(last&&Date.now()-last.t<200&&last.source==='dom'){
            if(hitNode)last.node=nodeInfo(hitNode);
            last.source='fui';
            last.grootName=this._owner?.name??'';
          }else{
            pushClick(hitNode,{source:'fui',grootName:this._owner?.name??''});
          }
        }catch(e){
          window.__FUI_RECORDER__.clicks.push({t:Date.now(),seq:++window.__FUI_RECORDER__.seqCounter,error:'fui:'+e.message,source:'fui'});
        }
        return orig.apply(this,[evt,...rest]);
      };
      hookCount++;
    }
    window.__FUI_RECORDER__.fuiHookCount=hookCount;
  }catch(e){
    window.__FUI_RECORDER__.fuiHookError=e.message;
  }

  return 'recorder_ready:dom='+window.__FUI_RECORDER__.domHookOk+',fuiHooks='+window.__FUI_RECORDER__.fuiHookCount;
})()
`;

// ── 读取录制记录（每次只取新增部分） ─────────────────────────────
async function fetchNewClicks(page, lastSeq) {
  return page.evaluate((seq) => {
    const all = window.__FUI_RECORDER__?.clicks || [];
    return all.filter(c => (c.seq||0) > seq);
  }, lastSeq).catch(() => []);
}

// ── 生成 Playwright 用例骨架 ───────────────────────────────────
function generateTestCode(clicks, featureName) {
  const sanitized = (featureName || 'recorded').replace(/[^a-zA-Z0-9一-龥]/g, '_');
  const lines = [];

  lines.push(`/**`);
  lines.push(` * ${sanitized} — 录制生成的用例骨架`);
  lines.push(` * 录制时间：${new Date().toLocaleString('zh-CN')}`);
  lines.push(` * 共录制 ${clicks.length} 步操作`);
  lines.push(` *`);
  lines.push(` * 使用前请：`);
  lines.push(` *   1. 检查每步的节点路径是否正确（路径来自实际点击，可能含多余层级）`);
  lines.push(` *   2. 补充断言（expect）`);
  lines.push(` *   3. 移入 tests/features/ 目录并在 smoke.spec.js 中注册`);
  lines.push(` */`);
  lines.push(`const { gc, closeAllPopups, takeScreenshot } = require('../helpers');`);
  lines.push(``);
  lines.push(`const PL = 'launchScene.popupLayer';`);
  lines.push(`const VL = 'launchScene.viewLayer';`);
  lines.push(``);
  lines.push(`module.exports = function register(test, getPage, expect) {`);
  lines.push(`  test('${sanitized}', async () => {`);
  lines.push(`    const page = getPage();`);
  lines.push(`    const jsErrors = [];`);
  lines.push(`    page.on('pageerror', err => jsErrors.push(err.message));`);
  lines.push(``);

  // 计算两个数组的差集
  function diff(a, b) {
    const sa = new Set(a), sb = new Set(b);
    return { added: b.filter(x => !sa.has(x)), removed: a.filter(x => !sb.has(x)) };
  }

  clicks.forEach((click, idx) => {
    if (click.error) {
      lines.push(`    // [${idx+1}] 录制错误: ${click.error}`);
      return;
    }
    const n     = click.node;
    const step  = idx + 1;
    const label = n?.label ? ` "${n.label}"` : '';
    const pBef  = click.popupsBefore || [];
    const pAft  = click.popupsAfter  || [];
    const vBef  = click.viewsBefore  || [];
    const vAft  = click.viewsAfter   || [];
    const pd    = diff(pBef, pAft);
    const vd    = diff(vBef, vAft);
    const src   = click.source === 'fui' ? '' : ' [DOM]';

    lines.push(`    // ── §${step}${src} ${n?.name || (click.screenXY ? `坐标(${click.screenXY.x},${click.screenXY.y})` : '?')}${label} ──────────────────────`);

    // 弹窗/视图变化注释
    if (pd.added.length)   lines.push(`    // 点后出现弹窗: ${pd.added.join(', ')}`);
    if (pd.removed.length) lines.push(`    // 点后关闭弹窗: ${pd.removed.join(', ')}`);
    if (vd.added.length)   lines.push(`    // 点后出现视图: ${vd.added.join(', ')}`);
    if (vd.removed.length) lines.push(`    // 点后关闭视图: ${vd.removed.join(', ')}`);

    if (!n) {
      if (click.screenXY) {
        lines.push(`    // hitTest 未识别节点，屏幕坐标 (${click.screenXY.x}, ${click.screenXY.y})`);
        lines.push(`    // TODO: 手动确认该坐标对应的 FUI 节点`);
      } else {
        lines.push(`    // 节点信息缺失，跳过`);
      }
      lines.push(``);
      return;
    }

    // 子节点列表（帮助识别按钮名）
    const btnChildren = (n.children || []).filter(c => /GButton|GCheckBox/.test(c.type) && c.visible);
    if (btnChildren.length) {
      const btnNames = btnChildren.map(c => c.label ? `${c.name||'?'}("${c.label}")` : (c.name||'?')).join(', ');
      lines.push(`    // 子节点中的按钮: ${btnNames}`);
    } else if ((n.children || []).length > 0) {
      const childNames = n.children.slice(0, 8).map(c => c.name||'(unnamed)').join(', ');
      lines.push(`    // 子节点: ${childNames}${n.children.length > 8 ? '...' : ''}`);
    }
    // 父节点路径 + 兄弟节点（无名节点的参考）
    if (!n.name && n.parentPath) {
      lines.push(`    // 父节点路径: ${n.parentPath}  |  当前节点 indexInParent=${n.indexInParent}`);
      const sibStrs = (n.siblings||[]).slice(0,6).map(s=>s.label?`[${s.idx}]${s.name||'?'}("${s.label}")`:`[${s.idx}]${s.name||'?'}`).join(', ');
      if (sibStrs) lines.push(`    // 可见兄弟: ${sibStrs}`);
    }

    // 构造点击代码，按路径前缀分类
    let fuiPath = n.path || '';

    // 判断节点属于哪个 groot
    const isDebugRoot  = fuiPath.startsWith('DebugRoot');         // GM 调试工具，生成注释
    const isMainGroot  = fuiPath.includes('launchScene');         // 主 groot
    const isIndepGroot = !isDebugRoot && !isMainGroot && fuiPath; // 独立 groot（loader_home 等）
    // 主 groot 路径：只保留 launchScene 之后的部分
    if (isMainGroot) {
      const lsIdx = fuiPath.indexOf('launchScene');
      fuiPath = fuiPath.slice(lsIdx);
    }

    const isPopupClose = /close|Close|btnClose|btn_close/i.test(n.name);
    const isBtn        = /GButton|GCheckBox|GRadioButton/.test(n.type);
    const hasNoName    = !n.name;

    // ── 新增：判断是否需要改用 touchscreen.tap ────────────────────────────
    // 两种情况必须用 tap 而不是 simulateClick：
    //   1. 非交互节点（GImage / GTextField 等）：simulateClick 静默失败
    //   2. 路径中有无名祖先节点（GList cell 等）：getChildByPath 路径不完整
    const needsTap = !!(n.isNonInteractive || n.unnamedInPath);

    if (isDebugRoot) {
      // GM 工具操作 → 生成 TODO 注释，实际测试用 gmAddReward() 替代
      lines.push(`    // [GM操作] ${n.label || n.name || '?'} — 录制期间的GM工具点击，请替换为 gmAddReward(page, {...})`);
    } else if (isPopupClose) {
      lines.push(`    await closeAllPopups(page);`);
    } else if (needsTap) {
      // ── 用屏幕坐标 tap，并附上警告说明原因 ──────────────────────────────
      if (n.isNonInteractive) {
        lines.push(`    // ⚠ 被点节点 "${n.name || '(无名)'}" 是 ${n.fuiType}（非交互节点），simulateClick 无效`);
        lines.push(`    //   已自动改为屏幕坐标 tap。如需点击其父容器，请手动调整路径。`);
      }
      if (n.unnamedInPath) {
        lines.push(`    // ⚠ 路径中有无名祖先节点（GList cell / 动态列表项等），getChildByPath 路径不完整`);
        lines.push(`    //   实际层级: ${n.parentPath || '?'} → [无名节点] → ${n.name || '?'}`);
        lines.push(`    //   已改用屏幕坐标 tap。如需稳定访问，请手动遍历 GList.getChildAt() 找到目标格。`);
        if (n.inGList) {
          lines.push(`    //   注意：此节点在 GList（虚拟列表）内，cell 会被回收复用，坐标点击比路径更可靠`);
        }
      }
      if (click.screenXY) {
        lines.push(`    // FUI 路径参考: ${fuiPath}  |  fuiType: ${n.fuiType}`);
        lines.push(`    await page.touchscreen.tap(${click.screenXY.x}, ${click.screenXY.y});`);
      } else {
        lines.push(`    // TODO: 无屏幕坐标，请手动确认点击坐标  |  fuiType: ${n.fuiType}`);
        lines.push(`    // FUI 路径参考: ${fuiPath}`);
      }
    } else if (isIndepGroot && !hasNoName) {
      const grootName = fuiPath.split('.')[0]; // 取第一段作为 groot 名
      const pathInGroot = fuiPath.slice(grootName.length + 1); // groot 名之后的路径

      // loader_home 是 mainView 下的 GLoader（非独立 groot），内容在 _content2 里
      // btn_2=坐骑 btn_3=宠物/道侣 btn_4=神通；通过主 groot CC 树访问，不能扫 ScrollPane
      const VL_INNER = 'launchScene.viewLayer';
      if (grootName === 'loader_home') {
        const topBtn  = pathInGroot.split('.')[0]; // e.g. "btn_2"
        const subPath = pathInGroot.split('.').slice(1).join('.'); // e.g. "comTouch" or ""
        lines.push(`    // ⚠ loader_home 是 GLoader（不是独立groot），内容在 _content2 里，不能用 ScrollPane 扫描`);
        lines.push(`    //   坐骑=btn_2 宠物/道侣=btn_3 神通=btn_4；参考 magic.js §3 的写法`);
        lines.push(`    await page.evaluate(() => {`);
        lines.push(`      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}`);
        lines.push(`      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;`);
        lines.push(`      let groot=glist;while(groot?._parent)groot=groot._parent;`);
        lines.push(`      const lhNode=groot?.getChildByPath?.('${VL_INNER}.mainView.loader_home');`);
        lines.push(`      const btn=lhNode?._content2?.getChild?.('${topBtn}');`);
        const targetExpr = subPath ? `btn?.getChild?.('${subPath}')??btn` : `btn?.getChild?.('comTouch')??btn`;
        lines.push(`      const target=${targetExpr};`);
        lines.push(`      if(target)groot.inputProcessor?.simulateClick(target);`);
        lines.push(`    });`);
      } else {
        // 其他独立 groot（loader_talisman / loader_shenyou 等）：扫 ScrollPane
        lines.push(`    await page.evaluate(() => {`);
        lines.push(`      // 独立 groot: ${grootName}`);
        lines.push(`      const gmap=new Map();`);
        lines.push(`      (function scan(r,d){if(!r||d>30)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root)gmap.set(root.name??'',root);}}for(const ch of(r.children||[]))scan(ch,d+1);})(window.cc.director.getScene(),0);`);
        lines.push(`      const g=gmap.get('${grootName}');`);
        lines.push(`      const node=g?.getChildByPath?.('${pathInGroot}');`);
        lines.push(`      if(node)g.inputProcessor?.simulateClick(node);`);
        lines.push(`    });`);
      }
    } else if (isMainGroot && isBtn && !hasNoName) {
      lines.push(`    await gc(page, '${fuiPath}');`);
    } else if (isMainGroot && !hasNoName) {
      lines.push(`    await page.evaluate(() => {`);
      lines.push(`      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}`);
      lines.push(`      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;`);
      lines.push(`      let groot=glist;while(groot?._parent)groot=groot._parent;`);
      lines.push(`      const node=groot?.getChildByPath?.('${fuiPath}');`);
      lines.push(`      if(node)groot.inputProcessor?.simulateClick(node);`);
      lines.push(`    });`);
    } else if (n.parentPath && n.indexInParent >= 0) {
      // 无名节点：用父路径 + getChildAt 访问
      const pPath = n.parentPath;
      const pIsMain  = pPath.includes('launchScene');
      const pIsDebug = pPath.startsWith('DebugRoot');
      const pIsIndep = !pIsDebug && !pIsMain && pPath;
      if (pIsDebug) {
        lines.push(`    // [GM操作] 无名节点 indexInParent=${n.indexInParent} label="${n.label||''}" — 请替换为 gmAddReward(page, {...})`);
      } else {
        const fuiParent = pIsMain ? pPath.slice(pPath.indexOf('launchScene')) : pPath;
        const grootName = pIsIndep ? pPath.split('.')[0] : null;
        const pathInGroot = grootName ? pPath.slice(grootName.length + 1) : null;
        lines.push(`    await page.evaluate(() => {`);
        lines.push(`      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}`);
        lines.push(`      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;`);
        lines.push(`      let groot=glist;while(groot?._parent)groot=groot._parent;`);
        if (pIsIndep) {
          lines.push(`      // 独立 groot: ${grootName}`);
          lines.push(`      const gmap=new Map();(function scan(r,d){if(!r||d>30)return;for(const c of(r._components||[])){if(c?.constructor?.name==='ScrollPane'){const o=c._owner;let root=o;while(root?._parent)root=root._parent;if(root)gmap.set(root.name??'',root);}}for(const ch of(r.children||[]))scan(ch,d+1);})(window.cc.director.getScene(),0);`);
          lines.push(`      const g=gmap.get('${grootName}');`);
          lines.push(`      const parent=g?.getChildByPath?.('${pathInGroot}');`);
          lines.push(`      const node=parent?.getChildAt?.(${n.indexInParent});  // label="${n.label||''}"`);
          lines.push(`      if(node)g.inputProcessor?.simulateClick(node);`);
        } else {
          lines.push(`      const parent=groot?.getChildByPath?.('${fuiParent}');`);
          lines.push(`      const node=parent?.getChildAt?.(${n.indexInParent});  // label="${n.label||''}"`);
          lines.push(`      if(node)groot.inputProcessor?.simulateClick(node);`);
        }
        lines.push(`    });`);
      }
    } else if (n.label) {
      lines.push(`    // 兜底：label="${n.label}" 路径未知，请手动确认`);
    }

    // 等待弹窗出现的断言模板
    if (pd.added.length) {
      const popup = pd.added[0];
      lines.push(`    await page.waitForFunction(() => {`);
      lines.push(`      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}`);
      lines.push(`      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;`);
      lines.push(`      let groot=glist;while(groot?._parent)groot=groot._parent;`);
      lines.push(`      return !!(groot?.getChildByPath?.('launchScene.popupLayer.${popup}')?.visible);`);
      lines.push(`    }, null, { timeout: 10_000 });`);
    }
    if (vd.added.length && vd.added[0] !== 'mainView') {
      const view = vd.added[0];
      lines.push(`    await page.waitForFunction(() => {`);
      lines.push(`      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}`);
      lines.push(`      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;`);
      lines.push(`      let groot=glist;while(groot?._parent)groot=groot._parent;`);
      lines.push(`      return !!(groot?.getChildByPath?.('launchScene.viewLayer.${view}')?.visible);`);
      lines.push(`    }, null, { timeout: 10_000 });`);
    }

    lines.push(`    await page.waitForTimeout(500);`);
    lines.push(`    await takeScreenshot(page, 'step-${step}-${n.name}');`);
    lines.push(``);
  });

  lines.push(`    // ── 最终断言：回到主界面 ───────────────────────────`);
  lines.push(`    const atMain = await page.evaluate(() => {`);
  lines.push(`      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}`);
  lines.push(`      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;`);
  lines.push(`      let groot=glist;while(groot?._parent)groot=groot._parent;`);
  lines.push(`      return !!(groot?.getChildByPath?.('launchScene.viewLayer.mainView')?.visible);`);
  lines.push(`    }).catch(()=>false);`);
  lines.push(`    expect(atMain, '未回到主界面').toBe(true);`);
  lines.push(``);
  lines.push(`    page.removeAllListeners('pageerror');`);
  lines.push(`    const fatal = jsErrors.filter(m => /Uncaught|TypeError|ReferenceError/i.test(m) && !/warn/i.test(m));`);
  lines.push(`    expect(fatal, \`JS 崩溃: \${fatal.join('\\n')}\`).toHaveLength(0);`);
  lines.push(`    console.log('${sanitized} 通过');`);
  lines.push(`  });`);
  lines.push(`};`);

  return lines.join('\n');
}

// ── 登录流程（与 smoke.spec.js 保持一致） ────────────────────────
async function loginAndEnterGame(page, accountId) {
  console.log(`\n[Login] 等待选服界面 (server=${SERVER_NAME})...`);
  await page.waitForFunction((sName) => {
    try{
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      if(!glist?.numItems)return false;
      for(let i=0;i<glist.numItems;i++){if(glist.getChildAt(i)?.getChild?.('name')?.text===sName)return true;}
      return false;
    }catch{return false;}
  }, SERVER_NAME, { timeout: 90_000 });
  console.log('[Login] 选服列表就绪');

  // 选服（重试 3 次）
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.evaluate((sName) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      for(let i=0;i<(glist?.numItems||0);i++){
        const item=glist.getChildAt(i);
        if(item?.getChild?.('name')?.text===sName){item._node.emit('fui_click',item._node);return;}
      }
    }, SERVER_NAME);
    await page.waitForTimeout(600);
    const sel = await page.evaluate(() => {
      try{
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const sp=findNode(window.cc.director.getScene(),'serverPanel',0);
        return findNode(findNode(sp,'n4',0),'name',0)?._components?.find(c=>c?.constructor?.name==='Label')?.string??null;
      }catch{return null;}
    }).catch(() => null);
    if (sel === SERVER_NAME) { console.log(`[Login] 选服确认: ${SERVER_NAME}`); break; }
    console.warn(`[Login] 选服失败(当前=${sel})，重试 ${attempt+1}/3`);
  }

  // 点 START
  await page.evaluate(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    glist?._parent?._parent?.getChild?.('btnStart')?._node?.emit('fui_click');
  });
  await page.waitForTimeout(1500);

  // 等注册弹窗或主界面
  const state = await page.waitForFunction(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist;while(groot?._parent)groot=groot._parent;
    const reg=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup');
    const main=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
    if(reg?.visible)return 'register';
    if(main?.visible)return 'main';
    return false;
  }, null, { timeout: 30_000 }).then(h => h.jsonValue()).catch(() => 'main');

  if (state === 'register') {
    const name = accountId || ('t' + Math.random().toString(36).slice(2,8));
    console.log(`[Login] 注册账号: ${name}`);
    await page.evaluate((n) => {
      function findNode(r,nm,d){if(!r||d>14)return null;if(r.name===nm)return r;for(const c of(r.children||[])){const f=findNode(c,nm,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const inp=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
      if(inp)inp.text=n;
    }, name);
    await page.waitForTimeout(300);
    await page.evaluate((n) => {
      const dv=_G?.gameInstance?.getInjector?.()?.getInstance?.('DevLogin');
      if(dv)dv.requestRegister({accountId:n,password:'1'});
    }, name).catch(() => {});
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>30)return null;if(r.name===n&&r.active)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      return !findNode(window.cc?.director?.getScene(),'inputName',0);
    }, { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      glist?._parent?._parent?.getChild?.('btnEnterGame')?._node?.emit('fui_click');
    }).catch(() => {});
  }

  // 等主界面稳定
  await page.waitForFunction(() => {
    function findNode(r,n,d){if(!r||d>12)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    return !findNode(window.cc?.director?.getScene(),'loginMainView',0)?.active;
  }, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(2500);

  // 关闭启动弹窗
  for (let i = 0; i < 6; i++) {
    const closed = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let cnt=0;
      for(let j=(pl?.numChildren||0)-1;j>=0;j--){
        const p=pl.getChildAt(j);
        if(!p?.visible)continue;
        for(const n of['closeBtn','btn_close','btnClose','close','btn_x','btnX']){
          const b=p.getChild?.(n);if(b?.visible){groot.inputProcessor?.simulateClick(b);cnt++;break;}
        }
      }
      return cnt;
    }).catch(() => 0);
    if (closed === 0) break;
    await page.waitForTimeout(700);
  }
  console.log('[Login] 进入主界面完成 ✓');
}

// ── 主函数 ────────────────────────────────────────────────────────
(async () => {
  const banner = (s) => console.log('\n' + '═'.repeat(58) + '\n ' + s + '\n' + '═'.repeat(58));

  banner('Pandora UI 操作录制工具');
  console.log(`游戏地址: ${GAME_URL}`);
  console.log(`输出文件: ${OUT_JS}`);
  console.log(`         ${OUT_JSON}`);

  let browser, page;

  if (NO_LOGIN) {
    // 附加到已有浏览器（需要游戏在 localhost:7456 运行，浏览器开着）
    banner('模式：附加到已运行浏览器');
    browser = await chromium.connectOverCDP(`http://localhost:9222`).catch(() => null);
    if (!browser) {
      console.error('[错误] 无法连接 CDP (localhost:9222)。请用 --remote-debugging-port=9222 启动 Chrome，或不加 --no-login 让脚本自己启动浏览器');
      process.exit(1);
    }
    const [ctx] = browser.contexts();
    [page] = ctx.pages();
  } else {
    // 自己启动浏览器 + 完整登录流程
    browser = await chromium.launch({
      headless: false,
      devtools: true,
      args: ['--touch-events=enabled'],
    });
    const ctx = await browser.newContext({
      viewport: { width: 720, height: 1000 },
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36',
    });
    page = await ctx.newPage();

    // 屏蔽 deprecated 警告噪音
    page.on('console', msg => {
      if (msg.type() === 'error') console.log(`[游戏错误] ${msg.text().slice(0,100)}`);
    });

    await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const splash=document.getElementById('splash');
      if(!splash)return true;
      const s=window.getComputedStyle(splash);
      return s.display==='none'||s.visibility==='hidden'||s.opacity==='0';
    }, { timeout: 90_000 });

    await loginAndEnterGame(page, ACCOUNT_ID);
  }

  // ── 注入 Hook ──────────────────────────────────────────────────
  banner('注入点击录制 Hook...');
  const hookResult = await page.evaluate(INJECT_HOOK).catch(e => 'error:' + e.message);
  console.log(`Hook 结果: ${hookResult}`);

  if (!/recorder_ready/.test(hookResult)) {
    console.warn('[警告] Hook 注入可能未成功，尝试继续...');
  } else {
    // 打印简要状态
    const st = await page.evaluate(() => ({
      domHookOk: window.__FUI_RECORDER__?.domHookOk,
      fuiHookCount: window.__FUI_RECORDER__?.fuiHookCount,
      domHookError: window.__FUI_RECORDER__?.domHookError,
      fuiHookError: window.__FUI_RECORDER__?.fuiHookError,
    })).catch(() => ({}));
    console.log(`  DOM 监听: ${st.domHookOk ? '成功' : '失败'+(st.domHookError?'('+st.domHookError+')':'')}  |  FUI 钩子: ${st.fuiHookCount} 个${st.fuiHookError?' (错误:'+st.fuiHookError+')':''}`);
    if (!st.domHookOk && st.fuiHookCount === 0) {
      console.warn('[警告] 两种监听均失败，点击将无法被录制！请确认游戏已完全加载后重试。');
    } else if (!st.domHookOk) {
      console.warn('[注意] DOM 监听失败，仅靠 FUI 钩子录制（可能漏掉部分点击）');
    } else if (st.fuiHookCount === 0) {
      console.log('[注意] FUI 钩子未找到，使用 DOM 监听（节点识别精度依赖 hitTest）');
    }
  }

  // ── 提示用户开始操作 ───────────────────────────────────────────
  banner('🎮  准备就绪！请在游戏里操作你想录制的流程');
  console.log('  • 每次点击都会被记录（节点名、路径、前后弹窗变化）');
  console.log('  • 录制完成后，回到这个终端按 Enter 键结束并生成用例');
  console.log('  • 随时可以 Ctrl+C 强制退出（不会生成文件）');
  console.log('');

  // ── 实时打印新增点击 ───────────────────────────────────────────
  const allClicks = [];
  let lastSeq = 0;
  let pollTimer;

  function startPolling() {
    pollTimer = setInterval(async () => {
      try {
        const newClicks = await fetchNewClicks(page, lastSeq);
        for (const click of newClicks) {
          allClicks.push(click);
          lastSeq = Math.max(lastSeq, click.seq || 0);
          if (click.error) {
            console.log(`  [${click.seq||'?'}] 错误: ${click.error}`);
          } else {
            const n    = click.node;
            const src  = click.source === 'fui' ? '[FUI]' : '[DOM]';
            const nm   = n?.name || (click.screenXY ? `坐标(${click.screenXY.x},${click.screenXY.y})` : '?');
            const lbl  = n?.label ? ` "${n.label}"` : '';
            const ftype = n?.fuiType ? ` [${n.fuiType}]` : '';
            const warn  = n?.isNonInteractive ? ' ⚠非交互' : (n?.unnamedInPath ? ' ⚠含无名祖先' : (n?.inGList ? ' ⚠GList内' : ''));
            const path = n?.path ? `  @ ${n.path}` : (click.screenXY ? '' : '  @ (路径未知)');
            const popChg = [];
            const added   = (click.popupsAfter||[]).filter(p=>!(click.popupsBefore||[]).includes(p));
            const removed = (click.popupsBefore||[]).filter(p=>!(click.popupsAfter||[]).includes(p));
            if (added.length)   popChg.push(`+弹窗:${added.join(',')}`);
            if (removed.length) popChg.push(`-弹窗:${removed.join(',')}`);
            const vAdded   = (click.viewsAfter||[]).filter(v=>!(click.viewsBefore||[]).includes(v));
            const vRemoved = (click.viewsBefore||[]).filter(v=>!(click.viewsAfter||[]).includes(v));
            if (vAdded.length)   popChg.push(`+视图:${vAdded.join(',')}`);
            if (vRemoved.length) popChg.push(`-视图:${vRemoved.join(',')}`);
            const chgStr = popChg.length ? `  → ${popChg.join(' ')}` : '';
            console.log(`  [${click.seq}] ${src} ${nm}${ftype}${lbl}${warn}${path}${chgStr}`);
          }
        }
      } catch { /* 页面关闭时忽略 */ }
    }, POLL_MS);
  }

  startPolling();

  // ── 等用户按 Enter ─────────────────────────────────────────────
  await new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin });
    rl.once('line', () => { rl.close(); resolve(); });
    // 兼容管道模式：stdin 关闭时也退出
    process.stdin.once('end', () => { rl.close(); resolve(); });
  });

  clearInterval(pollTimer);

  // 最后再拉一次，确保最后几次点击（含 600ms 延迟快照）都已完成
  await page.waitForTimeout(700).catch(() => {});
  const finalClicks = await fetchNewClicks(page, lastSeq).catch(() => []);
  for (const c of finalClicks) { allClicks.push(c); }

  banner(`录制完成，共 ${allClicks.length} 步操作`);

  if (allClicks.length === 0) {
    console.log('[提示] 没有录到任何点击，请检查 Hook 是否正常注入。');
    await browser.close().catch(() => {});
    process.exit(0);
  }

  // 打印完整摘要
  console.log('\n── 操作摘要 ──────────────────────────────────────────');
  allClicks.forEach((c, i) => {
    if (c.error) { console.log(`  ${i+1}. [错误] ${c.error}`); return; }
    const n = c.node;
    const label = n?.label ? ` "${n.label}"` : '';
    console.log(`  ${i+1}. ${n?.name||'?'}${label}`);
    console.log(`      路径: ${n?.path||'?'}`);
    if (c.popupsBefore?.length || c.popupsAfter?.length) {
      console.log(`      弹窗前: [${(c.popupsBefore||[]).join(', ')}]`);
      console.log(`      弹窗后: [${(c.popupsAfter||[]).join(', ')}]`);
    }
    if (c.viewsBefore?.join(',') !== c.viewsAfter?.join(',')) {
      console.log(`      视图前: [${(c.viewsBefore||[]).join(', ')}]`);
      console.log(`      视图后: [${(c.viewsAfter||[]).join(', ')}]`);
    }
  });

  // 询问用例名
  const featureName = await new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('\n请输入用例名称（中英文均可，如"宠物捕捉"）：', (ans) => {
      rl.close(); resolve(ans.trim() || 'recorded');
    });
    // 管道模式直接用默认名
    process.stdin.once('end', () => { rl.close(); resolve('recorded'); });
  });

  // 保存 JSON
  fs.writeFileSync(OUT_JSON, JSON.stringify({ featureName, clicks: allClicks }, null, 2), 'utf8');
  console.log(`\nJSON 已保存: ${OUT_JSON}`);

  // 生成 JS 代码
  const code = generateTestCode(allClicks, featureName);
  fs.writeFileSync(OUT_JS, code, 'utf8');
  console.log(`JS 骨架已保存: ${OUT_JS}`);

  // 打印生成的代码
  console.log('\n── 生成代码预览 ─────────────────────────────────────');
  console.log(code);
  console.log('─────────────────────────────────────────────────────');
  console.log(`\n✓ 完成！将 ${path.basename(OUT_JS)} 复制到 tests/features/ 后在 smoke.spec.js 中注册即可。`);

  await browser.close().catch(() => {});
})().catch(e => {
  console.error('\n[错误]', e.message);
  process.exit(1);
});
