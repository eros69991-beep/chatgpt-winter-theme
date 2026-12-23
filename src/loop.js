// 小动静：她和炉火。只播精灵表，不碰聊天内容。坐标是 1920×1080 房间图里的像素，由 tools/ 里的做图脚本算出。
// 每一项：file 图名，x、y、w、h 在哪、多大，n 一共几格，col 一行几格，ms 一圈多久（在 config.js 里）
// blink：眼睛那一小块在这张图里的位置。states：1 = 只有闭眼；2 = 先半闭再闭（脸大的时候用）
const PACK = {
  fire: { file: 'fire', x: 700, y: 585, w: 150, h: 140, n: 36, col: 6, ms: 'fireLoopMs' },
  window: {
    file: 'idle', x: 941, y: 419, w: 334, h: 402, n: 40, col: 8, ms: 'idleLoopMs',
    blink: { file: 'blink', x: 81, y: 51, w: 38, h: 38, col: 40, states: 1 },
  },
  desk: {
    file: 'desk-loop', x: 1467, y: 497, w: 302, h: 522, n: 50, col: 8, ms: 'deskLoopMs',
    blink: { file: 'desk-blink', x: 144, y: 80, w: 36, h: 34, col: 10, states: 1 },
  },
  // 这两张和静止图一样大，直接盖满；大脑叫 near，layout 决定用哪张
  table: {
    file: 'table-loop', full: true, w: 690, h: 831, n: 20, col: 5, ms: 'nearLoopMs',
    blink: { file: 'table-blink', x: 198, y: 329, w: 196, h: 72, col: 10, states: 2 },
  },
  input: {
    file: 'lean-loop', full: true, w: 812, h: 864, n: 20, col: 5, ms: 'nearLoopMs',
    blink: { file: 'lean-blink', x: 207, y: 355, w: 208, h: 76, col: 10, states: 2 },
  },
};
const FRAME_MS = 50;
const THEME_FADE_MS = 1200;   // 换白天晚上，和房间一起慢慢变

// 炉火的光忽大忽小：[走到哪了, 放大多少]，走完再倒着走回来
const GLOW_MS = 1700;
const GLOW_STEPS = [[0, 1], [.35, 1.05], [.6, .98], [1, 1.07]];

function glowScale(t) {
  const lap = t / GLOW_MS;
  const p = Math.floor(lap) % 2 ? 1 - lap % 1 : lap % 1;
  const next = GLOW_STEPS.findIndex(([at], i) => i > 0 && p <= at);
  const [fromAt, from] = GLOW_STEPS[next - 1];
  const [toAt, to] = GLOW_STEPS[next];
  const eased = (1 - Math.cos((p - fromAt) / (toAt - fromAt) * Math.PI)) / 2;
  return from + (to - from) * eased;
}

// 图从哪来：试玩页是文件夹，接到 ChatGPT 时是一个函数
const assetUrl = (base, name) => typeof base === 'function' ? base(name) : `${base}${name}.webp`;

// 一圈里播到第几格：i 是当前格，j 是下一格，f 是两格之间的比例
function loopPos(t, ms, n) {
  const p = (t % ms + ms) % ms / ms * n;
  const i = Math.floor(p) % n;
  return { i, j: (i + 1) % n, f: p - Math.floor(p) };
}

// 第 i 格在大图里的位置
const cell = (sheet, i) => [i % sheet.col * sheet.w, Math.floor(i / sheet.col) * sheet.h, sheet.w, sheet.h];

class Blink {
  constructor(cfg, rand = Math.random) {
    this.c = cfg;
    this.rand = rand;
    this.at = null;   // 下一次眨眼的时刻
  }

  _next(t) {
    const [min, max] = this.c.blinkEveryMs;
    this.at = t + min + (max - min) * this.rand();
  }

