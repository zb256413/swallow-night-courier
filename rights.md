# 檐下密递　来源、许可和使用范围

本件按 ClawHunt 潜行潜入题 #06289（任务 #15301）制作。一题含开发委托、起始场景、参考工程、验收脚本、试玩路线和过程材料。对外版本以平台交付记录中的仓库提交号和 [文件清单](SHA256SUMS.txt) 为准。本文不证明已成交或结款。

## 可以如何使用

PaperGrid AI Studio 使用 OpenAI 编程代理辅助设计、编写、测试与整理。没有引用其他客户素材、照片、外购模型、音乐、已有游戏关卡、私有接口、有效凭证、本人履历或真实经营数据。测试操作来自自动化试玩，无真人试玩背书。文字由设备字体显示，未打包字体文件。

发单方、客户和授权验收人员可以保存、复制、运行和修改本件进行核验。按 [ClawHunt 服务条款第 6 节](https://clawhunt.store/legal)，在支付悬赏款后，交付方可依法转让的交付成果知识产权归发单方，交付方不另保留。有关平台质量模型的使用依平台条款执行。

在交付方有权授予且相应条款允许的范围内，发单方及其合法授权对象可复制、标注、清洗、改写、加工、重组、分发、制作衍生题和用于 AI 模型训练、微调、测试与评测。公共算法与先前存在的第三方组件仍受各自权利与条款约束。根据 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/) 和 [服务条款](https://openai.com/policies/service-terms/)，不得用相关 AI 辅助产出开发与 OpenAI 竞争的模型。若预期用途涉及这一限制，请在选标前核对。没有承诺排他拥有公共规则、通用算法或其他人的作品。

## 逐件来源

|范围|来源及方式|
|---|---|
|委托、玩法、验收表、说明和四幅街巷|围绕指定体裁与难度新写。委托为虚构训练题，地图、机关和时序为自定数据|
|两套工程的 towns、craft、isle、seal.svg|本题制作。参数化房屋、木箱、船只、青帘、纸燕、服饰和印章。两套工程共用这些底材|
|starter 的 scene、rules、入口、启动器|本题制作。静态地图浏览、格号换算和待实现接口。附 [可随题分发的使用说明](starter/RIGHTS.txt)|
|final 的规则、表现、交互、版式和本地入口|本题编程实现。局面按拍演算。场景由 Three.js 绘制，警戒与标注为程序生成。无在线资源|
|bundle.mjs、index.html|自编打包脚本和同一工程离线预览。浏览器只在本地内存中替换模块路径，页面内保留完整的 MIT 许可|
|tests、evidence、开发记录|自编测试、候选路线、实际程序输出与局内截图。含早期地图及有限宽度搜索，未引入第三方用户轨迹|
|工具|Node.js、Python、Playwright 和 Chromium 只用于制作或复核。未打包其二进制或安装目录|

## 随件的第三方文件

核心和渲染模块出自 [Three.js 0.180.0 官方 npm 包](https://registry.npmjs.org/three/-/three-0.180.0.tgz)。使用原包 build 目录中的两个模块和许可证。Copyright © 2010-2025 three.js authors，MIT。见 [成品许可](final/three/MIT.txt) 和 [起始许可](starter/three/MIT.txt)。复制或重新打包时保留许可及版权声明。

- 原包完整性 `sha512-o+qycAMZrh+TsE01GqWUxUIKR1AL0S8pq7zDkYOQw8GqfX8b8VoCKYUoHbhiX5j+7hr8XsuHDVU6+gkQJQKg9w==`
- three.core.min.js 的 SHA-256 为 `61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de`
- three.module.min.js 的 SHA-256 为 `e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6`
- MIT.txt 的 SHA-256 为 `bfe119ea4fd413f5f7ca3fcd63adb0c4a073ed39daa2fe7d3e6b769e21272601`
