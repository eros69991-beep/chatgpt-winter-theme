// 进度条：一条 Q 版长条龙。尾巴在左边不动，身子随进度变长，头就是进度走到的位置。
const DRAGON = { h: 40, head: 34, tail: 14, y: 27 };
function dragonGeo(p, w) {                      // p: 0~1，w: 总宽。返回尾巴和脖子的位置
  const c = Math.min(Math.max(p, 0), 1), x0 = DRAGON.tail, end = w - DRAGON.head + 6;
  return { x0, x1: x0 + (end - x0) * c, right: x0 + (end - x0) * c + DRAGON.head - 6 };
}
function dragonBar(p, w) {
  const { x0, x1 } = dragonGeo(p, w), Y = DRAGON.y, n = Math.max(1, Math.round((x1 - x0) / 23)), step = (x1 - x0) / n || 1, amp = Math.min(3.2, step * .16);
  const f = x => Y + Math.sin((x - x0) / step * Math.PI) * -amp * ((x1 - x0) < 6 ? 0 : 1), pts = []; for (let x = x0; x <= x1 + .01; x += Math.max(.5, (x1 - x0) / 60)) pts.push([x, f(x)]);
  // 身子：尾巴尖细，往前慢慢变粗
  const half = x => 1.3 + 3.8 * Math.min(1, Math.max(0, (x - x0) / 26)) ** .8, side = (k, g) => pts.map(([x, y]) => `${x.toFixed(1)} ${(y + k * (half(x) + g)).toFixed(1)}`);
  const body = g => 'M' + side(-1, g).join('L') + 'L' + side(1, g).reverse().join('L') + 'z';
  let fin = '', belly = '', leg = '';
  for (let x = x0 + 15; x < x1 - 5; x += 6.5) fin += `M${x - 2.6} ${f(x) - half(x) + .5}q.6-4.6 -.6-5.4q3.800.8 5 5.4z`;
  for (let x = x0 + 18; x < x1 - 3; x += 4.2) belly += `M${x} ${f(x) + 1.8}l-1 3`;
  for (const t of [.26, .74]) { const x = x0 + (x1 - x0) * t; if (x1 - x0 > 44) leg += `<path d="M${x} ${f(x) + 3}q-3.500 2.500-1.500 6.500h5q1-3 .5-6z" fill="var(--dg)" stroke="var(--do)" stroke-width="1.100" stroke-linejoin="round"/><path d="M${x - 1} ${f(x) + 9.500}v-1.600M${x + 1.200} ${f(x) + 9.500}v-1.600" stroke="var(--do)" stroke-width=".8"/>`; }
  const hx = x1 - 4, hy = f(x1) - 13;
  return `<svg class="xm-dragon" viewBox="0 0 ${w} ${DRAGON.h}" width="${w}" height="${DRAGON.h}" role="img" aria-label="进度 ${Math.round(p * 100)}%">
<path d="M${x0} ${Y + 1}H${w - 6}" stroke="var(--dt)" stroke-width="5" stroke-linecap="round"/>
${leg}<path d="${fin}" fill="var(--dy)" stroke="var(--do)" stroke-width=".7" stroke-linejoin="round"/>
<path d="M${x0 + 3} ${Y + .5}C${x0 - 3} ${Y + 1} ${x0 - 9} ${Y - 1} ${x0 - 12} ${Y - 7}c2.500 1 4.500 1 6 .3-2-2-2.800-4.500-2-7.800 2 2.300 4.200 3 6.200 3-.6-1.800-.4-3.300.6-4.800 1.600 4.500 5.200 6 5.200 13z" fill="#fff" stroke="var(--do)" stroke-width="1.100" stroke-linejoin="round"/>
<path d="${body(0)}" fill="var(--dg)" stroke="var(--do)" stroke-width="2.200" stroke-linejoin="round" paint-order="stroke"/>
<path d="M${pts.filter(q => q[0] > x0 + 14).map(([x, y]) => `${x.toFixed(1)} ${(y + 3).toFixed(1)}`).join("L") || `${x0} ${Y}`}" stroke="var(--dy)" stroke-opacity=".34" stroke-width="3.200" fill="none"/><path d="${belly}" stroke="var(--dy)" stroke-width=".8" fill="none"/>
<g class="hd" transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)})">
<path d="M4 6C-1 7-3 11-2 15c1.500-1.500 2.500-1.500 3.500-1-1.500 2-1.500 4 0 6 1-1.500 2.500-2 4-1.500z" fill="#fff" stroke="var(--do)" stroke-width="1" stroke-linejoin="round"/>
<path d="M9 3C7 0 6-3 6.500-6M7.200-1.500C5-2 3.500-3.500 3-5.500M15 2.500c-.5-3 0-6 2-8.500M15.300-2.500c2 0 3.500-1 4.500-2.800" stroke="var(--dh2)" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M9 3C7 0 6-3 6.500-6M7.200-1.500C5-2 3.500-3.500 3-5.500M15 2.500c-.5-3 0-6 2-8.500M15.300-2.500c2 0 3.500-1 4.500-2.800" stroke="var(--dh)" stroke-width="1.900" fill="none" stroke-linecap="round"/>
<path d="M3 11C3 5 7 1.500 13 1.500c5.500 0 9 3 10 7 3.500.5 6 2.500 6 5.500 0 3.500-3.500 5.500-8 5.500H12C6.500 19.500 3 16.500 3 11z" fill="var(--dg)" stroke="var(--do)" stroke-width="1.200"/>
<path d="M9 2.500c1.500 1 2 2.500 1.500 4.500 1.500-1.200 2.500-2.800 2.800-4.800 1.500 1.200 2 2.600 1.700 4.300 1.600-1 2.700-2.300 3-3.800C15.500.8 11.500.8 9 2.500z" fill="#fff" stroke="var(--do)" stroke-width=".9" stroke-linejoin="round"/>
<g class="ey"><path d="M13.200 10.200h6.600v1.200c0 2.600-1.300 4-3.200 4s-3.400-1.500-3.400-4z" fill="#2a1b1f"/><path d="M14.300 11.300h4.600c0 2-.9 3-2.200 3s-2.300-1-2.400-3z" fill="#d79a3c"/><circle cx="17.900" cy="11.900" r=".9" fill="#fff"/></g><path d="M12.300 10.100h8.200" stroke="#2a1b1f" stroke-width="1.500" stroke-linecap="round"/>
<ellipse cx="11.600" cy="15" rx="2" ry="1.200" fill="#ee9aa0" opacity=".8"/><circle cx="26.300" cy="12" r=".8" fill="var(--do)"/><path d="M22 16.300c1.800.5 3.600.4 5.200-.3" stroke="var(--do)" stroke-width="1.100" fill="none" stroke-linecap="round"/>
<path d="M25.500 14.200c3 .2 4.500 2 7 1M25 15.500c2.300 1.500 3.500 3.500 6 3.500" stroke="var(--dy)" stroke-width="1.100" fill="none" stroke-linecap="round"/></g></svg>`;
}
if (typeof module !== 'undefined') module.exports = { dragonGeo, dragonBar, DRAGON };
