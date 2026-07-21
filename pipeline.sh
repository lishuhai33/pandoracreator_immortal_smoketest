#!/bin/bash
# Pandora 冒烟测试流水线
# 流程：
#   1. SVN 更新 frontend_xiuxian (配置 + 美术资源)
#   2. mtl cfg 导出配置 (在 frontend_xiuxian 目录执行)
#   3. git pull PandoraCreator 更新客户端代码
#   4. 等待/确认 CocosCreator 预览服务器就绪 (port 7456)
#   5. 运行 Playwright 冒烟测试
#   6. 生成测试报告

set -euo pipefail

# ─── 颜色输出 ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log_info()  { echo -e "${GREEN}[INFO]${NC}  $*"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC}  $*"; }
log_error() { echo -e "${RED}[ERROR]${NC} $*"; }
log_step()  { echo -e "\n${BLUE}━━━ $* ━━━${NC}"; }

# ─── 路径 ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PANDORA_DIR="$(dirname "$SCRIPT_DIR")"
PREVIEW_PORT=7456
PREVIEW_URL="http://localhost:$PREVIEW_PORT"
REPORT_DIR="$SCRIPT_DIR/reports"
TIMESTAMP="$(date +"%Y%m%d_%H%M%S")"

# ─── 报告服务器 & 钉钉 ────────────────────────────────────────────────────────
REPORT_SERVER_PORT=8765
LOCAL_IP="127.0.0.1"
TEST_RESULT="unknown"

# 加载本地配置（DINGTALK_WEBHOOK 等敏感配置放这里，不提交到 git）
if [ -f "$SCRIPT_DIR/.env.local" ]; then
  # shellcheck source=/dev/null
  source "$SCRIPT_DIR/.env.local"
fi

# mtl 命令路径：.env.local 中可用 MTL_BIN= 覆盖
MTL_BIN="${MTL_BIN:-${HOME}/.pyenv/versions/3.6.5/bin/mtl}"
# 目录路径：.env.local 中可用 FRONTEND_XIUXIAN= / PANDORA_CREATOR= 覆盖
FRONTEND_XIUXIAN="${FRONTEND_XIUXIAN:-$PANDORA_DIR/branch/frontend_xiuxian}"
PANDORA_CREATOR="${PANDORA_CREATOR:-$PANDORA_DIR/ClientEnv/PandoraCreator}"

# ─── 参数解析 ──────────────────────────────────────────────────────────────────
SKIP_SVN=false
SKIP_MTOOL=false
SKIP_GIT=false

for arg in "$@"; do
  case $arg in
    --skip-svn)   SKIP_SVN=true ;;
    --skip-mtool) SKIP_MTOOL=true ;;
    --skip-git)   SKIP_GIT=true ;;
    --help|-h)
      echo "用法: $0 [选项]"
      echo "  --skip-svn    跳过 SVN 更新"
      echo "  --skip-mtool  跳过 mtl cfg 导出配置"
      echo "  --skip-git    跳过 PandoraCreator git pull"
      exit 0
      ;;
  esac
done

# ─── Step 1: SVN 更新 frontend_xiuxian ────────────────────────────────────────
step_svn_update() {
  log_step "Step 1: SVN 更新 frontend_xiuxian"
  if $SKIP_SVN; then
    log_warn "已跳过 SVN 更新 (--skip-svn)"
    return
  fi

  if [ ! -d "$FRONTEND_XIUXIAN/.svn" ]; then
    log_error "SVN 工作目录不存在: $FRONTEND_XIUXIAN"
    exit 1
  fi

  log_info "svn revert -R $FRONTEND_XIUXIAN ..."
  svn revert -R "$FRONTEND_XIUXIAN"
  log_info "svn update $FRONTEND_XIUXIAN ..."
  svn update "$FRONTEND_XIUXIAN"
  log_info "SVN 更新完成"
}

# ─── Step 2: mtl cfg 导出配置 ──────────────────────────────────────────────────
step_mtool_export() {
  log_step "Step 2: mtl cfg 导出配置"
  if $SKIP_MTOOL; then
    log_warn "已跳过 mtl cfg (--skip-mtool)"
    return
  fi

  if [ ! -f "$MTL_BIN" ]; then
    log_error "mtl 命令不存在: $MTL_BIN"
    log_error "请确认 pyenv 3.6.5 下已安装 mtool"
    exit 1
  fi

  log_info "在 $FRONTEND_XIUXIAN 目录执行 mtl cfg ..."
  cd "$FRONTEND_XIUXIAN"
  LC_ALL=C.UTF-8 LANG=C.UTF-8 "$MTL_BIN" cfg
  cd "$SCRIPT_DIR"
  log_info "mtl cfg 完成"
}

