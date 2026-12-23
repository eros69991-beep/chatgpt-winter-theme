// 和 macOS 打交道：找 ChatGPT、验签名、看进程、藏窗口、发通知
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const HOME = os.homedir();

export const LABEL = 'com.kai.chatgpt-winter-theme';
export const INSTALLED = path.join(HOME, 'Library/Application Support/ChatGPT Winter Theme');
export const PLIST = path.join(HOME, 'Library/LaunchAgents', LABEL + '.plist');
export const PAUSE = path.join(INSTALLED, 'pause');   // 「调试打开」用的时候在这里写自己的进程号，后台先让开

const BUNDLE_ID = 'com.openai.codex';
const OFFICIAL = `identifier "${BUNDLE_ID}" and anchor apple generic and certificate leaf[subject.OU] = "2DC432GLL2"`;

export function findApp() {
  const places = ['/Applications/ChatGPT.app', path.join(HOME, 'Applications/ChatGPT.app')];
  return places.find(app => fs.existsSync(app)) || null;
}

export const programOf = app => path.join(app, 'Contents/MacOS/ChatGPT');

// 是不是 OpenAI 官方的、没被改过的 ChatGPT
export async function isOfficial(app) {
  try {
    await run('/usr/bin/codesign', ['--verify', '-R=' + OFFICIAL, app], { timeout: 60000 });
    return true;
  } catch {
    return false;
  }
}

// 换了版本，这个就会变。没变就不用重新验签名
export function versionStamp(app) {
  return [programOf(app), path.join(app, 'Contents/Info.plist')]
    .map(file => { const s = fs.statSync(file); return `${s.mtimeMs}/${s.size}`; }).join();
}

// 每一行是一个进程的完整命令
export async function listCommands() {
  const { stdout } = await run('/bin/ps', ['-axo', 'args='], { maxBuffer: 32 * 1024 * 1024 });
  return stdout.split('\n');
}

// none 没开，themed 带主题开着，bare 开着但是原版
export function chatState(commands, program) {
  const mine = commands.filter(line => line === program || line.startsWith(program + ' '));
  if (!mine.length) return 'none';
  return mine.some(line => line.includes('--remote-debugging-pipe')) ? 'themed' : 'bare';
}

// ChatGPT 正在给自己换新版本。这时候打开它会弄坏更新
export function isUpdating(commands) {
  return commands.some(line => /org\.sparkle-project|Sparkle\.framework\/.*(Autoupdate|Updater)/.test(line));
}

export function isPaused() {
  try {
    process.kill(Number(fs.readFileSync(PAUSE, 'utf8')) || -1, 0);
    return true;
  } catch {
    return false;
  }
}

// 让 ChatGPT 先藏着，直到你点图标。返回的进程，关掉它就不藏了
export function keepHidden(seconds) {
  const script = `ObjC.import('AppKit');
    const end = Date.now() + ${seconds * 1000};
    while (Date.now() < end) {
      const apps = $.NSRunningApplication.runningApplicationsWithBundleIdentifier('${BUNDLE_ID}');
      for (let i = 0; i < apps.count; i++) if (!apps.objectAtIndex(i).hidden) apps.objectAtIndex(i).hide;
      delay(0.1);
    }`;
  return spawn('/usr/bin/osascript', ['-l', 'JavaScript', '-e', script], { stdio: 'ignore' });
}

export function notify(text) {
  const script = `display notification ${JSON.stringify(text)} with title "ChatGPT 冬日主题"`;
  spawn('/usr/bin/osascript', ['-e', script], { stdio: 'ignore' }).on('error', () => {});
}
