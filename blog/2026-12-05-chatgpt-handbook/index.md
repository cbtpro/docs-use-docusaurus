---
title: ChatGPT 手册
authors: [cbtpro]
slug: chatgpt-handbook
description: ChatGPT 和 Codex 怎么选，任务怎么排队，多 Agent 怎么协作，技能和 Figma MCP 怎么安装使用，以及客户端更新、订阅额度和 API Key 的常用操作。
tags:
  - ChatGPT
  - Codex
  - AI
---

日常聊天、处理文件、写代码，先选好工作模式。下面按使用顺序整理 macOS 桌面端的常用操作。

<small>更新于 2026-12-05，以 macOS 桌面端为例。</small>

{/* truncate */}

## ChatGPT 和 Codex 怎么选

**先选 ChatGPT 或 Codex。ChatGPT 里面再分 Chat（聊天）和 Work（工作）：问问题用 Chat，做报告和文件用 Work；开发、测试用 Codex。**

| 模式 | 内部选项 | 常用场景 |
| --- | --- | --- |
| ChatGPT | Chat（聊天） | 问答、翻译、讨论、改写、查资料 |
| ChatGPT | Work（工作） | 分析数据、整理文件、制作报告、表格和演示文稿 |
| Codex | — | 阅读代码、开发功能、修复 bug、运行测试、代码审查、Git 操作 |

<details>
<summary>模式特点与权限说明</summary>

ChatGPT 内有 Chat 和 Work；Codex 提供文件、终端、Git 和差异审查等开发视图。

Work 和 Codex 都能调用工具。实际权限由当前会话的沙箱、审批设置和组织策略决定，切换到 Codex 不会自动获得整台电脑的权限。

