// 输入框顶上的积雪，按宽度画
function snowCap(w) {
  const W = w - 24, up = [7, 4, 8, 5, 3, 7, 6], lo = [16, 20, 15, 23, 17, 14, 19], st = [54, 76, 46, 88, 62, 70, 50]; let x = 14, i = 0, t = 'M0 14C2 8 8 7 14 7', b = '';
  while (x < W - 60) { const s = Math.min(st[i % 7], W - 14 - x); t += `q${s / 2} ${up[i % 7] - 9} ${s} 0`; x += s; i++; }
  t += `L${W - 14} 7C${W - 6} 7 ${W - 1} 9 ${W} 14`; x = W; i = 0;
  while (x > 40) { const s = Math.min(st[(i + 3) % 7] * .62, x); b += `q${-s / 2} ${lo[i % 7] - 9} ${-s} 0`; x -= s; i++; }
  return `<path d="${t}${b}L0 14z" fill="var(--snow2)" transform="translate(0 1.500)"/><path d="${t}${b}L0 14z" fill="var(--snow)"/>`;
}
if (typeof module !== 'undefined') module.exports = { snowCap };
