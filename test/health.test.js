// 缺没缺界面元素：该报的要报，不该报的不能误退回原版
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = name => fs.readFileSync(path.join(__dirname, '../app', name), 'utf8').replace(/^if \(typeof module.*$/gm, '');
const load = new Function('document', 'findVisible', `${read('elements.js')}\n${read('health.js')}\nreturn { HealthCheck, SELECT };`);

const EVERYTHING = [
  'pageSurface', 'pageBacking', 'main', 'pane', 'sidebar', 'composer', 'composerBox', 'composerBody',
  'conversation', 'turn', 'userBubble',
];

// 画面上没有 absent 里的东西，这样待 12 秒，最后报缺了什么
function missingWithout(...absent) {
  const present = new Set(EVERYTHING.filter(name => !absent.includes(name)));
  const isThere = selector => Object.keys(SELECT).some(name => SELECT[name] === selector && present.has(name));
  const { HealthCheck, SELECT } = load(
    { querySelector: selector => (isThere(selector) ? {} : null) },
    selector => (isThere(selector) ? [{}] : []),
  );
  const health = new HealthCheck();
  for (let now = 0; now <= 12000; now += 300) health.check({ page: 'chat', side: 260 }, now);
  return health.missing;
}

test('普通聊天，什么都不缺', () => assert.deepEqual(missingWithout(), []));

// 没打字时，ChatGPT 不画文字气泡
test('只发图片、没打字，不会误退回原版', () => assert.deepEqual(missingWithout('userBubble'), []));

test('聊天内容真的认不出来，还是会报', () => {
  assert.deepEqual(missingWithout('conversation'), ['聊天那一列']);
  assert.deepEqual(missingWithout('turn'), ['一问一答']);
  assert.deepEqual(missingWithout('composerBody'), ['输入框里面']);
});
