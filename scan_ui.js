#!/usr/bin/env node
/**
 * UI 扫描工具 — scan_ui.js
 *
 * 用途：在写新用例前，扫描任意 FUI 节点树，输出完整的子节点结构、
 *       按钮/标签名称、可见性、selected 状态等，方便确认节点路径。
 *
 * 使用方式：
 *   node scan_ui.js                         # 扫主界面 mainView
 *   node scan_ui.js --path "launchScene.popupLayer.gameSettingPopup"
 *   node scan_ui.js --click "launchScene.viewLayer.mainView.btn_setting" --then-scan "launchScene.popupLayer"
 *   node scan_ui.js --list-groots           # 列出所有 FUI groot 根节点
 *   node scan_ui.js --dump-popups           # 列出 popupLayer 所有可见弹窗及其子节点
 *   node scan_ui.js --account myAccountId   # 指定账号（默认随机新账号）
 *
 * 说明：
 *   脚本会自动完成【选服 → 登录/注册 → 进入游戏】流程，
 *   然后执行扫描并将结果输出到终端和 reports/scan_ui_result.json。
 *   扫描结果同时打印到终端（可直接看），适合开发时快速定位节点路径。
 */

'use strict';
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// ── 命令行参数解析 ──────────────────────────────────────────────
const args = process.argv.slice(2);
const getArg  = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null; };
const hasFlag = (flag) => args.includes(flag);

const GAME_URL    = process.env.GAME_URL || 'http://localhost:7456';
const SCAN_PATH   = getArg('--path');           // 要扫描的节点路径（FUI getChildByPath）
const CLICK_PATH  = getArg('--click');          // 先点击此路径的按钮，再扫描
const THEN_SCAN   = getArg('--then-scan');      // 点击后扫描此路径（配合 --click 使用）
const ACCOUNT_ID  = getArg('--account');        // 指定登录账号（留空则注册新账号）
const DEPTH       = parseInt(getArg('--depth') || '4', 10); // 扫描深度（默认 4 层）
const LIST_GROOTS = hasFlag('--list-groots');   // 列出所有 groot 根节点
const DUMP_POPUPS = hasFlag('--dump-popups');   // 列出 popupLayer 所有可见弹窗
const WAIT_POPUP  = getArg('--wait-popup');     // 等待指定名字弹窗出现后自动 dump（最长 5 分钟）
const WAIT_MS     = parseInt(getArg('--wait') || '1500', 10); // 点击后等待时间(ms)
const SERVER_NAME = getArg('--server') || 'lidongliang1';

const OUT_DIR  = path.join(__dirname, 'reports');
const OUT_FILE = path.join(OUT_DIR, 'scan_ui_result.json');

// ── 工具：漂亮打印 FUI 树 ─────────────────────────────────────
function printTree(node, indent = '', isLast = true) {
  if (!node) return;
  const branch = indent + (indent ? (isLast ? '└─ ' : '├─ ') : '');
  const vis   = node.visible ? '' : ' [hidden]';
  const touch = node.touchable === false ? ' [no-touch]' : '';
  const sel   = node.selected !== undefined ? (node.selected ? ' [ON]' : ' [OFF]') : '';
  const sz    = node.w || node.h ? ` (${node.w}×${node.h})` : '';
  const pos   = ` @(${node.x},${node.y})`;
  const type  = node.type ? ` <${node.type}>` : '';
  let label   = '';
  if (node.labels?.length) label = ' "' + node.labels.map(l => l.text).join(' / ') + '"';
  const flag  = node.__content2__ ? ' [_content2]' : '';

  console.log(`${branch}${node.name}${type}${vis}${touch}${sel}${sz}${pos}${label}${flag}`);

  const children = node.children || [];
  const childIndent = indent + (indent ? (isLast ? '   ' : '│  ') : '');
  children.forEach((child, i) => {
    printTree(child, childIndent, i === children.length - 1);
  });
}

