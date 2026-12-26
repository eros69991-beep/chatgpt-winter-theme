// 和 ChatGPT 主窗口的连接：接上、在页面里跑脚本、贴主题、拆主题
import fs from 'node:fs';
import { attach } from './pipe.mjs';
import { bundle, assets } from './bundle.mjs';

const WORLD = 'winter';           // 主题跑在自己单独的环境里，和页面自己的脚本互不影响
const SCRIPT_TIMEOUT_MS = 20000;
const DAY = { from: 7, to: 17 };  // 早 7 点到晚 5 点是白天

// 这些小窗口用的是和主窗口一样的页面，靠网址里的 initialRoute 区分：桌宠悬浮窗、快速提问小窗
const SMALL_WINDOW_ROUTES = ['/avatar-overlay', '/spotlight'];

// 是不是 ChatGPT 的主窗口。单独弹出的聊天（detached-window.html）和各种小窗口都保持原版：放不下房间，她也没地方站
export function isMainUrl(text) {
  if (!URL.canParse(text)) return false;
  const url = new URL(text);
  if (url.protocol !== 'app:' || /detached|prewarm/.test(text)) return false;
  const route = url.searchParams.get('initialRoute')
    ?? new URLSearchParams(url.hash.slice(1)).get('initialRoute')
    ?? '';
  return !SMALL_WINDOW_ROUTES.some(small => route.startsWith(small));
}

export class MainWindow {
  // isMain：给一个网址，回答是不是主窗口
  constructor(chat, isMain, onClosed) {
    this.chat = chat;
    this.isMain = isMain;
    this._forget();
    chat.on('Target.detachedFromTarget', event => {
      if (event.sessionId !== this.session) return;
      this._forget();
      onClosed();
    });
  }

  get isOpen() { return this.session !== null; }

  _forget() {
    this.session = null;      // 和窗口的连接，窗口关了就是 null
    this.world = null;        // 页面里那个单独的环境，刷新以后要重新建
    this.sentAt = new Map();  // 图名 → 传过去的那版是什么时候改的
    this.isDark = null;       // 替系统指定的深浅色，没指定就是 null
  }

  // 接上主窗口。窗口没开就返回 false，不算出错
  async connect(waitMs) {
    const session = await attach(this.chat, this.isMain, waitMs);
    if (!session) return false;
    this._forget();
    this.session = session;
    try {
      await this._send('Page.enable');
    } catch (error) {
      this._forget();
      throw error;
    }
    return true;
  }

  _send(method, params = {}, timeoutMs) {
    return this.chat.send(method, params, this.session, timeoutMs);
  }

  async run(expression) {
    const params = { expression, contextId: this.world, returnByValue: true };
    const { result, exceptionDetails } = await this._send('Runtime.evaluate', params, SCRIPT_TIMEOUT_MS);
    if (!exceptionDetails) return result.value;
    const stack = exceptionDetails.exception?.description;
    throw new Error(stack?.split('\n').slice(0, 3).join(' ') || '页面报错');
  }

  async _createWorld() {
    const { frameTree } = await this._send('Page.getFrameTree');
    const params = { frameId: frameTree.frame.id, worldName: WORLD };
    this.world = (await this._send('Page.createIsolatedWorld', params)).executionContextId;
    this.sentAt = new Map();
  }

  // 主题还在不在。页面刷新过，连那个环境都没了，也算不在
  async hasTheme() {
    if (this.world === null) return false;
    try {
      return await this.run('!!globalThis.__xm&&__xm.ok()');
    } catch {
      this.world = null;
      return false;
    }
  }

  async pasteTheme(memory) {
    if (this.world === null) await this._createWorld();
    const { code, css } = bundle();
    await this.run(code);
    await this._sendImages();
    await this.run(`__xm.start(${JSON.stringify(css)},${JSON.stringify(memory)})`);
  }

  // 没变的图不重传
  async _sendImages() {
    for (const [name, file] of assets()) {
      const changedAt = fs.statSync(file).mtimeMs;
      if (this.sentAt.get(name) === changedAt) continue;
      const image = fs.readFileSync(file).toString('base64');
      await this.run(`__xm.put(${JSON.stringify(name)},${JSON.stringify(image)})`);
      this.sentAt.set(name, changedAt);
    }
  }

  // 拆主题时，深浅色也要还给系统
  async removeTheme() {
    try { await this.run('__xm.stop()'); } finally { await this._followSystem(); }
  }

  async fallBack(missing) {
    await this.run(`__xm.fallBack(${JSON.stringify(missing)})`);
    await this._followSystem();
  }

  readStatus() { return this.run('__xm.status()'); }

  // 主题在，深浅色就跟着时间走；主题关了，就还给系统
  matchColors(themed) { return themed ? this._followClock() : this._followSystem(); }

  // ChatGPT 的外观设成“跟随系统”时，它自己也会跟着变，字的颜色就对得上
  async _followClock() {
    const hour = new Date().getHours();
    const isDark = hour < DAY.from || hour >= DAY.to;
    if (isDark === this.isDark) return;
    this.isDark = isDark;
    const features = [{ name: 'prefers-color-scheme', value: isDark ? 'dark' : 'light' }];
    await this._send('Emulation.setEmulatedMedia', { features });
  }

  async _followSystem() {
    if (this.isDark === null) return;   // 没指定过，或者已经还了
    await this._send('Emulation.setEmulatedMedia', { features: [] });
    this.isDark = null;
  }
}
