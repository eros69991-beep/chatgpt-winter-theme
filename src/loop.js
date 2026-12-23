// 小动静：她和炉火。只播精灵表，不碰聊天内容。坐标是 1920×1080 房间图里的像素，由 tools/ 里的做图脚本算出。
// blink.states：1 = 只有闭眼；2 = 先半闭再闭（脸大的时候用）
const PACK = {
  fire: { file: 'fire', x: 700, y: 585, w: 150, h: 140, n: 36, col: 6, ms: 'fireLoopMs' },
  window: { file: 'idle', x: 941, y: 419, w: 334, h: 402, n: 40, col: 8, ms: 'idleLoopMs', blink: { file: 'blink', x: 81, y: 51, w: 38, h: 38, col: 40, states: 1 } },
  desk: { file: 'desk-loop', x: 1467, y: 497, w: 302, h: 522, n: 50, col: 8, ms: 'deskLoopMs', blink: { file: 'desk-blink', x: 144, y: 80, w: 36, h: 34, col: 10, states: 1 } },
  // 这两张和静止图一样大，直接盖满；大脑叫 near，layout 决定用哪张
  table: { file: 'table-loop', full: true, w: 690, h: 831, n: 20, col: 5, ms: 'nearLoopMs', blink: { file: 'table-blink', x: 198, y: 329, w: 196, h: 72, col: 10, states: 2 } },
  input: { file: 'lean-loop', full: true, w: 812, h: 864, n: 20, col: 5, ms: 'nearLoopMs', blink: { file: 'lean-blink', x: 207, y: 355, w: 208, h: 76, col: 10, states: 2 } },
};
// 图从哪来：试玩页是文件夹，接到 ChatGPT 时是一个函数
const assetUrl = (base, f) => typeof base === 'function' ? base(f) : `${base}${f}.webp`;
// 一圈里播到第几格：i 是当前格，j 是下一格，f 是两格之间的比例
const loopPos = (t, ms, n) => { const p = (t % ms + ms) % ms / ms * n, i = Math.floor(p) % n; return { i, j: (i + 1) % n, f: p - Math.floor(p) }; };
const cell = (s, i) => [i % s.col * s.w, Math.floor(i / s.col) * s.h, s.w, s.h];
class Blink {
  constructor(cfg, rand = Math.random) { this.c = cfg; this.r = rand; this.at = null; }
  _next(t) { const [a, b] = this.c.blinkEveryMs; this.at = t + a + (b - a) * this.r(); }
  // 0 睁着，1 半闭，2 闭着
  level(t) {
    if (this.at === null) this._next(t);
    const u = t - this.at, h = this.c.blinkHalfMs, s = this.c.blinkShutMs;
    if (u < 0) return 0; if (u < h) return 1; if (u < h + s) return 2; if (u < h * 2 + s) return 1;
    this._next(t); return 0;
  }
}
// 什么时候该动：系统没开“减少动态效果”，窗口也没被藏起来
const shouldRun = (still, hidden) => !still && !hidden;
class Loops {
  constructor(base, cfg, { still, theme }) {
    this.base = base; this.c = cfg; this.still = still; this.theme = () => theme() === 'night' ? 'night' : 'day'; this.img = {}; this.blink = new Blink(cfg); this.timer = 0; this.k = null; this.last = 0; this.cv = {}; this.seen = {}; this.t0 = {};
    for (const n in PACK) { const c = this.cv[n] = document.createElement('canvas'); c.width = PACK[n].w; c.height = PACK[n].h; c.className = 'st-loop'; c.dataset.loop = n; c.hidden = true; }
    if (!still) { document.addEventListener('visibilitychange', () => this.sync()); Promise.all(['fire', 'window'].map(n => this._load(n, this.theme()))).then(() => this.sync()); }
  }
  // 图没读到就一直用静止图
  _load(n, t) {
    const k = n + '-' + t; if (!this.img[k]) {
      const o = this.img[k] = { ok: false }, get = f => { const i = new Image(); i.src = assetUrl(this.base, `${f}-${t}`); return i.decode().then(() => i); }, P = PACK[n];
      o.p = Promise.all([get(P.file), P.blink && get(P.blink.file)]).then(([a, b]) => { o.loop = a; o.blink = b; o.ok = true; }).catch(() => {});
    } return this.img[k].p;
  }
  want(n) { if (n === 'small') n = 'input'; if (!this.still && PACK[n]) this._load(n, this.theme()); }   // 瞬移刚开始就去读，人到时正好能动
  sync() { const run = shouldRun(this.still, document.hidden); if (run && !this.timer) { this.last = performance.now(); this.timer = setInterval(() => this.tick(performance.now()), 50); this.tick(this.last); } else if (!run && this.timer) { clearInterval(this.timer); this.timer = 0; } }
  stop() { this.still = true; clearInterval(this.timer); this.timer = 0; }
  tick(t) {
    const to = this.theme() === 'night' ? 1 : 0; if (this.k === null) this.k = to;
    this.k += Math.sign(to - this.k) * Math.min(Math.abs(to - this.k), (t - this.last) / 1200); this.last = t;   // 换白天晚上，和房间一起慢慢变
    const lv = this.blink.level(t);
    for (const n in PACK) {
      const cv = this.cv[n], who = cv.parentNode; if (!who) continue;
      if (n !== 'fire' && !who.classList.contains('on')) { this.t0[n] = null; if (n !== 'window' && this.seen[n] && t - this.seen[n] > this.c.dropMs) this._drop(n); continue; }
      this.seen[n] = t; this._load(n, this.theme());
      const D = this.img[n + '-day'], N = this.img[n + '-night'], need = to ? N : D; if (!need.ok && cv.hidden) continue;
      let L = [[D, 1, this.k < 1], [N, this.k, this.k > 0]].filter(([o, , on]) => on && o && o.ok); if (!L.length) continue; if (L.length === 1) L = [[L[0][0], 1]];
      if (this.t0[n] == null) this.t0[n] = t;
      this._draw(cv, PACK[n], loopPos(t - this.t0[n], this.c[PACK[n].ms], PACK[n].n), L, lv);
      if (cv.hidden) { cv.hidden = false; who.classList.add('live'); }
    }
  }
  _drop(n) { delete this.img[n + '-day']; delete this.img[n + '-night']; delete this.seen[n]; this.cv[n].hidden = true; this.cv[n].parentNode.classList.remove('live'); }
  _draw(cv, s, p, layers, lv) {
    const g = cv.getContext('2d'); g.globalAlpha = 1; g.clearRect(0, 0, s.w, s.h);
    for (const [o, a] of layers) {
      g.globalAlpha = a; g.drawImage(o.loop, ...cell(s, p.i), 0, 0, s.w, s.h);
      if (p.f > .02) { g.globalAlpha = a * p.f; g.drawImage(o.loop, ...cell(s, p.j), 0, 0, s.w, s.h); }
      const b = s.blink; if (!b) continue; const st = lv - 3 + b.states; if (lv && st >= 0) { g.globalAlpha = a; g.drawImage(o.blink, ...cell(b, st * s.n + (p.f < .5 ? p.i : p.j)), b.x, b.y, b.w, b.h); }
    }
  }
}
if (typeof module !== 'undefined') module.exports = { PACK, assetUrl, loopPos, cell, Blink, shouldRun, Loops };