# ─── Step 3: git pull PandoraCreator ──────────────────────────────────────────
step_git_pull() {
  log_step "Step 3: git pull PandoraCreator"
  if $SKIP_GIT; then
    log_warn "已跳过 git pull (--skip-git)"
    return
  fi

  if [ ! -d "$PANDORA_CREATOR/.git" ]; then
    log_error "Git 仓库不存在: $PANDORA_CREATOR"
    exit 1
  fi

  local cur_branch
  cur_branch=$(git -C "$PANDORA_CREATOR" rev-parse --abbrev-ref HEAD 2>/dev/null)
  if [ "$cur_branch" != "master_xiuxian" ]; then
    log_warn "当前分支 '$cur_branch'，切换到 master_xiuxian ..."
    if ! git -C "$PANDORA_CREATOR" checkout master_xiuxian; then
      log_error "切换分支失败，尝试 reset --hard 后重试..."
      git -C "$PANDORA_CREATOR" reset --hard
      git -C "$PANDORA_CREATOR" checkout master_xiuxian
    fi
  else
    log_info "当前已在 master_xiuxian 分支"
  fi

  log_info "git pull $PANDORA_CREATOR ..."
  if ! git -C "$PANDORA_CREATOR" pull; then
    log_warn "git pull 失败（本地有未提交修改），执行 git reset --hard + clean 后重试..."
    git -C "$PANDORA_CREATOR" reset --hard
    git -C "$PANDORA_CREATOR" clean -fd
    git -C "$PANDORA_CREATOR" pull
  fi
  log_info "git pull 完成"
}

# ─── 检测 CocosCreator 是否正在写项目目录（资源导入中） ─────────────────────
_creator_writing() {
  local pids="$1"
  # 统计 CocosCreator 进程族在项目目录下打开的可写文件数
  lsof -p "$pids" 2>/dev/null \
    | awk -v dir="$PANDORA_CREATOR" '$0 ~ dir && ($4 ~ /w/ || $4 ~ /u/)' \
    | wc -l | tr -d ' '
}

# ─── Step 4: 激活 CocosCreator 窗口并等待资源加载完毕 ─────────────────────────
step_wait_preview() {
  log_step "Step 4: 激活 CocosCreator & 等待资源加载"

  local creator_pids=""

  if pgrep -f "CocosCreator.app/Contents/MacOS/CocosCreator" > /dev/null 2>&1; then
    log_info "激活 CocosCreator 窗口（触发资源热加载）..."
    osascript -e 'tell application "System Events"
      set frontmost of (first process whose name contains "CocosCreator") to true
    end tell' 2>/dev/null || true

    # 拿到所有 CocosCreator 相关进程 PID（Electron 会 fork 多个子进程）
    creator_pids=$(pgrep -f "CocosCreator.app" 2>/dev/null | tr '\n' ',' | sed 's/,$//')

    log_info "等待 CocosCreator 开始编译（资源导入 + TS 编译）..."
    # 等活动开始（最多 30s）
    local activity_started=false
    for i in $(seq 1 30); do
      [ "$(_creator_writing "$creator_pids")" -gt 3 ] && activity_started=true && break
      sleep 1
    done

    if $activity_started; then
      log_info "编译中..."
    else
      log_warn "未检测到写文件活动（可能无变化），跳过等待"
    fi
  else
    log_warn "CocosCreator 未运行，正在打开 CocosDashboard..."
    osascript -e 'tell application "CocosDashboard" to activate' 2>/dev/null \
      || open -a CocosDashboard 2>/dev/null || true
    echo ""
    echo "  ┌─────────────────────────────────────────────────────────────┐"
    echo "  │  请在 CocosDashboard 中点击 PandoraCreator 项目打开它         │"
    echo "  │  CocosCreator 加载完成后流水线将自动继续（最多等待 5 分钟）     │"
    echo "  └─────────────────────────────────────────────────────────────┘"
    echo ""
  fi

  # 等待三个条件同时稳定 15 秒：
  #   1. 预览服务器响应正常
  #   2. CocosCreator 无文件写操作（覆盖资源导入 + TS 编译两个阶段）
  #   3. CocosCreator 进程族 CPU 占用 < 20%（编译阶段 CPU 会持续高位）
  # 阈值提高到 15s 是为了跨越两个编译阶段之间 1~2s 的空档期
  log_info "等待预览服务就绪且 CocosCreator 编译完成..."
  local stable_sec=0
  local STABLE_REQUIRED=15  # 连续稳定秒数阈值（覆盖两阶段编译间的空档）
  local MAX_WAIT=600         # 最多等 10 分钟
  for i in $(seq 1 $MAX_WAIT); do
    local url_ok=false
    local creator_idle=false

    curl -sf "$PREVIEW_URL" > /dev/null 2>&1 && url_ok=true

    if [ -z "$creator_pids" ]; then
      creator_idle=true  # CocosCreator 未运行，不需要等它
    else
      local write_cnt
      write_cnt=$(_creator_writing "$creator_pids")
      local cpu_pct=0
      # ps -p 只支持单个 PID，用逗号列表；取所有子进程 CPU 之和
      cpu_pct=$(ps -p "$(echo "$creator_pids" | tr ',' '\n' | head -20 | tr '\n' ',' | sed 's/,$//')" \
        -o %cpu= 2>/dev/null \
        | awk '{s+=$1} END{printf "%d", s+0}' || echo 0)
      if [ "$write_cnt" -le 3 ] && [ "$cpu_pct" -lt 20 ]; then
        creator_idle=true
      fi
    fi

    if $url_ok && $creator_idle; then
      stable_sec=$((stable_sec + 1))
      if [ $stable_sec -ge $STABLE_REQUIRED ]; then
        echo ""
        log_info "预览服务稳定就绪（连续 ${STABLE_REQUIRED}s）→ $PREVIEW_URL"
        return 0
      fi
      printf "·"  # 稳定中
    else
      stable_sec=0
      printf "."  # 还在等待
    fi
    sleep 1
  done
  echo ""

  log_error "预览服务器 $PREVIEW_URL 在 10 分钟内未稳定就绪"
  exit 1
}

