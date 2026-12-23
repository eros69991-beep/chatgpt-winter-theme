// 所有节奏都在这里改。单位：毫秒（条数除外）
const CONFIG = {
  longWorkMs: 20e3,            // 连续忙多久才去电脑前
  backToWindowMs: 60e3,        // 活干完、没有新消息多久后回窗台
  glanceEvery: [4, 7],         // 每隔几条消息转头看你一次（随机取）
  glanceDelayMs: [800, 4500],  // 发出消息后，过多久才转头（随机取）
  visitCooldownMs: 10 * 60e3,  // 自己过来的最短间隔（等你确认、你点她不受限）
  longAwayMs: 30 * 60e3,       // 离开多久算“好久不见”
  visitStayMs: 30e3,           // 自己过来后待多久
  idleLoopMs: 6e3,             // 窗台上尾巴、发梢摆一圈多久
  deskLoopMs: 5e3,             // 电脑前打字一圈多久（敲一阵、停一下）
  nearLoopMs: 6e3,             // 趴在你面前时，呼吸、尾巴一圈多久
  fireLoopMs: 3e3,             // 炉火一圈多久
  blinkEveryMs: [4e3, 13e3],   // 隔多久眨一次眼（随机取）
  blinkShutMs: 120,            // 闭眼多久
  blinkHalfMs: 45,             // 半闭的过渡多久
  dropMs: 60e3,                // 离开一个位置多久后，把那里的动画图从内存里放掉
};
if (typeof module !== 'undefined') module.exports = { CONFIG };
