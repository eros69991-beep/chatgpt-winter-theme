// 只决定“她什么时候在哪、做什么”，不碰页面，也不读消息内容。
// 输出：go(place, why)  place = window | desk | near
//       gesture(name, why)  name = glance | smile
class Brain {
  constructor(cfg, out, { random = Math.random, memory = {} } = {}) {
    this.c = cfg; this.out = out; this.rnd = random;
    this.place = 'window';
    this.lastVisit = memory.lastVisit ?? -Infinity;
    this.lastDay = memory.lastDay ?? null;
    this.runStart = null;      // 本次回复从什么时候开始连续忙
    this.waiting = false;      // AI 停下来等确认
    this.wasWorking = false;   // 等确认之前是不是已经坐在电脑前
    this.awaySince = null;
    this.missedDone = false;   // 离开期间有长活干完
    this.quietSince = null;    // 在电脑前闲下来的时刻
    this.visitUntil = null;
    this.called = false;       // 你点她叫来的，不会自己走
    this.glanceAt = null;
    this.untilGlance = this._pickInt(cfg.glanceEvery);
  }
  memory() { return { lastVisit: this.lastVisit, lastDay: this.lastDay }; }
  _pick([a, b]) { return a + this.rnd() * (b - a); }
  _pickInt([a, b]) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  _go(place, why) { if (place !== this.place) { this.place = place; this.glanceAt = null; this.out.go(place, why); } }
  _visit(now, why, { force = false, until = now + this.c.visitStayMs } = {}) {
    if (!force && now - this.lastVisit < this.c.visitCooldownMs) return false;
    if (this.called) return true;                 // 已经在你面前了
    if (!force) this.lastVisit = now;
    this.visitUntil = until; this._go('near', why); return true;
  }
  // 点她：不在面前就过来，在面前就回去。不算次数
  poke(now) {
    if (this.place === 'near') {
      this.called = false;
      this.visitUntil = null;
      this.quietSince = null;
      this.lastVisit = now;   // 刚被点走，别马上又来
      return void this._go(this._busy(now) ? 'desk' : 'window', '你点了她，回去了');
    }
    if (this._busy(now)) {
      this.visitUntil = now + this.c.visitStayMs;
      return void this._go('near', '你点了她（还在干活，待一会儿）');
    }
    this.called = true;
    this.visitUntil = null;
    this.quietSince = null;
    this._go('near', '你点了她');
  }
  _busy(now) { return this.runStart !== null && now - this.runStart >= this.c.longWorkMs; }
  open(now, day) {
    if (day === this.lastDay) return;
    this.lastDay = day; this._visit(now, '今天第一次打开');
  }
  send(now) {
    if (this.quietSince !== null) this.quietSince = now;
    if (--this.untilGlance > 0) return;
    this.untilGlance = this._pickInt(this.c.glanceEvery);
    if (this.place === 'window') this.glanceAt = now + this._pick(this.c.glanceDelayMs);
  }
  // 等确认时你没点按钮，而是直接停掉或发了新消息：别卡在近处
  _release(now) { if (this.waiting && this.visitUntil === Infinity) { this.visitUntil = now; this.lastVisit = now; } }
  replyStart(now) { this._release(now); this.runStart = now; this.waiting = false; this.quietSince = null; }
  // how：done 写完了，stopped 被你停了，failed 出错了。只有写完才过来
  replyEnd(now, how = 'done') {
    if (this.runStart === null && !this.waiting) return;
    this._release(now);
    const long = this.wasWorking || (this.runStart !== null && now - this.runStart >= this.c.longWorkMs);
    this.runStart = null; this.waiting = false; this.wasWorking = false;
    if (this.place === 'desk') this.quietSince = now;
    if (!long || how !== 'done') return;
    if (this.awaySince !== null) {
      this.missedDone = true;
      return;
    }
    const came = this._visit(now, '活干完了，拿给你看');
    if (!came && this.place === 'desk') this.out.gesture('smile', '活干完了（刚来过，不再过来）');
  }
  needInput(now) {
    if (this.waiting) return;
    this.wasWorking = this.wasWorking || this.place === 'desk' && this.runStart !== null;
    this.waiting = true; this.runStart = null; this.quietSince = null;
    if (this.awaySince === null) this._visit(now, '在等你确认', { force: true, until: Infinity });
  }
  inputGiven(now) {
    if (!this.waiting) return;
    this.waiting = false;
    this.runStart = now;
    if (this.called) return;
    this.visitUntil = null;
    if (this.place === 'near') this.lastVisit = now;
    this._go(this.wasWorking ? 'desk' : 'window', this.wasWorking ? '你确认了，接着干' : '你确认了');
  }
  // 你切到了别的聊天：之前那边忙不忙不算数，不当成“活干完了”
  switched(now, busy = false) {
    this._release(now);
    this.waiting = false;
    this.wasWorking = false;
    this.missedDone = false;
    this.runStart = busy ? now : null;
    this.quietSince = this.place === 'desk' && !busy ? now : null;
  }
  leave(now) { if (this.awaySince === null) this.awaySince = now; }
  back(now) {
    if (this.awaySince === null) return;
    const gone = now - this.awaySince; this.awaySince = null;
    const done = this.missedDone; this.missedDone = false;
    if (this.waiting) return void this._visit(now, '在等你确认', { force: true, until: Infinity });
    if (this.runStart !== null) return;           // 还在忙，不打断
    const why = done ? '活干完了，等你回来看' : gone >= this.c.longAwayMs ? '好久不见' : null;
    if (!why) return;
    const came = this._visit(now, why);
    if (!came && done && this.place === 'desk') this.out.gesture('smile', '活干完了（刚来过，不再过来）');
  }
  tick(now) {
    if (this.called && !this.waiting && this._busy(now)) { this.called = false; this._go('desk', '连续忙了 20 秒以上'); }
    if (this.visitUntil !== null && now >= this.visitUntil) {
      this.visitUntil = null; this.quietSince = null;
      const busy = this._busy(now);
      this._go(busy ? 'desk' : 'window', busy ? '连续忙了 20 秒以上' : '看过你了，回去喝咖啡');
    }
    if (this.place === 'window' && this._busy(now)) this._go('desk', '连续忙了 20 秒以上');
    const idleAtDesk = this.quietSince !== null && this.place === 'desk' && this.awaySince === null;
    if (idleAtDesk && now - this.quietSince >= this.c.backToWindowMs) {
      this.quietSince = null;
      this._go('window', '闲了一分钟，回去喝咖啡');
    }
    if (this.glanceAt !== null && now >= this.glanceAt) {
      this.glanceAt = null;
      if (this.place === 'window' && this.awaySince === null) this.out.gesture('glance', '偶尔看你一眼');
    }
  }
}
if (typeof module !== 'undefined') module.exports = { Brain };
