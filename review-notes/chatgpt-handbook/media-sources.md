# ChatGPT 手册配图记录

日期：2026-12-05。正文：`blog/2026-12-05-chatgpt-handbook/index.md`。

| 文件 | 来源与用途 |
| --- | --- |
| `mode-selector.png` | 用户提供的 `/Users/pe7er/Desktop/截屏2026-12-05 13.22.39.png`，原图复制，展示 ChatGPT / Codex 一级菜单。 |
| `mode-switch-official.gif` | 录制 https://learn.chatgpt.com/docs/quickstart#setup-app-start-task 的官方交互示例，录制画面合并为循环 GIF（当前文件为 48 帧），正文标明为官方演示。 |
| `permissions-official.jpg` | 裁切 https://learn.chatgpt.com/docs/permission-modes 的权限菜单交互示例，没有修改用户权限。 |
| `usage-official.jpg` | 取自官方帮助中心文章 https://help.openai.com/en/articles/20001478-reviewing-work-and-codex-usage-and-using-personal-analytics-in-chatgpt-desktop 中的 Monthly limit 原图；这是 Enterprise / Edu 示例，正文已注明。2026-12-06 复查时发现旧图误截了帮助页页头，已替换。 |
| `api-key-create.jpg` | 实拍 API Platform 创建 Key 表单；未填写凭证、未提交创建。 |
| `api-benefit-linked.jpg` | 实拍 API Platform Billing 中已关联订阅的卡片，只裁切该卡片，没有余额、邮箱或支付信息。 |
| `next-ai-draw-openai.jpg` | 实拍本机 Next AI Draw 模型设置，Key 为空，显示 Base URL、模型及测试入口。 |

## 尚未补拍的客户端画面

电脑工具明确禁止控制 `com.openai.codex`。未绕过该限制，因此没有任务队列、Agent 活动、更新菜单的本机截图；正文不使用伪造界面，也不再展示“待截图”占位。

## 内容修正

- ChatGPT / Codex 为一级模式，Chat / Work 属于 ChatGPT。
- 用户指出模式切换快捷键不正确，删除 Control + 1 / 2 / 3，使用菜单截图说明。
- 按用户要求删除“升级客户端不保证重置额度”，没有加入相反推断。
- 删除缺少可靠出处的“实体按钮”段落，以及“本次核对”“不承诺无限”等编辑口吻。

## Anatomy 配图

`anatomy-dial-indicator.webp`：复制已安装的 Anatomy 仓库 `.github/assets/dial-indicator.webp`，原样使用，来源 https://github.com/wheresryan22/anatomy#gallery 。按仓库 MIT 许可在正文保留作者 Ryan、年份与许可信息。此图为作者示例，并非本次新生成的限流演示。

## 2026-12-05：Figma MCP

`figma-plugin-official.jpg` 截自 Figma 官方安装文档内的 `codex-plugin.png`，原图网址 https://help.figma.com/hc/article_attachments/39889902107415 ，来源页 https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/ 。正文已标明为官方示例；未实际安装插件或授权访问用户文件。


## 2026-12-06：Computer use 配图

- `computer-use-settings-official.webp`、`computer-use-approval-official.webp`：通过浏览器截取 https://learn.chatgpt.com/docs/computer-use?site_locale=en 页面中的设置与应用授权示意，只裁切内容区。正文已注明为官方示意；并非当前用户的客户端设置。
- `computer-use-recording-macos.webp`、`computer-use-accessibility-macos.webp`：通过电脑工具实拍本机系统设置的「隐私与安全性」下「录屏与系统录音」「辅助功能」页面，裁掉侧栏，只保留标题与包含 Codex Computer Use 的列表。没有改动任何权限开关。
- 复用 `blog/assets/mac-common-operations/hidden-files.gif`：电脑工具操作 Finder 的真实关键帧，隐藏 → 显示 → 恢复隐藏；正文注明并非连续录屏。未重复存储图片。
- 英文菜单与选项在正文逐项配中文说明；系统设置实拍保留本机中文界面。


## 2026-12-06：两篇手册复查

### ChatGPT 手册

- 通读 22 节，统一为结论在前、步骤表格与配图折叠；保留 24 个折叠区。
- 按当前官方文档核对全部 28 条桌面斜杠命令、发送设置、输入框推荐、Computer use、技能和 Figma 安装说明、重置规则及 API 福利。
- 补充输入框推荐的年龄与地区条件、可留存重置的 80% 使用门槛和助手重置的 10% 条件。
- 暂停提示明确用 Steer 发送，避免暂停要求排进任务队列。
- 修正用量配图为真正的官方 Monthly limit 示例，补齐菜单中文说明。

### Mac 常用操作

- 核对 21 节操作与快捷键，修正平铺配图为四个窗口、快速查看图为文本文件。
- GIF 图注明确关键帧与循环含义，补齐快捷键图标。

### 页面和媒体

- `pnpm run build:pages` 通过，56 篇公开文章及索引链接验证通过；`git diff --check` 通过。
- 两篇共 29 处媒体引用、28 个独立资源：本地文件可解码，生产页面 src（含内联 data URL）与源文件 SHA-256 一致，HTTP 图片返回 200 和 image MIME。
- 三个独立 GIF 均为循环多帧文件，帧数分别为 48、3、2，每帧时长有效。
- 通过 CUA 在 Edge 打开带 `/docs-use-docusaurus/` 前缀的生产预览，实际展开全部 45 个折叠区，所有 29 处配图加载成功（complete 且 naturalWidth 大于 0），页面无横向溢出。
- 实际打开模式切换、访达隐藏文件、文件移动三个 GIF 的大图预览，均正常显示；替换后的用量图已在预览器复查。
- 未修改系统权限、未提交或推送。预览服务使用与构建相同的 BASE_URL，避免预览路由前缀不一致。
