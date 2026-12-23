// 看 ChatGPT 现在是什么状态。只看标志和位置，不读聊天内容，也不改它的元素。
// 它有两套页面：“工作”和“聊天”，输入框和消息的标志不一样，两套都要认
const SELECT = {
  composer: ':is([data-codex-composer-root],[data-chatgpt-composer])',
  composerBox: '[data-composer-surface-variant]',
  home: '[data-composer-placement=home]',
  turn: '[data-turn-key],[data-chatgpt-conversation-turn]',
  // 后一个是临时的列：发第一句时，消息先放在那里，约 0.6 秒后才换成正式的
  conversation: [
    '[data-thread-find-target=conversation]',
    '[data-thread-user-message-navigation-content=true]>:has(>[data-turn-transcript])',
  ].join(),
  pane: '[data-app-shell-main-pane]',
  main: 'main[data-app-shell-main-surface]',
  ask: '[data-codex-approval-surface],[data-codex-composer-request-navigation]',
  // 藏起来的页面里的东西，不算
  hidden: '[data-app-shell-active-page="false"] *,[inert] *,[hidden] *',
  // 点在这些上面，是在用 ChatGPT，不是在点她
  clickable: [
    'button,a,input,textarea,select,summary,label,video,iframe,webview,[contenteditable=true]',
    '[role=button],[role=menu],[role=dialog],[role=listbox],[role=tab]',
    '[data-codex-composer-root],[data-chatgpt-composer],[data-app-shell-titlebar],aside',
    '[data-content-search-unit-key],[data-user-message-bubble]',
  ].join(),
};
// 回复时发送键变成“停止”。各种语言的写法
const STOP_LABELS = new Set(['停止', 'Stop', '中止', 'Stopp', 'Arrêter', 'Detener', '중지', 'Parar', 'Остановить']);
const SEND_LABELS = new Set(['发送', '傳送', 'Send', '送信', 'Senden', 'Envoyer', 'Enviar', '보내기', 'Отправить']);

function isVisible(element) {
  const box = element.getBoundingClientRect();
  return box.width > 1 && box.height > 1;
}

function findVisible(selector) {
  return [...document.querySelectorAll(selector)].filter(e => !e.matches(SELECT.hidden) && isVisible(e));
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
  return turn.getAttribute('data-turn-key') || turn.getAttribute('data-chatgpt-conversation-turn-id') || '';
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
