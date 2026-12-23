// 比较前后两次状态，告诉大脑发生了什么
class Watch {
  constructor(brain) {
    this.brain = brain;
    this.last = null;
  }

  feed(state, now) {
    const { brain, last } = this;
    this.last = state;
    if (!last) return this._begin(state, now);
    if (state.away !== last.away) state.away ? brain.leave(now) : brain.back(now);

    if (this._switchedChat(last, state)) {
      brain.switched(now, state.busy);
      if (state.waiting) brain.needInput(now);
    } else if (state.waiting !== last.waiting) {
      if (state.waiting) brain.needInput(now);
      else if (state.busy) brain.inputGiven(now);
      else brain.replyEnd(now);
    } else if (state.busy && !last.busy) {
      brain.send(now);
      brain.replyStart(now);
    } else if (!state.busy && last.busy && !state.waiting) {
      brain.replyEnd(now);
    }
  }

  _begin(state, now) {
    if (state.away) this.brain.leave(now);
    if (state.busy) this.brain.replyStart(now);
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
