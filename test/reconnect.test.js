// 断线重连：用真的 Chrome 跑 app/run.mjs，关窗口、刷新、连着出错以后，主题都要自己回来。没装 Chrome 就跳过
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const CHROME = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(file => file && fs.existsSync(file));
const MOCK = pathToFileURL(path.join(ROOT, 'test/mock.html')).href;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function until(what, check, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if (await check()) return; } catch { /* 窗口正在开或正在关，再等等 */ }
    await sleep(200);
  }
  assert.fail(what);
}

// 复制一份再跑，免得改到真的 .memory.json，也不会惊动正开着的主题
function copyProject(dir) {
  for (const name of ['app', 'src']) fs.cpSync(path.join(ROOT, name), path.join(dir, name), { recursive: true });
  fs.mkdirSync(path.join(dir, 'assets'));
  for (const name of ['room-day', 'room-night']) {
    fs.copyFileSync(path.join(ROOT, 'assets', name + '.webp'), path.join(dir, 'assets', name + '.webp'));
  }
}

// 从旁边另开一条线操作浏览器，扮演“用户”
function remote(port) {
  const http = (route, method = 'GET') => fetch(`http://127.0.0.1:${port}/json/${route}`, { method });
  const pages = async () => (await (await http('list')).json()).filter(p => p.type === 'page' && p.url.startsWith('file:'));
  return {
    pages,
    open: url => http('new?' + encodeURIComponent(url), 'PUT'),
    close: async () => { for (const p of await pages()) await http('close/' + p.id); },
    async run(expression) {
      const [page] = await pages();
      const socket = new WebSocket(page.webSocketDebuggerUrl);
      try {
        await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
        const reply = new Promise(resolve => { socket.onmessage = e => resolve(JSON.parse(e.data)); });
        socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }));
        return (await reply).result.result.value;
      } finally { socket.close(); }
    },
  };
}

test('断线以后主题会自己回来', { skip: !CHROME && '没有 Chrome', timeout: 120000 }, async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'winter-'));
  copyProject(dir);
  const profile = path.join(dir, 'profile');
  const app = spawn(process.execPath, [path.join(dir, 'app/run.mjs'), CHROME, '--',
    '--headless=new', '--no-sandbox', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + profile, MOCK]);
  let log = '';
  app.stdout.on('data', d => { log += d; });
  app.stderr.on('data', d => { log += d; });
  t.after(async () => {
    const gone = new Promise(resolve => app.once('exit', resolve));
    if (app.exitCode === null) { app.kill('SIGINT'); await Promise.race([gone, sleep(5000)]); }
    app.kill('SIGKILL');
    await sleep(300);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });

  const portFile = path.join(profile, 'DevToolsActivePort');
  await until('浏览器没打开', () => fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').includes('\n'));
  const user = remote(fs.readFileSync(portFile, 'utf8').split('\n')[0]);
  const themed = () => user.run("!!(document.getElementById('xm-root') && document.getElementById('xm-css'))");
  await until('一开始就没贴上：' + log, themed);
  await user.open('about:blank');   // 留一个空白页，关掉主窗口时浏览器才不会跟着退出

  await t.test('刷新页面', async () => {
    await user.run('location.reload()');
    await sleep(500);
    await until('刷新后没回来：' + log, themed);
  });
  await t.test('关掉窗口，过一会儿再开', async () => {
    await user.close();
    await sleep(8000);
    assert.strictEqual((await user.pages()).length, 0);
    assert.doesNotMatch(log, /出错/, '没有窗口不算出错');
    await user.open(MOCK);
    await until('重开窗口后没回来：' + log, themed);
  });
  await t.test('连着出错很多次，页面好了以后', async () => {
    await user.run("window.oldHead = document.head; document.head.remove()");
    await until('没停手：' + log, () => /先停手/.test(log));
    assert.strictEqual(await user.run("!!document.getElementById('xm-root')"), false, '停手后没恢复原样');
    await user.run('document.documentElement.prepend(window.oldHead)');
    await until('页面好了，主题没回来：' + log, themed, 30000);
  });
  await t.test('ChatGPT 更新后认不出来，退回原版并提示', async () => {
    await user.close();
    await user.open(MOCK + '?lose=data-composer-body');
    await until('没退回原版：' + log, () => /退回原版。没找到：输入框里面/.test(log), 30000);
    assert.strictEqual(await user.run("document.getElementById('xm-note')?.textContent.includes('输入框里面')"), true);
    await sleep(4000);
    assert.strictEqual(await themed(), false, '退回以后又贴上了');
  });
});
