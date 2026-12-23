// 看 ChatGPT 现在是什么状态。只看标志和位置，不读聊天内容，也不改它的元素。
// 每个元素怎么找，都在 elements.js 里

function isVisible(element) {
  const box = element.getBoundingClientRect();
  return box.width > 1 && box.height > 1;
}

function findVisible(selector) {
  return [...document.querySelectorAll(selector)].filter(e => !e.matches(HIDDEN_PARTS) && isVisible(e));
}

function composerBox() {
  const boxes = findVisible(SELECT.composer).map(composer => composer.querySelector(SELECT.composerBox));
  return boxes.find(box => box && isVisible(box)) || null;
}

function composerTop() {
  const box = composerBox();
  return box ? Math.round(box.getBoundingClientRect().top) : null;
}

// 消息的编号。只在内存里比，用来判断有没有换聊天，不外传
function turnId(turn) {
  return TURN_ID_ATTRIBUTES.map(name => turn.getAttribute(name)).find(Boolean) || '';
}

function hasStopButton(composer) {
  return [...composer.querySelectorAll('button[aria-label]')].some(b => STOP_LABELS.has(b.getAttribute('aria-label')));
}

function pageName(composers, turns) {
  if (composers.some(c => c.matches(SELECT.home) || c.querySelector(SELECT.home))) return 'home';
  return composers.length || turns.length ? 'chat' : 'other';
}

// 在哪页、忙不忙、等不等确认、输入框和两边侧栏在哪
function readState() {
  const composers = findVisible(SELECT.composer);
  const turns = findVisible(SELECT.turn);
  const pane = findVisible(SELECT.pane)[0] || findVisible(SELECT.main)[0];
  const area = pane ? pane.getBoundingClientRect() : { left: 0, right: innerWidth };
  return {
    page: pageName(composers, turns),
    busy: composers.some(hasStopButton),
    waiting: findVisible(SELECT.ask).length > 0,
    first: turns.length ? turnId(turns[0]) : null,
    top: composerTop(),
    side: Math.max(0, Math.round(area.left)),
    right: Math.max(0, Math.round(innerWidth - area.right)),
    away: document.hidden || !document.hasFocus(),
  };
}

// 换没换页面：在不在新聊天页、有几个输入框、第一条是谁。前后两次不一样，就是换了
function pageSignature() {
  const composers = findVisible(SELECT.composer);
  const firstTurn = findVisible(SELECT.turn)[0];
  return [
    composers.length,
    composers.some(c => c.matches(SELECT.home)),
    firstTurn ? turnId(firstTurn) || 1 : 0,
    findVisible(SELECT.conversation).length,
    composerTop(),
  ].join();
}
