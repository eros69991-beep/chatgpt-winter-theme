// 进度条：一条 Q 版长条龙。尾巴在左边不动，身子随进度变长，头就是进度走到的位置。
const DRAGON = { h: 40, head: 34, tail: 14, y: 27 };

// p: 0~1，w: 总宽。返回尾巴和脖子的位置
function dragonGeo(p, w) {
  const progress = Math.min(Math.max(p, 0), 1);
  const x0 = DRAGON.tail;
  const end = w - DRAGON.head + 6;
  const x1 = x0 + (end - x0) * progress;
  return { x0, x1, right: x1 + DRAGON.head - 6 };
}

const svgPoint = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

// 身子的中线和粗细
function dragonSpine(x0, x1) {
  const length = x1 - x0;
  const waves = Math.max(1, Math.round(length / 23));
  const step = length / waves || 1;
  const height = length < 6 ? 0 : 1;                     // 太短就不扭
  const swing = Math.min(3.2, step * .16);
  const middle = x => DRAGON.y + Math.sin((x - x0) / step * Math.PI) * -swing * height;
  // 尾巴尖细，往前慢慢变粗
  const half = x => 1.3 + 3.8 * Math.min(1, Math.max(0, (x - x0) / 26)) ** .8;
  const points = [];
  for (let x = x0; x <= x1 + .01; x += Math.max(.5, length / 60)) points.push([x, middle(x)]);
  return { x0, x1, middle, half, points };
}

function dragonBody({ points, half }) {
  const edge = side => points.map(([x, y]) => svgPoint(x, y + side * half(x)));
  return `M${edge(-1).join('L')}L${edge(1).reverse().join('L')}z`;
}

function dragonFins({ x0, x1, middle, half }) {
  let d = '';
  for (let x = x0 + 15; x < x1 - 5; x += 6.5) {
    d += `M${x - 2.6} ${middle(x) - half(x) + .5}q.6-4.6 -.6-5.4q3.800.8 5 5.4z`;
  }
  return d;
}

function dragonBelly({ x0, x1, middle }) {
  let d = '';
  for (let x = x0 + 18; x < x1 - 3; x += 4.2) d += `M${x} ${middle(x) + 1.8}l-1 3`;
  return d;
}

// 肚子上那条浅色的线
function dragonStripe({ x0, points }) {
  const line = points.filter(([x]) => x > x0 + 14).map(([x, y]) => svgPoint(x, y + 3)).join('L');
  return 'M' + (line || `${x0} ${DRAGON.y}`);
}

function dragonLegs({ x0, x1, middle }) {
  if (x1 - x0 <= 44) return '';
  return [.26, .74].map(at => {
    const x = x0 + (x1 - x0) * at;
    const y = middle(x);
    const leg = `M${x} ${y + 3}q-3.500 2.500-1.500 6.500h5q1-3 .5-6z`;
    const toes = `M${x - 1} ${y + 9.500}v-1.600M${x + 1.200} ${y + 9.500}v-1.600`;
    return `<path d="${leg}" fill="var(--dg)" stroke="var(--do)" stroke-width="1.100" stroke-linejoin="round"/>`
      + `<path d="${toes}" stroke="var(--do)" stroke-width=".8"/>`;
  }).join('');
}

function dragonTail(x, y) {
  const d = `M${x + 3} ${y + .5}C${x - 3} ${y + 1} ${x - 9} ${y - 1} ${x - 12} ${y - 7}`
    + 'c2.500 1 4.500 1 6 .3-2-2-2.800-4.500-2-7.800 2 2.300 4.200 3 6.200 3'
    + '-.6-1.800-.4-3.300.6-4.800 1.600 4.500 5.200 6 5.200 13z';
  return `<path d="${d}" fill="#fff" stroke="var(--do)" stroke-width="1.100" stroke-linejoin="round"/>`;
}

const DRAGON_HORNS = 'M9 3C7 0 6-3 6.500-6M7.200-1.500C5-2 3.500-3.500 3-5.500'
  + 'M15 2.500c-.5-3 0-6 2-8.500M15.300-2.500c2 0 3.500-1 4.500-2.800';

