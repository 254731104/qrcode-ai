#!/bin/bash
# 监控 QR 复刻项目：静默 4 分钟判定任务结束，随后自动跑 4 套 node 测试
DIR="D:/01 project/WorkBuddy/04_海外Niche网站/51_复刻网站10个/01 qrcode-ai-new-new"
NODE="C:/Users/YU J/.workbuddy/binaries/node/versions/22.22.2-6/node.exe"
IDLE_LIMIT=240
STEP=20
IDLE=0

prev=$(find "$DIR" -type f -printf "%T@\n" 2>/dev/null | sort -rn | head -1)
echo "[$(date +%H:%M:%S)] 监控启动 · 当前最后写入 $(date -d @${prev%.*} +%H:%M:%S)"

while [ $IDLE -lt $IDLE_LIMIT ]; do
  sleep $STEP
  cur=$(find "$DIR" -type f -printf "%T@\n" 2>/dev/null | sort -rn | head -1)
  if [ "$cur" != "$prev" ]; then
    prev=$cur
    IDLE=0
    echo "[$(date +%H:%M:%S)] 检测到新写入"
  else
    IDLE=$((IDLE + STEP))
  fi
done

echo ""
echo "[$(date +%H:%M:%S)] 已静默 4 分钟 → 判定任务结束，开始校验"
cd "$DIR" || exit 1

for t in test-qr runtime-test editor-test session-test; do
  echo ""
  echo "===== $t ====="
  timeout 90 "$NODE" "tests/$t.js" 2>&1 | tail -6
done

echo ""
echo "===== 最近 12 个产出文件 ====="
find "$DIR" -type f -not -path "*/_recon/*" -printf "%TH:%TM  %p\n" 2>/dev/null | sort -r | head -12
echo ""
echo "[$(date +%H:%M:%S)] 校验结束"
