#!/bin/bash
# 双击运行。只看 ChatGPT 的界面结构，不改它，不记录聊天内容。
cd "$(dirname "$0")/.." || exit 1
APP=/Applications/ChatGPT.app; NODE="$(command -v node || true)"; [ -x "$NODE" ] || NODE="$APP/Contents/Resources/cua_node/bin/node"
while pgrep -f "$APP/Contents/MacOS/ChatGPT" >/dev/null; do echo "ChatGPT 还开着。请先存好没发的内容，再退出它（Cmd+Q）。退出后这里会自动继续。"; sleep 4; done
"$NODE" app/probe.mjs "$APP/Contents/MacOS/ChatGPT" 5
echo; echo "好了，可以关掉这个窗口，再像平常一样打开 ChatGPT。"
