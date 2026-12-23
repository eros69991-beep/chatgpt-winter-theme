const test = require('node:test');
const assert = require('node:assert/strict');
const { Watch } = require('../app/watch.js');

const IDLE = { page: 'chat', busy: false, waiting: false, first: 'a', away: false, ended: 'done' };
const BUSY = { ...IDLE, busy: true, ended: null };

// 每 300 毫秒看一次，返回大脑收到的通知。写成函数的那一步，是你在页面上做了什么
function play(steps) {
  const calls = [];
  const names = ['leave', 'back', 'send', 'replyStart', 'replyEnd', 'needInput', 'inputGiven', 'switched'];
  const brain = Object.fromEntries(names.map(name => [name, (now, ...rest) => calls.push([name, ...rest].join(' '))]));
  const watch = new Watch(brain);
  let now = 0;
  for (const step of steps) {
    if (typeof step === 'function') step(watch, now);
    else watch.feed(step, now += 300);
  }
  return calls;
}
const stop = (watch, now) => watch.stopClicked(now);

test('写完了，说写完了', () => {
  assert.deepEqual(play([IDLE, BUSY, BUSY, IDLE, IDLE, IDLE]), ['send', 'replyStart', 'replyEnd done']);
});
test('“继续”晚一点才出来，也认得出是被停了', () => {
  const stopped = { ...IDLE, ended: 'stopped' };
  assert.deepEqual(play([IDLE, BUSY, IDLE, stopped, stopped]), ['send', 'replyStart', 'replyEnd stopped']);
});
test('出错了，说出错', () => {
  const failed = { ...IDLE, ended: 'failed' };
  assert.deepEqual(play([IDLE, BUSY, failed, failed]), ['send', 'replyStart', 'replyEnd failed']);
});
test('点了停止键，两秒后才停，也算你停的；下一次不受影响', () => {
  const steps = [IDLE, BUSY, stop, BUSY, BUSY, BUSY, BUSY, BUSY, BUSY, IDLE, IDLE, BUSY, IDLE, IDLE];
  assert.deepEqual(play(steps), ['send', 'replyStart', 'replyEnd stopped', 'send', 'replyStart', 'replyEnd done']);
});
test('停一下又接着干，还是同一次', () => {
  assert.deepEqual(play([IDLE, BUSY, IDLE, BUSY, IDLE, IDLE]), ['send', 'replyStart', 'replyEnd done']);
});
test('确认以后空一下才接着干，算你确认了', () => {
  const ask = { ...IDLE, waiting: true };
  assert.deepEqual(play([IDLE, BUSY, ask, IDLE, BUSY, BUSY]), ['send', 'replyStart', 'needInput', 'inputGiven']);
});
test('刚停就切到别的聊天，不当成干完', () => {
  const other = { ...IDLE, first: 'b' };
  assert.deepEqual(play([IDLE, BUSY, IDLE, other, other]), ['send', 'replyStart', 'switched false']);
});
