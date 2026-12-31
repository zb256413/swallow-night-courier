# 檐下密递

**一题四关，Three.js 三维潜行开发题，困难。** 红衣信使赶夜渡。桥头的哨兵看不到你，却能听到你在木板上疾行。纸燕能把两名守卫引到同一处，后面的路要自己找。

![第一关的水城与巡卫](evidence/keyboard-start-0.jpg)

## 两分钟看完关键判定

直接打开根目录 [index.html](index.html)，不需要联网、安装依赖、登录或启动后端。请用桌面浏览器打开本地文件，代码托管网站的源码页不会运行游戏。需要可调整源码时再用下方的本机预览。

1. 按住 Shift 按一次 →。第二格是木箱，步数仍为 0。按 ↑、Shift 加 →、Shift 加 ↑，已用 3 拍且拿到西岸驿印。
2. 按两次空格。按 F，再按 → → ↓ ↓ 和 Enter。第 6 拍信使仍在原格，纸燕同时引动 G1 和 G2。按 Z，确认纸燕、守卫与拍数都回到之前的状态。
3. 在本目录打开终端，运行 `node tests/check.mjs`。核对 21 组检查、115 步正向、115 步逆向和 2362 次预览。想自己走完请看 [四关路线、三种失手与评分](play.md)。

## 分发与复现

|交给谁|使用范围|
|---|---|
|解题者|只需整个 [starter](starter/) 目录，内含同版 [委托](starter/BRIEF.md)、静态场景、四图、接口、依赖和许可。没有解题路线、测试答案或参考实现|
|验收者|[原始需求](brief.md)、[成品源码](final/)、[离线成品](index.html)、[预设输入](tests/paths.json)、[试玩与 100 分评分表](play.md)|
|复核人员|[开发迭代](development.md)、[实际命令和输出](evidence/verified.txt)、[搜索记录](evidence/sweep.txt)、[来源与许可范围](rights.md)、[SHA-256 清单](SHA256SUMS.txt)|

已测 Windows x64、Chrome for Testing 159.0.8154.112、WebGL 2（SwiftShader 软件渲染）、Three.js 0.180.0。普通试玩仅需支持 ES 模块、Canvas 和对话框的现代浏览器。有 WebGL 2 时绘制三维场景。浏览器无法提供 WebGL 2 时，游戏自动切至平面棋盘。没有持久存储时同一次打开仍能通关。

调试、重新生成或运行规则测试使用 Node.js 24.19.0 自带模块。终端切到本目录，分别运行下列命令。两个预览任选其一，打开终端显示的本机回环网址，Ctrl+C 结束。端口 0 表示由系统选取空闲端口。无需对外开放地址。

```sh
node starter/launch.mjs 0
node final/launch.mjs 0
```

[起始画面](evidence/starter-4.png) 只有地图查看和待开发接口。直接双击的是最外层的离线页面。修改 final 下的模块后运行 `node bundle.mjs` 重新生成该页面。未修改的交付件可按下列顺序只读复核。校验摘要前保留文件的原始字节，不要在检出时自动转换换行符。

```sh
node tests/integrity.mjs
node bundle.mjs --check
node tests/check.mjs
node tests/geometry.mjs
node tests/mutate.mjs
```

- integrity 逐项验证文件摘要及两套工程共用底材。清单不含自己。
- bundle 检查离线页可从源码还原。check 用预设操作、规则小图和撤回轨迹检查 12 条需求中的逻辑部分。
- geometry 用独立方法比对四关、开闸前后所有指定格对，核对 94402 条视线、282756 次视野和 496648 次听距。
- mutate 在内存中逐条改错 15 处，再跑行为测试。只有基准通过且这 15 处均触发断言才通过。不会修改文件。

## 可选的实际浏览器复核

已测 Python 3.12.10、Playwright 1.52.0、上述 Chromium 版本。在已有这些工具的环境执行 `python -B tests/browser.py`，可以在命令末尾加一个参数 layout、edge、keyboard、touch 或 flat，单独运行一项。使用 Playwright 已配置的 Chromium 或让环境变量 `CHROME_BIN` 指向已有的浏览器可执行文件。若准备新测试环境，可预先安装 `python -m pip install playwright==1.52.0` 和 `python -m playwright install chromium`。默认安装的 Chromium 版本可能与记录不同，按实际输出记录版本。安装工具可能要联网。试玩、规则检查及准备好工具后的浏览器测试均无需外网。

浏览器测试用独立的临时会话。读出 #view 的 data-state、data-moves 与 data-phase 核对键盘和模拟触屏输入，不写存档或改游戏状态。窗口覆盖 320×680 至 1920×1080，另有横屏和布局断点。完整路线在 1440×900 键盘、390×844 触屏及 375×812 关闭存储与 WebGL 2 的触屏会话各运行一次。参考 [窄屏第二关](evidence/touch-start-1.jpg)、[桌面终局](evidence/keyboard-s3-45.jpg) 及 [窄屏终局](evidence/touch-s3-45.jpg)。

## 快速定位

- `towns.mjs` 是四图和巡线输入。`rules.mjs` 只处理离散规则，take 返回下一局面和本拍事件，Book 处理预览和撤回。游戏不靠帧率决定先后。
- `craft.mjs` 与 `isle.mjs` 生成城镇模型，`view.mjs` 做镜头、标记、点选和降级绘制，`night.mjs` 处理操作与界面。
- 测试失败请记录关卡、最后一条命令和实际输出。若只有顶部文件打不开，可先用本机预览核对浏览器是否限制本地脚本。测试输出和游戏评分与平台预检分数各自独立。
