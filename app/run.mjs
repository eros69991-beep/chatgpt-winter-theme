// 打开 ChatGPT 并贴上主题。不改它的文件；这个程序一关，ChatGPT 也会关。
// 用法：node app/run.mjs <ChatGPT 程序> [--dev] [--via 启动器] [-- 其他启动参数]
import fs from 'node:fs';
import path from 'node:path';
import { launch } from './pipe.mjs';
import { ROOT } from './bundle.mjs';
import { MainWindow, isMainUrl } from './window.mjs';
import { DevTools } from './dev.mjs';

const MEMORY = path.join(ROOT, '.memory.json');   // 她上次什么时候来过
const CHECK_MS = 1000;
const FIRST_WAIT_MS = 45000;
// 连着出错 6 次就先拆掉主题，再隔 5、10、20、40、60 秒试一次，之后每 60 秒试一次；换了窗口马上重试
const MAX_FAILURES = 5;
const FIRST_RETRY_MS = 5000;
const LAST_RETRY_MS = 60000;

const args = process.argv.slice(2);
const split = args.indexOf('--');
const extraArgs = split > 0 ? args.slice(split + 1) : [];
const dev = args.includes('--dev') ? new DevTools() : null;
const via = args.includes('--via') ? args[args.indexOf('--via') + 1] : null;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function say(message) {
  const line = new Date().toTimeString().slice(0, 8) + ' ' + message;
  console.log(line);
  dev?.log(line);
}

// 带了其他启动参数，就是在用仿真页测试
function isMainWindow(url) {
  if (extraArgs.length) return /^(file|http):/.test(url);
  return isMainUrl(url);
}

function readMemory() {
  try { return JSON.parse(fs.readFileSync(MEMORY, 'utf8')); } catch { return {}; }
}

let savedMemory = '';
function saveMemory(memory) {
  const text = JSON.stringify(memory);
  if (text === savedMemory) return;
  savedMemory = text;
  fs.writeFileSync(MEMORY, text);
}

const chat = launch(args[0], extraArgs, via);
const win = new MainWindow(chat, isMainWindow, () => say('窗口关了，等它再打开'));
let failures = 0;
let retryAt = 0;
let outdated = false;   // ChatGPT 的界面变了，主题认不出来。这次打开就不再贴了

async function reconnect() {
  try {
    if (!await win.connect(500)) return false;
  } catch {
    return false;                          // 刚接上又关了，下一秒再找
  }
  failures = 0;
  retryAt = 0;
  say('窗口回来了');
  return true;
}

// 主题不在就贴上，在就看看她现在怎么样
async function keepTheme() {
  if (outdated && !dev?.filesChanged()) return;
  outdated = false;
  let pasted = await win.hasTheme();
  if (dev?.filesChanged()) {
    await sleep(300);                      // 等编辑器把几个文件都存完
    dev.markSeen();
    pasted = false;
    say('文件变了，重新贴');
  }
  if (!pasted) {
    const memory = readMemory();
    await win.matchColors(memory.settings?.theme !== false);   // 先把深浅色定好再贴，免得闪一下
    await win.pasteTheme(memory);
    say('主题贴好了');
  }
  const status = await win.readStatus();
  saveMemory(status.mem);
  await win.matchColors(status.theme !== 'off');
  if (status.missing.length) {
    outdated = true;
    await win.fallBack(status.missing);
    say('ChatGPT 的界面变了，退回原版。没找到：' + status.missing.join('、') + '。去 app/elements.js 里改');
  }
  await dev?.report(win, status);
}

async function handleFailure(error) {
  failures++;
  if (failures <= MAX_FAILURES + 1) say('出错：' + error.message);   // 之后还在试，但不刷屏
  if (failures <= MAX_FAILURES) return;
  if (failures === MAX_FAILURES + 1) say('连着出错，先停手，ChatGPT 保持原样；过一会儿再试');
  try { await win.removeTheme(); } catch { /* 本来就没贴上 */ }
  const wait = FIRST_RETRY_MS * 2 ** (failures - MAX_FAILURES - 1);
  retryAt = Date.now() + Math.min(LAST_RETRY_MS, wait);
}

process.on('SIGINT', async () => {
  try { await chat.send('Browser.close', {}, undefined, 3000); } catch { /* 已经关了 */ }
  process.exit(0);
});

if (!await win.connect(FIRST_WAIT_MS)) {
  say('没连上。' + chat.err.join(' '));
  if (!chat.closed) chat.p.kill();
  process.exit(1);
}

for (; !chat.closed; await sleep(CHECK_MS)) {
  if (!win.isOpen && !await reconnect()) continue;
  if (Date.now() < retryAt && !dev?.filesChanged()) continue;   // 调试时改了文件，不用等
  try {
    await keepTheme();
    failures = 0;
  } catch (error) {
    if (chat.closed) break;
    if (win.isOpen) await handleFailure(error);                 // 窗口正好在这时候关了，不算出错
  }
}
say('ChatGPT 关了');
process.exit(0);
