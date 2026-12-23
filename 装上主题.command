#!/bin/bash
# 双击运行：以后点 ChatGPT 图标，直接就是冬日主题。改了代码想更新，再双击一次。
cd "$(dirname "$0")" || exit 1
. mac/node.sh
NODE="$(find_node)" && "$NODE" mac/install.mjs
echo; echo "可以关掉这个窗口了。"
