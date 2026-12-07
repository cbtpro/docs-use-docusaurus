# Anatomy 拉链文章取材记录

基线：docs-use-docusaurus main，8cb15c0。迁移日期：2026-12-07。

## 原始文件

- WorkBuddy：`/Users/pe7er/WorkBuddy/2026-11-30-17-28-48/zipper/zipper.html`；同目录 `build.mjs` 用于核对状态、运动和计数逻辑。
- Trae：`/Users/pe7er/Developer/github/temp_20261130_01/zipper-demo.html`；与子目录 `zipper/zipper.html` 的 SHA-256 一致，核对了 `zipper/build.mjs`。
- ChatGPT：`/Users/pe7er/Downloads/zipper-anatomy.html`，核对 `render`、`gap`、`setPlaying` 和指针/滑杆事件。
- DeepSeek：`/Users/pe7er/Documents/deepseek-harness/default-workspace/拉链-解剖图.html`，核对 `toothPose`、`counts`、`draw` 和键盘事件。

发布副本位于 `static/demos/anatomy-zipper/`，四份 HTML 逐字节复制。对应原文件 SHA-256 和快照记录时间记在 `sources.json`。WorkBuddy 原目录在迁移期间由外部持续修改，本次重新读取并冻结最后一次复制的内容；后续原目录变化不自动同步。截图是操作验证期间的原版画面，未人为统一姿态，WorkBuddy 截图早于最后一次快照更新。

## 实现边界

用户明确要求保持原实现以便对比：未修改原 HTML 的字节、几何、CSS、脚本、说明及播放行为。先前试做的嵌入适配已经全部撤销；不发布修改版。

`src/components/AnatomyZipper/` 只提供外部版本按钮、独立页面链接及 iframe 容器。父页面读取子页面布局调整 iframe 高度，不改动子页面 DOM 或脚本。切换版本卸载旧 iframe，原作在下次切换回来时重新加载。

| 文章结论 | 源码依据 | 限制 |
| --- | --- | --- |
| WorkBuddy 展示位置和对数 | `engageOf`、`draw` 中 `Math.floor(engaged / 2)` | 几何演示，不是实际尺寸 |
| Trae 百分比来自行程 | `draw` 中 `(x - MIN_X) / (MAX_X - MIN_X)` | 非实测啮合比例 |
| ChatGPT 有剖面、播放和滑杆 | `viewButton`、`playButton`、`range` 监听及 `render` | 46 颗链牙的简化模型 |
| DeepSeek 显示毫米与齿数 | `counts`、`TEETH`、`S_MIN`/`S_MAX` | 30 mm、14 枚为演示参数 |

## 外部资料

- https://github.com/wheresryan22/anatomy ：核对官方安装命令与 Codex 调用方式；Anatomy MIT 许可证保留在静态资源目录。
- https://www.ykk.com/english/ykk/tech/01.html ：核对三大组成、Y 形通道及链牙配合；未复制原站图片。

文章中的拉链演示提示词由用户直接提供，已逐字保留；技能页面为 https://skills.wheresryan.sh/anatomy 。删除了此前自行编写的扩展示例，避免与用户提供的提示词混淆。不进行工具排名，不据此推定四份作品的模型版本或修改轮次相同。

## 验证

- 四份发布副本与给定原文件逐字节一致；完整性测试使用 SHA-256 固定该次迁移的原始快照。
- 15 项 reading 测试通过，TypeScript 检查通过。
- 浏览器验证四份独立页面和文章内四版本切换；Trae 的 Home 键可将读数移至 0，WorkBuddy 和 DeepSeek 的键盘输入可改变位置；ChatGPT 剖面开关和播放/暂停状态正常切换。
- 在 390px 手机视口检查文章及四份 iframe，文章宽度 390px，iframe 内容宽度 356px，未出现水平溢出；未修改原页面适配。
- 保存并检查了四份原版截图，嵌入各自折叠说明。截图不是统一位置或统一物理尺度下的评测对照。
- 未使用原技能的浏览器捕获脚本，而是按当前环境要求使用 CUA 验证。
- 未执行物理精度验证、手机真机触摸拖动或统一几何审计。

- 最终生产构建通过，57 篇文章的 HTML 与索引检查通过，四张截图均输出到新文章。构建期间再次冻结了 WorkBuddy 快照；其独立静态副本已原样刷新到输出目录并校验 SHA-256，下次构建从已固定的 static 源文件复制。

## 纵向展示调整

按用户要求，文章精简为技能、提示词和四份模型的操作说明、截图；删除原理、实现解析和验收清单。四个版本分别嵌入，按 WorkBuddy、Trae、ChatGPT、DeepSeek 纵向排列，不再切换或卸载其他版本。组件只读取原版页面尺寸并调整外层 iframe，原版 HTML 与快照保持不变。前述版本切换的浏览器记录对应初版布局。

截图按用户要求集中到文章前部，以 WorkBuddy、Trae、ChatGPT、DeepSeek 的 2×2 宫格排列，不再散落于各模型章节。

安装命令、用户提供的制作提示词改为直接展示，并补充让 AI 读取官方说明、确认客户端目录后安装和验证技能的提示词。

纵向版最终验证：TypeScript 检查通过，生产构建通过，57 篇文章路径检查通过。浏览器确认四份 iframe 按 WorkBuddy、Trae、ChatGPT、DeepSeek 排列；截图在文章前部为 2×2 宫格，点击可打开 1/4 大图查看器。390px 视口中宫格保持两列，页面无横向溢出。安装命令、AI 安装提示词和用户提供的完整制作提示词均直接展示。

## 页面性能优化

仅优化外层容器，四份 HTML 保持快照原样。IntersectionObserver 在视口上下 240px 内挂载 iframe，离开或页面转入后台持续 1200ms 后卸载，回到附近时重新创建。短时间往返取消释放，保留已测量高度减少布局跳动。卸载时断开对子页面的 ResizeObserver，清理定时器和页面可见性监听；组件销毁后不再更新状态。父容器使用 content-visibility:auto 和布局、绘制隔离，减少离屏绘制。不是把 SVG 改造成 OffscreenCanvas，也不声称帧率提升的具体数值。

离屏释放会丢失原版内部操作状态，文章已用一句话说明返回时重新开始。旧记录中的“同时存在四个 iframe”仅适用于此前布局，现在仍保留四个纵向容器，但仅附近的模型有活跃 iframe。

性能优化验证：18 项 reading 测试和 TypeScript 检查通过，生产构建与 57 篇文章路由检查通过。浏览器实测文章首屏四份模型均未创建 iframe；到 WorkBuddy 附近只加载附近模型，跳到 DeepSeek 后 WorkBuddy、Trae 的 iframe 被释放，占位高度保留，返回后 WorkBuddy 重新加载成功。390px 视口下无水平溢出，离屏释放同样生效。未采集帧率或 CPU 百分比，不给出未测量的提升比例。
