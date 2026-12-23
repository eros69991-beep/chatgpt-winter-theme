#!/bin/bash
# 双击运行：停掉后台程序、删掉主题，ChatGPT 恢复原样。
cd "$(dirname "$0")" || exit 1
. mac/node.sh
NODE="$(find_node)" && "$NODE" mac/install.mjs --remove
echo; echo "可以关掉这个窗口了。"
