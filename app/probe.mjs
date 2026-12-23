// 只看结构，不改 ChatGPT，不记录聊天内容。结果写到 probe-out/，不进 git。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, attach, run } from './pipe.mjs';
import { isMainUrl } from './window.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)),
  OUT = path.join(D, '../probe-out'),
  bin = process.argv[2],
  mins = +(process.argv[3] || 5),
  extra = process.argv.slice(4);
fs.mkdirSync(OUT, { recursive: true });
const save = (n, o) => fs.writeFileSync(path.join(OUT, n), JSON.stringify(o, null, 1)),
  log = [],
  say = m => {
    console.log(m);
    log.push([Date.now(), m]);
    save('log.json', log);
  };
say('正在打开 ChatGPT……');
const c = launch(bin, extra),
  test = !!extra.length;
const s = await attach(c, u => (test ? u.startsWith('file:') : isMainUrl(u)));
if (!s) {
  try {
    save(
      'targets.json',
      (await c.send('Target.getTargets')).targetInfos.map(t => [t.type, t.url.split(/[?#]/)[0].slice(0, 80)]),
    );
  } catch {}
  say('没连上。' + (c.err.join(' ') || (c.closed ? 'ChatGPT 退出了。' : '没找到主窗口。')));
  c.p.kill();
  process.exit(1);
}
const code = fs.readFileSync(path.join(D, 'probe-page.js'), 'utf8'),
  ev = x => run(c, s, x),
  sleep = t => new Promise(r => setTimeout(r, t));
await c.send('Runtime.enable', {}, s);
await sleep(test ? 500 : 5000);
await ev(code);
save('info.json', await ev('__probe.info()'));
save('tree-1.json', await ev('__probe.tree()'));
say('连上了，结构看好了。');
console.log(
  `\n现在请在 ChatGPT 里做三件事（${mins} 分钟内）：\n  1. 发一句普通的话，等它答完\n  2. 让它跑一条要你确认的命令，确认框出来后等 3 秒再点\n  3. 收起、再打开一次侧边栏\n做完直接退出 ChatGPT（Cmd+Q），或者按 Ctrl+C。\n`,
);
let last = '',
  k = 1,
  page = '';
const st = [],
  stop = async () => {
    say('结束，关掉 ChatGPT。');
    try {
      await c.send('Browser.close', {}, undefined, 3000);
    } catch {}
    process.exit(0);
  };
process.on('SIGINT', stop);
for (const e = Date.now() + mins * 60e3; Date.now() < e && !c.closed; await sleep(250)) {
  try {
    const v = await ev('globalThis.__probe?__probe.state():null');
    if (!v) {
      await ev(code);
      continue;
    }
    const j = JSON.stringify(v);
    if (j === last) continue;
    last = j;
    st.push([Date.now(), v]);
    save('states.json', st);
    const p = [v.page, v.approval + v.request > 0, v.sideCollapsed].join();
    if (p !== page && k < 9) {
      page = p;
      save(`tree-${++k}.json`, await ev('__probe.tree()'));
    }
  } catch (e) {
    if (c.closed) break;
  }
}
if (c.closed) {
  say('ChatGPT 关了，记录完成。');
  process.exit(0);
}
await stop();