# ─── Step 5: 运行冒烟测试 ─────────────────────────────────────────────────────
step_smoke_test() {
  log_step "Step 5: 运行冒烟测试"
  cd "$SCRIPT_DIR"

  # 安装 npm 依赖（如未安装）
  if [ ! -f "node_modules/.bin/playwright" ]; then
    log_info "安装测试依赖..."
    npm install --silent
  fi

  mkdir -p "$REPORT_DIR/screenshots" "$REPORT_DIR/playwright-report"

  log_info "开始执行冒烟测试，目标: $PREVIEW_URL"

  # 清理上次测试可能遗留的孤儿 Chrome/Playwright 进程，避免两个浏览器同时运行
  pkill -f "chrome.*--remote-debugging-port" 2>/dev/null || true
  pkill -f "node.*playwright/lib/cli" 2>/dev/null || true
  sleep 1

  # playwright.config.js 已配置 list + html + 自定义 reporter，此处不覆盖
  GAME_URL="$PREVIEW_URL" \
    npx playwright test \
      --output="$REPORT_DIR/test-results" \
    && TEST_RESULT="passed" || TEST_RESULT="failed"

  echo ""
  if [ "$TEST_RESULT" = "passed" ]; then
    log_info "所有冒烟测试通过 ✓"
  else
    log_error "冒烟测试存在失败项，请查看报告"
  fi

  log_info "测试报告 → $REPORT_DIR/smoke-report.html"
}

# ─── Step 6: 启动报告 HTTP 服务器 ─────────────────────────────────────────────
serve_report() {
  log_step "Step 6: 启动报告 HTTP 服务器"

  # 检测本机局域网 IP
  LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null \
    || ipconfig getifaddr en1 2>/dev/null \
    || python3 -c "import socket; s=socket.socket(); s.connect(('8.8.8.8',80)); print(s.getsockname()[0]); s.close()" 2>/dev/null \
    || echo "127.0.0.1")

  # 关闭旧进程（端口已占用时）
  lsof -ti :"$REPORT_SERVER_PORT" 2>/dev/null | xargs kill -9 2>/dev/null || true
  sleep 0.5

  # 后台启动（disown 使其脱离当前会话，主脚本退出后继续运行）
  (cd "$REPORT_DIR" && exec python3 -m http.server "$REPORT_SERVER_PORT" --bind 0.0.0.0 >/dev/null 2>&1) &
  disown $!
  sleep 1

  log_info "报告服务器已启动 → http://${LOCAL_IP}:${REPORT_SERVER_PORT}/smoke-report.html"
}