参考：[模式选择](https://learn.chatgpt.com/docs/use-chatgpt)、[权限设置](https://learn.chatgpt.com/docs/permission-modes)。

</details>

## Codex 怎么无人值守、自动审核和提交

**写清目标、验收标准和提交要求，配置好权限后，Codex 可以连续开发、测试、审查、修复并创建提交。**

在输入框下方的权限菜单选择 **Approve for me**，把动作审批交给审核 Agent。需要自动提交，再加上“检查通过后创建 Git 提交”。

![权限菜单中的 Approve for me 选项](./images/permissions-official.jpg)

<small>图：OpenAI 官方文档中的权限菜单示例。</small>

<details>
<summary>可复制的任务示例与执行条件</summary>

```text
完成登录表单校验功能，运行相关测试，并审查本次差异。
发现问题直接修复，直到相关检查通过。
完成后在当前功能分支创建 Git 提交，只包含本次任务的改动。
提交信息使用中文，最后汇报提交哈希和验证结果。
```

- **自动审批**：审核 Agent 判断某次命令或操作能否执行，仍可能拒绝。
- **代码审查**：检查实现中的逻辑错误、遗漏和回归，可以交给另一个 Agent。
- **持续执行条件**：目标明确、权限满足、环境在线、额度充足；登录或验证码仍可能需要人工处理。
- **提交范围**：本地提交、推送、合并 PR、部署应分别说明。

参考：[Auto-review](https://learn.chatgpt.com/docs/sandboxing/auto-review)。

</details>

## 怎么切换模式

**点击左上角的模式名称，在下拉菜单中选择 ChatGPT 或 Codex；进入 ChatGPT 后再选择 Chat 或 Work。**

![点击左上角 Codex，在下拉菜单中选择 ChatGPT 或 Codex](./images/mode-selector.png)

<details>
<summary>切换演示与快捷键设置</summary>

截图中右侧的勾表示当前模式。

![ChatGPT 与 Codex 菜单切换演示](./images/mode-switch-official.gif)

<small>动图录自 <a href="https://learn.chatgpt.com/docs/quickstart#setup-app-start-task">OpenAI 入门文档</a>的交互示例，展示菜单切换过程。</small>

快捷键可在 **Settings → Keyboard Shortcuts** 查看或修改。打开设置用 <kbd>⌘ Command</kbd> + <kbd>,</kbd>，查看快捷键用 <kbd>⌘ Command</kbd> + <kbd>/</kbd>。

切换后确认项目、执行位置和权限；Work 与 Codex 的历史记录有区别，重要任务需补充目标和文件。

参考：[桌面端入门](https://learn.chatgpt.com/docs/app)、[快捷键](https://learn.chatgpt.com/docs/reference/commands)、[项目与聊天](https://learn.chatgpt.com/docs/projects)。

</details>

## ⌘ Command + ⏎ Enter：把任务加入待办

**先把 Follow-up behavior 设为排队，再用 <kbd>⌘ Command</kbd> + <kbd>⏎ Enter</kbd> 发送后续任务。上一轮结束后，队列自动执行下一条。**

1. **启用队列模式**：在 **Settings → General → Follow-up behavior** 选择“等待下一轮 / 排队（Queue）”。
2. 当前任务运行时，输入下一项任务，按 <kbd>⌘ Command</kbd> + <kbd>⏎ Enter</kbd>，确认已进入队列。
3. 连续添加后续任务，检查顺序后即可离开。

排队消息显示在输入框上方。消息可编辑、删除或改为引导；后续消息的默认行为在发送设置中调整：

| 操作 | 什么时候用 |
| --- | --- |
| **引导（Steer）** | 这条要求要立即影响当前任务，例如纠正方向、补充限制 |
| **删除** | 取消尚未执行的排队消息 |
| **编辑消息** | 修改任务内容，确认后按修改后的内容执行 |
| **在侧边聊天中打开** | 围绕这条消息另开侧边聊天，追问或讨论细节 |
| **启用队列模式** | 让后续发送的消息排队，等当前一轮结束后执行 |

<details>
<summary>引导与排队的区别、编辑删除及使用例子</summary>

**引导是调整当前任务，排队是安排下一项任务。** 例如，AI 正在开发登录功能：

- 发现方向不对，选择 **引导**，告诉它“保留现有认证方式，只修改表单校验”。
- 接下来还要补测试，保持 **队列模式**，发送“完成校验后补充相关测试”。
- 排队任务漏写条件，选择 **编辑消息**，补上“同时覆盖空值和超长输入”。
- 某项任务不需要了，在它开始执行前选择 **删除**。
- 只是想了解某条要求的含义，选择 **在侧边聊天中打开**，单独讨论。

删除排队消息会取消这条待办；已经执行过的文件修改需要另行处理。侧边聊天适合解释和讨论，需要改变主任务方向时，仍在主聊天中发送引导消息。

队列模式决定后续消息的默认处理方式。改回 **Steer / 引导当前运行** 后，新消息会用于调整当前任务。不同版本的菜单名称和入口可能不同，设置页也会显示临时切换发送行为的快捷键。

下面三条分别发送：

```text
任务一：阅读登录模块，列出已确认的问题和对应文件。
任务二：修复上一项确认的表单校验问题，运行相关测试。
任务三：审查本次改动，修复回归问题，重新验证并汇总结果。
```

<kbd>⌘ Command</kbd> + <kbd>⏎ Enter</kbd> **是发送操作**，是否排队取决于 Follow-up behavior 和客户端的发送设置；选择“引导当前运行”时，消息会影响当前任务。

后一项依赖前一项的结果时，写明执行条件，例如：“测试通过后再创建提交；测试失败就先修复。”

本地任务需保持电脑、应用和网络运行。macOS 可在 General 开启 **Prevent sleep while running**。一项需要自行拆步骤的长期工作，也可用 `/goal` 写明目标和验收条件。

参考：[引导与排队](https://learn.chatgpt.com/docs/prompting#steering-and-queuing)、[设置](https://learn.chatgpt.com/docs/reference/settings)、[长期任务](https://learn.chatgpt.com/docs/long-running-work)。

</details>

## 怎么询问进度和剩余时间

**直接问：“现在做到哪一步了？这一轮还剩哪些工作，预计多久结束？”可以先了解进度，再决定继续等待还是暂停任务。**

<details>
<summary>可复制的进度询问提示词</summary>

```text
汇报一下当前进度：已经完成什么、正在做什么、还有哪些步骤？
预计多久能结束这一轮？如果暂时无法估计，请说明卡在哪里。
简短回答后继续当前任务。
```

任务运行时，把这条消息作为 **引导（Steer）** 发送，避免排到待办末尾。

剩余时间只是估计；测试、构建或外部服务的等待时间有变化时，让 AI 更新预计时间。

</details>

## 关机换地方，怎么接着做

**无需点击中断按钮，直接在对话中告诉 AI：“暂停当前任务，记录进度，下次继续。”等它保存好进度并确认暂停，再关闭电脑；下次打开原聊天，让它按记录继续。**

<details>
<summary>可复制的暂停、记录与继续提示词</summary>

离开前发送：

```text
我要关闭电脑，到另一个地方再继续。请先妥善收尾当前操作，暂停后续工作，
把任务目标、已完成内容、修改的文件、验证结果、未解决的问题，
以及下一步操作写入项目的 PROGRESS.md。
记录当前分支和提交状态，保留尚未提交的改动。
确认进度已保存、当前操作已停止后，告诉我可以关闭电脑。
```

回来后，在原聊天中发送：

```text
继续上次暂停的任务。先读取 PROGRESS.md，检查当前文件、分支
和运行环境是否与记录一致，再从未完成的步骤继续。
```

关机会中断本地运行中的命令和服务。进度记录用于交接目标和下一步，重新开始时仍需检查环境，必要时重启服务或重跑未完成的检查。

如果换另一台电脑，先同步项目文件和进度记录；尚未提交的文件也要带过去。

</details>

## 怎么添加多个 Agent

**直接说：“使用多个 Agent 并行处理独立工作，最后由主 Agent 汇总。”数据处理和开发流程都可以这样分工。**

| 工作流 | 分工示例 |
| --- | --- |
| 数据处理 | 生成数据 → 清洗 → 校验测试 → 汇总报告 |
| 软件开发 | 设计 → 方案审核 → 开发 → 代码审核 → 修复 bug → 回归测试 |

<details>
<summary>可复制的多 Agent 提示词与协作规则</summary>

**数据工作流：**

```text
请使用多个 Agent 完成数据工作流，由主 Agent 协调：
A 生成模拟订单，B 设计并执行清洗，C 独立设计并执行校验。
规则设计并行，数据处理按生成、清洗、校验的依赖顺序执行。
各自使用独立输出文件，保留原始数据。
主 Agent 汇总数量变化、异常记录和测试结果，生成报告。
```

**开发工作流：**

```text
请使用多个 Agent 实现订单导出功能：
设计 Agent 提出方案，方案审核 Agent 审核后，再由开发 Agent 实现。
代码审核 Agent 独立检查，修复 Agent 处理已确认的 bug，
测试 Agent 执行测试和回归验证，由主 Agent 协调修复并汇总结果。
独立模块并行开发，同一文件的修改按顺序进行。
```

Work 和 Codex 都支持子 Agent 工作流，具体可用性取决于账号和环境。独立工作适合并行，有前后依赖的步骤仍需等待；多个 Agent 通常消耗更多额度，简单任务无需拆成完整流水线。

参考：[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)。

</details>

## `/` 命令怎么用

**在聊天输入框输入 `/`，从弹出的列表选择命令，按提示执行。继续输入命令名称可以筛选，例如 `/review`。**

| 常用命令 | 用途 |
| --- | --- |
| `/plan` | 先讨论方案、拆解步骤 |
| `/goal` | 设定一个持续推进的目标 |
| `/review` | 审查未提交的代码，或与基准分支比较 |
| `/status` | 查看当前聊天、上下文用量和限额 |
| `/usage` | 打开用量与账单设置 |
| `/model` | 选择当前聊天使用的模型 |
| `/init` | 为项目生成 `AGENTS.md` 指令文件的初稿 |

<details>
<summary>其余 21 条命令、使用例子与技能入口</summary>

开发一个功能时，可以先选 `/plan`，把需求和约束说清楚：

```text
我要给订单列表增加导出功能，请先阅读项目并制定实现方案。
说明涉及哪些文件、导出字段和测试方法，暂时不改代码。
```

方案确定后，选择 `/goal`，写下完成条件：

```text
按刚才的方案完成订单导出，运行相关测试，修复发现的问题。
完成后汇总改动、测试结果和仍需处理的事项。
```

开发完成后，用 `/review` 检查代码；需要查看剩余额度时用 `/usage`。

| 其他命令 | 用途 |
| --- | --- |
| `/approve` | 自动审核拒绝操作后，批准重试一次 |
| `/archive` | 归档当前聊天 |
| `/chat` | 新建聊天前，选择不关联项目的聊天入口 |
| `/cloud` | 在云端运行聊天任务，需支持云端执行 |
| `/cloud-environment` | 选择云端执行环境 |
| `/compact` | 压缩当前聊天的上下文 |
| `/fast` | 开启或关闭可用模型的 Fast 速度档位 |
| `/feedback` | 提交反馈，可选择附带日志 |
| `/fork` | 将本地聊天复制到新的本地聊天或工作树 |
| `/ide-context` | 开启或关闭共享 IDE 上下文 |
| `/local` | 在选定的本地项目中运行聊天任务 |
| `/mcp` | 查看已连接的 MCP 服务器状态 |
| `/memories` | 设置聊天能否使用或生成记忆，需支持记忆功能 |
| `/new` | 在同一本地工作区中新建空白聊天 |
| `/pet` | 唤醒或收起桌面宠物 |
| `/pin` | 置顶或取消置顶当前聊天 |
| `/project` | 为新聊天选择项目 |
| `/reasoning` | 选择当前聊天的推理强度 |
| `/rename` | 重命名当前聊天 |
| `/side` | 开一个临时侧边聊天，讨论细节 |
| `/worktree` | 在新的 Git 工作树中运行聊天任务 |

以上收录 **2026-12-05 官方桌面端文档列出的全部 28 条内置命令**。实际列表随模式、执行环境和账号权限变化；选中后，有的直接打开面板，有的需要填写任务内容。

**`/` 用来选择命令，`$技能名` 用来指定技能。** 已启用的技能也会出现在 `/` 列表中，自定义提示词以 `/prompts:名称` 出现；这些条目随安装内容变化，不计入上面的 28 条。调用 Anatomy 时，可以直接输入 `$anatomy` 再描述任务。

参考：[桌面端完整列表](https://learn.chatgpt.com/docs/reference/slash-commands)。终端中的 Codex CLI 使用另一套列表，见 [CLI 斜杠命令](https://learn.chatgpt.com/docs/developer-commands?surface=cli#built-in-slash-commands)。

</details>

## 怎么安装技能：以 Anatomy 为例

**把技能仓库链接发给 Codex，让它安装即可。Anatomy 用来制作有立体感的交互式 SVG 插图，适合讲解技术原理。**

直接发送：

```text
请安装 Anatomy 技能：https://github.com/wheresryan22/anatomy
安装到当前用户的技能目录，供本机 Codex 项目使用；已安装则检查是否可用。
```

<details>
<summary>命令安装、手动安装与安装位置</summary>

也可以在终端执行：

```bash
npx skills add wheresryan22/anatomy -g -a codex
```

`-g` 表示当前用户可用，`-a codex` 指定安装给 Codex。去掉 `-g`，则安装到当前项目。

| 范围 | 目录 |
| --- | --- |
| 当前用户 | `~/.agents/skills/anatomy/` |
| 当前项目 | `项目目录/.agents/skills/anatomy/` |

不用命令也可以：从 [Anatomy 仓库](https://github.com/wheresryan22/anatomy)下载 ZIP，解压后把目录改名为 `anatomy`，放入上表对应位置。目录内应直接包含 `SKILL.md`、`kit/`、`examples/` 等文件，保留完整内容。

安装后，在 Codex 输入框输入 `$`，查找 `anatomy`。没有出现时重新打开客户端，再检查安装位置。

Anatomy 构建需要 Node.js 20.10 或以上版本，浏览器检查需要 Chrome 或 Chromium；`skills` 安装工具另有 Node.js 版本要求，按命令提示处理。技能本身无需单独配置 API Key。

这里介绍的是本机 Codex 的安装方式。ChatGPT 中通过插件提供的技能，可在插件目录安装后使用，入口见 [技能与插件](https://learn.chatgpt.com/docs/skills-and-plugins)。

安装说明：[Anatomy README](https://github.com/wheresryan22/anatomy#install)。

</details>

## 怎么使用技能：以 Anatomy 为例

**在 Codex 输入 `$anatomy`，接着说明要讲解什么、怎样交互，以及最后要什么文件。**

例如：

```text
$anatomy 做一个讲解令牌桶限流的交互演示。
桶容量为 10，每秒补充 2 个令牌，每次请求消耗 1 个，令牌不足时拒绝请求。
可以手动发送请求，画面显示剩余令牌、通过次数和拒绝次数。
界面用中文，浅色主题，输出可独立打开的 HTML，并检查交互是否正确。
```

<details>
<summary>Anatomy 效果图、输出格式与继续修改</summary>

Anatomy 会把原理转成一件能运转的物体，用零件、运动和读数解释过程。下面是作者提供的百分表示例：

![Anatomy 作者示例：百分表、滑台和量块组成的等距立体插图](./images/anatomy-dial-indicator.webp)

<small>图源：<a href="https://github.com/wheresryan22/anatomy#gallery">Anatomy 示例库</a>，MIT 许可，© 2026 Ryan。图片为静态预览，原示例可交互。</small>

描述需求时，把这三项说清楚：

| 内容 | 示例 |
| --- | --- |
| 原理和参数 | 令牌桶容量 10、每秒补充 2 个；或连接池有 10 个连接 |
| 交互 | 点击发请求、调整速率、显示实时读数 |
| 交付格式 | 独立 HTML、SVG，或接入项目的 React 组件 |

生成后可以继续说：“把补充速率做成滑块”“同时显示成功和失败的请求”“改成深色主题”。需要放进现有项目时，给出目录和页面位置，让 AI 完成接入并验证。

也可以直接说“使用 anatomy 技能制作……”。显式指定技能，方便确认这次按哪套流程执行。ChatGPT 中选择可用技能用 `@`，Codex 用 `$`；本机安装的 Anatomy 以 `$anatomy` 为例。

使用说明：[Anatomy Usage](https://github.com/wheresryan22/anatomy#usage)。

</details>

## MCP 是什么，和技能有什么区别

**MCP 让 AI 连接外部工具和数据。比如接入 Figma 后，Codex 能读取设计稿的组件、变量和布局；支持写入的工具还能在授权范围内修改设计。**

| 名称 | 作用 | 例子 |
| --- | --- | --- |
| 技能（Skill） | 告诉 AI 按什么方法完成工作 | Anatomy 规定交互插图的制作流程 |
| MCP 服务 | 提供可调用的外部工具与数据 | Figma 提供设计上下文、截图和画布操作 |
| 插件（Plugin） | 打包安装相关能力 | Figma 插件同时提供 MCP 配置和配套技能 |

<details>
<summary>连接方式、权限与故障检查</summary>

远程 MCP 连接服务网址，通常用浏览器登录授权；本地 MCP 则在电脑上运行程序，通过标准输入输出或本地 HTTP 通信。按服务提供方的安装说明选用，不能把不同客户端的配置格式直接混用。

在 Codex 的 **Settings → MCP servers** 查看连接；聊天里输入 `/mcp` 检查服务和工具状态。无法调用时，依次检查服务是否启用、登录是否有效、当前账号是否能访问目标文件。

MCP 的权限来自所连接的服务和账号。接入 Figma 不会让 Codex 自动获得所有团队文件的访问权，也不需要填 OpenAI API Key 来替代 Figma 登录。

参考：[OpenAI MCP 配置](https://learn.chatgpt.com/docs/extend/mcp)、[开发者设置](https://learn.chatgpt.com/docs/developer-settings)。

</details>

## 怎么安装 Figma MCP

**桌面端优先安装官方 Figma 插件：打开 Plugins，找到 Figma，点击添加并完成 Figma 登录授权。插件会一起配置 MCP 和配套技能。**

1. 在 Codex 左侧打开 **Plugins**，找到 **Figma**，点击 **＋**，再选 **Install Figma**。
2. 浏览器打开 Figma 授权页后，核对账号和权限，点击 **Allow access**。
3. 返回 Codex，确认插件已连接，再用 `/mcp` 查看可用工具。

![Figma 官方文档中的 Codex 插件安装入口](./images/figma-plugin-official.jpg)

<small>图源：<a href="https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/">Figma 官方安装文档</a>，为官方界面示例。</small>

<details>
<summary>命令安装、手动配置与本地服务</summary>

如果使用 Codex CLI，也可以在终端添加官方远程服务：

```bash
codex mcp add figma --url https://mcp.figma.com/mcp
```

按提示登录 Figma。需要重新发起登录时，运行 `codex mcp login figma`。命令只添加服务，配套技能需另外安装；桌面端直接安装插件更省步骤。已经通过插件连接时，无需再加一份相同服务。

手动配置时，在 Codex 的 **Settings → MCP servers → Add server** 选择 **Streamable HTTP**，填写名称 `figma` 和网址 `https://mcp.figma.com/mcp`。高级配置对应 `~/.codex/config.toml`：

```toml
[mcp_servers.figma]
url = "https://mcp.figma.com/mcp"
```

另一种方式是 Figma 桌面端的本地服务。在 Figma Design 文件中进入 Dev Mode（<kbd>⇧ Shift</kbd> + <kbd>D</kbd>），开启 **Enable desktop MCP server**，再把 Codex 的服务地址设为 `http://127.0.0.1:3845/mcp`。使用期间保持 Figma 桌面端和服务开启；它需要符合条件的计划及 Dev / Full 席位，且不支持写入画布和把网页 UI 发送到 Figma。

本节以官方远程服务为主。安装步骤见 [Figma 远程服务](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/)，本地方式见 [Figma 桌面服务](https://developers.figma.com/docs/figma-mcp-server/local-server-installation/)。

</details>

## 怎么用 Figma MCP 设计和实现 UI

**给出 Figma 文件或具体 Frame 的链接，再说明要设计什么、复用哪些组件，以及交付到 Figma 还是代码项目。账号权限满足时，官方远程 MCP 支持读取设计和写入可编辑画布。**

在 Figma 中右键目标 Frame，选择 **Copy link to selection**，把链接贴进聊天。指定具体页面或组件，比一次处理整份大文件更容易核对。

<details>
<summary>可复制的设计、开发和审核提示词</summary>

**设计新页面：**

```text
使用 Figma MCP，在这份文件中新建“订单管理”页面：[粘贴 Figma 文件链接]。
先读取现有组件库、颜色变量和排版规则，再设计桌面端订单列表。
需要筛选区、批量操作、订单表格、分页，以及加载、空数据和错误状态。
使用已有组件和 Auto Layout，完成后给出可编辑 Frame 链接，检查间距和文字溢出。
```

**把设计稿做成代码：**

```text
使用 Figma MCP 读取这个 Frame：[粘贴选区链接]。
在当前 React 项目实现该页面，优先复用项目已有组件和设计变量。
先核对布局与素材，再开发；运行页面，对照设计截图检查字体、间距和交互状态。
```

**审核现有界面：**

```text
对照这个 Figma Frame：[粘贴选区链接]，检查当前页面。
列出布局、组件状态、字体、颜色和响应式布局的差异，再修复代码并复查截图。
```

读取设计常用 `get_design_context`，对照外观用 `get_screenshot`，读取变量用 `get_variable_defs`。远程服务中的 `use_figma` 可创建或修改原生设计内容；`generate_figma_design` 用于把运行中的网页 UI 转成设计图层。日常描述需求即可，让 AI 选择对应工具。

写入需要文件编辑权限和支持该能力的 Figma 计划；团队文件还受席位与组织策略限制。先在草稿或副本中制作和审核，确认后再用于正式设计。安装 MCP 不会自动开通付费席位。

参考：[Figma 工具与提示词](https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/)、[写入画布的条件和操作](https://developers.figma.com/docs/figma-mcp-server/write-to-canvas/)。

</details>

## 怎么升级客户端

**可以自动更新、手动检查更新，也可以重新下载官方安装包覆盖安装。**

| 方式 | 操作 |
| --- | --- |
| 自动更新 | 等待客户端更新提示，按提示重启 |
| 手动更新 | 应用菜单 → **Check for Updates / 检查更新** |
| 安装包更新 | [官方下载](https://chatgpt.com/download/) → 退出应用 → 安装并重新打开 |

<details>
<summary>覆盖安装与组织管理</summary>

打开 DMG，把应用拖入 Applications，遇到同名提示时选择替换，再打开确认版本。普通更新无需先删除个人配置。

组织管理的设备可能由管理员统一更新。这里更新的是软件版本，订阅升级在 Billing 中办理。

参考：[客户端更新](https://learn.chatgpt.com/docs/enterprise/manage-app-updates)。

</details>

## 在哪里查看订阅和额度

**订阅看 Settings → Billing；Work / Codex 额度看 Usage 或 Usage & billing；API 余额去 API Platform 查看。**

| 要查看的内容 | 入口 |
| --- | --- |
| 当前订阅、账单 | 账号菜单 → Settings → Billing |
| Work / Codex 剩余额度与重置时间 | Settings → Usage / Usage & billing，或 [Usage 页面](https://chatgpt.com/codex/settings/usage) |
| API 消费与余额 | [API Platform](https://platform.openai.com/) → 对应组织和项目的 Usage / Billing |

<details>
<summary>查看剩余用量和重置时间</summary>

Work 和 Codex 共享用量机制；Chat 中的部分模型或功能另有限额，查看对话中的提示。API 余额也单独计算。Codex CLI 可用 `/status` 查看相关用量信息。

![用量面板展示剩余百分比和下次重置日期](./images/usage-official.jpg)

<small>图：OpenAI 帮助中心的 Enterprise / Edu 用量示例，个人订阅的面板布局不同。</small>

参考：[定价与用量](https://learn.chatgpt.com/docs/pricing)、[桌面端用量面板](https://help.openai.com/en/articles/20001478-reviewing-work-and-codex-usage-and-using-personal-analytics-in-chatgpt-desktop)。

</details>

## 怎么重置额度

**重置会把覆盖的额度恢复到 100%，让你继续使用；原有剩余额度不叠加，计划上限不变。赠送重置免费，购买即时重置则收费。**

| 问题 | 结论 |
| --- | --- |
| 重置有什么用？ | 不必等原定恢复时间，提前恢复所覆盖的用量 |
| 是免费的吗？ | 官方赠送的重置免费；账号若有 **Buy an instant reset**，这是付费购买入口 |
| 会增加使用额度吗？ | 重置后可用量恢复，但不会提高计划上限，也不会把剩余量累加到 100% 以上 |
| 没用完的额度会返还吗？ | 剩余的计划内用量不单独返还、结转或折现；重置后按恢复后的额度继续使用 |

例如，还剩 **30%** 时使用一次覆盖该额度的重置，结果是 **100%**，不是 **130%**。

<details>
<summary>重置类型、未用次数、恢复时间与退款</summary>

| 重置类型 | 怎么生效 |
| --- | --- |
| **Banked reset（赠送的可留存重置）** | 先存入账号，在有效期内自行使用 |
| **Automatic / global reset（赠送的自动重置）** | 直接作用于活动指定的账号和限额 |
| **Purchased / instant reset（付费即时重置）** | 购买后立即生效，不能存起来等以后再用；是否可买及价格看账号页面 |

使用赠送次数时，打开 **Settings → Usage & billing**，选择可用重置，查看覆盖范围和到期时间后确认。“全局”也有活动指定范围，不代表所有账号、所有功能限额都恢复。

**剩余用量和剩余重置次数是两回事：**

- 尚未使用的赠送重置次数，按原有效期保留。
- 已用掉一次赠送重置，随后又遇到覆盖同一额度的全局重置，前一次次数不会返还；用量仍恢复到 100%，不会变成 200%。
- 可留存重置只有实际恢复了至少一项覆盖额度，才算消耗一次；没有符合条件的额度时，次数保留。

重置可能改变下次恢复时间，但不改变订阅账单日。付费即时重置后，新的周周期从下一次 Work / Codex 请求开始计算，下次自动周重置在七天后；以 Usage 显示的日期为准。

重置不会增加 API 余额或另发一笔使用积分，也不会恢复未覆盖的功能限额。需要额外积分时，购买的是另一种产品，不能和重置混为一谈。

**付费重置通常不退款。** 购买成功但用量没有恢复时，先刷新面板、核对账号，再带收据联系支持，不要为了测试重复购买。免费赠送次数过期、误用或使用后又遇到全局重置，官方也不补发或折现。

参考：[重置规则](https://help.openai.com/en/articles/20001498-how-resets-work-in-codex)、[付费即时重置与退款](https://help.openai.com/en/articles/20001507-paid-weekly-work-and-codex-rate-limit-resets)。

</details>

## 哪些订阅赠送 API 额度

**符合条件的 Pro 100、200、500 美元档位可领取等额 API 额度，需在 Billing 中主动关联 API 组织。**

| 订阅 | 每月赠送 API 额度（美元） |
| --- | --- |
| Pro 100 / 200 / 500 美元档 | 分别为 100 / 200 / 500 |
| Business Standard | 每个付费 Standard 席位 20 |
| Business Premium | 每个付费 Premium 席位 100 |

<details>
<summary>订阅档位、领取条件与有效期</summary>

个人计划有 Free、Go、Plus、Pro；组织计划有 Business、Enterprise、Edu。价格和税费见 [官方定价页](https://chatgpt.com/pricing/)。

付费订阅通常需生效至少七天，订阅所有者还需拥有接收额度的 API 组织，并使用同一邮箱关联。在 ChatGPT 或 API Platform 的 Billing 中找到 API credits 福利入口激活。

![API Platform 的 Billing 页面显示 ChatGPT 订阅已关联](./images/api-benefit-linked.jpg)

关联成功后会显示 **ChatGPT subscription linked**，符合条件的赠送额度计入该组织。

首次额度按剩余周期折算，有到期日，不滚存。Business 有工作区上限，年付发放方式另有规定。各档位按上表领取。

这些额度不增加 ChatGPT 或登录态 Codex 的用量上限，也不支持通过 API Key 使用 Codex 的消费。

参考：[API 赠送额度规则](https://developers.openai.com/api/docs/guides/chatgpt-api-credits)。

</details>

## 怎么创建 API Key

**在 API Platform 选择组织和项目，创建 Key 并设置权限与有效期。不同工具可以分别创建 Key，便于管理。**

1. 打开 [API Keys](https://platform.openai.com/api-keys)，确认组织和项目。
2. 创建 Key，按用途命名，例如 `opencode-local`、`draw-server`。
3. 设置权限、有效期，保存到密码管理器或工具的凭证配置中。

<details>
<summary>数量、轮换与安全说明</summary>

不同工具可以各用一个 Key，单独设置有效期、查看用量和撤销。Key 的数量以平台及组织设置为准。

到期前先创建新 Key，更新工具并验证，再撤销旧 Key。不要把密钥放进文章截图、Git 仓库或网页前端；泄露后立即撤销并检查消费。

![创建 API Key：设置名称、项目、有效期和权限](./images/api-key-create.jpg)

创建表单中还可以设置每月支出限额。填好后点击 **Create secret key**，生成的密钥只显示一次，及时保存。

参考：[Key 安全说明](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety)、[Key 与服务账号](https://developers.openai.com/api/docs/guides/api-keys)。

</details>

## API Key 怎么用于第三方工具

**在 OpenCode、Next AI Draw、OpenClaw 等工具的模型设置里选择 OpenAI，填入 Key、API 地址和模型名称。**

| 配置项 | 填写内容 |
| --- | --- |
| Provider | OpenAI，或工具提供的相应兼容配置 |
| API Key | 为该工具创建的 Key |
| Base URL | 官方通常为 `https://api.openai.com/v1`，以工具要求为准 |
| Model | 当前项目有权限、工具支持的模型 |

<details>
<summary>Next AI Draw 配置截图与连接检查</summary>

以 Next AI Draw 为例，打开 **设置 → 模型 → OpenAI**，填写 API Key。展开“更多选项”可以修改 Base URL，再添加模型并测试。

![Next AI Draw 的 OpenAI 连接设置，包含 API Key、Base URL 和模型输入项](./images/next-ai-draw-openai.jpg)

各工具版本的字段和入口不同，需确认支持 Responses API、Chat Completions 或所需接口；部分工具会自动补 `/v1`。

支持环境变量时常用 `OPENAI_API_KEY`，以工具文档为准。自部署网页工具应在服务端保存凭证。

先运行一个小任务，再到 API Platform 的 Usage 确认消费项目。失败时检查 Key、有效期、模型权限、余额、限流和接口类型。工具中的 **Sign in with ChatGPT** 属于另一种授权方式，按其说明使用。

参考：[账号与 API 凭证安全](https://help.openai.com/en/articles/8304786-keeping-your-openai-account-secure)。

</details>

## 地区限制和封号

**从未支持地区访问可能导致账号暂停或封锁；使用美国节点不能保证账号安全。**

<details>
<summary>支持地区与账号通知</summary>

官方支持列表未列出中国大陆、香港和俄罗斯。最新范围见 [支持国家和地区](https://help.openai.com/en/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories)。

官方没有在该文档中公布“出现某地区 IP 就立即封号”的完整规则；代理出口也不能证明满足使用条件。遇到限制时核对实际所在地、支持范围及通知原因，通过官方支持渠道处理。

</details>
