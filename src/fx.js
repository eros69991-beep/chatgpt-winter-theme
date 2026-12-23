// 瞬移：原地炸开一圈雪花和雪团，挡住切换
class SnowBurst {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d'); this.p = []; this.on = false; }
  burst(x, y, r) {
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + Math.random() * .3; this.p.push({ k: 0, x, y, a, d: r * (.15 + Math.random() * .25), v: r * (.9 + Math.random() * .35), s: r * (.2 + Math.random() * .16), t: 0, l: 620 + Math.random() * 180 }); }
    // 中间补一层雪团，否则会看见她凭空消失
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; this.p.push({ k: 0, x, y, a, d: r * (i % 2 ? .1 : .42), v: r * .22, s: r * .62, t: 0, l: 520 + Math.random() * 120 }); }
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283; this.p.push({ k: 1, x, y, a, d: 0, v: r * (1 + Math.random() * .9), s: r * (.05 + Math.random() * .08), q: Math.random() * 3, t: 0, l: 900 + Math.random() * 700 }); }
    if (!this.on) { this.on = true; this.last = performance.now(); requestAnimationFrame(t => this.step(t)); }
  }
  flake(s) { const g = this.g; g.beginPath(); for (let k = 0; k < 6; k++) { const c = Math.cos(k * 1.0472), n = Math.sin(k * 1.0472), L = (u, v) => g.lineTo(u * c - v * n, u * n + v * c), M = (u, v) => g.moveTo(u * c - v * n, u * n + v * c); M(0, 0); L(s, 0); M(s * .55, 0); L(s * .85, s * .28); M(s * .55, 0); L(s * .85, -s * .28); } g.stroke(); }
  step(t) {
    const g = this.g, w = this.cv.clientWidth, h = this.cv.clientHeight, dp = Math.min(devicePixelRatio || 1, 2), dt = Math.min(t - this.last, 50); this.last = t;
    if (this.cv.width !== Math.round(w * dp) || this.cv.height !== Math.round(h * dp)) { this.cv.width = Math.round(w * dp); this.cv.height = Math.round(h * dp); }
    g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h); g.lineCap = 'round';
    this.p = this.p.filter(p => (p.t += dt) < p.l);
    for (const p of this.p) {
      const u = p.t / p.l, e = 1 - (1 - u) ** 3, d = p.d + p.v * e, x = p.x + Math.cos(p.a) * d, y = p.y + Math.sin(p.a) * d + (p.k ? 40 * u * u : 0);
      if (p.k) { g.save(); g.translate(x, y); g.rotate(p.q + u * 2); g.globalAlpha = 1 - u * u; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, p.s * .16); this.flake(p.s); g.restore(); }
      else { const s = p.s * (u < .2 ? .6 + u * 2 : 1 - (u - .2) * .9); g.globalAlpha = (1 - u) ** 1.3; const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, '#fff'); q.addColorStop(.55, 'rgba(240,248,255,.92)'); q.addColorStop(1, 'rgba(214,232,250,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 6.283); g.fill(); }
    }
    g.globalAlpha = 1;
    if (this.p.length) requestAnimationFrame(t => this.step(t)); else { this.on = false; g.clearRect(0, 0, w, h); }
  }
}
