// ChatGPT 的界面元素，全在这一张表里。它更新以后哪里不对，先来这里改。
// 样式里用 :--名字，脚本里用 SELECT.名字，都从这里取。
//   label  出问题时给人看的名字
//   find   怎么找到它
//   need   必须有。写的是“什么时候该看得到”，该看到却一直没有，就退回原版界面（见 health.js）
//            page = 有输入框的页面   sidebar = 侧边栏开着   message = 聊天里有消息
//          没写 need 的，缺了只是少一点装饰，主题照样用
const ELEMENTS = {
  // —— 整个窗口 ——
  pageSurface: { label: '窗口底板', find: '[data-app-shell-page-surface]', need: 'page' },
  pageBacking: { label: '主区域底板', find: '[data-app-shell-surface-backing]', need: 'page' },
  main: { label: '主区域', find: 'main[data-app-shell-main-surface]', need: 'page' },
  pane: { label: '主区域内容', find: '[data-app-shell-main-pane]', need: 'page' },
  topFade: { label: '顶上的渐变', find: '[data-app-shell-fade]' },

  // —— 顶栏 ——
  titlebar: { label: '顶栏', find: '[data-app-shell-titlebar]' },
  chatTitle: { label: '聊天标题', find: '[data-app-shell-main-titlebar]' },
  headerStart: { label: '左上角按钮', find: '[data-app-shell-header-slot=start]' },
  headerEnd: { label: '右上角按钮', find: '[data-app-shell-header-slot=end]' },
  controlGroup: { label: '按钮组', find: '[data-control-group]' },
  viewerDensity: { label: '显示密度按钮', find: '[data-viewer-density]' },
  modeSwitch: { label: '“工作/聊天”切换', find: '[data-app-shell-titlebar] [role=group]' },

  // —— 侧边栏 ——
  sidebar: { label: '侧边栏', find: 'aside.app-shell-left-panel', need: 'sidebar' },
  sidebarNav: { label: '侧边栏列表', find: '[data-sidebar-navigation-root]' },
  sidebarTop: { label: '侧边栏顶上几项', find: 'nav>[data-sidebar-primary-navigation]' },
  sidebarCurrent: { label: '选中的那项', find: '[aria-current=page],[aria-current=true]' },
  sidebarActiveChat: { label: '正在看的聊天', find: '[data-sidebar-active-conversation=true]' },
  sidebarEmpty: { label: '“还没有聊天”', find: '[data-sidebar-list-empty]' },
  starterCard: { label: '“开始使用”卡片', find: 'aside section.rounded-2xl' },
  progressBar: { label: '“开始使用”进度', find: 'aside section [role=progressbar]' },

  // —— 输入框。“工作”和“聊天”是两套页面，标志不一样 ——
  composer: { label: '输入框', find: '[data-codex-composer-root],[data-chatgpt-composer]', need: 'page' },
  composerBox: { label: '输入框外框', find: '[data-composer-surface-variant]', need: 'page' },
  composerBody: { label: '输入框里面', find: '[data-composer-body]', need: 'page' },
  composerRail: { label: '输入框下面那排', find: '[data-composer-rail]' },
  composerTools: { label: '项目、文件、插件', find: '[data-composer-utility-rail]' },
  placeholder: { label: '输入框提示字', find: '.placeholder' },
  voiceButton: { label: '语音键', find: '[data-composer-voice-start]' },
  composerFooter: { label: '输入框那一层', find: '[data-thread-scroll-footer=true]' },
  composerBackdrop: { label: '输入框背后', find: '[data-thread-composer-backdrop=true]' },
  ask: { label: '要你确认的卡片', find: '[data-codex-approval-surface],[data-codex-composer-request-navigation]' },

  // —— 新聊天页 ——
  home: { label: '新聊天页的输入框', find: '[data-composer-placement=home]' },
  greeting: { label: '欢迎语', find: '[class*=GreetingRegion]' },
  greetingBox: { label: '欢迎语那行', find: '.heading-xl>.inline-block' },

  // —— 聊天内容 ——
  // 后一个是临时的列：发第一句时，消息先放在那里，约 0.6 秒后才换成正式的
  conversation: {
    label: '聊天那一列',
    find: '[data-thread-find-target=conversation],'
      + '[data-thread-user-message-navigation-content=true]>:has(>[data-turn-transcript])',
    need: 'message',
  },
  turn: { label: '一问一答', find: '[data-turn-key],[data-chatgpt-conversation-turn]', need: 'message' },
  workTurn: { label: '“工作”里的一问一答', find: '[data-turn-key]' },
  turnRow: { label: '一问一答的外层', find: '[data-virtualized-turn]' },
  messagePart: { label: '一段消息', find: '[data-content-search-unit-key]' },
  userAnchor: { label: '你的消息外层', find: '[data-local-conversation-user-anchor]' },
  // 不能写 need：只发图片、没打字时，ChatGPT 不画这个气泡
  userBubble: { label: '你的消息', find: '[data-user-message-bubble]' },
  finalReply: { label: '正式回复', find: '[data-final-response],[data-local-conversation-final-assistant]' },
  notice: { label: '出错时的提示卡片', find: 'aside,[role=alert]' },
  chatReply: { label: '“聊天”里的回复', find: '[data-chatgpt-assistant-response]' },
  wideContent: {
    label: '代码、表格这类要宽的内容',
    find: 'pre,table,figure,iframe,canvas,video,.contain-inline-size,[class~="@container"],[class*="@container/"],[data-d-component]',
  },
  timeSpent: { label: '“用时几秒”', find: '[data-turn-disclosure-button]' },
  turnActions: { label: '回复下面的图标', find: '.turn-action-controls' },
  activity: { label: '正在干活的步骤', find: '[data-turn-activity-window]' },
  activityStep: { label: '一个步骤', find: '[data-transcript-key]' },
  inlineCode: { label: '行内代码', find: 'code,[class*=nline-code],[class*=nlineCode]' },
};

const SELECT = Object.fromEntries(Object.entries(ELEMENTS).map(([name, { find }]) => [name, find]));

// 藏起来的页面里的东西，不算
const HIDDEN_PARTS = '[data-app-shell-active-page="false"] *,[inert] *,[hidden] *';

// 点在这些上面，是在用 ChatGPT，不是在点她
const CLICKABLE = [
  'button,a,input,textarea,select,summary,label,video,iframe,webview,[contenteditable=true]',
  '[role=button],[role=menu],[role=dialog],[role=listbox],[role=tab],aside',
  SELECT.composer, SELECT.titlebar, SELECT.messagePart, SELECT.userBubble,
].join();

// 消息的编号写在哪
const TURN_ID_ATTRIBUTES = ['data-turn-key', 'data-chatgpt-conversation-turn-id'];

// 按钮上的字，都是从 ChatGPT 自己的语言包里抄的。回复时发送键变成“停止”；被停下来以后，会多一个“继续”
const STOP_LABELS = new Set(['停止', 'Stop', '中止', 'Stopp', 'Arrêter', 'Detener', '중지', 'Parar', 'Остановить']);
const SEND_LABELS = new Set(['发送', '傳送', 'Send', '送信', 'Senden', 'Envoyer', 'Enviar', '보내기', 'Отправить']);
const RESUME_LABELS = new Set([
  '继续', '繼續', '繼續回覆', '恢復', 'Resume', '再開', 'Fortsetzen', 'Reprendre', 'Reanudar', 'Retomar',
  '다시 시작', 'Возобновить',
]);
if (typeof module !== 'undefined') module.exports = { ELEMENTS, SELECT };
