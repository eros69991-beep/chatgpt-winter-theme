// 瞬移：原地炸开一圈雪花和雪团，挡住切换
const FULL_TURN = 6.283;
const MAX_FRAME_MS = 50;   // 卡了一下再回来，也不让雪花一次飞太远
const jitter = (base, extra) => base + Math.random() * extra;

class SnowBurst {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.flying = [];
    this.running = false;
  }

  // x、y 是中心，r 是她大概多大。每一片：angle 往哪飞，from 从多远开始，travel 飞多远，life 活多久
  burst(x, y, r) {
    for (let i = 0; i < 16; i++) {
      this.flying.push({
        kind: 'puff', x, y, age: 0,
        angle: jitter(i / 16 * FULL_TURN, .3),
        from: r * jitter(.15, .25),
        travel: r * jitter(.9, .35),
        size: r * jitter(.2, .16),
        life: jitter(620, 180),
      });
    }
    // 中间补一层雪团，否则会看见她凭空消失
    for (let i = 0; i < 12; i++) {
      this.flying.push({
        kind: 'puff', x, y, age: 0,
        angle: i / 12 * FULL_TURN,
        from: r * (i % 2 ? .1 : .42),
        travel: r * .22,
        size: r * .62,
        life: jitter(520, 120),
      });
    }
    for (let i = 0; i < 26; i++) {
      this.flying.push({
        kind: 'flake', x, y, age: 0,
        angle: Math.random() * FULL_TURN,
        from: 0,
        travel: r * jitter(1, .9),
        size: r * jitter(.05, .08),
        spin: Math.random() * 3,
        life: jitter(900, 700),
      });
    }
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(t => this.step(t));
  }

  step(t) {
    const { g, canvas } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const elapsed = Math.min(t - this.last, MAX_FRAME_MS);
    this.last = t;
    this._fitCanvas(width, height);
    g.clearRect(0, 0, width, height);
    g.lineCap = 'round';

    this.flying = this.flying.filter(piece => (piece.age += elapsed) < piece.life);
    for (const piece of this.flying) this._drawPiece(piece);
    g.globalAlpha = 1;

    if (this.flying.length) {
      requestAnimationFrame(next => this.step(next));
    } else {
      this.running = false;
      g.clearRect(0, 0, width, height);
    }
  }

  _fitCanvas(width, height) {
    const { canvas } = this;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.g.setTransform(scale, 0, 0, scale, 0, 0);
  }

  _drawPiece(piece) {
    const u = piece.age / piece.life;                       // 走了几成，0 到 1
    const distance = piece.from + piece.travel * (1 - (1 - u) ** 3);   // 先快后慢
    const fall = piece.kind === 'flake' ? 40 * u * u : 0;
    const x = piece.x + Math.cos(piece.angle) * distance;
    const y = piece.y + Math.sin(piece.angle) * distance + fall;
    if (piece.kind === 'flake') this._drawFlake(piece, x, y, u);
    else this._drawPuff(piece, x, y, u);
  }

  _drawFlake({ size, spin }, x, y, u) {
    const { g } = this;
    g.save();
    g.translate(x, y);
    g.rotate(spin + u * 2);
    g.globalAlpha = 1 - u * u;
    g.strokeStyle = '#fff';
    g.lineWidth = Math.max(1, size * .16);
    this._traceFlake(size);
    g.restore();
  }

  // 六根枝，每根上面分两个小叉
  _traceFlake(s) {
    const { g } = this;
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const cos = Math.cos(k * 1.0472);
      const sin = Math.sin(k * 1.0472);
      const line = (u, v) => g.lineTo(u * cos - v * sin, u * sin + v * cos);
      const move = (u, v) => g.moveTo(u * cos - v * sin, u * sin + v * cos);
      move(0, 0);
      line(s, 0);
      move(s * .55, 0);
      line(s * .85, s * .28);
      move(s * .55, 0);
      line(s * .85, -s * .28);
    }
    g.stroke();
  }

  _drawPuff(piece, x, y, u) {
    const { g } = this;
    const size = piece.size * (u < .2 ? .6 + u * 2 : 1 - (u - .2) * .9);   // 先胀开，再慢慢缩
    const white = g.createRadialGradient(x, y, 0, x, y, size);
    white.addColorStop(0, '#fff');
    white.addColorStop(.55, 'rgba(240,248,255,.92)');
    white.addColorStop(1, 'rgba(214,232,250,0)');
    g.globalAlpha = (1 - u) ** 1.3;
    g.fillStyle = white;
    g.beginPath();
    g.arc(x, y, size, 0, FULL_TURN);
    g.fill();
  }
}
if (typeof module !== 'undefined') module.exports = { SnowBurst };
