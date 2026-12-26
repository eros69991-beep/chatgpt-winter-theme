const test = require('node:test');
const assert = require('node:assert/strict');

test('只给主窗口贴主题，弹出的聊天和各种小窗口保持原版', async () => {
  const { isMainUrl } = await import('../app/window.mjs');
  const main = [
    'app://-/index.html',
    'app://-/index.html?initialRoute=%2Fc%2F123',
    'app://-/index.html?restoreLastRoute=1',
  ];
  const others = [
    'app://-/detached-window.html',
    'app://-/detached-window.html?initialRoute=%2Fc%2F123',
    'app://-/index.html?initialRoute=%2Favatar-overlay',
    'app://-/index.html?initialRoute=%2Fspotlight',
    'app://-/index.html#initialRoute=%2Fspotlight',
    'app://-/prewarm.html',
    'https://chatgpt.com/',
    'about:blank',
    '',
  ];
  for (const url of main) assert.equal(isMainUrl(url), true, url);
  for (const url of others) assert.equal(isMainUrl(url), false, url);
});

test('只开着弹出的聊天时，不连它，等主窗口出来再连', async () => {
  const { MainWindow, isMainUrl } = await import('../app/window.mjs');
  const targets = [{ type: 'page', targetId: 'small', url: 'app://-/detached-window.html' }];
  const attached = [];
  const chat = {
    closed: false,
    on() {},
    async send(method, params) {
      if (method === 'Target.getTargets') return { targetInfos: targets };
      if (method === 'Target.attachToTarget') attached.push(params.targetId);
      return { sessionId: 's' };
    },
  };
  const win = new MainWindow(chat, isMainUrl, () => {});
  assert.equal(await win.connect(50), false);
  targets.push({ type: 'page', targetId: 'main', url: 'app://-/index.html' });
  assert.equal(await win.connect(50), true);
  assert.deepEqual(attached, ['main']);
});

test('主题关掉、拆掉、退回原版以后，深浅色都还给系统', async () => {
  const { MainWindow } = await import('../app/window.mjs');
  const forced = [];   // 每次给系统指定了什么，空的就是还回去
  const chat = {
    on() {},
    async send(method, params) {
      if (method === 'Emulation.setEmulatedMedia') forced.push(params.features.length);
      return { result: {} };
    },
  };
  const win = new MainWindow(chat, () => true, () => {});
  await win.matchColors(false);
  assert.deepEqual(forced, [], '没指定过就不用还');

  const endings = {
    关掉开关: () => win.matchColors(false),
    拆掉: () => win.removeTheme(),
    退回原版: () => win.fallBack(['输入框']),
  };
  for (const [name, end] of Object.entries(endings)) {
    forced.length = 0;
    await win.matchColors(true);
    await win.matchColors(true);
    await end();
    await end();
    assert.deepEqual(forced, [1, 0], name);
  }
});
