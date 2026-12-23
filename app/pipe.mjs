// 用管道连 ChatGPT（--remote-debugging-pipe）。不开网络端口，别的程序连不进来；这个程序一关，连接就断。
import { spawn } from 'node:child_process';
export function launch(bin, args = []) {
  const p = spawn(bin, ['--remote-debugging-pipe', ...args], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  const wait = new Map(), on = new Map(); let id = 0, buf = Buffer.alloc(0), closed = false; const err = [];
  p.stderr.on('data', d => { for (const l of String(d).split('\n')) if (/devtools|remote debugging/i.test(l)) err.push(l.slice(0, 200)); });
  p.stdio[4].on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (let i; (i = buf.indexOf(0)) >= 0;) {
      const m = JSON.parse(buf.subarray(0, i).toString()); buf = buf.subarray(i + 1);
      if (m.id && wait.has(m.id)) { const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result); } else if (m.method) (on.get(m.method) || []).forEach(f => f(m.params, m.sessionId));
    }
  });
  const end = () => { closed = true; for (const [, no] of wait.values()) no(new Error('连接断了')); wait.clear(); };
  p.on('exit', end); p.on('error', end); p.stdio[3].on('error', end); p.stdio[4].on('close', end);
  const send = (method, params = {}, sessionId, ms = 8000) => new Promise((ok, no) => {
    if (closed) return no(new Error('连接断了'));
    const n = ++id, t = setTimeout(() => { wait.delete(n); no(new Error(method + ' 超时')); }, ms);
    wait.set(n, [r => { clearTimeout(t); ok(r); }, e => { clearTimeout(t); no(e); }]); p.stdio[3].write(JSON.stringify({ id: n, method, params, sessionId }) + '\0');
  });
  return { p, send, err, on: (m, f) => on.set(m, [...(on.get(m) || []), f]), get closed() { return closed; } };
}
// 找到主窗口并接上。匹配不到就返回 null
export async function attach(c, match, ms = 45000) {
  for (const e = Date.now() + ms; Date.now() < e && !c.closed;) {
    try {
      const { targetInfos } = await c.send('Target.getTargets'), t = targetInfos.find(t => t.type === 'page' && match(t.url));
      if (t) return (await c.send('Target.attachToTarget', { targetId: t.targetId, flatten: true })).sessionId;
    } catch (e) { if (c.closed) break; }
    await new Promise(r => setTimeout(r, 500));
  }
  return null;
}
export async function run(c, s, expression) { const r = await c.send('Runtime.evaluate', { expression, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || '页面里报错'); return r.result.value; }
