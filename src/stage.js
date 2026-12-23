// 房间和她。只管摆放、瞬移、淡入淡出。
const ROOM_IMAGE = { x: 0, y: 0, w: 1920, h: 1080 };
const STILL_HEIGHT = { window: 401, desk: 517 };   // 静止图的高，用来换算百分比
const DOUBLE_CLICK_MS = 900;                       // 连点只算一下

class Stage {
  constructor(root, base, cfg) {
    this.root = root;
    this.base = base;
    this.shown = undefined;
    this.timer = 0;
    this.pokedAt = -Infinity;
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;

    this._buildRoom();
    this._buildLean();
    const theme = () => (root.closest('[data-t]') || root).dataset.t;
    this.loops = new Loops(base, cfg, { still: this.still, theme });
    this.loops.glow = this.room.querySelector('.st-glow');
    this._placeLoops();
    for (const name of ['window', 'desk', 'table', 'input']) this.el(name).append(this._hitButton(name));
  }

  // 同一张图的白天版和晚上版
  _pair(name) {
    const image = (cls, theme) => `<img class="${cls}" src="${assetUrl(this.base, `${name}-${theme}`)}" alt="">`;
    return image('dy', 'day') + image('nt', 'night');
  }

  _buildRoom() {
    const people = ['window', 'desk', 'table']
      .map(name => `<div class="st-who" data-p="${name}">${this._pair(name)}</div>`).join('');
    this.root.innerHTML = `<div class="st-room">${this._pair('room')}<i class="st-glow"></i>${people}</div>`;
    this.room = this.root.firstChild;
  }

  // 趴在输入框上的她，不跟房间走，单独一层
  _buildLean() {
    this.lean = document.createElement('div');
    this.lean.className = 'st-who st-lean';
    this.lean.dataset.p = 'input';
    this.lean.innerHTML = this._pair('lean');
  }

  // 把动画盖在静止图上，位置要对准
  _placeLoops() {
    this.room.insertBefore(this._fitLoop('fire', ROOM_IMAGE), this.room.querySelector('.st-glow'));
    for (const name in STILL_HEIGHT) {
      const spot = SPOT[name];
      const box = { x: spot.x * 1920, y: spot.y * 1080, w: spot.w * 1920, h: STILL_HEIGHT[name] };
      this.el(name).append(this._fitLoop(name, box));
    }
    this.el('table').append(this._fitLoop('table'));
    this.lean.append(this._fitLoop('input'));
  }

  // box：外面那层在房间图里的位置。换成百分比，房间放大缩小时跟着走
  _fitLoop(name, box) {
    const canvas = this.loops.cv[name];
    const sheet = PACK[name];
    if (sheet.full) {
      canvas.style.left = canvas.style.top = 0;
      canvas.style.width = '100%';
    } else {
      canvas.style.left = (sheet.x - box.x) / box.w * 100 + '%';
      canvas.style.top = (sheet.y - box.y) / box.h * 100 + '%';
      canvas.style.width = sheet.w / box.w * 100 + '%';
    }
    return canvas;
  }

  // 点她：只有她身上能点，空白处不挡
  _hitButton(name) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'st-hit';
    button.setAttribute('aria-label', name === 'table' || name === 'input' ? '让她回去' : '叫她过来');
    button.onmousedown = event => event.preventDefault();   // 不抢输入框的光标
    button.onclick = () => {
      const now = performance.now();
      if (now - this.pokedAt < DOUBLE_CLICK_MS) return;
      this.pokedAt = now;
      if (this.onpoke) this.onpoke();
    };
    return button;
  }

  mount(leanHost, snowCanvas) {
    leanHost.append(this.lean);
    this.fx = new SnowBurst(snowCanvas);
  }

  el(name) {
    return name === 'input' || name === 'small' ? this.lean : this.room.querySelector(`[data-p=${name}]`);
  }

  // l 是 layout() 算好的位置
  place(l) {
    this.l = l;
    this.room.style.width = l.room.w + 'px';
    this.room.style.height = l.room.h + 'px';
    this.room.style.transform = `translate(${l.room.x}px,${l.room.y}px)`;
    for (const name of ['window', 'desk', 'table']) {
      const spot = SPOT[name];
      this._setBox(this.el(name), { x: spot.x * l.room.w, y: spot.y * l.room.h, w: spot.w * l.room.w });
    }
    this._setBox(this.lean, l.lean);
  }

  _setBox(element, { x, y, w, h }) {
    const { style } = element;
    style.left = x + 'px';
    style.top = y + 'px';
    style.width = w + 'px';
    if (h !== undefined) style.height = h + 'px';
  }

  // 雪花从哪炸开、多大
  _burstAt(name) {
    const box = this.l.box(name);
    const height = box.h || box.w * 1.15;
    this.fx.burst(box.x + box.w / 2, box.y + height / 2, Math.max(box.w, height) * .5);
  }

  _hideAll() { this.root.parentNode.querySelectorAll('.st-who').forEach(e => e.classList.remove('on')); }
  _reveal(name) { if (name) this.el(name).classList.add('on'); }

  // 换到 name，null 是谁都不露面。burst=false：拖窗口时换姿势，只淡入淡出
  show(name, burst = true) {
    if (name === this.shown) return;
    const from = this.shown;
    this.shown = name;
    this.loops.want(name);
    clearTimeout(this.timer);
    if (!burst || this.still || !this.fx) {
      this._hideAll();
      this._reveal(name);
      return;
    }
    this._teleport(from, name);
  }

  // 原地炸雪 → 人没了 → 那边炸雪 → 人出现
  _teleport(from, to) {
    const later = (ms, next) => { this.timer = setTimeout(next, ms); };
    if (from) this._burstAt(from);
    later(from ? 130 : 0, () => {
      this._hideAll();
      later(170, () => {
        if (to) this._burstAt(to);
        later(130, () => this._reveal(to));
      });
    });
  }
}
if (typeof module !== 'undefined') module.exports = { Stage };
