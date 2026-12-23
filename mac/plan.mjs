// 后台下一步该做什么。只做判断，不碰系统，所以能直接测
export const MAX_FAILURES = 3;

// chat：none 没开，themed 带主题开着，bare 开着但是原版
export function nextStep({ chat, updating, paused, failures }) {
  if (chat !== 'none') return 'wait';          // 开着就不碰，哪怕是原版：可能正在用
  if (updating || paused) return 'wait';
  return failures >= MAX_FAILURES ? 'giveUp' : 'start';
}

// 连着失败几次了。你自己打开过原版，说明 ChatGPT 是好的，从头再数
export function countFailures(failures, event) {
  if (event === 'failed') return failures + 1;
  return event === 'worked' || event === 'openedByYou' ? 0 : failures;
}
