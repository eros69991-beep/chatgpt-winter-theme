// 挂在 ChatGPT 元素旁边的小装饰：输入框的积雪、发送键的颜色、进度条的长龙。它重画时丢了就补上
const MIN_CAP_WIDTH = 200;   // 输入框比这还窄，就不放积雪
const DRAGON_WIDTH = 216;

function markSendButtons() {
  for (const button of document.querySelectorAll(SELECT.composer + ' button[aria-label]')) {
    const label = button.getAttribute('aria-label');
    button.toggleAttribute('data-xm-send', SEND_LABELS.has(label) || STOP_LABELS.has(label));
  }
}

function updateSnowCaps() {
  for (const box of findVisible(SELECT.composerBox)) {
    if (!box.closest(SELECT.composer)) continue;
    const width = Math.round(box.getBoundingClientRect().width);
    if (width < MIN_CAP_WIDTH) continue;

    let cap = box.querySelector(':scope > .xm-cap');
    if (!cap) {
      cap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      cap.setAttribute('class', 'xm-cap');
      cap.setAttribute('aria-hidden', 'true');
      box.append(cap);
    }
    if (cap.dataset.w === String(width)) continue;
    cap.dataset.w = width;
    cap.innerHTML = snowCap(width);
  }
}

// 进度条走了几成，0 到 1。读不出来就是 null
function progressOf(bar) {
  const min = +bar.getAttribute('aria-valuemin') || 0;
  const max = +bar.getAttribute('aria-valuemax') || 100;
  return max > min ? (+bar.getAttribute('aria-valuenow') - min) / (max - min) : null;
}

// “开始使用”卡片里的长龙：只读进度条上的数字
function updateDragon() {
  const bar = [...document.querySelectorAll('aside section [role=progressbar]')].find(isVisible);
  const card = bar && bar.closest('section');
  for (const old of document.querySelectorAll('.xm-drag')) {
    if (!card || old.parentNode !== card) old.remove();
  }
  const progress = card ? progressOf(bar) : null;
  if (progress === null) return;

  let dragon = card.querySelector(':scope > .xm-drag');
  if (!dragon) {
    dragon = document.createElement('div');
    dragon.className = 'xm-drag';
    dragon.setAttribute('aria-hidden', 'true');
    card.append(dragon);
  }
  const key = progress.toFixed(3);
  if (dragon.dataset.k === key) return;
  dragon.dataset.k = key;
  dragon.innerHTML = dragonBar(+key, DRAGON_WIDTH);
}

function removeDecor() {
  document.querySelectorAll('.xm-cap,.xm-drag').forEach(e => e.remove());
  document.querySelectorAll('[data-xm-send]').forEach(e => e.removeAttribute('data-xm-send'));
}