# ─── Step 7: 发送钉钉通知 ─────────────────────────────────────────────────────
send_dingtalk() {
  log_step "Step 7: 发送钉钉通知"

  if [ -z "${DINGTALK_WEBHOOK:-}" ]; then
    log_warn "未设置 DINGTALK_WEBHOOK，跳过钉钉通知"
    return
  fi

  if [ ! -f "$REPORT_DIR/smoke-report.html" ]; then
    log_warn "smoke-report.html 未生成，跳过钉钉通知"
    return
  fi

  local report_url="http://${LOCAL_IP}:${REPORT_SERVER_PORT}/smoke-report.html"
  local run_time
  run_time=$(date '+%Y-%m-%d %H:%M:%S')

  # 读 smoke-summary.json 获取统计数据
  local summary_file="$REPORT_DIR/smoke-summary.json"
  local passed=0 failed=0 total=0 duration="?" failed_list=""
  if [ -f "$summary_file" ]; then
    passed=$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d.get('passed',0))" "$summary_file" 2>/dev/null || echo 0)
    failed=$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d.get('failed',0))" "$summary_file" 2>/dev/null || echo 0)
    total=$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d.get('total',0))" "$summary_file" 2>/dev/null || echo 0)
    duration=$(python3 -c "import json,sys; d=json.load(open(sys.argv[1])); print(d.get('duration','?'))" "$summary_file" 2>/dev/null || echo "?")
    failed_list=$(python3 -c "
import json,sys
d=json.load(open(sys.argv[1]))
lst=d.get('failedTests',[])
if lst:
    print('\n'.join('- ' + t for t in lst))
" "$summary_file" 2>/dev/null || echo "")
  fi

  # 构造 markdown 消息体
  if [ "$TEST_RESULT" = "passed" ]; then
    local header="## ✅ Immotal 冒烟测试 — PASSED"
  else
    local header="## ❌ Immotal 冒烟测试 — FAILED"
  fi

  local body
  body="${header}

**时间：** ${run_time}
**结果：** 通过 ${passed} / ${total}，失败 ${failed}，耗时 ${duration}s"

  if [ -n "$failed_list" ]; then
    body="${body}

**失败用例：**
${failed_list}"
  fi

  body="${body}

[查看详细报告](${report_url})"

  # 构造 webhook URL（可选签名）
  local webhook_url="$DINGTALK_WEBHOOK"
  if [ -n "${DINGTALK_SECRET:-}" ]; then
    local timestamp
    timestamp=$(python3 -c "import time; print(int(time.time() * 1000))")
    local sign
    sign=$(printf '%s\n%s' "$timestamp" "$DINGTALK_SECRET" \
      | openssl dgst -sha256 -hmac "$DINGTALK_SECRET" -binary \
      | base64 | tr -d '\n')
    local encoded_sign
    encoded_sign=$(python3 -c "import urllib.parse, sys; print(urllib.parse.quote(sys.argv[1]))" "$sign")
    webhook_url="${DINGTALK_WEBHOOK}&timestamp=${timestamp}&sign=${encoded_sign}"
  fi

  local payload
  payload=$(python3 -c "
import json, sys
body = sys.argv[1]
print(json.dumps({'msgtype': 'markdown', 'markdown': {'title': 'Immotal 冒烟测试', 'text': body}}))
" "$body")

  local http_code
  http_code=$(curl -s -o /dev/null -w "%{http_code}" \
    -H 'Content-Type: application/json' \
    -d "$payload" \
    "$webhook_url")

  if [ "$http_code" = "200" ]; then
    log_info "钉钉通知已发送 ✓"
  else
    log_warn "钉钉通知发送失败 (HTTP $http_code)"
  fi
}

# ─── 主流程 ───────────────────────────────────────────────────────────────────
main() {
  log_info "Pandora 冒烟测试流水线启动"
  log_info "时间戳: $TIMESTAMP"

  mkdir -p "$REPORT_DIR"

  step_svn_update
  step_mtool_export
  step_git_pull
  step_wait_preview
  step_smoke_test   # 设置 TEST_RESULT，失败时不立即退出

  serve_report
  send_dingtalk

  if [ "$TEST_RESULT" = "passed" ]; then
    log_info "流水线全部完成 ✓"
  else
    log_error "流水线完成，但冒烟测试存在失败项"
    exit 1
  fi
}

main "$@"