  // 0 睁着，1 半闭，2 闭着
  level(t) {
    if (this.at === null) this._next(t);
    const since = t - this.at;
    const half = this.c.blinkHalfMs;
    const shut = this.c.blinkShutMs;
    if (since < 0) return 0;
    if (since < half) return 1;
    if (since < half + shut) return 2;
    if (since < half * 2 + shut) return 1;
    this._next(t);
    return 0;
  }
}

// 什么时候该动：系统没开“减少动态效果”，你也正在看这个窗口
const shouldRun = (still, away) => !still && !away;

// 窗口被藏起来，或者你切到了别的窗口
const isAway = () => document.hidden || !document.hasFocus();

class Loops {
  constructor(base, cfg, { still, theme }) {
    this.base = base;
    this.c = cfg;
    this.still = still;
    this.theme = () => theme() === 'night' ? 'night' : 'day';
    this.blink = new Blink(cfg);
    this.timer = 0;
    this.last = 0;
    this.night = null;    // 0 是白天，1 是晚上，换的时候在中间
    this.glow = null;     // 炉火的光，由 Stage 交过来
    this.img = {};        // “位置-白天晚上” → 读好的图
    this.cv = {};         // 位置 → 画布
    this.seen = {};       // 位置 → 上次在那里是什么时候
    this.startedAt = {};  // 位置 → 这一圈从什么时候开始播

    for (const name in PACK) this.cv[name] = this._makeCanvas(name);
    if (still) return;
    this.listening = new AbortController();
    const options = { signal: this.listening.signal };
    document.addEventListener('visibilitychange', () => this.sync(), options);
    window.addEventListener('focus', () => this.sync(), options);
    window.addEventListener('blur', () => this.sync(), options);
    const first = ['fire', 'window'].map(name => this._load(name, this.theme()));
    Promise.all(first).then(() => this.sync());
  }

  _makeCanvas(name) {
    const canvas = document.createElement('canvas');
    canvas.width = PACK[name].w;
    canvas.height = PACK[name].h;
    canvas.className = 'st-loop';
    canvas.dataset.loop = name;
    canvas.hidden = true;
    return canvas;
  }

  async _read(file) {
    const image = new Image();
    image.src = assetUrl(this.base, file);
    await image.decode();
    return image;
  }

  // 图没读到就一直用静止图
  _load(name, theme) {
    const key = `${name}-${theme}`;
    if (this.img[key]) return this.img[key].done;
    const { file, blink } = PACK[name];
    const entry = this.img[key] = { ok: false };
    const files = [this._read(`${file}-${theme}`), blink && this._read(`${blink.file}-${theme}`)];
    entry.done = Promise.all(files).then(([loopImage, blinkImage]) => {
      entry.loop = loopImage;
      entry.blink = blinkImage;
      entry.ok = true;
    }).catch(() => {});
    return entry.done;
  }

  // 瞬移刚开始就去读，人到时正好能动
  want(place) {
    const name = place === 'small' ? 'input' : place;
    if (!this.still && PACK[name]) this._load(name, this.theme());
  }

  // 该动就动，该停就停
  sync() {
    const run = shouldRun(this.still, isAway());
    // 屏幕的光是样式里的动画，靠这个标记一起停，见 stage.css
    document.documentElement.toggleAttribute('data-st-rest', !run);
    if (run && !this.timer) {
      this.last = performance.now();
      this.timer = setInterval(() => this.tick(performance.now()), FRAME_MS);
      this.tick(this.last);
    } else if (!run && this.timer) {
      clearInterval(this.timer);
      this.timer = 0;
      this.tick(performance.now(), 0);   // 停在睁眼的画面上，免得一直闭着眼
    } else if (!run && this.night !== null && this.night !== this._nightTarget()) {
      this._redrawResting();
    }
  }

  // 停着的时候换了白天晚上：把看得见的动画换成新的那套，画一格就停
  async _redrawResting() {
    this.night = this._nightTarget();
    const showing = Object.keys(PACK).filter(name => !this.cv[name].hidden);
    await Promise.all(showing.map(name => this._load(name, this.theme())));
    if (!this.timer && !this.still) this.tick(performance.now(), 0);
  }

