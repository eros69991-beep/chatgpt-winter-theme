// 用管道连 ChatGPT（--remote-debugging-pipe）。不开网络端口，别的程序连不进来；这个程序一关，连接就断。
// 一来一回都是 JSON，每条后面跟一个 \0
import { spawn } from 'node:child_process';

const FIND_EVERY_MS = 500;

// via：先交给它，由它去启动 ChatGPT，见 mac/own.c
export function launch(bin, args = [], via = null) {
  const command = [bin, '--remote-debugging-pipe', ...args];
  if (via) command.unshift(via);
  const child = spawn(command[0], command.slice(1), {
    stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
  });
  const [, , stderr, input, output] = child.stdio;
  const waiting = new Map();     // 编号 → 等回答的人
  const listeners = new Map();   // 事件名 → 要通知的人
  const err = [];                // ChatGPT 说的和连接有关的话，连不上时给你看
  let lastId = 0;
  let closed = false;

  function receive({ id, method, params, result, error, sessionId }) {
    if (id && waiting.has(id)) {
      const { resolve, reject } = waiting.get(id);
      waiting.delete(id);
      if (error) reject(new Error(error.message));
      else resolve(result);
    } else if (method) {
      for (const listener of listeners.get(method) || []) listener(params, sessionId);
    }
  }

  let unread = Buffer.alloc(0);
  output.on('data', data => {
    unread = Buffer.concat([unread, data]);
    for (let end; (end = unread.indexOf(0)) >= 0;) {
      const message = JSON.parse(unread.subarray(0, end).toString());
      unread = unread.subarray(end + 1);
      receive(message);
    }
  });

  stderr.on('data', data => {
    for (const line of String(data).split('\n')) {
      if (/devtools|remote debugging/i.test(line)) err.push(line.slice(0, 200));
    }
  });

  function close() {
    closed = true;
    for (const { reject } of waiting.values()) reject(new Error('连接断了'));
    waiting.clear();
  }
  child.on('exit', close);
  child.on('error', close);
  input.on('error', close);
  output.on('close', close);

  function send(method, params = {}, sessionId, timeoutMs = 8000) {
    return new Promise((resolve, reject) => {
      if (closed) return reject(new Error('连接断了'));
      const id = ++lastId;
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error(method + ' 超时'));
      }, timeoutMs);
      waiting.set(id, {
        resolve: result => { clearTimeout(timer); resolve(result); },
        reject: error => { clearTimeout(timer); reject(error); },
      });
      input.write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }

  function on(event, listener) {
    listeners.set(event, [...(listeners.get(event) || []), listener]);
  }

  return { p: child, send, on, err, get closed() { return closed; } };
}

// 找到主窗口并接上，返回这次连接的编号。等够了还没有就返回 null
export async function attach(chat, isMain, waitMs = 45000) {
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline && !chat.closed) {
    try {
      const { targetInfos } = await chat.send('Target.getTargets');
      const target = targetInfos.find(t => t.type === 'page' && isMain(t.url));
      if (target) {
        const params = { targetId: target.targetId, flatten: true };
        return (await chat.send('Target.attachToTarget', params)).sessionId;
      }
    } catch {
      if (chat.closed) break;
    }
    await new Promise(resolve => setTimeout(resolve, FIND_EVERY_MS));
  }
  return null;
}

// 在页面里跑一句，给 probe.mjs 用
export async function run(chat, session, expression) {
  const params = { expression, returnByValue: true };
  const { result, exceptionDetails } = await chat.send('Runtime.evaluate', params, session);
  if (!exceptionDetails) return result.value;
  throw new Error(exceptionDetails.exception?.description?.split('\n')[0] || '页面里报错');
}
