#!/bin/bash
# 双击运行：打开带主题的 ChatGPT，改了文件会自动刷新。关掉这个窗口，ChatGPT 也会关。
cd "$(dirname "$0")" || exit 1
APP=/Applications/ChatGPT.app; NODE="$(command -v node || true)"; [ -x "$NODE" ] || NODE="$APP/Contents/Resources/cua_node/bin/node"
while pgrep -f "$APP/Contents/MacOS/ChatGPT" >/dev/null; do echo "ChatGPT 还开着。请先存好没发的内容，再退出它（Cmd+Q）。退出后这里会自动继续。"; sleep 4; done
"$NODE" app/run.mjs "$APP/Contents/MacOS/ChatGPT" --dev
