/**
 * Pandora 冒烟测试 — 自定义 HTML 报告生成器
 * 输出: reports/smoke-report.html
 *       reports/smoke-summary.json  （供 pipeline.sh 钉钉通知读取）
 */
const fs = require('fs');
const path = require('path');

class PandoraReporter {
  constructor(options) {
    this._options = options || {};
    this._results = [];
    this._startTime = null;
    this._endTime = null;
    this._suiteName = '';
    this._totalTests = 0;
  }

  onBegin(config, suite) {
    this._startTime = Date.now();
    this._suiteName = suite.title || 'Pandora 冒烟测试';
    this._totalTests = suite.allTests?.().length ?? 0;
  }

  onTestEnd(test, result) {
    const logs = result.stdout.map(m => (typeof m === 'string' ? m : m.text || '')).join('');
    const errLogs = result.stderr.map(m => (typeof m === 'string' ? m : m.text || '')).join('');

    // 只收集失败截图（failure-screenshot 和 attachScreenshot 产生的）
    const screenshots = (result.attachments || [])
      .filter(a => a.contentType === 'image/png' && a.body)
      .map(a => ({ name: a.name || 'screenshot', b64: a.body.toString('base64') }));

    // 若 passed 但带有 errview / anomaly annotation，降级为 warning（异常）
    const hasWarnAnnotation = (test.annotations || []).some(a => a.type === 'errview' || a.type === 'anomaly');
    const status = (result.status === 'passed' && hasWarnAnnotation) ? 'warning' : result.status;

    this._results.push({
      title: test.title,
      status,
      duration: result.duration,
      error: result.error ? (result.error.message || String(result.error)) : null,
      logs: logs + errLogs,
      retries: result.retry,
      screenshots,
    });
  }

