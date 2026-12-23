# 给 agent 的规矩
- 先说计划，Kai 批准后再改；一次只做一件事。
- 不许擅自删文件。推 GitHub 前先问 Kai。
- 提交信息写做了什么，不写形容词。
- 改完必须跑：`node --test test/*.test.js`；动了界面再跑 `python3 test/ui_check.py`，动了动画再跑 `python3 test/motion_check.py`，动了 app/ 再跑 `python3 test/app_check.py`（要装 playwright、opencv-python）。
- 改了 src 或 demo/index.tpl.html，先跑 `node tools/build.js`。不要直接改 demo/index.html。
- 修一个 bug 补一个测试。失败就不提交。
- 节奏数字都在 src/config.js，界面宽度数字在 src/layout.js 开头的 L。
- tools/ 里的 .py 是做图用的存档，路径指向当时的临时目录，不能直接跑。
- app/ 是接真 ChatGPT 的部分。不许读、存、外传聊天内容；probe-out/ 不进 git。
