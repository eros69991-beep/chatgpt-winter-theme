#!/bin/bash
# 双击运行：打开带主题的 ChatGPT，改了文件会自动刷新。关掉这个窗口，ChatGPT 也会关。
cd "$(dirname "$0")" || exit 1
. mac/node.sh
APP=/Applications/ChatGPT.app
NODE="$(find_node)" || exit 1
# 装过主题的话，让后台先让开，等这个窗口关了它再接着守
INSTALLED="$HOME/Library/Application Support/ChatGPT Winter Theme"
[ -d "$INSTALLED" ] && { echo $$ > "$INSTALLED/pause"; trap 'rm -f "$INSTALLED/pause"' EXIT; }
while pgrep -f "$APP/Contents/MacOS/ChatGPT" >/dev/null; do
  echo "ChatGPT 还开着。请先存好没发的内容，再退出它（Cmd+Q）。退出后这里会自动继续。"
  sleep 4
done
"$NODE" app/run.mjs "$APP/Contents/MacOS/ChatGPT" --dev