// 头是固定的一张小画，只挪位置
const DRAGON_HEAD = `
<!-- 后脑的毛 -->
<path d="M4 6C-1 7-3 11-2 15c1.500-1.500 2.500-1.500 3.500-1-1.500 2-1.500 4 0 6 1-1.500 2.500-2 4-1.500z"
  fill="#fff" stroke="var(--do)" stroke-width="1" stroke-linejoin="round"/>
<!-- 角：先画粗的深色当描边，再画细的 -->
<path d="${DRAGON_HORNS}" stroke="var(--dh2)" stroke-width="3.400" fill="none" stroke-linecap="round"/>
<path d="${DRAGON_HORNS}" stroke="var(--dh)" stroke-width="1.900" fill="none" stroke-linecap="round"/>
<!-- 脸 -->
<path d="M3 11C3 5 7 1.500 13 1.500c5.500 0 9 3 10 7 3.500.5 6 2.500 6 5.500 0 3.500-3.500 5.500-8 5.500H12C6.500 19.500 3 16.500 3 11z"
  fill="var(--dg)" stroke="var(--do)" stroke-width="1.200"/>
<!-- 刘海 -->
<path d="M9 2.500c1.500 1 2 2.500 1.500 4.500 1.500-1.200 2.500-2.800 2.800-4.800 1.500 1.200 2 2.600 1.700 4.300 1.600-1 2.700-2.300 3-3.800C15.500.8 11.500.8 9 2.500z"
  fill="#fff" stroke="var(--do)" stroke-width=".9" stroke-linejoin="round"/>
<!-- 眼睛，会眨 -->
<g class="ey">
<path d="M13.200 10.200h6.600v1.200c0 2.600-1.300 4-3.200 4s-3.400-1.500-3.400-4z" fill="#2a1b1f"/>
<path d="M14.300 11.300h4.600c0 2-.9 3-2.200 3s-2.300-1-2.400-3z" fill="#d79a3c"/>
<circle cx="17.900" cy="11.900" r=".9" fill="#fff"/>
</g>
<path d="M12.300 10.100h8.200" stroke="#2a1b1f" stroke-width="1.500" stroke-linecap="round"/>
<!-- 腮红、鼻孔、嘴 -->
<ellipse cx="11.600" cy="15" rx="2" ry="1.200" fill="#ee9aa0" opacity=".8"/>
<circle cx="26.300" cy="12" r=".8" fill="var(--do)"/>
<path d="M22 16.300c1.800.5 3.600.4 5.200-.3" stroke="var(--do)" stroke-width="1.100" fill="none" stroke-linecap="round"/>
<!-- 胡须 -->
<path d="M25.500 14.200c3 .2 4.500 2 7 1M25 15.500c2.300 1.500 3.500 3.500 6 3.500"
  stroke="var(--dy)" stroke-width="1.100" fill="none" stroke-linecap="round"/>`;

function dragonBar(p, w) {
  const { x0, x1 } = dragonGeo(p, w);
  const spine = dragonSpine(x0, x1);
  const y = DRAGON.y;
  const head = svgPoint(x1 - 4, spine.middle(x1) - 13);
  const size = `viewBox="0 0 ${w} ${DRAGON.h}" width="${w}" height="${DRAGON.h}"`;
  return `<svg class="xm-dragon" ${size} role="img" aria-label="进度 ${Math.round(p * 100)}%">
<path d="M${x0} ${y + 1}H${w - 6}" stroke="var(--dt)" stroke-width="5" stroke-linecap="round"/>
${dragonLegs(spine)}
<path d="${dragonFins(spine)}" fill="var(--dy)" stroke="var(--do)" stroke-width=".7" stroke-linejoin="round"/>
${dragonTail(x0, y)}
<path d="${dragonBody(spine)}"
  fill="var(--dg)" stroke="var(--do)" stroke-width="2.200" stroke-linejoin="round" paint-order="stroke"/>
<path d="${dragonStripe(spine)}" stroke="var(--dy)" stroke-opacity=".34" stroke-width="3.200" fill="none"/>
<path d="${dragonBelly(spine)}" stroke="var(--dy)" stroke-width=".8" fill="none"/>
<g class="hd" transform="translate(${head})">${DRAGON_HEAD}</g></svg>`;
}
if (typeof module !== 'undefined') module.exports = { dragonGeo, dragonBar, DRAGON };
