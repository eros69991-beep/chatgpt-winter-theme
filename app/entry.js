// 页面里的入口。外面的程序通过 __xm 来传图、贴上、拆掉、看状态
const winterImages = globalThis.__xmA || (globalThis.__xmA = new Map());   // 图名 → 页面里的网址，换新主题时接着用

globalThis.__xm = {
  // 传一张图进来，内容是 base64
  put(name, base64) {
    if (winterImages.has(name)) URL.revokeObjectURL(winterImages.get(name));
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    winterImages.set(name, URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })));
  },

  start(css, memory) {
    this.stop();
    removeFallbackNote();
    const withImages = css.replace(/__IMG_([\w-]+)__/g, (_, name) => `url(${winterImages.get(name)})`);
    this.w = new Winter(name => winterImages.get(name) || '', withImages, memory || {});
    return true;
  },

  stop() {
    if (this.w) {
      this.w.destroy();
      this.w = null;
    }
    document.getElementById('xm-root')?.remove();
    document.getElementById('xm-css')?.remove();
    document.getElementById('xm-vars')?.remove();
  },

  ok() {
    return !!(this.w && document.getElementById('xm-root') && document.getElementById('xm-css'));
  },

  status() {
    const { w } = this;
    return w && {
      ...w.state,
      first: w.state.first ? 1 : 0,   // 消息的编号不往外传
      at: w.at,
      want: w.want,
      tier: w.layout.tier,
      theme: w.root.dataset.t,
      mem: w.memory(),
      missing: w.health.missing,
    };
  },

  // 缺了必须的元素：拆掉主题，留一条提示
  fallBack(missing) {
    this.stop();
    showFallbackNote(missing);
  },
};
