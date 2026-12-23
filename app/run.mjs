// 打开 ChatGPT 并贴上主题。不改它的文件；这个程序一关，ChatGPT 也会关。
// 用法：node app/run.mjs <ChatGPT 程序> [--dev] [-- 其他启动参数]
import fs from 'node:fs'; import path from 'node:path'; import { launch, attach } from './pipe.mjs'; import { bundle, assets, ROOT } from './bundle.mjs';
const a = process.argv.slice(2), bin = a[0], dev = a.includes('--dev'), cut = a.indexOf('--'), extra = cut > 0 ? a.slice(cut + 1) : [], OUT = path.join(ROOT, 'probe-out'), MEM = path.join(ROOT, '.memory.json');
const sleep = t => new Promise(r => setTimeout(r, t)), say = m => { const l = new Date().toTimeString().slice(0, 8) + ' ' + m; console.log(l); if (dev) { fs.mkdirSync(OUT, { recursive: true }); fs.appendFileSync(path.join(OUT, 'run.log'), l + '\n'); } };
if (dev) { fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'run.log'), ''); }
const c = launch(bin, extra), isMain = u => extra.length ? /^(file|http):/.test(u) : u.startsWith('app:') && !/detached|prewarm/.test(u);
let s = null, ctx = null, sent = new Map(), dark = null;   // s 是和主窗口的连接，窗口关了就是 null

// 接上主窗口。窗口没开就返回 false，不算出错
async function connect(ms) {
  const session = await attach(c, isMain, ms);
  if (!session) return false;
  s = session; ctx = null; dark = null; sent = new Map();
  await c.send('Page.enable', {}, s);
  return true;
}
c.on('Target.detachedFromTarget', e => { if (e.sessionId === s) { s = null; say('窗口关了，等它再打开'); } });

if (!await connect(45000)) { say('没连上。' + c.err.join(' ')); if (!c.closed) c.p.kill(); process.exit(1); }
const ev = async x => { const r = await c.send('Runtime.evaluate', { expression: x, contextId: ctx, returnByValue: true }, s, 20000); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n').slice(0, 3).join(' ') || '页面报错'); return r.result.value; };
const world = async () => { const { frameTree } = await c.send('Page.getFrameTree', {}, s); ctx = (await c.send('Page.createIsolatedWorld', { frameId: frameTree.frame.id, worldName: 'winter' }, s)).executionContextId; sent = new Map(); };
const mem = () => { try { return JSON.parse(fs.readFileSync(MEM, 'utf8')); } catch { return {}; } };
async function put() {                                       // 没变的图不重传
  if (ctx === null) await world(); const b = bundle(); await ev(b.code);
  for (const [n, f] of assets()) { const m = fs.statSync(f).mtimeMs; if (sent.get(n) === m) continue; await ev(`__xm.put(${JSON.stringify(n)},${JSON.stringify(fs.readFileSync(f).toString('base64'))})`); sent.set(n, m); }
  await ev(`__xm.start(${JSON.stringify(b.css)},${JSON.stringify(mem())})`);
}
// 早 7 点到晚 5 点是白天。ChatGPT 的外观设成“跟随系统”时，它自己也会跟着变，字的颜色就对得上
const hour = async () => { const h = new Date().getHours(), d = !(h >= 7 && h < 17); if (d !== dark) { dark = d; await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: d ? 'dark' : 'light' }] }, s); } };
const stamp = () => ['src', 'app', 'assets'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).map(f => fs.statSync(path.join(ROOT, d, f)).mtimeMs)).reduce((x, y) => Math.max(x, y), 0);
// 连着出错 6 次就先拆掉主题，再隔 5、10、20、40、60 秒试一次，之后每 60 秒试一次；换了窗口马上重试
const MAX_BAD = 5, retryDelay = n => Math.min(60000, 5000 * 2 ** (n - MAX_BAD - 1));
let seen = stamp(), saved = '', bad = 0, retryAt = 0; process.on('SIGINT', async () => { try { await c.send('Browser.close', {}, undefined, 3000); } catch {} process.exit(0); });
for (; !c.closed; await sleep(1000)) {
  if (!s) {
    try { if (!await connect(500)) continue; } catch { s = null; continue; }   // 刚接上又关了，下一秒再找
    bad = 0; retryAt = 0; say('窗口回来了');
  }
  if (Date.now() < retryAt && !(dev && stamp() !== seen)) continue;   // 调试时改了文件，不用等
  try {
    await hour(); let up = false; if (ctx !== null) try { up = await ev('!!globalThis.__xm&&__xm.ok()'); } catch { ctx = null; }   // 页面刷新过，重新贴
    if (dev) { const t = stamp(); if (t !== seen) { await sleep(300); seen = stamp(); up = false; say('文件变了，重新贴'); } }
    if (!up) { await put(); say('主题贴好了'); }
    const q = await ev('__xm.status()'), m = JSON.stringify(q.mem); if (m !== saved) fs.writeFileSync(MEM, saved = m);
    if (dev) { fs.writeFileSync(path.join(OUT, 'status.json'), JSON.stringify(q)); const f = path.join(OUT, 'ask.txt'); if (fs.existsSync(f)) { const sel = fs.readFileSync(f, 'utf8').trim(), st = fs.statSync(f).mtimeMs; if (st !== globalThis.asked) { globalThis.asked = st; await ev(fs.readFileSync(path.join(ROOT, 'app/probe-page.js'), 'utf8')); fs.writeFileSync(path.join(OUT, 'answer.json'), JSON.stringify(await ev(`__probe.sub(${JSON.stringify(sel)})`))); } } }
    bad = 0;
  } catch (e) {
    if (c.closed) break;
    if (!s) continue;                                         // 窗口正好在这时候关了，不算出错
    bad++;
    if (bad <= MAX_BAD + 1) say('出错：' + e.message);        // 之后还在试，但不刷屏
    if (bad <= MAX_BAD) continue;
    if (bad === MAX_BAD + 1) say('连着出错，先停手，ChatGPT 保持原样；过一会儿再试');
    try { await ev('__xm.stop()'); } catch {}
    retryAt = Date.now() + retryDelay(bad);
  }
}
say('ChatGPT 关了'); process.exit(0);