// ── 登录流程 ────────────────────────────────────────────────────
async function loginAndEnterGame(page, accountId) {
  console.log(`\n[Login] 等待选服界面... (server=${SERVER_NAME})`);

  // 等选服列表
  await page.waitForFunction((sName) => {
    try {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      if(!glist?.numItems)return false;
      for(let i=0;i<glist.numItems;i++){if(glist.getChildAt(i)?.getChild?.('name')?.text===sName)return true;}
      return false;
    } catch{return false;}
  }, SERVER_NAME, { timeout: 90_000 });
  console.log('[Login] 选服列表已就绪');

  // 选服（最多重试 3 次）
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
      try {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const sp=findNode(window.cc.director.getScene(),'serverPanel',0);
        return findNode(findNode(sp,'n4',0),'name',0)?._components?.find(c=>c?.constructor?.name==='Label')?.string??null;
      } catch{return null;}
    }).catch(() => null);
    if (sel === SERVER_NAME) { console.log(`[Login] 选服已确认: ${SERVER_NAME}`); break; }
    console.warn(`[Login] 选服验证失败(当前=${sel})，重试 ${attempt + 1}/3`);
  }

  // 点 START
  await page.evaluate(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    glist?._parent?._parent?.getChild?.('btnStart')?._node?.emit('fui_click');
  });
  await page.waitForTimeout(1500);

  // 等注册弹窗或直接进入游戏
  const needRegister = await page.waitForFunction(() => {
    function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
    let groot=glist;while(groot?._parent)groot=groot._parent;
    // 注册弹窗 or 已进入主界面
    const regPopup=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup');
    const atMain=groot?.getChildByPath?.('launchScene.viewLayer.mainView');
    if(regPopup?.visible)return 'register';
    if(atMain?.visible)return 'main';
    return false;
  }, null, { timeout: 30_000 }).then(h => h.jsonValue()).catch(() => 'main');

  if (needRegister === 'register') {
    // 注册新账号或登录老账号
    const name = accountId || ('t' + Math.random().toString(36).slice(2, 8));
    console.log(`[Login] 注册/登录账号: ${name}`);
    await page.evaluate((n) => {
      function findNode(r,d2,d){if(!r||d>14)return null;if(r.name===d2)return r;for(const c of(r.children||[])){const f=findNode(c,d2,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const inp=groot?.getChildByPath?.('launchScene.popupLayer.loginRegisterPopup.inputName');
      if(inp)inp.text=n;
    }, name);
    await page.waitForTimeout(300);
    await page.evaluate((n) => {
      const injector=_G?.gameInstance?.getInjector?.();
      const devLogin=injector?.getInstance?.('DevLogin');
      if(devLogin)devLogin.requestRegister({accountId:n,password:'1'});
    }, name).catch(() => {});

    // 等注册弹窗消失
    await page.waitForFunction(() => {
      function findNode(r,n,d){if(!r||d>30)return null;if(r.name===n&&r.active)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      return !findNode(window.cc?.director?.getScene(),'inputName',0);
    }, { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(500);

    // 点进入游戏
    await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      glist?._parent?._parent?.getChild?.('btnEnterGame')?._node?.emit('fui_click');
    }).catch(() => {});
    console.log(`[Login] 已使用账号: ${name}`);
  }

  // 等主界面稳定
  await page.waitForFunction(() => {
    function findNode(r,n,d){if(!r||d>12)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
    return !findNode(window.cc?.director?.getScene(),'loginMainView',0)?.active;
  }, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(3000);

  // 关闭启动弹窗（签到、公告等）
  let closeRound = 0;
  while (closeRound < 5) {
    const closed = await page.evaluate(() => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      let count=0;
      for(let i=(pl?.numChildren||0)-1;i>=0;i--){
        const popup=pl.getChildAt(i);
        if(!popup?.visible)continue;
        for(const n of['closeBtn','btn_close','btnClose','close','btn_x','btnX']){
          const btn=popup.getChild?.(n);
          if(btn?.visible){groot.inputProcessor?.simulateClick(btn);count++;break;}
        }
      }
      return count;
    }).catch(() => 0);
    if (closed === 0) break;
    await page.waitForTimeout(600);
    closeRound++;
  }

  console.log('[Login] 已进入主界面 ✓');
}

// ── 主函数 ──────────────────────────────────────────────────────
(async () => {
  // 创建输出目录
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  console.log('='.repeat(60));
  console.log(' Pandora UI 扫描工具');
  console.log('='.repeat(60));
  console.log(`游戏地址: ${GAME_URL}`);
  console.log(`扫描深度: ${DEPTH}`);
  if (SCAN_PATH)   console.log(`扫描路径: ${SCAN_PATH}`);
  if (CLICK_PATH)  console.log(`先点击:   ${CLICK_PATH}`);
  if (THEN_SCAN)   console.log(`再扫描:   ${THEN_SCAN}`);
  if (LIST_GROOTS) console.log('模式:     列出所有 groot');
  if (DUMP_POPUPS) console.log('模式:     列出 popupLayer 弹窗');
  console.log('');

  const browser = await chromium.launch({
    headless: false,
    args: ['--touch-events=enabled'],
  });
  const ctx = await browser.newContext({
    viewport: { width: 720, height: 1280 },
    hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36',
  });
  const page = await ctx.newPage();

  // 屏蔽资源日志噪音
  page.on('console', msg => {
    const t = msg.text();
    if (/error|warn/i.test(msg.type()) && !/进度|已加载/.test(t)) {
      process.stdout.write(`[游戏] ${t.substring(0, 120)}\n`);
    }
  });

  await page.goto(GAME_URL, { waitUntil: 'domcontentloaded' });

  // 等引擎 splash 消失
  await page.waitForFunction(() => {
    const splash = document.getElementById('splash');
    if (!splash) return true;
    const s = window.getComputedStyle(splash);
    return s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0';
  }, { timeout: 90_000 });

  // 登录
  await loginAndEnterGame(page, ACCOUNT_ID);

  const result = {};

  // ── 模式 1：列出所有 groot 根节点 ───────────────────────────
  if (LIST_GROOTS) {
    console.log('\n=== 所有 FUI Groot 根节点 ===');
    const groots = await page.evaluate(() => {
      const map = new Map();
      (function scan(r, d) {
        if (!r || d > 30) return;
        for (const c of (r._components || [])) {
          if (c?.constructor?.name === 'ScrollPane') {
            const o = c._owner; let root = o; while (root?._parent) root = root._parent;
            if (root) {
              const key = root.name ?? '(unnamed)';
              if (!map.has(key)) map.set(key, { name: key, children: root.numChildren ?? 0 });
            }
          }
        }
        for (const ch of (r.children || [])) scan(ch, d + 1);
      })(window.cc.director.getScene(), 0);
      return [...map.values()];
    });
    groots.forEach(g => console.log(`  groot: "${g.name}"  (numChildren=${g.children})`));
    result.groots = groots;
  }

  // ── 模式 2：列出 popupLayer 所有可见弹窗 ────────────────────
  if (DUMP_POPUPS) {
    console.log('\n=== popupLayer 可见弹窗 ===');
    const popups = await page.evaluate((depth) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      if(!pl)return[];

      function dumpNode(node, d){
        if(!node||d>depth)return null;
        const labels=[];
        for(const c of(node._components||[])){const cn=c?.constructor?.name??'';if(/Label/.test(cn)&&c.string)labels.push(c.string.substring(0,60));}
        const selBtn=node._components?.find(c=>/GButton/.test(c?.constructor?.name??''));
        const sel=selBtn?selBtn.selected:undefined;
        const kids=[];
        for(let i=0;i<(node.numChildren||0);i++){const r=dumpNode(node.getChildAt(i),d+1);if(r)kids.push(r);}
        return{name:node.name,visible:!!node.visible,touchable:node.touchable!==false,selected:sel,labels:labels.length?labels:undefined,children:kids.length?kids:undefined};
      }

      const res=[];
      for(let i=0;i<pl.numChildren;i++){
        const p=pl.getChildAt(i);
        if(p?.visible)res.push(dumpNode(p,0));
      }
      return res;
    }, DEPTH);

    if (popups.length === 0) {
      console.log('  (当前没有可见弹窗)');
    } else {
      popups.forEach(p => { console.log(''); printTree(p); });
    }
    result.popups = popups;
  }

  // ── 模式 3：先点击，再扫描 ───────────────────────────────────
  if (CLICK_PATH) {
    console.log(`\n[操作] 点击: ${CLICK_PATH}`);
    const clickResult = await page.evaluate((p) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const btn=groot?.getChildByPath?.(p);
      if(!btn)return{ok:false,reason:'node not found'};
      groot.inputProcessor?.simulateClick(btn);
      return{ok:true,name:btn.name,visible:btn.visible};
    }, CLICK_PATH);
    console.log(`[操作] 点击结果: ${JSON.stringify(clickResult)}`);
    await page.waitForTimeout(WAIT_MS);
    result.clickResult = clickResult;
  }

  // ── 模式 4：扫描指定路径（或 --then-scan 路径） ─────────────
  const scanTarget = THEN_SCAN || SCAN_PATH || (LIST_GROOTS || DUMP_POPUPS ? null : 'launchScene.viewLayer.mainView');
  if (scanTarget) {
    console.log(`\n=== 扫描节点: ${scanTarget} (深度=${DEPTH}) ===`);
    // page.evaluate 只能传 1 个参数，把两个参数打包成对象
    const tree = await page.evaluate(({ targetPath, maxDepth }) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      if(!groot)return{error:'no groot'};
      const target=targetPath?groot.getChildByPath?.(targetPath):groot;
      if(!target)return{error:'node not found: '+targetPath,grootName:groot.name??''};
      function dumpNode(node,depth){
        if(!node||depth>maxDepth)return null;
        const labels=[];
        for(const c of(node._components||[])){const cn=c?.constructor?.name??'';if(/Label|RichText/.test(cn)&&(c.string||c._string||c.text)){labels.push({comp:cn,text:(c.string||c._string||c.text||'').substring(0,80)});}}
        const selBtn=node._components?.find(c=>/GButton|GCheckBox|GRadioButton/.test(c?.constructor?.name??''));
        const selState=selBtn?selBtn.selected??selBtn._selected:undefined;
        const kids=[];
        for(let i=0;i<(node.numChildren||0);i++){const r=dumpNode(node.getChildAt(i),depth+1);if(r)kids.push(r);}
        if(node._content2&&depth<maxDepth){const inner=dumpNode(node._content2,depth+1);if(inner)kids.push({__content2__:true,...inner});}
        return{name:node.name??'(unnamed)',visible:!!node.visible,touchable:node.touchable!==false,selected:selState,type:node._components?.map(c=>c?.constructor?.name??'').filter(Boolean).join('|')||undefined,labels:labels.length?labels:undefined,x:Math.round(node.x??0),y:Math.round(node.y??0),w:Math.round(node.width??0),h:Math.round(node.height??0),children:kids.length?kids:undefined};
      }
      return dumpNode(target,0);
    }, { targetPath: scanTarget, maxDepth: DEPTH }).catch(e => ({ error: e.message }));

    if (tree?.error) {
      console.log(`错误: ${tree.error}`);
    } else {
      printTree(tree);
    }
    result.tree = tree;
  }

  // ── 模式 5：等待指定弹窗出现后自动 dump ──────────────────────
  if (WAIT_POPUP) {
    console.log(`\n⏳ 等待弹窗 "${WAIT_POPUP}" 出现（最长 5 分钟）...请手动操作游戏触发该弹窗`);
    const found = await page.waitForFunction((popupName) => {
      function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
      const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
      let groot=glist;while(groot?._parent)groot=groot._parent;
      const pl=groot?.getChildByPath?.('launchScene.popupLayer');
      for(let i=0;i<(pl?.numChildren||0);i++){const p=pl.getChildAt(i);if(p?.visible&&p?.name===popupName)return true;}
      return false;
    }, WAIT_POPUP, { timeout: 300_000 }).catch(() => null);

    if (!found) {
      console.log(`超时：弹窗 "${WAIT_POPUP}" 未出现`);
    } else {
      console.log(`✓ 弹窗 "${WAIT_POPUP}" 已出现，开始 dump...`);
      const popupTree = await page.evaluate(({ popupName, maxDepth }) => {
        function findNode(r,n,d){if(!r||d>14)return null;if(r.name===n)return r;for(const c of(r.children||[])){const f=findNode(c,n,d+1);if(f)return f;}return null;}
        const glist=findNode(window.cc.director.getScene(),'list',0)?._components?.find(c=>c?.constructor?.name==='ScrollPane')?._owner;
        let groot=glist;while(groot?._parent)groot=groot._parent;
        const pl=groot?.getChildByPath?.('launchScene.popupLayer');
        let popup=null;
        for(let i=0;i<(pl?.numChildren||0);i++){const p=pl.getChildAt(i);if(p?.visible&&p?.name===popupName){popup=p;break;}}
        if(!popup)return{error:'popup gone'};
        function dumpNode(node,d){
          if(!node||d>maxDepth)return null;
          const labels=[];
          for(const c of(node._components||[])){const cn=c?.constructor?.name??'';if(/Label|RichText/.test(cn)&&(c.string||c.text))labels.push({comp:cn,text:(c.string||c.text||'').substring(0,80)});}
          const selBtn=node._components?.find(c=>/GButton|GCheckBox/.test(c?.constructor?.name??''));
          const t=node.title??'';
          const kids=[];
          for(let i=0;i<(node.numChildren||0);i++){const r=dumpNode(node.getChildAt(i),d+1);if(r)kids.push(r);}
          return{name:node.name??'',visible:!!node.visible,touchable:node.touchable!==false,
            selected:selBtn?.selected,type:node._components?.map(c=>c?.constructor?.name??'').filter(Boolean).join('|')||undefined,
            title:t||undefined,labels:labels.length?labels:undefined,
            x:Math.round(node.x??0),y:Math.round(node.y??0),w:Math.round(node.width??0),h:Math.round(node.height??0),
            children:kids.length?kids:undefined};
        }
        return dumpNode(popup,0);
      }, { popupName: WAIT_POPUP, maxDepth: DEPTH });

      console.log(`\n=== 弹窗结构: ${WAIT_POPUP} ===`);
      if (popupTree?.error) {
        console.log('错误:', popupTree.error);
      } else {
        printTree(popupTree);
      }
      result.waitedPopup = popupTree;
    }
  }

  // ── 保存结果 ────────────────────────────────────────────────
  fs.writeFileSync(OUT_FILE, JSON.stringify(result, null, 2), 'utf8');
  console.log(`\n结果已保存到: ${OUT_FILE}`);

  console.log('\n按 Ctrl+C 退出（浏览器保持打开，可继续手动操作）');
  await new Promise(r => setTimeout(r, 120_000)); // 保持 2 分钟供手动查看
  await browser.close();
})().catch(e => {
  console.error('\n[错误]', e.message);
  process.exit(1);
});