  onEnd(result) {
    this._endTime = Date.now();
    const outputDir = path.resolve('reports');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    // 写 HTML 报告（最新始终覆盖 smoke-report.html，同时存一份带时间戳的历史，只保留最近 7 份）
    const html = this._buildHtml(result);
    const outPath = path.join(outputDir, 'smoke-report.html');
    fs.writeFileSync(outPath, html, 'utf8');

    const historyDir = path.join(outputDir, 'history');
    if (!fs.existsSync(historyDir)) fs.mkdirSync(historyDir, { recursive: true });
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const historyPath = path.join(historyDir, `smoke-report-${ts}.html`);
    fs.writeFileSync(historyPath, html, 'utf8');
    // 只保留最近 7 份，按文件名（时间戳）升序排，删最旧的
    const allHistory = fs.readdirSync(historyDir)
      .filter(f => f.startsWith('smoke-report-') && f.endsWith('.html'))
      .sort();
    for (const old of allHistory.slice(0, -7)) {
      try { fs.unlinkSync(path.join(historyDir, old)); } catch {}
    }

    console.log(`\n📄 测试报告已生成: ${outPath}`);
    console.log(`📦 历史报告存档: ${historyPath} (共 ${Math.min(allHistory.length, 7)} 份)`);

    // 报告生成 = 本轮全部跑完，清除账号文件，下次用新账号
    const accountFile = path.join(__dirname, '..', '.smoke_account_id');
    try { fs.unlinkSync(accountFile); } catch {}
    console.log('🔑 账号文件已清除，下次将使用新账号');

    // 写 summary JSON（供 pipeline.sh 钉钉通知读取）
    const passed  = this._results.filter(r => r.status === 'passed').length;
    const warning = this._results.filter(r => r.status === 'warning').length;
    const failed  = this._results.filter(r => r.status === 'failed' || r.status === 'timedOut').length;
    const skipped = this._results.filter(r => r.status === 'skipped').length;
    const failedTests = this._results
      .filter(r => r.status === 'failed' || r.status === 'timedOut')
      .map(r => r.title);
    const warningTests = this._results
      .filter(r => r.status === 'warning')
      .map(r => r.title);
    const totalDuration = ((this._endTime - this._startTime) / 1000).toFixed(1);

    const summary = { passed, warning, failed, skipped, total: this._results.length, failedTests, warningTests, duration: totalDuration };
    fs.writeFileSync(path.join(outputDir, 'smoke-summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  }

  _buildHtml(endResult) {
    const passed  = this._results.filter(r => r.status === 'passed').length;
    const warning = this._results.filter(r => r.status === 'warning').length;
    const failed  = this._results.filter(r => r.status === 'failed').length;
    const timedOut = this._results.filter(r => r.status === 'timedOut').length;
    const skipped = this._results.filter(r => r.status === 'skipped').length;
    const total   = this._results.length;
    const totalDuration = ((this._endTime - this._startTime) / 1000).toFixed(1);
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    const runDate = new Date(this._startTime).toLocaleString('zh-CN', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    const overallStatus = (failed + timedOut) > 0 ? 'FAILED' : warning > 0 ? 'WARNING' : 'PASSED';
    const testCards = this._results.map((r, idx) => this._buildTestCard(r, idx)).join('\n');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Immotal 冒烟测试报告</title>
<style>
  :root {
    --bg: #0f1117; --surface: #1a1d27; --surface2: #22263a; --border: #2e3350;
    --text: #e2e8f0; --text-muted: #8892a4;
    --green: #22c55e; --green-bg: rgba(34,197,94,0.1);
    --red: #ef4444;   --red-bg: rgba(239,68,68,0.1);
    --yellow: #f59e0b; --yellow-bg: rgba(245,158,11,0.1);
    --orange: #f97316; --orange-bg: rgba(249,115,22,0.12);
    --blue: #3b82f6;  --blue-bg: rgba(59,130,246,0.1);
    --purple: #a855f7;
    --radius: 10px; --shadow: 0 4px 24px rgba(0,0,0,0.4);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text); font-family: -apple-system,'PingFang SC','Microsoft YaHei',sans-serif; min-height: 100vh; padding: 24px 16px 48px; }
  .container { max-width: 960px; margin: 0 auto; }

  /* Header */
  .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; flex-wrap: wrap; gap: 12px; }
  .header-left { display: flex; align-items: center; gap: 14px; }
  .logo { width: 42px; height: 42px; background: linear-gradient(135deg,#6366f1,#a855f7); border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 22px; }
  .header-title { font-size: 22px; font-weight: 700; }
  .header-sub { font-size: 13px; color: var(--text-muted); margin-top: 3px; }
  .overall-badge { padding: 6px 18px; border-radius: 20px; font-size: 13px; font-weight: 700; letter-spacing: 1px; }
  .overall-badge.PASSED  { background: var(--green-bg);  color: var(--green);  border: 1px solid rgba(34,197,94,0.3); }
  .overall-badge.WARNING { background: var(--orange-bg); color: var(--orange); border: 1px solid rgba(249,115,22,0.3); }
  .overall-badge.FAILED  { background: var(--red-bg);    color: var(--red);    border: 1px solid rgba(239,68,68,0.3); }

  /* Summary */
  .summary { display: grid; grid-template-columns: repeat(auto-fit,minmax(110px,1fr)); gap: 12px; margin-bottom: 20px; }
  @media(max-width:600px){ .summary { grid-template-columns: repeat(2,1fr); } }
  .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 18px 14px; text-align: center; }
  .stat-num  { font-size: 32px; font-weight: 800; line-height: 1; margin-bottom: 6px; }
  .stat-label { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.8px; }
  .stat-card.total   .stat-num { color: var(--blue); }
  .stat-card.passed  .stat-num { color: var(--green); }
  .stat-card.warning .stat-num { color: var(--orange); }
  .stat-card.failed  .stat-num { color: var(--red); }
  .stat-card.skipped .stat-num { color: var(--yellow); }
  .stat-card.duration .stat-num { color: var(--purple); font-size: 24px; }

  /* Progress */
  .progress-wrap { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 20px; margin-bottom: 24px; }
  .progress-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .progress-title { font-size: 13px; color: var(--text-muted); }
  .progress-pct { font-size: 15px; font-weight: 700; color: var(--green); }
  .progress-bar { height: 8px; background: var(--surface2); border-radius: 4px; overflow: hidden; }
  .progress-fill { height: 100%; border-radius: 4px; background: linear-gradient(90deg,#22c55e,#4ade80); }

  /* Section title */
  .section-title { font-size: 13px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; padding-left: 4px; }

  /* Test card */
  .test-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); margin-bottom: 8px; overflow: hidden; transition: box-shadow .2s; }
  .test-card:hover { box-shadow: var(--shadow); }
  .test-card.passed  { border-left: 3px solid var(--green); }
  .test-card.warning { border-left: 3px solid var(--orange); }
  .test-card.failed,
  .test-card.timedOut { border-left: 3px solid var(--red); }
  .test-card.skipped { border-left: 3px solid var(--yellow); }

  /* Card header — 左区 + 右区 */
  .test-header { display: flex; align-items: center; gap: 10px; padding: 12px 16px; cursor: pointer; user-select: none; }
  .test-header:hover { background: var(--surface2); }
  .status-dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
  .status-dot.passed  { background: var(--green); }
  .status-dot.warning { background: var(--orange); }
  .status-dot.failed,
  .status-dot.timedOut { background: var(--red); }
  .status-dot.skipped { background: var(--yellow); }
  .test-title { flex: 1; font-size: 14px; font-weight: 500; min-width: 0; }
  .test-meta { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
  .badge { font-size: 11px; font-weight: 600; padding: 2px 9px; border-radius: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
  .badge.passed  { background: var(--green-bg); color: var(--green); }
  .badge.warning { background: var(--orange-bg); color: var(--orange); }
  .badge.failed,
  .badge.timedOut { background: var(--red-bg);   color: var(--red); }
  .badge.skipped { background: var(--yellow-bg); color: var(--yellow); }
  .duration { font-size: 12px; color: var(--text-muted); min-width: 52px; text-align: right; }
  .chevron  { color: var(--text-muted); font-size: 11px; transition: transform .2s; flex-shrink: 0; }

  /* 失败截图缩略图（标题行右侧） */
  .thumb-strip { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
  .thumb-img {
    width: 56px; height: 40px; object-fit: cover; border-radius: 4px;
    border: 1px solid var(--border); cursor: zoom-in; flex-shrink: 0;
    transition: transform .15s, box-shadow .15s;
  }
  .thumb-img:hover { transform: scale(1.08); box-shadow: 0 4px 16px rgba(0,0,0,0.5); }

  /* 展开内容 */
  .test-body { border-top: 1px solid var(--border); display: none; padding: 14px 16px; }
  .test-body.open { display: block; }
  .error-box { background: var(--red-bg); border-left: 3px solid var(--red); padding: 10px 12px; border-radius: 6px; margin-bottom: 10px; }
  .error-box pre { font-size: 12px; color: #fca5a5; white-space: pre-wrap; word-break: break-word; font-family:'SF Mono','Cascadia Code',monospace; }
  .log-box { background: var(--surface2); border-radius: 6px; overflow: hidden; margin-bottom: 10px; }
  .log-box-title { font-size: 11px; color: var(--text-muted); padding: 7px 12px 5px; text-transform: uppercase; letter-spacing: 0.8px; border-bottom: 1px solid var(--border); }
  .log-box pre { font-size: 12px; color: #94a3b8; white-space: pre-wrap; word-break: break-word; padding: 8px 12px; max-height: 280px; overflow-y: auto; font-family:'SF Mono','Cascadia Code',monospace; line-height: 1.6; }

  /* 展开区大图列表 */
  .ss-grid { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; }
  .ss-item { display: flex; flex-direction: column; gap: 4px; }
  .ss-label { font-size: 11px; color: var(--text-muted); text-align: center; }
  .ss-img { width: 180px; height: 120px; object-fit: cover; border-radius: 6px; border: 1px solid var(--border); cursor: zoom-in; transition: transform .15s; }
  .ss-img:hover { transform: scale(1.04); }

  /* Lightbox */
  #lb { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.88); z-index: 9999; align-items: center; justify-content: center; flex-direction: column; gap: 12px; }
  #lb.show { display: flex; }
  #lb img { max-width: 90vw; max-height: 82vh; border-radius: 8px; box-shadow: 0 8px 40px rgba(0,0,0,0.7); }
  #lb-cap { color: #cbd5e1; font-size: 13px; }
  #lb-close { position: absolute; top: 18px; right: 22px; font-size: 28px; color: #94a3b8; cursor: pointer; line-height: 1; }
  #lb-close:hover { color: #fff; }
  #lb-prev, #lb-next { position: absolute; top: 50%; transform: translateY(-50%); font-size: 32px; color: #94a3b8; cursor: pointer; padding: 8px; user-select: none; }
  #lb-prev { left: 16px; }
  #lb-next { right: 16px; }
  #lb-prev:hover, #lb-next:hover { color: #fff; }

  .footer { text-align: center; font-size: 12px; color: var(--text-muted); margin-top: 36px; }
</style>
</head>
<body>
<div class="container">

  <div class="header">
    <div class="header-left">
      <div class="logo">🐼</div>
      <div>
        <div class="header-title">Immotal 冒烟测试报告</div>
        <div class="header-sub">执行时间：${runDate} &nbsp;|&nbsp; 耗时 ${totalDuration}s</div>
      </div>
    </div>
    <div class="overall-badge ${overallStatus}">${overallStatus}</div>
  </div>

  <div class="summary">
    <div class="stat-card total">  <div class="stat-num">${total}</div>  <div class="stat-label">总计</div></div>
    <div class="stat-card passed"> <div class="stat-num">${passed}</div> <div class="stat-label">通过</div></div>
    <div class="stat-card warning"><div class="stat-num">${warning}</div><div class="stat-label">异常</div></div>
    <div class="stat-card failed"> <div class="stat-num">${failed+timedOut}</div><div class="stat-label">失败</div></div>
    <div class="stat-card skipped"><div class="stat-num">${skipped}</div><div class="stat-label">跳过</div></div>
    <div class="stat-card duration"><div class="stat-num">${totalDuration}s</div><div class="stat-label">总耗时</div></div>
  </div>

  <div class="progress-wrap">
    <div class="progress-header">
      <span class="progress-title">通过率</span>
      <span class="progress-pct">${passRate}%</span>
    </div>
    <div class="progress-bar"><div class="progress-fill" style="width:${passRate}%"></div></div>
  </div>

  <div class="section-title">用例详情</div>
  ${testCards}

  <div class="footer">Powered by Playwright &amp; Claude · Generated ${runDate}</div>
</div>

<!-- Lightbox -->
<div id="lb">
  <span id="lb-close">✕</span>
  <span id="lb-prev">‹</span>
  <img id="lb-img" src="" alt="">
  <div id="lb-cap"></div>
  <span id="lb-next">›</span>
</div>

<script>
  // ── 折叠展开 ──
  document.querySelectorAll('.test-header').forEach(header => {
    header.addEventListener('click', e => {
      if (e.target.classList.contains('thumb-img') || e.target.classList.contains('ss-img')) return;
      const body = header.nextElementSibling;
      const chev = header.querySelector('.chevron');
      if (body) {
        body.classList.toggle('open');
        if (chev) chev.style.transform = body.classList.contains('open') ? 'rotate(90deg)' : '';
      }
    });
  });
  // 失败 + 异常用例自动展开
  document.querySelectorAll('.test-card.failed, .test-card.timedOut, .test-card.warning').forEach(card => {
    const body = card.querySelector('.test-body');
    const chev = card.querySelector('.chevron');
    if (body) { body.classList.add('open'); if (chev) chev.style.transform = 'rotate(90deg)'; }
  });

  // ── Lightbox ──
  const lb    = document.getElementById('lb');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  let gallery = [], gIdx = 0;

  function openLb(items, idx) {
    gallery = items; gIdx = idx;
    showLbItem();
    lb.classList.add('show');
  }
  function showLbItem() {
    const item = gallery[gIdx];
    lbImg.src = item.src;
    lbCap.textContent = (gIdx+1) + ' / ' + gallery.length + (item.cap ? '  —  ' + item.cap : '');
  }
  document.getElementById('lb-close').onclick = () => lb.classList.remove('show');
  document.getElementById('lb-prev').onclick  = () => { gIdx = (gIdx - 1 + gallery.length) % gallery.length; showLbItem(); };
  document.getElementById('lb-next').onclick  = () => { gIdx = (gIdx + 1) % gallery.length; showLbItem(); };
  lb.addEventListener('click', e => { if (e.target === lb) lb.classList.remove('show'); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('show')) return;
    if (e.key === 'Escape') lb.classList.remove('show');
    if (e.key === 'ArrowLeft')  { gIdx = (gIdx-1+gallery.length)%gallery.length; showLbItem(); }
    if (e.key === 'ArrowRight') { gIdx = (gIdx+1)%gallery.length; showLbItem(); }
  });

  // 收集所有图片并绑定点击
  function bindImgs(scope, items) {
    scope.querySelectorAll('.thumb-img, .ss-img').forEach(img => {
      img.addEventListener('click', e => {
        e.stopPropagation();
        const idx = items.findIndex(it => it.src === img.src);
        openLb(items, Math.max(0, idx));
      });
    });
  }
  document.querySelectorAll('.test-card').forEach(card => {
    const imgs = [...card.querySelectorAll('.thumb-img, .ss-img')].map(img => ({
      src: img.src, cap: img.dataset.cap || img.alt,
    }));
    if (imgs.length) bindImgs(card, imgs);
  });
</script>
</body>
</html>`;
  }

  _buildTestCard(r, idx) {
    const sc = r.status === 'timedOut' ? 'failed' : r.status; // css class
    const badge =
      r.status === 'timedOut' ? 'TIMEOUT' :
      r.status === 'warning'  ? '异常'    :
      r.status === 'passed'   ? '通过'    :
      r.status === 'failed'   ? '失败'    :
      r.status === 'skipped'  ? '跳过'    :
      r.status.toUpperCase();
    const dur = r.duration >= 1000 ? `${(r.duration/1000).toFixed(1)}s` : `${r.duration}ms`;

    // 缩略图条（标题行右侧，只有截图才显示）
    let thumbHtml = '';
    if (r.screenshots && r.screenshots.length > 0) {
      const thumbs = r.screenshots.map(({ name, b64 }) =>
        `<img class="thumb-img" src="data:image/png;base64,${b64}" alt="${this._escapeHtml(name)}" data-cap="${this._escapeHtml(name)}">`
      ).join('');
      thumbHtml = `<div class="thumb-strip">${thumbs}</div>`;
    }

    // 展开区大图网格
    let ssGridHtml = '';
    if (r.screenshots && r.screenshots.length > 0) {
      const items = r.screenshots.map(({ name, b64 }) =>
        `<div class="ss-item">
  <img class="ss-img" src="data:image/png;base64,${b64}" alt="${this._escapeHtml(name)}" data-cap="${this._escapeHtml(name)}">
  <div class="ss-label">${this._escapeHtml(name)}</div>
</div>`
      ).join('\n');
      ssGridHtml = `<div class="ss-grid">${items}</div>`;
    }

    let errorHtml = '';
    if (r.error) {
      const safe = this._escapeHtml(r.error.split('\n').slice(0, 8).join('\n'));
      errorHtml = `<div class="error-box"><pre>${safe}</pre></div>`;
    }

    let logHtml = '';
    if (r.logs && r.logs.trim()) {
      const safe = this._escapeHtml(r.logs.slice(0, 5000));
      logHtml = `<div class="log-box"><div class="log-box-title">Console Output</div><pre>${safe}</pre></div>`;
    }

    const hasBody = ssGridHtml || errorHtml || logHtml;
    const chevron = hasBody ? '<span class="chevron">▶</span>' : '';

    return `<div class="test-card ${sc}">
  <div class="test-header">
    <div class="status-dot ${sc}"></div>
    <div class="test-title">${this._escapeHtml(r.title)}</div>
    <div class="test-meta">
      ${thumbHtml}
      <span class="badge ${sc}">${badge}</span>
      <span class="duration">${dur}</span>
      ${chevron}
    </div>
  </div>
  ${hasBody ? `<div class="test-body">${ssGridHtml}${errorHtml}${logHtml}</div>` : ''}
</div>`;
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
}

module.exports = PandoraReporter;
