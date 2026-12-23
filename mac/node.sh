# 找一个能用的 Node（20 以上）。自己装的优先，没有就用 ChatGPT 自带的
find_node() {
  local candidate
  for candidate in "$(command -v node)" /usr/local/bin/node /opt/homebrew/bin/node \
    /Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node; do
    [ -x "$candidate" ] || continue
    [ "$("$candidate" -p 'parseInt(process.versions.node) >= 20' 2>/dev/null)" = true ] && { echo "$candidate"; return; }
  done
  echo "没找到能用的 Node。请先从 nodejs.org 安装。" >&2
  return 1
}
