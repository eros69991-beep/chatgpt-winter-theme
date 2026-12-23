const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PROGRAM = '/Applications/ChatGPT.app/Contents/MacOS/ChatGPT';
const HELPER = '/Applications/ChatGPT.app/Contents/Frameworks/Codex Framework.framework/Helpers/Codex.app/Contents/MacOS/Codex';

test('没开着才去打开；开着的、正在更新的、让开的时候都不碰', async () => {
  const { nextStep } = await import('../mac/plan.mjs');
  const idle = { chat: 'none', updating: false, paused: false, failures: 0 };
  assert.equal(nextStep(idle), 'start');
  assert.equal(nextStep({ ...idle, chat: 'bare' }), 'wait');
  assert.equal(nextStep({ ...idle, chat: 'themed' }), 'wait');
  assert.equal(nextStep({ ...idle, updating: true }), 'wait');
  assert.equal(nextStep({ ...idle, paused: true }), 'wait');
});

test('连着失败三次就停手，你自己打开过原版以后再试', async () => {
  const { countFailures, nextStep } = await import('../mac/plan.mjs');
  let failures = 0;
  for (let i = 0; i < 3; i++) {
    assert.equal(nextStep({ chat: 'none', failures }), 'start');
    failures = countFailures(failures, 'failed');
  }
  assert.equal(nextStep({ chat: 'none', failures }), 'giveUp');
  assert.equal(nextStep({ chat: 'none', failures: countFailures(failures, 'openedByYou') }), 'start');
  assert.equal(countFailures(2, 'worked'), 0);
});

test('分得清主程序和它的小程序、带主题的和原版', async () => {
  const { chatState } = await import('../mac/system.mjs');
  assert.equal(chatState(['/usr/bin/zsh', HELPER + ' --type=renderer'], PROGRAM), 'none');
  assert.equal(chatState([PROGRAM, HELPER], PROGRAM), 'bare');
  assert.equal(chatState([PROGRAM + ' --remote-debugging-pipe'], PROGRAM), 'themed');
  assert.equal(chatState(['node app/run.mjs ' + PROGRAM], PROGRAM), 'none');
});

test('认得出它正在更新自己', async () => {
  const { isUpdating } = await import('../mac/system.mjs');
  const caches = '/Users/x/Library/Caches/com.openai.codex/org.sparkle-project.Sparkle/Launcher/a/Updater.app/Contents/MacOS/Updater';
  assert.equal(isUpdating([caches]), true);
  assert.equal(isUpdating([PROGRAM, '/Applications/Other.app/Contents/MacOS/Updater']), false);
});

test('登记单里的路径有特殊符号也不会坏', async () => {
  const { plistFor } = await import('../mac/install.mjs');
  const plist = plistFor('/usr/local/bin/node', '/Users/a & b/<x>');
  assert.ok(plist.includes('/Users/a &amp; b/&lt;x&gt;/mac/keeper.mjs'));
  assert.ok(plist.includes('<key>KeepAlive</key><true/>'));
});

test('经过启动器打开，管道照样通', async () => {
  const { launch } = await import('../app/pipe.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'via-'));
  const via = path.join(dir, 'via');
  const fake = path.join(dir, 'fake.js');
  fs.writeFileSync(via, '#!/bin/sh\nexec "$@"\n', { mode: 0o755 });
  // 假的 ChatGPT：收到什么都回一句，带上自己的启动参数
  fs.writeFileSync(fake, `#!${process.execPath}
const fs = require('fs');
fs.createReadStream(null, { fd: 3 }).on('data', d => {
  const { id } = JSON.parse(String(d).split('\\0')[0]);
  fs.writeSync(4, JSON.stringify({ id, result: { args: process.argv.slice(2) } }) + '\\0');
});`, { mode: 0o755 });
  const chat = launch(fake, ['--more'], via);
  try {
    assert.deepEqual(await chat.send('hi'), { args: ['--remote-debugging-pipe', '--more'] });
  } finally {
    chat.p.kill();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
