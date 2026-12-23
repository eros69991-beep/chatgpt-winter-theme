// 页面里的入口。外面的程序通过 __xm 来传图、贴上、拆掉、看状态
const winterImages = globalThis.__xmA || (globalThis.__xmA = new Map());   // 图名 → 页面里的网址，换新主题时接着用

globalThis.__xm = {
  w: null,          // 主题，关掉时是 null
  switches: null,

  // 传一张图进来，内容是 base64
  put(name, base64) {
    if (winterImages.has(name)) URL.revokeObjectURL(winterImages.get(name));
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    winterImages.set(name, URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })));
  },

  // memory：上次记下的，她什么时候来过、开关是什么样
  start(css, memory) {
    this.stop();
    removeFallbackNote();
    this.css = css.replace(/__IMG_([\w-]+)__/g, (_, name) => `url(${winterImages.get(name)})`);
    const { settings, ...brainMemory } = memory || {};
    this.memory = brainMemory;
    this.switches = new Switches(SWITCHES_CSS, settings, (_, changed) => this._changed(changed));
    if (this.switches.settings.theme) this._open();
    return true;
  },

  _open() {
    this.w = new Winter(name => winterImages.get(name) || '', this.css, this.memory, this.switches);
  },

  _close() {
    if (!this.w) return;
    this.memory = this.w.memory();
    this.w.destroy();
    this.w = null;
  },

  // 你拨了某个开关
  _changed(name) {
    if (name !== 'theme') return this.w.place(true);
    if (!this.switches.settings.theme) {
      this._close();
      this.switches.showCorner(true);
    } else {
      this._open();
    }
    this.switches.close();
  },

  stop() {
    this._close();
    this.switches?.destroy();
    this.switches = null;
    for (const id of ['xm-root', 'xm-css', 'xm-vars', 'xm-switches', 'xm-switches-css']) {
      document.getElementById(id)?.remove();
    }
  },

  // 该在的都在不在
  ok() {
    const has = id => !!document.getElementById(id);
    if (!this.switches || !has('xm-switches')) return false;
    return !this.switches.settings.theme || !!(this.w && has('xm-root') && has('xm-css'));
  },

  status() {
    const { w } = this;
    const remember = brainMemory => ({ ...brainMemory, settings: this.switches.settings });
    if (!w) return { theme: 'off', mem: remember(this.memory), missing: [] };
    return {
      ...w.state,
      first: w.state.first ? 1 : 0,   // 消息的编号不往外传
      at: w.at,
      want: w.want,
      tier: w.layout.tier,
      theme: w.root.dataset.t,
      mem: remember(w.memory()),
      missing: w.health.missing,
    };
  },

  // 缺了必须的元素：拆掉主题，留一条提示
  fallBack(missing) {
    this.stop();
    showFallbackNote(missing);
  },
};
