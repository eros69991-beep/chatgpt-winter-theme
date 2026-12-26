# ChatGPT 冬日限定主题

给 Mac 版 ChatGPT 换一套冬日皮肤：结霜的侧边栏、圣诞房间，还有一位龙娘女仆。她平时坐在窗台喝咖啡，AI 忙起来就去电脑前，有事才过来找你。

*An unofficial winter theme for the ChatGPT desktop app on macOS: a frosted sidebar, a Christmas room, and a dragon maid who reacts to what ChatGPT is doing. It does not modify the app or read your chats. Instructions are in Chinese.*

![在 ChatGPT 里的样子](docs/window.jpg)

| 晚上，过来看你 | AI 干活时，去电脑前 |
|---|---|
| ![晚上](docs/night.jpg) | ![干活](docs/desk.jpg) |

第一张是真的 ChatGPT 窗口，去掉了账号名、项目名和聊天标题。后两张来自项目自带的试玩页。

## 她会做什么

- **平时**：坐在窗台喝咖啡，会眨眼，尾巴轻轻摆。普通聊天不打扰你。
- **AI 连续忙 20 秒以上**：去电脑前。
- **活干完了**：过来看你，待 30 秒。你手动停掉的、出错的不算。
- **ChatGPT 等你确认**：马上过来，你点完才走。
- **点她一下**：叫她过来；再点一下，她回去。
- **白天和晚上**：跟着 ChatGPT 的深浅色走。把 ChatGPT 的外观设成“跟随系统”，早 7 点到晚 5 点是白天，其他时间是晚上。

除了等你确认和你点她，她自己过来至少隔 10 分钟。

## 开关

点桌上的水晶球。水晶球被挡住时，点右上角的雪花键。

| 开关 | 作用 |
|---|---|
| 冬日主题 | 关掉就是原版界面 |
| 让她待在窗台 | 人还在，但不走动、不过来 |
| 房间调淡 | 只剩一点影子 |
| 宽栏 | 聊天列放宽，她不出来 |

## 安装

需要：苹果芯片的 Mac，和放在“应用程序”里的官方 ChatGPT。不用另外装 Node，没有就用 ChatGPT 自带的。

1. 在这个页面点 **Code → Download ZIP**，解压。
2. 存好 ChatGPT 里没发的内容。
3. 双击 **装上主题.command**。
4. 等几秒，点 ChatGPT 图标，就是主题了。如果 ChatGPT 当时开着，先用 ⌘Q 退出再点。

**双击后被 macOS 拦住**：这个文件没有经过苹果认证。确认是从这里下载的，再去“系统设置 → 隐私与安全性”，往下找到它，点“仍要打开”。

**更新**：下载新版，再双击一次“装上主题”。

**卸载**：双击 **还原.command**。后台程序和主题都会删掉，ChatGPT 恢复原版。

## 装之前请知道

- **它会开机自动运行。** 为了让你点图标就直接看到主题，后台会备好一个藏起来的 ChatGPT，一直占 400 多 MB 内存。用 ⌘Q 退出后，它会再备一个。
- **不改 ChatGPT 的文件。** 启动前会核对签名，不是官方的 ChatGPT 就不碰。
- **不读、不保存、不上传聊天内容。** 它只看界面上的标志、按钮和位置，用来判断 ChatGPT 忙不忙。自己只记两样：她上次过来的时间、开关的设置，都存在你的电脑上。
- **不联网，也不开网络端口。** 电脑上的其他程序没法通过它控制 ChatGPT。
- **ChatGPT 更新后可能失效。** 认不出界面时，会自动退回原版并告诉你缺了什么。
- **弹出的小窗口保持原版**，只有主窗口有主题。
- **目前只在一台 Mac 上试过**，ChatGPT 版本 26.1218。遇到问题请开 Issue，截图前先遮掉聊天内容。

## 给开发者

不开 ChatGPT 也能看：下载后打开 `demo/index.html`。

| 位置 | 管什么 |
|---|---|
| `src/` | 房间、她的动作、什么时候去哪 |
| `app/` | 接到 ChatGPT 上。界面元素都在 `elements.js` 一张表里 |
| `mac/` | 安装、还原、后台程序 |
| `test/` | 测试 |

- **调试打开.command**：改代码时用，存了文件会自动刷新。
- 快速测试：`node --test test/*.test.js`。界面和动画的测试见 `AGENTS.md`。
- 改了 `src/` 后，重新生成试玩页：`node tools/build.js`。

## 协议

- **代码**：[MIT](LICENSE)，可以随便用、改、发布。
- **图片**：保留所有权利，不在 MIT 范围内。包括角色、房间、动画和截图，见 [LICENSE-ART.md](LICENSE-ART.md)。

这是个人做的非官方主题，和 OpenAI 没有关系。ChatGPT 是 OpenAI 的商标。
