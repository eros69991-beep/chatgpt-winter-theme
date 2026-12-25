// 四个开关：冬日主题、让她待在窗台、房间调淡、宽栏。点桌上的水晶球打开。
// 主题关掉、水晶球看不到或者被聊天盖住时，右上角会有一个小雪花键代替它
const DEFAULT_SETTINGS = { theme: true, stay: false, dim: false, wide: false };
const SWITCH_ROWS = [
  { name: 'theme', label: '冬日主题' },
  { name: 'stay', label: '让她待在窗台' },
  { name: 'dim', label: '房间调淡' },
  { name: 'wide', label: '宽栏' },
];
const SNOWFLAKE = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
<path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2L3.8 16.8M9.6 4.4L12 6.6l2.4-2.2M9.6 19.6L12 17.4l2.4 2.2M3.6 10.6l3.1-.9-.8-3.1M20.4 13.4l-3.1.9.8 3.1M20.4 10.6l-3.1-.9.8-3.1M3.6 13.4l3.1.9-.8 3.1"
  stroke="currentColor" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>`;
const MENU_WIDTH = 224;
const MENU_HEIGHT = 161;

class Switches {
  // onChange(设置, 改了哪个)
  constructor(css, saved, onChange) {
    this.settings = { ...DEFAULT_SETTINGS, ...saved };
    this.onChange = onChange;
    this.closedAt = -Infinity;

    this.css = document.createElement('style');
    this.css.id = 'xm-switches-css';
    this.css.textContent = css;
    this.root = document.createElement('div');
    this.root.id = 'xm-switches';
    this.corner = this._makeCorner();
    this.menu = this._makeMenu();
    this.root.append(this.corner, this.menu);
    document.head.append(this.css);
    document.body.append(this.root);

    this.listening = new AbortController();
    const options = { capture: true, signal: this.listening.signal };
    document.addEventListener('click', event => this._clickedOutside(event), options);
    document.addEventListener('keydown', event => { if (event.key === 'Escape') this.close(); }, options);
    window.addEventListener('resize', () => { this.close(); this._placeCorner(); }, options);
    this.timer = setInterval(() => this._placeCorner(), 1000);   // ChatGPT 右上角的按钮会变多变少，跟着挪
    this.showCorner(!this.settings.theme);
  }

  _makeCorner() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'xm-corner';
    button.setAttribute('aria-label', '冬日主题的开关');
    button.innerHTML = SNOWFLAKE;
    button.onclick = () => this.toggle(button);
    return button;
  }

  _makeMenu() {
    const menu = document.createElement('div');
    menu.className = 'xm-menu';
    menu.hidden = true;
    this.buttons = SWITCH_ROWS.map(({ name, label }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('role', 'switch');
      button.dataset.name = name;
      button.textContent = label;
      button.append(document.createElement('i'));
      button.onclick = () => this._flip(name);
      menu.append(button);
      return button;
    });
    return menu;
  }

  _flip(name) {
    this.settings[name] = !this.settings[name];
    this._paint();
    this.onChange(this.settings, name);
  }

  // 主题关着时，其他几个没有意义，变灰
  _paint() {
    for (const button of this.buttons) {
      const { name } = button.dataset;
      button.setAttribute('aria-checked', this.settings[name]);
      button.disabled = name !== 'theme' && !this.settings.theme;
    }
  }

  // 在 anchor（水晶球或雪花键）旁边打开；已经开着就关掉
  toggle(anchor) {
    const justClosed = performance.now() - this.closedAt < 100;   // 同一下点击刚把它关掉，别又打开
    if (justClosed || !this.menu.hidden) return this.close();
    this._paint();
    const box = anchor.getBoundingClientRect();
    const beside = anchor !== this.corner && box.right + 12 + MENU_WIDTH < innerWidth;
    const left = beside ? box.right + 12 : box.right - MENU_WIDTH;
    const top = anchor === this.corner ? box.bottom + 8 : box.top - MENU_HEIGHT + 40;
    this.menu.style.left = Math.max(8, Math.min(left, innerWidth - MENU_WIDTH - 8)) + 'px';
    this.menu.style.top = Math.max(8, Math.min(top, innerHeight - MENU_HEIGHT - 8)) + 'px';
    this.menu.hidden = false;
  }

  close() {
    if (this.menu.hidden) return;
    this.menu.hidden = true;
    this.closedAt = performance.now();
  }

  _clickedOutside(event) {
    if (event.isTrusted && !this.root.contains(event.target)) this.close();
  }

  showCorner(show) {
    if (this.corner.hidden !== show) return;
    this.corner.hidden = !show;
    this._placeCorner();
  }

  // 放在 ChatGPT 右上角那排按钮的左边
  _placeCorner() {
    if (this.corner.hidden) return;
    const right = findVisible(SELECT.headerEnd)[0]?.getBoundingClientRect().left ?? innerWidth;
    this.corner.style.left = Math.round(right - 38) + 'px';
  }

  destroy() {
    clearInterval(this.timer);
    this.listening.abort();
    this.root.remove();
    this.css.remove();
  }
}
