// 小动静：窗台上的她和炉火。只播精灵表，不碰聊天内容。坐标是 1920×1080 房间图里的像素，由 tools/idle.py 算出。
const SHEET = {
  idle: { x: 941, y: 419, w: 334, h: 402, n: 40, col: 8 },
  blink: { x: 1022, y: 470, w: 38, h: 38, n: 40, col: 40 },
  fire: { x: 700, y: 585, w: 150, h: 140, n: 36, col: 6 },
};
// 一圈里播到第几格：i 是当前格，j 是下一格，f 是两格之间的比例
const loopPos = (t, ms, n) => { const p = (t % ms + ms) % ms / ms * n, i = Math.floor(p) % n; return { i, j: (i + 1) % n, f: p - Math.floor(p) }; };
const cell = (s, i) => [i % s.col * s.w, Math.floor(i / s.col) * s.h, s.w, s.h];
class Blink {
  constructor(cfg, rand = Math.random) { this.c = cfg; this.r = rand; this.at = null; }
  _next(t) { const [a, b] = this.c.blinkEveryMs; this.at = t + a + (b - a) * this.r(); }
  shut(t) { if (this.at === null) this._next(t); if (t < this.at) return false; if (t < this.at + this.c.blinkShutMs) return true; this._next(t); return false; }
}
// 什么时候该动：系统没开“减少动态效果”，窗口也没被藏起来
const shouldRun = (still, hidden) => !still && !hidden;
class Loops {
  constructor(base, cfg, { still, theme }) {
    this.base = base; this.c = cfg; this.still = still; this.theme = () => theme() === 'night' ? 'night' : 'day'; this.img = {}; this.blink = new Blink(cfg); this.timer = 0; this.k = null; this.last = 0;
    const cv = n => { const c = document.createElement('canvas'); c.width = SHEET[n].w; c.height = SHEET[n].h; c.className = 'st-' + n; c.hidden = true; return c; };
    this.idle = cv('idle'); this.fire = cv('fire');
    if (!still) { document.addEventListener('visibilitychange', () => this.sync()); this._load(this.theme()).then(() => { this.sync(); this._load(this.theme() === 'night' ? 'day' : 'night'); }); }
  }
  _load(t) { if (!this.img[t]) { const o = this.img[t] = { ok: false }; o.p = Promise.all(['idle', 'blink', 'fire'].map(n => { const i = o[n] = new Image(); i.src = `${this.base}${n}-${t}.webp`; return i.decode(); })).then(() => { o.ok = true; }).catch(() => {}); } return this.img[t].p; }   // 图没读到就一直用静止图
  sync() { const run = shouldRun(this.still, document.hidden); if (run && !this.timer) { this.last = performance.now(); this.timer = setInterval(() => this.tick(performance.now()), 50); this.tick(this.last); } else if (!run && this.timer) { clearInterval(this.timer); this.timer = 0; } }
  tick(t) {
    const want = this.theme() === 'night' ? 1 : 0, need = want ? 'night' : 'day';
    if (!(this.img[need] && this.img[need].ok)) { this._load(need); if (this.k === null) return; } else if (this.k === null) this.k = want; else this.k += Math.sign(want - this.k) * Math.min(Math.abs(want - this.k), (t - this.last) / 1200);   // 换白天晚上和房间一起慢慢变
    this.last = t; const D = this.img.day, N = this.img.night, k = this.k;
    const layers = [[D, 1, k < 1], [N, k, k > 0]].filter(([o, , on]) => on && o && o.ok);
    this._draw(this.fire, 'fire', loopPos(t, this.c.fireLoopMs, SHEET.fire.n), layers, false);
    // 她在窗台上才画
    if (!this.idle.parentNode || this.idle.parentNode.classList.contains('on')) this._draw(this.idle, 'idle', loopPos(t, this.c.idleLoopMs, SHEET.idle.n), layers, this.blink.shut(t));
  }
  _draw(cv, n, p, layers, shut) {
    const g = cv.getContext('2d'), s = SHEET[n]; g.globalAlpha = 1; g.clearRect(0, 0, s.w, s.h);
    for (const [o, a] of layers) {
      g.globalAlpha = a; g.drawImage(o[n], ...cell(s, p.i), 0, 0, s.w, s.h);
      if (p.f > .02) { g.globalAlpha = a * p.f; g.drawImage(o[n], ...cell(s, p.j), 0, 0, s.w, s.h); }
      if (shut) { const b = SHEET.blink; g.globalAlpha = a; g.drawImage(o.blink, ...cell(b, p.f < .5 ? p.i : p.j), b.x - s.x, b.y - s.y, b.w, b.h); }
    }
    if (cv.hidden) { cv.hidden = false; if (cv.parentNode) cv.parentNode.classList.add('live'); }
  }
}
if (typeof module !== 'undefined') module.exports = { SHEET, loopPos, cell, Blink, shouldRun, Loops };
