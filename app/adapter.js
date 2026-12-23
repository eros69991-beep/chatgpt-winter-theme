// 接到真正的 ChatGPT。只看状态和位置，不读聊天内容；所有东西挂在 <body> 下自己的一层里，不改它的元素。
// 它有两套页面：“工作”和“聊天”，输入框和消息的标志不一样，两套都要认
const Q = {
  composer: ':is([data-codex-composer-root],[data-chatgpt-composer])', turn: '[data-turn-key],[data-chatgpt-conversation-turn]', pane: '[data-app-shell-main-pane]', main: 'main[data-app-shell-main-surface]', side: '[data-sidebar-navigation-root]',
  ask: '[data-codex-approval-surface],[data-codex-composer-request-navigation]', home: '[data-composer-placement=home]', checklist: '[data-sidebar-checklist-rows]', footer: '[data-thread-scroll-footer=true]',
  dead: '[data-app-shell-active-page="false"] *,[inert] *,[hidden] *',
  busyText: 'button,a,input,textarea,select,summary,label,video,iframe,webview,[contenteditable=true],[role=button],[role=menu],[role=dialog],[role=listbox],[role=tab],[data-codex-composer-root],[data-chatgpt-composer],[data-app-shell-titlebar],aside,[data-content-search-unit-key],[data-user-message-bubble]',
};
// 回复时发送键变成“停止”。各种语言的写法
const STOP = new Set(['停止', 'Stop', '中止', 'Stopp', 'Arrêter', 'Detener', '중지', 'Parar', 'Остановить']);
const SEND = new Set(['发送', '傳送', 'Send', '送信', 'Senden', 'Envoyer', 'Enviar', '보내기', 'Отправить']);
const seen = e => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
const live = q => [...document.querySelectorAll(q)].filter(e => !e.matches(Q.dead) && seen(e));
const topBox = () => live(Q.composer).map(e => e.querySelector('[data-composer-surface-variant]')).find(e => e && seen(e)) || null;
const readTop = () => { const e = topBox(); return e ? Math.round(e.getBoundingClientRect().top) : null; };
// 只取状态：在哪页、忙不忙、等不等确认、几条消息的编号用来判断有没有换聊天（只在内存里比，不外传）
function readState() {
  const c = live(Q.composer), turns = live(Q.turn), last = c.at(-1), home = c.some(e => e.matches(Q.home) || e.querySelector(Q.home));
  const stop = c.some(e => [...e.querySelectorAll('button[aria-label]')].some(b => STOP.has(b.getAttribute('aria-label'))));
  const p = live(Q.pane)[0] || live(Q.main)[0], b = p ? p.getBoundingClientRect() : { left: 0, right: innerWidth };
  return { page: home ? 'home' : last || turns.length ? 'chat' : 'other', busy: stop, waiting: live(Q.ask).length > 0, first: turns[0] ? turns[0].getAttribute('data-turn-key') || turns[0].getAttribute('data-chatgpt-conversation-turn-id') || '' : null, top: readTop(), side: Math.max(0, Math.round(b.left)), right: Math.max(0, Math.round(innerWidth - b.right)), away: document.hidden || !document.hasFocus() };
}
// 前后两次状态 → 告诉大脑发生了什么
class Watch {
  constructor(brain) { this.b = brain; this.p = null; }
  feed(s, now) {
    const p = this.p, b = this.b; this.p = s;
    if (!p) { if (s.away) b.leave(now); if (s.busy) b.replyStart(now); return; }
    if (s.away !== p.away) s.away ? b.leave(now) : b.back(now);
    // 从新聊天发出第一句，编号会从无到有，不算换聊天
    const moved = s.page !== p.page && !(p.page === 'home' && s.page === 'chat' && s.busy) || (p.first && s.first && s.first !== p.first && !s.busy && !p.busy) || (p.first && s.first !== p.first && s.busy !== p.busy);
    if (moved) { b.switched(now, s.busy); if (s.waiting) b.needInput(now); return; }
    if (s.waiting && !p.waiting) { b.needInput(now); return; }
    if (!s.waiting && p.waiting) { s.busy ? b.inputGiven(now) : b.replyEnd(now); return; }
    if (s.busy && !p.busy) { b.send(now); b.replyStart(now); } else if (!s.busy && p.busy && !s.waiting) b.replyEnd(now);
  }
}
class Winter {
  constructor(base, css, memory) {
    this.base = base; const d = this.root = document.createElement('div'); d.id = 'xm-root'; d.className = 'xm'; d.setAttribute('aria-hidden', 'true'); d.dataset.t = 'day';
    d.innerHTML = '<div id="xm-bg"></div><div id="xm-lean"></div><canvas id="xm-fx"></canvas>'; const st = this.css = document.createElement('style'); st.id = 'xm-css'; st.textContent = css; document.head.append(st); document.body.prepend(d);
    const fx = this.fx = d.querySelector('#xm-fx'); document.body.append(fx);   // 雪花要盖在最上面，但点不到它
    this.stage = new Stage(d.querySelector('#xm-bg'), base, CONFIG); this.stage.mount(d.querySelector('#xm-lean'), fx); this.want = 'window'; this.key = '';
    d.querySelectorAll('.st-hit').forEach(b => { b.tabIndex = -1; });
    this.brain = new Brain(CONFIG, { go: p => { this.want = p; this.place(true); }, gesture() {} }, { memory }); this.watch = new Watch(this.brain); this.stage.onpoke = () => this.brain.poke(Date.now());
    this.off = []; const on = (t, n, f, o) => { t.addEventListener(n, f, o); this.off.push(() => t.removeEventListener(n, f, o)); };
    // 点她：她垫在 ChatGPT 下面，所以不会挡任何按钮。点到空白处、底下又正好是她，才算点她
    on(document, 'click', e => { const h = e.button === 0 && this.under(e); if (h) h.click(); }, true); let mv = 0;
    on(document, 'mousemove', e => { if (e.timeStamp - mv < 60) return; mv = e.timeStamp; document.documentElement.classList.toggle('xm-over', !!this.under(e)); }, { passive: true });
    on(window, 'resize', () => { this.key = ''; this.look(false); });
    // 它一换页面，就在画出来之前把位置摆好；等下一次 tick 再摆，会先画错一下再跳过去
    this.mo = new MutationObserver(() => { const k = this.sig(); if (k !== this.last) { this.last = k; this.look(false); } }); this.mo.observe(document.body, { childList: true, subtree: true });
    this.ro = new ResizeObserver(() => { if (this.box && this.box.isConnected && readTop() !== this.s.top) this.look(false); });
    this.tick(); this.brain.open(Date.now(), new Date().toDateString()); this.timer = setInterval(() => this.tick(), 300);
  }
  under(e) {
    const t = e.target; if (!e.isTrusted || !(t instanceof Element) || t.closest('#xm-root') || t.closest(Q.busyText) || String(getSelection()).length) return null;
    if ([...t.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return null;   // 点在字上
    return document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('st-hit')) || null;
  }
  tick(burst = true) {
    if (!this.root.isConnected) return void this.quit();   // 自己的层没了，就别再跑
    const now = Date.now(); this.look(burst); this.watch.feed(this.s, now); this.brain.tick(now); this.place(burst); this.dragon();
  }
  // 换没换页面：在不在新聊天页、有几个输入框、第一条是谁
  sig() { const c = live(Q.composer), t = live(Q.turn)[0]; return [c.length, c.some(e => e.matches(Q.home)), t ? t.getAttribute('data-turn-key') || t.getAttribute('data-chatgpt-conversation-turn-id') || 1 : 0, live('[data-thread-find-target=conversation]').length, readTop()].join(); }
  look(burst) {
    const s = readState(), p = this.s, now = Date.now(), H = document.documentElement;
    // 换页面的中间有一瞬间什么都没有，不算去了别的页
    if (s.page === 'other' && p && p.page !== 'other') { if (!this.gone) { this.gone = now; setTimeout(() => this.root.isConnected && this.look(false), 260); } if (now - this.gone < 250) { s.page = p.page; s.first = p.first; s.busy = p.busy; } else this.gone = 0; } else this.gone = 0;
    if (s.top === null) s.top = p ? p.top : innerHeight - 118; this.s = s;
    this.root.dataset.t = H.dataset.theme === 'dark' || (!H.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches) ? 'night' : 'day'; H.dataset.xm = this.root.dataset.t; H.dataset.xmPage = s.page; H.dataset.xmSide = s.side > 60 ? 'open' : 'shut';
    this.place(burst); this.column(); this.parts(); const b = topBox(); if (b !== this.box) { this.ro.disconnect(); this.box = b; if (b) this.ro.observe(b); }
  }
  place(burst) {
    const s = this.s, k = [innerWidth, innerHeight, s.side, s.right, s.page, s.top].join();
    if (k !== this.key) {
      const first = !this.key; this.key = k; const l = this.l = layout({ W: innerWidth, H: innerHeight, side: s.side, right: s.right, home: false }); l.lean.y = s.top - l.lean.h + l.lean.w * .10; this.stage.place(l); const v = document.documentElement.style;
      v.setProperty('--xm-tx', l.text.x - s.side + 'px'); v.setProperty('--xm-tw', l.text.w + 'px'); v.setProperty('--xm-cw', l.composer.w + 'px'); v.setProperty('--xm-cx', l.composer.x + 'px'); v.setProperty('--xm-top', s.top + 'px'); v.setProperty('--xm-room', `${l.room.w}px ${l.room.h}px`); if (!first) burst = false;
    }
    const at = s.page === 'other' ? null : resolve(this.l, this.want, this.brain.waiting); this.root.classList.toggle('xm-plain', s.page === 'other'); this.stage.show(at, burst && s.page !== 'other'); this.at = at; document.documentElement.dataset.xmAt = at || '';
  }
  // 积雪和长龙：挂在它自己的元素旁边，它重画时丢了就补上
  parts() {
    for (const b of document.querySelectorAll(Q.composer + ' button[aria-label]')) { const l = b.getAttribute('aria-label'); b.toggleAttribute('data-xm-send', SEND.has(l) || STOP.has(l)); }
    for (const f of live('[data-composer-surface-variant]')) if (f.closest(Q.composer)) {
      const w = Math.round(f.getBoundingClientRect().width); let e = f.querySelector(':scope > .xm-cap'); if (w < 200) continue;
      if (!e) { e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'xm-cap'); e.setAttribute('aria-hidden', 'true'); f.append(e); } if (e.dataset.w !== String(w)) { e.dataset.w = w; e.innerHTML = snowCap(w); }
    }
  }
  column() {
    const c = live('[data-thread-find-target=conversation]')[0], H = document.documentElement.style; if (!c) return; const p = c.parentElement.getBoundingClientRect(), d = Math.round(this.l.text.x - p.left) + 'px'; if (H.getPropertyValue('--xm-dx') !== d) H.setProperty('--xm-dx', d);
  }
  // “开始使用”卡片里的长龙：只读进度条上的数字
  dragon() {
    const bar = [...document.querySelectorAll('aside section [role=progressbar]')].find(seen), sec = bar && bar.closest('section'); document.querySelectorAll('.xm-drag').forEach(e => { if (!sec || e.parentNode !== sec) e.remove(); }); if (!sec) return;
    const v = +bar.getAttribute('aria-valuenow'), m = +bar.getAttribute('aria-valuemax') || 100, lo = +bar.getAttribute('aria-valuemin') || 0; if (!(m > lo)) return; const k = ((v - lo) / (m - lo)).toFixed(3); let e = sec.querySelector(':scope > .xm-drag');
    if (!e) { e = document.createElement('div'); e.className = 'xm-drag'; e.setAttribute('aria-hidden', 'true'); sec.append(e); } if (e.dataset.k !== k) { e.dataset.k = k; e.innerHTML = dragonBar(+k, 216); }
  }
  memory() { return this.brain.memory(); }
  quit() { clearInterval(this.timer); this.mo.disconnect(); this.ro.disconnect(); this.stage.loops.stop(); this.off.forEach(f => f()); this.off = []; this.fx.remove(); this.css.remove(); }
  // 全部拆掉，恢复原样
  destroy() { this.quit(); this.root.remove(); document.querySelectorAll('.xm-cap,.xm-drag').forEach(e => e.remove()); document.querySelectorAll('[data-xm-send]').forEach(e => e.removeAttribute('data-xm-send')); const H = document.documentElement; H.classList.remove('xm-over'); delete H.dataset.xm; delete H.dataset.xmPage; delete H.dataset.xmAt; delete H.dataset.xmSide; for (const n of ['tx', 'dx', 'tw', 'cw', 'cx', 'top', 'room']) H.style.removeProperty('--xm-' + n); }
}
if (typeof module !== 'undefined') module.exports = { Watch, STOP };
