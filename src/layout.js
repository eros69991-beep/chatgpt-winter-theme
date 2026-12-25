// 只算位置：给窗口大小和侧边栏宽度，返回房间、文字、输入框、她能去哪。
// 不碰页面，所以能用 node 直接测。
const IMG = 16 / 9;
// 她在房间图里的位置（占图宽、图高的比例）。clear = 文字不能越过的左边线
const SPOT = {
  window: { x: .49115, y: .38796, w: .17292, clear: .5047, right: .664 },
  desk:   { x: .76510, y: .46204, w: .15521, clear: .7651, right: .9026 }, // right = 手，尾巴尖允许被裁
  table:  { x: .51550, y: .28230, w: .26790, clear: .5155, right: .7834 },
};
const L = {
  pad: 32,                  // 文字、输入框离边多远
  gap: 14,                  // 文字离她多远
  textMax: 655,             // 文字最宽
  textWide: 768,            // 开了宽栏，文字最宽
  textMinBig: 390,          // 文字最窄，窗口大的时候
  textMinMid: 400,          // 文字最窄，窗口中等的时候
  big: 1000,                // 剩余宽度到这么多算大：趴桌子
  mid: 680,                 // 到这么多算中等：趴输入框
  inputH: 96,
  inputBottom: 22,
  leanMax: 460,             // 趴输入框的她最宽、最窄、小窗口里多宽
  leanMin: 180,
  leanSmall: 150,
  leanRatio: 864 / 812,     // 图的高比宽
};
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

function layout({ W, H, side = 0, right = 0, home = false, wide = false }) {
  const VR = W - right, main = VR - side;                  // VR：右边能看到哪
  const iw = Math.max(W, H * IMG);                         // iw、ih：房间图放大到多大
  const ih = iw / IMG;
  const oy = (H - ih) * .7;
  const lo = VR - iw;                                      // lo：再往左挪，右边就露底了
  const x0 = side + L.pad;                                 // x0：文字最靠左能到哪
  let tier = main >= L.big ? 'big' : main >= L.mid ? 'mid' : 'small';
  const can = { window: false, desk: false, table: false, input: false, small: false };
  let ox = clamp(0, lo, side);
  if (tier === 'big') {
    // 电脑桌的手要露出来，同时窗台左边要留得下文字
    const hi = Math.min(0, VR - 10 - SPOT.desk.right * iw);
    const need = x0 + L.textMinBig + L.gap - SPOT.window.clear * iw;
    if (hi >= Math.max(lo, need)) { ox = hi; can.desk = true; }
  }
  if (tier !== 'small') {
    if (!can.desk) {
      const min = Math.max(lo, x0 + L.textMinMid + L.gap - SPOT.window.clear * iw);
      const max = Math.min(side, VR + 6 - SPOT.window.right * iw);
      if (min <= max) {
        ox = clamp(0, min, max);
        can.window = true;
      } else {
        tier = 'small';
      }
    } else can.window = true;
  }
  let text;
  if (tier === 'small') {
    const w = Math.min(L.textMax, main - L.pad);
    text = { x: side + (main - w) / 2, w };
    can.small = true;
    ox = clamp(side + main / 2 - .58 * iw, lo, side);
  } else {
    const end = SPOT.window.clear * iw + ox - L.gap;
    const w = Math.min(L.textMax, end - x0);
    text = { x: x0 + Math.max(0, (end - x0 - w) / 2), w };
    const { clear, right: edge } = SPOT.table;
    can.table = tier === 'big' && clear * iw + ox >= text.x + text.w && edge * iw + ox <= VR;
  }
  if (wide) {
    const w = Math.max(text.w, Math.min(L.textWide, main - L.pad * 2));
    text = { x: side + (main - w) / 2, w };
  }
  const pad = tier === 'small' ? 16 : L.pad;
  const composer = { x: side + pad, w: main - pad * 2, h: L.inputH, y: H - L.inputBottom - L.inputH };
  // 趴输入框：用文字右边剩下的空
  const room = VR - 12 - (text.x + text.w) - 8;
  const leanW = tier === 'small' ? L.leanSmall : Math.min(L.leanMax, room, (composer.y - 60) / L.leanRatio);
  const leanH = leanW * L.leanRatio;
  can.input = tier !== 'small' && leanW >= L.leanMin;
  const lean = {
    w: leanW,
    h: leanH,
    x: VR - (tier === 'small' ? 20 : 12) - leanW,
    y: composer.y - leanH + leanW * .10,
  };
  if (home && tier !== 'small') {
    const center = side + main / 2 - (can.desk ? .6275 : .56) * iw;
    const max = can.desk ? Math.min(side, VR - 10 - SPOT.desk.right * iw) : side;
    ox = clamp(center, lo, max);
  }
  // 她在某个位置时，占窗口里的哪一块
  const box = place => {
    if (place === 'input' || place === 'small') return { ...lean };
    const spot = SPOT[place];
    return { x: spot.x * iw + ox, y: spot.y * ih + oy, w: spot.w * iw };
  };
  const foot = tier === 'small' ? lean.h : 0;
  return { tier, main, wide, room: { x: ox, y: oy, w: iw, h: ih }, text, composer, can, lean, box, foot };
}
// 大脑说去哪，这里翻译成真正露面的位置。看不见的地方不许去。
function resolve(l, place, waiting) {
  if (l.wide) return null;   // 宽栏会盖住她的位置，她先不出来
  if (place === 'near') {
    if (l.can.table) return 'table';
    if (l.can.input) return 'input';
    if (waiting) return 'small';
  }
  if (place === 'desk' && l.can.desk) return 'desk';
  return l.can.window ? 'window' : null;
}
if (typeof module !== 'undefined') module.exports = { layout, resolve, SPOT, L };
