// 把房间和她接到真正的 ChatGPT 上。所有东西挂在 <body> 下自己的一层里。
// 看状态在 page.js，判断发生了什么在 watch.js，小装饰在 decor.js，缺没缺东西在 health.js，开关在 switches.js，她去哪由 src/brain.js 决定
const TICK_MS = 300;
const HOVER_MS = 60;          // 鼠标移动时，最多隔这么久看一次底下是不是她
const PAGE_GAP_MS = 250;      // 换页面的中间会空一下，这么久以内不算去了别的页
const GLOBE = { x: .307, y: .785 };   // 水晶球在房间图里的位置，占图宽、图高的比例
const GLOBE_REACH = 36;       // 水晶球半径，像素
const COMPOSER_HEIGHT = 118;  // 一开始还没找到输入框时，先当它有这么高
// 位置变量（--xm-名字）挂在哪些元素上。不能挂在 <html> 上：改一次，整页的样式都要重算，发第一句时会卡一下
const VAR_HOLDERS = {
  composer: { on: [SELECT.composer, SELECT.home, SELECT.composerFooter, SELECT.greeting], vars: ['cw', 'cx', 'top'] },
  conversation: { on: [SELECT.conversation], vars: ['tw', 'dx'] },
};

class Winter {
  constructor(base, css, memory, switches) {
    this.switches = switches;
    this.want = 'window';     // 大脑想让她去哪
    this.at = null;           // 她现在在哪，null 是不在画面里
    this.state = null;        // 最近一次看到的状态
    this.layout = null;       // 房间、文字、输入框各摆在哪
    this.layoutKey = '';      // 窗口和页面没变，就不用重摆
    this.wasAway = true;      // 上一次看的时候，你在不在这个窗口
    this.gapStart = 0;        // 页面从什么时候开始空着
    this.cleanups = [];

    this._addLayers(css);
    this.stage = new Stage(this.root.querySelector('#xm-bg'), base, CONFIG);
    this.stage.mount(this.root.querySelector('#xm-lean'), this.snow);
    this._addGlobe();
    this.root.querySelectorAll('.st-hit').forEach(button => { button.tabIndex = -1; });

    const go = place => { this.want = place; this.place(true); };
    this.brain = new Brain(CONFIG, { go, gesture() {} }, { memory });
    this.watch = new Watch(this.brain);
    this.health = new HealthCheck();
    this.stage.onpoke = () => { if (!switches.settings.stay) this.brain.poke(Date.now()); };

    this._listen();
    this._observe();
    this.tick();
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  _addLayers(css) {
    this.root = document.createElement('div');
    this.root.id = 'xm-root';
    this.root.className = 'xm';
    this.root.setAttribute('aria-hidden', 'true');
    this.root.dataset.t = 'day';
    this.root.innerHTML = '<div id="xm-bg"></div><div id="xm-lean"></div><div id="xm-dim"></div><canvas id="xm-fx"></canvas>';
    this.snow = this.root.querySelector('#xm-fx');

    this.css = document.createElement('style');
    this.css.id = 'xm-css';
    this.css.textContent = css;

    this.varSheet = document.createElement('style');
    this.varSheet.id = 'xm-vars';
    this.varSheet.textContent = Object.values(VAR_HOLDERS).map(({ on }) => `html[data-xm] :is(${on.join()}) {}`).join('\n');

    document.head.append(this.css, this.varSheet);
    this.varStyles = {};   // 变量名 → 它写在哪条规则里
    Object.values(VAR_HOLDERS).forEach(({ vars }, i) => {
      for (const name of vars) this.varStyles[name] = this.varSheet.sheet.cssRules[i].style;
    });
    document.body.prepend(this.root);
    document.body.append(this.snow);   // 雪花要盖在最上面，但点不到它
  }

  // 桌上的水晶球，点它打开开关
  _addGlobe() {
    this.globe = document.createElement('button');
    this.globe.type = 'button';
    this.globe.className = 'xm-globe';
    this.globe.tabIndex = -1;
    this.globe.setAttribute('aria-label', '冬日主题的开关');
    this.globe.onclick = () => this.switches.toggle(this.globe);
    this.stage.room.append(this.globe);
  }

  // 水晶球露在外面没有：没被侧边栏、输入框、聊天挡住，也没被挤出窗口
  _globeShows() {
    const { side, right, top } = this.state;
    const { room, text } = this.layout;
    const x = room.x + GLOBE.x * room.w;
    const y = room.y + GLOBE.y * room.h;
    if (x <= side || x >= innerWidth - right || y >= top) return false;
    const chat = findVisible(SELECT.conversation)[0]?.getBoundingClientRect();
    const covered = chat && x > text.x - GLOBE_REACH && x < text.x + text.w && chat.top < y && chat.bottom > y;
    return !covered;
  }

  // 水晶球点不到时，右上角的雪花键代替它。宽栏时一直在，方便关掉。资料库这些页面用不着
  _updateCorner() {
    const { page } = this.state;
    this.switches.showCorner(page !== 'other' && (this.layout.wide || !this._globeShows()));
  }

  _listen() {
    const on = (target, name, handler, options) => {
      target.addEventListener(name, handler, options);
      this.cleanups.push(() => target.removeEventListener(name, handler, options));
    };
    // 她和水晶球垫在 ChatGPT 下面，所以不会挡任何按钮。点到空白处、底下又正好是，才算点到
    on(document, 'click', event => {
      this._noticeStop(event);
      const hit = event.button === 0 && this.under(event);
      if (hit) hit.click();
    }, true);
    let lastMove = 0;
    on(document, 'mousemove', event => {
      if (event.timeStamp - lastMove < HOVER_MS) return;
      lastMove = event.timeStamp;
      const hit = this.under(event);
      document.documentElement.classList.toggle('xm-over', !!hit);
      document.documentElement.classList.toggle('xm-over-globe', hit === this.globe);
    }, { passive: true });
    on(window, 'resize', () => { this.layoutKey = ''; this.look(false); });
  }

  // 它一换页面，就在画出来之前把位置摆好；等下一次 tick 再摆，会先画错一下再跳过去
  _observe() {
    this.pageObserver = new MutationObserver(() => {
      const signature = pageSignature();
      if (signature === this.signature) return;
      this.signature = signature;
      this.look(false);
    });
    this.pageObserver.observe(document.body, { childList: true, subtree: true });
    this.composerObserver = new ResizeObserver(() => {
      if (this.composer && this.composer.isConnected && composerTop() !== this.state.top) this.look(false);
    });
  }

  // 你点了停止键，记下来：等它停了，不当成干完
  _noticeStop({ target }) {
    const button = target instanceof Element && target.closest('button[aria-label]');
    if (!button || !button.closest(SELECT.composer)) return;
    if (STOP_LABELS.has(button.getAttribute('aria-label'))) this.watch.stopClicked(Date.now());
  }

  // 鼠标底下是不是她或者水晶球。是就返回能点的那块
  under(event) {
    const { target } = event;
    if (!event.isTrusted || !(target instanceof Element)) return null;
    if (target.closest('#xm-root') || target.closest(CLICKABLE)) return null;
    if (String(getSelection()).length) return null;   // 正在选字
    const onText = [...target.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim());
    if (onText) return null;
    const stack = document.elementsFromPoint(event.clientX, event.clientY);
    return stack.find(e => e === this.globe || (e.classList && e.classList.contains('st-hit'))) || null;
  }

  tick(burst = true) {
    if (!this.root.isConnected) return this.quit();   // 自己的层没了，就别再跑
    const now = Date.now();
    this.look(burst);
    this.watch.feed(this.state, now);
    // 窗口在后台藏着不算“今天第一次打开”，等你真的把它叫出来才算
    if (!this.state.away && this.wasAway) this.brain.open(now, new Date().toDateString());
    this.wasAway = this.state.away;
    this.brain.tick(now);
    this.place(burst);
    this._updateCorner();
    this.health.check(this.state, now);
    this.stage.loops.sync();   // 有的切换不发 blur（焦点原来在内嵌页面里），每次都核对一下
    updateDragon();
  }

  // 看一眼 ChatGPT，再把所有东西摆到对的位置
  look(burst) {
    const state = this._bridgeGap(readState());
    const columnLeft = this._columnLeft();   // 先量完再改，免得页面来回重排
    if (state.top === null) state.top = this.state ? this.state.top : innerHeight - COMPOSER_HEIGHT;
    this.state = state;
    this._labelPage();
    this.place(burst);
    if (columnLeft !== null) this._setVar('dx', Math.round(this.layout.text.x - columnLeft) + 'px');
    markSendButtons();
    updateSnowCaps();
    this._followComposer();
  }

  // 换页面的中间有一瞬间什么都没有：先当还在原来那页，过一会儿再看
  _bridgeGap(state) {
    const before = this.state;
    const wentBlank = state.page === 'other' && before && before.page !== 'other';
    if (!wentBlank) {
      this.gapStart = 0;
      return state;
    }
    const now = Date.now();
    if (!this.gapStart) {
      this.gapStart = now;
      setTimeout(() => this.root.isConnected && this.look(false), PAGE_GAP_MS + 10);
    }
    if (now - this.gapStart < PAGE_GAP_MS) {
      return { ...state, page: before.page, first: before.first, busy: before.busy };
    }
    this.gapStart = 0;
    return state;
  }

  // 把白天晚上、在哪页、侧栏开没开写到 <html> 上，skin.css 靠这些换样式
  _labelPage() {
    const html = document.documentElement;
    const systemDark = !html.dataset.theme && matchMedia('(prefers-color-scheme:dark)').matches;
    const theme = html.dataset.theme === 'dark' || systemDark ? 'night' : 'day';
    this.root.dataset.t = theme;
    html.dataset.xm = theme;
    html.dataset.xmPage = this.state.page;
    html.dataset.xmSide = this.state.side > 60 ? 'open' : 'shut';
  }

  place(burst) {
    const { page, side, right, top } = this.state;
    const { stay, dim } = this.switches.settings;
    const wide = this.switches.settings.wide && page === 'chat';   // 新聊天页没有聊天，不用放宽
    const key = [innerWidth, innerHeight, side, right, page, top, wide].join();
    if (key !== this.layoutKey) {
      const first = !this.layoutKey;
      this.layoutKey = key;
      this._arrange(wide);
      this._updateCorner();
      if (!first) burst = false;       // 拖窗口、换页面时不放雪花
    }
    const elsewhere = page === 'other';
    this.at = elsewhere ? null : resolve(this.layout, stay ? 'window' : this.want, this.brain.waiting);
    this.root.classList.toggle('xm-dimmed', dim);
    this.root.classList.toggle('xm-plain', elsewhere);
    this.stage.show(this.at, burst && !elsewhere);
    document.documentElement.dataset.xmAt = this.at || '';
  }

  _arrange(wide) {
    const { side, right, top } = this.state;
    const l = this.layout = layout({ W: innerWidth, H: innerHeight, side, right, home: false, wide });
    l.lean.y = top - l.lean.h + l.lean.w * .10;   // 胳膊正好搭在输入框上
    this.stage.place(l);
    this._setVar('tw', l.text.w + 'px');
    this._setVar('cw', l.composer.w + 'px');
    this._setVar('cx', l.composer.x + 'px');
    this._setVar('top', top + 'px');
  }

  // 聊天那一列原来从哪开始。没有聊天就是 null
  _columnLeft() {
    const column = findVisible(SELECT.conversation)[0];
    if (!column) return null;
    const outer = column.parentElement;
    return outer.getBoundingClientRect().left + parseFloat(getComputedStyle(outer).paddingLeft);   // “工作”里外层还有 16 的内边距
  }

  _setVar(name, value) {
    const style = this.varStyles[name];
    if (style.getPropertyValue('--xm-' + name) !== value) style.setProperty('--xm-' + name, value);
  }

  // 输入框换了一个，就改盯新的那个
  _followComposer() {
    const box = composerBox();
    if (box === this.composer) return;
    this.composerObserver.disconnect();
    this.composer = box;
    if (box) this.composerObserver.observe(box);
  }

  memory() { return this.brain.memory(); }

  // 停下来，不再跑
  quit() {
    clearInterval(this.timer);
    this.pageObserver.disconnect();
    this.composerObserver.disconnect();
    this.stage.loops.stop();
    this.cleanups.forEach(remove => remove());
    this.cleanups = [];
    this.snow.remove();
    this.css.remove();
    this.varSheet.remove();
  }

  // 全部拆掉，恢复原样
  destroy() {
    this.quit();
    this.root.remove();
    removeDecor();
    const html = document.documentElement;
    html.classList.remove('xm-over', 'xm-over-globe');
    for (const name of ['xm', 'xmPage', 'xmAt', 'xmSide']) delete html.dataset[name];
  }
}
