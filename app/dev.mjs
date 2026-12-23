// 只在调试时用（--dev）：记日志、看文件变没变、把页面结构写出来看。结果都在 probe-out/，不进 git
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './bundle.mjs';

const OUT = path.join(ROOT, 'probe-out');
const LOG = path.join(OUT, 'run.log');
const ASK = path.join(OUT, 'ask.txt');   // 往里写一个选择器，就会把那块的结构写到 answer.json
const WATCHED = ['src', 'app', 'assets'];

function lastChange() {
  const times = WATCHED.flatMap(dir => fs.readdirSync(path.join(ROOT, dir))
    .map(name => fs.statSync(path.join(ROOT, dir, name)).mtimeMs));
  return Math.max(0, ...times);
}

export class DevTools {
  constructor() {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(LOG, '');
    this.seen = lastChange();
    this.askedAt = null;
  }

  log(line) { fs.appendFileSync(LOG, line + '\n'); }

  filesChanged() { return lastChange() !== this.seen; }
  markSeen() { this.seen = lastChange(); }

  async report(win, status) {
    fs.writeFileSync(path.join(OUT, 'status.json'), JSON.stringify(status));
    if (!fs.existsSync(ASK)) return;
    const askedAt = fs.statSync(ASK).mtimeMs;
    if (askedAt === this.askedAt) return;
    this.askedAt = askedAt;
    const selector = fs.readFileSync(ASK, 'utf8').trim();
    await win.run(fs.readFileSync(path.join(ROOT, 'app/probe-page.js'), 'utf8'));
    const answer = await win.run(`__probe.sub(${JSON.stringify(selector)})`);
    fs.writeFileSync(path.join(OUT, 'answer.json'), JSON.stringify(answer));
  }
}
