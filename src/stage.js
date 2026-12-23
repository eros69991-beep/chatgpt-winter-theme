// 房间和她。只管摆放、瞬移、淡入淡出。
class Stage {
  constructor(root, base, cfg) {
    this.root = root; this.base = base; this.shown = undefined; this.tm = 0;
    root.innerHTML = `<div class="st-room">${this._pair('room')}<i class="st-glow"></i>${['window', 'desk', 'table'].map(p => `<div class="st-who" data-p="${p}">${this._pair(p)}</div>`).join('')}</div>`;
    this.room = root.firstChild; this.lean = document.createElement('div'); this.lean.className = 'st-who st-lean'; this.lean.dataset.p = 'input'; this.lean.innerHTML = this._pair('lean');
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.loops = new Loops(base, cfg, { still: this.still, theme: () => (root.closest('[data-t]') || root).dataset.t });
    const pc = (n, b) => { const e = this.loops.cv[n], s = PACK[n]; if (s.full) { e.style.left = e.style.top = 0; e.style.width = '100%'; return e; } e.style.left = (s.x - b.x) / b.w * 100 + '%'; e.style.top = (s.y - b.y) / b.h * 100 + '%'; e.style.width = s.w / b.w * 100 + '%'; return e; };
    this.room.insertBefore(pc('fire', { x: 0, y: 0, w: 1920, h: 1080 }), this.room.querySelector('.st-glow'));
    const H = { window: 401, desk: 517 };   // 静止图的高，用来换算百分比
    for (const n in H) this.el(n).append(pc(n, { x: SPOT[n].x * 1920, y: SPOT[n].y * 1080, w: SPOT[n].w * 1920, h: H[n] }));
    this.el('table').append(pc('table')); this.lean.append(pc('input'));
    // 点她：只有她身上能点，空白处不挡
    for (const n of ['window', 'desk', 'table', 'input']) { const b = document.createElement('button'); b.type = 'button'; b.className = 'st-hit'; b.setAttribute('aria-label', n === 'table' || n === 'input' ? '让她回去' : '叫她过来'); b.onmousedown = e => e.preventDefault(); /* 不抢输入框的光标 */ b.onclick = () => { const t = performance.now(); if (t - (this.pokedAt || -1e9) < 900) return; this.pokedAt = t; this.onpoke && this.onpoke(); }; /* 连点只算一下 */ this.el(n).append(b); }
  }
  _pair(n) { return `<img class="dy" src="${assetUrl(this.base, n + '-day')}" alt=""><img class="nt" src="${assetUrl(this.base, n + '-night')}" alt="">`; }
  mount(leanHost, fxCanvas) { leanHost.append(this.lean); this.fx = new SnowBurst(fxCanvas); }
  el(p) { return p === 'input' || p === 'small' ? this.lean : this.room.querySelector(`[data-p=${p}]`); }
  place(l) {
    this.l = l; const px = (e, b) => { for (const [k, v] of [['left', b.x], ['top', b.y], ['width', b.w], ['height', b.h]]) if (v !== undefined) e.style[k] = v + 'px'; };
    this.room.style.width = l.room.w + 'px'; this.room.style.height = l.room.h + 'px'; this.room.style.transform = `translate(${l.room.x}px,${l.room.y}px)`;
    for (const p of ['window', 'desk', 'table']) { const s = SPOT[p]; px(this.el(p), { x: s.x * l.room.w, y: s.y * l.room.h, w: s.w * l.room.w }); }
    px(this.lean, l.lean);
  }
  _mid(p) { const b = this.l.box(p), h = b.h || b.w * 1.15; return [b.x + b.w / 2, b.y + h / 2, Math.max(b.w, h) * .5]; }
  // burst=false：拖窗口时换姿势，只淡入淡出
  show(p, burst = true) {
    if (p === this.shown) return; const from = this.shown; this.shown = p; this.loops.want(p); clearTimeout(this.tm);
    const off = () => { this.root.parentNode.querySelectorAll('.st-who').forEach(e => e.classList.remove('on')); }, on = () => p && this.el(p).classList.add('on');
    if (!burst || this.still || !this.fx) { off(); on(); return; }
    if (from) this.fx.burst(...this._mid(from));
    this.tm = setTimeout(() => { off(); this.tm = setTimeout(() => { if (p) this.fx.burst(...this._mid(p)); this.tm = setTimeout(on, 130); }, 170); }, from ? 130 : 0);
  }
}
if (typeof module !== 'undefined') module.exports = { Stage };
