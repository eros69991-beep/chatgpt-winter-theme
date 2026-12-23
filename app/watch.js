// 比较前后两次状态，告诉大脑发生了什么
const SETTLE_MS = 300;        // 回复停下来以后，等这么久再看是怎么停的：“继续”、提示卡片出来得慢一点
const STOP_CLICK_MS = 5000;   // 点了停止键，这么久以内停下来的，都算你停的。“聊天”页要两秒才停

class Watch {
  constructor(brain) {
    this.brain = brain;
    this.last = null;
    this.endedAt = null;          // 回复刚停，还没看清是怎么停的
    this.wasWaiting = false;      // 停之前是不是在等你确认
    this.stopClickedAt = -Infinity;
  }

  // 你点了停止键
  stopClicked(now) { this.stopClickedAt = now; }

  feed(state, now) {
    const { brain, last } = this;
    this.last = state;
    if (!last) return this._begin(state, now);
    if (state.away !== last.away) state.away ? brain.leave(now) : brain.back(now);

    if (this._switchedChat(last, state)) {
      this.endedAt = null;
      brain.switched(now, state.busy);
      if (state.waiting) brain.needInput(now);
    } else if (state.waiting !== last.waiting) {
      if (state.waiting) {
        this.endedAt = null;
        brain.needInput(now);
      } else if (state.busy) {
        brain.inputGiven(now);
      } else {
        this._ended(now, true);
      }
    } else if (state.busy && !last.busy) {
      this._started(now);
    } else if (!state.busy && last.busy && !state.waiting) {
      this._ended(now, false);
    }
    this._settle(state, now);
  }

  _begin(state, now) {
    if (state.away) this.brain.leave(now);
    if (state.busy) this.brain.replyStart(now);
  }

  _started(now) {
    if (this.endedAt === null) {
      this.brain.send(now);
      this.brain.replyStart(now);
    } else if (this.wasWaiting) {
      this.brain.inputGiven(now);
    }
    this.endedAt = null;          // 刚停一下又接着干，还是同一次
  }

  _ended(now, wasWaiting) {
    this.endedAt = now;
    this.wasWaiting = wasWaiting;
  }

  _settle(state, now) {
    if (this.endedAt === null || now - this.endedAt < SETTLE_MS) return;
    const byYou = this.endedAt - this.stopClickedAt < STOP_CLICK_MS;
    this.endedAt = null;
    this.stopClickedAt = -Infinity;
    this.brain.replyEnd(now, byYou ? 'stopped' : state.ended);
  }

  _switchedChat(last, state) {
    // 从新聊天发出第一句，编号会从无到有，不算换聊天
    const sentFirst = last.page === 'home' && state.page === 'chat' && state.busy;
    if (state.page !== last.page && !sentFirst) return true;
    if (!last.first || state.first === last.first) return false;
    const bothIdle = state.first && !state.busy && !last.busy;
    return Boolean(bothIdle) || state.busy !== last.busy;
  }
}
if (typeof module !== 'undefined') module.exports = { Watch };
