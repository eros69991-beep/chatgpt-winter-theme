// ChatGPT 更新以后，界面元素可能换了标志。该看到的一直没看到，就记下来，由外面的程序退回原版界面。
// 见过一次就算没问题：换了标志的话，一次都不会见到。这样切页面、加载慢都不会误报
const HEALTH_WAIT_MS = 8000;

class HealthCheck {
  constructor() {
    this.waitMs = HEALTH_WAIT_MS;
    this.seen = new Set();
    this.waited = {};      // 名字 → 该看到却没看到，累计多久了
    this.missing = [];     // 认定缺了的，给人看的名字
    this.last = null;
  }

  check(state, now) {
    const elapsed = this.last === null ? 0 : now - this.last;
    this.last = now;
    const showing = this._whatShows(state);
    for (const [name, { label, find, need }] of Object.entries(ELEMENTS)) {
      if (!need || this.seen.has(name)) continue;
      if (document.querySelector(find)) {
        this.seen.add(name);
        this.missing = this.missing.filter(other => other !== label);
      } else if (showing[need] || (name === 'composer' && showing.unknownEditor)) {
        this.waited[name] = (this.waited[name] || 0) + Math.min(elapsed, 1000);   // 电脑睡着的时间不算
        if (this.waited[name] >= this.waitMs && !this.missing.includes(label)) this.missing.push(label);
      }
    }
  }

  // 现在画面上有什么，决定哪些元素该看得到
  _whatShows(state) {
    const page = state.page !== 'other';
    return {
      page,
      sidebar: page && state.side > 60,
      message: findVisible(SELECT.turn).length > 0 || findVisible(SELECT.userBubble).length > 0,
      // 输入框自己认不出来时，页面会被当成“别的页”。那就看有没有能打字的大框
      unknownEditor: !page && findVisible('main [contenteditable=true]').length > 0,
    };
  }
}

// 主题退掉以后，在 ChatGPT 上面留一条提示
function showFallbackNote(missing) {
  removeFallbackNote();
  const note = document.createElement('div');
  note.id = 'xm-note';
  note.setAttribute('role', 'status');
  note.style.cssText = 'position:fixed;top:56px;left:50%;transform:translateX(-50%);z-index:60;max-width:560px;'
    + 'display:flex;align-items:center;gap:12px;padding:10px 10px 10px 16px;border-radius:12px;'
    + 'background:#2c1f1f;color:#fff;font-size:14px;line-height:1.5;box-shadow:0 8px 24px rgba(0,0,0,.25)';
  const text = document.createElement('span');
  text.textContent = `ChatGPT 的界面变了，冬日主题先退回原版。没找到：${missing.join('、')}`;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '知道了';
  close.style.cssText = 'flex:none;border:0;border-radius:8px;padding:5px 12px;background:#ab2230;color:#fff;cursor:pointer';
  close.onclick = removeFallbackNote;
  note.append(text, close);
  document.body.append(note);
}

function removeFallbackNote() { document.getElementById('xm-note')?.remove(); }
