// 一直在后台：保证有一个带主题的 ChatGPT 藏着待命，你点图标时它直接出来。
// 由「装上主题」登记，开机自动运行；「还原」会停掉并删掉它
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  chatState, findApp, isOfficial, isPaused, isUpdating, keepHidden, listCommands, notify, programOf, versionStamp,
} from './system.mjs';
import { countFailures, MAX_FAILURES, nextStep } from './plan.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUN = path.join(HERE, '../app/run.mjs');
const OWN = path.join(HERE, 'own');
const CHECK_MS = 1000;
const HIDE_SECONDS = 60;          // 最多藏这么久，主题贴好就不藏了
const HIDE_AFTER_PASTE_MS = 1500;
const PASTED = '主题贴好了';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const say = text => console.log(new Date().toLocaleString('sv-SE') + ' ' + text);

let running = null;       // 正在运行的 run.mjs
let verified = null;      // 验过签名的那一版
let failures = 0;
let gaveUp = false;

async function checkOfficial(app) {
  const stamp = versionStamp(app);
  if (stamp === verified) return true;
  if (!await isOfficial(app)) return false;
  verified = stamp;
  return true;
}

// 藏着打开一次，等到 ChatGPT 关掉。返回主题贴上过没有
async function openHidden(app) {
  const args = [RUN, programOf(app)];
  if (fs.existsSync(OWN)) args.push('--via', OWN);
  running = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
  const hiding = keepHidden(HIDE_SECONDS);
  hiding.on('error', () => {});
  let pasted = false;
  running.stdout.on('data', data => {
    process.stdout.write(data);
    if (pasted || !String(data).includes(PASTED)) return;
    pasted = true;
    setTimeout(() => hiding.kill(), HIDE_AFTER_PASTE_MS);
  });
  await new Promise(resolve => { running.on('close', resolve); running.on('error', resolve); });
  hiding.kill();
  running = null;
  return pasted;
}

async function look(program) {
  const commands = await listCommands();
  return { chat: chatState(commands, program), updating: isUpdating(commands), paused: isPaused(), failures };
}

async function step() {
  const app = findApp();
  if (!app) return;
  const now = await look(programOf(app));
  if (now.chat === 'bare') failures = countFailures(failures, 'openedByYou');
  const next = nextStep(now);
  if (next !== 'giveUp') gaveUp = false;
  if (next === 'giveUp' && !gaveUp) {
    gaveUp = true;
    say('连着没打开成功，先停手');
    notify('主题连着没打开成功，先用原版。点图标打开的就是原版。');
  }
  if (next !== 'start') return;
  if (!await checkOfficial(app)) {
    say('签名对不上，不碰它');
    failures = MAX_FAILURES;
    return;
  }
  failures = countFailures(failures, await openHidden(app) ? 'worked' : 'failed');
}

// 被停掉时，先让 ChatGPT 好好退出
async function shutDown() {
  if (running) {
    const closed = new Promise(resolve => running.once('close', resolve));
    running.kill('SIGINT');
    await Promise.race([closed, sleep(6000)]);
  }
  process.exit(0);
}
process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);

say('后台开始了');
for (;;) {
  try { await step(); } catch (error) { say('出错：' + error.message); }
  await sleep(CHECK_MS);
}