  stop() {
    this.still = true;
    clearInterval(this.timer);
    this.timer = 0;
    this.listening?.abort();
    this.img = {};
    document.documentElement.removeAttribute('data-st-rest');
  }

  tick(t, blinkLevel = this.blink.level(t)) {
    this._fadeTheme(t);
    if (this.glow) this.glow.style.transform = `scale(${glowScale(t).toFixed(3)})`;
    for (const name in PACK) this._tickOne(name, t, blinkLevel);
  }

  _nightTarget() { return this.theme() === 'night' ? 1 : 0; }

  _fadeTheme(t) {
    const target = this._nightTarget();
    if (this.night === null) this.night = target;
    const step = Math.min(Math.abs(target - this.night), (t - this.last) / THEME_FADE_MS);
    this.night += Math.sign(target - this.night) * step;
    this.last = t;
  }

  _tickOne(name, t, blinkLevel) {
    const canvas = this.cv[name];
    const holder = canvas.parentNode;
    if (!holder) return;
    if (name !== 'fire' && !holder.classList.contains('on')) return this._rest(name, t);

    this.seen[name] = t;
    this._load(name, this.theme());
    if (canvas.hidden && !this.img[`${name}-${this.theme()}`].ok) return;
    const layers = this._layers(name);
    if (!layers.length) return;

    this.startedAt[name] ??= t;
    const sheet = PACK[name];
    const position = loopPos(t - this.startedAt[name], this.c[sheet.ms], sheet.n);
    this._draw(canvas, sheet, position, layers, blinkLevel);
    if (canvas.hidden) {
      canvas.hidden = false;
      holder.classList.add('live');
    }
  }

  // 她不在这里。离开久了，就把图从内存里放掉；窗台是她常待的地方，不放
  _rest(name, t) {
    this.startedAt[name] = null;
    if (name !== 'window' && this.seen[name] && t - this.seen[name] > this.c.dropMs) this._drop(name);
  }

  // 要画哪几层：平时一层；换白天晚上时，白天的上面盖一层半透明的晚上
  _layers(name) {
    const ready = [];
    const day = this.img[`${name}-day`];
    const night = this.img[`${name}-night`];
    if (this.night < 1 && day?.ok) ready.push({ image: day, alpha: 1 });
    if (this.night > 0 && night?.ok) ready.push({ image: night, alpha: this.night });
    if (ready.length === 1) ready[0].alpha = 1;
    return ready;
  }

  _drop(name) {
    delete this.img[`${name}-day`];
    delete this.img[`${name}-night`];
    delete this.seen[name];
    this.cv[name].hidden = true;
    this.cv[name].parentNode.classList.remove('live');
  }

  _draw(canvas, sheet, { i, j, f }, layers, blinkLevel) {
    const g = canvas.getContext('2d');
    g.globalAlpha = 1;
    g.clearRect(0, 0, sheet.w, sheet.h);
    for (const { image, alpha } of layers) {
      g.globalAlpha = alpha;
      g.drawImage(image.loop, ...cell(sheet, i), 0, 0, sheet.w, sheet.h);
      if (f > .02) {                         // 两格之间叠着过渡，动作才顺
        g.globalAlpha = alpha * f;
        g.drawImage(image.loop, ...cell(sheet, j), 0, 0, sheet.w, sheet.h);
      }
      const eyes = sheet.blink;
      if (!eyes || !blinkLevel) continue;
      const state = blinkLevel - 3 + eyes.states;
      if (state < 0) continue;               // 这张图没有半闭的画面
      g.globalAlpha = alpha;
      const frame = state * sheet.n + (f < .5 ? i : j);
      g.drawImage(image.blink, ...cell(eyes, frame), eyes.x, eyes.y, eyes.w, eyes.h);
    }
  }
}
if (typeof module !== 'undefined') module.exports = { PACK, assetUrl, loopPos, cell, glowScale, Blink, shouldRun, Loops };
