// 「装上主题」和「还原」都在这里。用法：node mac/install.mjs [--remove]
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chatState, findApp, INSTALLED, isOfficial, LABEL, listCommands, PLIST, programOf } from './system.mjs';

const run = promisify(execFile);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOMAIN = 'gui/' + process.getuid?.();
const PARTS = ['app', 'src', 'assets', 'mac'];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const escapeXml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 登记给系统的那张单子：开机运行、停了就再拉起来
export function plistFor(node, folder) {
  const string = text => `<string>${escapeXml(text)}</string>`;
  const log = string(path.join(folder, 'keeper.log'));
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key>${string(LABEL)}
  <key>ProgramArguments</key><array>${string(node)}${string(path.join(folder, 'mac/keeper.mjs'))}</array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ProcessType</key><string>Interactive</string>
  <key>LimitLoadToSessionType</key><string>Aqua</string>
  <key>WorkingDirectory</key><string>/</string>
  <key>ExitTimeOut</key><integer>10</integer>
  <key>StandardOutPath</key>${log}
  <key>StandardErrorPath</key>${log}
</dict></plist>
`;
}

async function pressEnter(message) {
  const input = createInterface({ input: process.stdin, output: process.stdout });
  await input.question(message);
  input.close();
}

async function isLoaded() {
  try { await run('/bin/launchctl', ['print', `${DOMAIN}/${LABEL}`]); return true; } catch { return false; }
}

async function stopKeeper() {
  if (!await isLoaded()) return;
  await run('/bin/launchctl', ['bootout', `${DOMAIN}/${LABEL}`]).catch(() => {});
  for (let i = 0; i < 60 && await isLoaded(); i++) await sleep(250);
}

// 后台停的时候，由它开的 ChatGPT 也会关
async function warnIfOpen(app) {
  const state = app ? chatState(await listCommands(), programOf(app)) : 'none';
  if (state === 'themed') await pressEnter('ChatGPT 会关一下。先把没发的内容存好，再按回车继续：');
  return state;
}

function copyTheme() {
  const memory = path.join(INSTALLED, '.memory.json');
  fs.mkdirSync(INSTALLED, { recursive: true });
  for (const part of PARTS) {
    fs.rmSync(path.join(INSTALLED, part), { recursive: true, force: true });
    fs.cpSync(path.join(ROOT, part), path.join(INSTALLED, part), { recursive: true });
  }
  const mine = path.join(ROOT, '.memory.json');   // 第一次装，把开关的设置带过去
  if (!fs.existsSync(memory) && fs.existsSync(mine)) fs.copyFileSync(mine, memory);
  fs.rmSync(path.join(INSTALLED, 'keeper.log'), { force: true });
}

// 编译那个很小的启动器。没有编译工具也能用，只是麦克风、录屏的权限可能会算错
async function buildOwn() {
  const from = path.join(INSTALLED, 'mac/own.c');
  try {
    await run('/usr/bin/xcode-select', ['-p']);
    await run('/usr/bin/clang', ['-O2', '-o', path.join(INSTALLED, 'mac/own'), from], { timeout: 60000 });
  } catch {
    console.log('提醒：没找到编译工具，语音、录屏的权限可能会有问题。装上 Xcode 命令行工具后再装一次就好。');
  }
}

async function install() {
  const app = findApp();
  if (!app) throw new Error('没找到 ChatGPT.app，请先把它放进“应用程序”。');
  console.log('正在核对 ChatGPT 是不是官方的……');
  if (!await isOfficial(app)) throw new Error('签名对不上，这个 ChatGPT 不是官方的，或者被改过。没有安装。');
  const state = await warnIfOpen(app);
  await stopKeeper();
  copyTheme();
  await buildOwn();
  fs.mkdirSync(path.dirname(PLIST), { recursive: true });
  fs.writeFileSync(PLIST, plistFor(process.execPath, INSTALLED));
  await run('/bin/launchctl', ['bootstrap', DOMAIN, PLIST]);
  console.log('\n装好了。');
  console.log(state === 'bare'
    ? '现在开着的 ChatGPT 还是原版。用 ⌘Q 退出它，等几秒再点图标，就是主题了。'
    : '等几秒，再点 ChatGPT 图标，就是主题了。');
}

async function remove() {
  await warnIfOpen(findApp());
  await stopKeeper();
  fs.rmSync(PLIST, { force: true });
  fs.rmSync(INSTALLED, { recursive: true, force: true });
  console.log('\n还原好了。后台程序和主题都删掉了，再打开 ChatGPT 就是原版。');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await (process.argv.includes('--remove') ? remove() : install());
  } catch (error) {
    console.error('\n没成功：' + error.message);
    process.exitCode = 1;
  }
}
