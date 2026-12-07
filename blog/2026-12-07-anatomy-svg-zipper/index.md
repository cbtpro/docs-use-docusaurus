---
title: 使用 Anatomy 制作 SVG 交互模型：四份拉链演示对比
authors: [cbtpro]
description: 使用 Anatomy 制作拉链 SVG 交互模型，附技能链接、完整提示词，以及 WorkBuddy、Trae、ChatGPT 和 DeepSeek 的原版演示与截图。
tags:
  - AI
  - SVG
  - Anatomy
---

使用 Anatomy 制作拉链交互演示。下面按 WorkBuddy、Trae、ChatGPT、DeepSeek 的顺序展示，四份 HTML 均保留原样。

{/* truncate */}

import AnatomyZipper, {ScreenshotGrid} from '@site/src/components/AnatomyZipper';

## 效果截图

点击截图可放大查看。

<ScreenshotGrid>

<figure>

![WorkBuddy 原版拉链演示](./images/workbuddy.jpg)

<figcaption>WorkBuddy</figcaption>
</figure>

<figure>

![Trae 原版拉链演示](./images/trae.jpg)

<figcaption>Trae</figcaption>
</figure>

<figure>

![ChatGPT 原版拉链演示](./images/chatgpt.jpg)

<figcaption>ChatGPT</figcaption>
</figure>

<figure>

![DeepSeek 原版拉链演示](./images/deepseek.jpg)

<figcaption>DeepSeek</figcaption>
</figure>

</ScreenshotGrid>

## 使用方法

**安装 Anatomy 后，将提示词发送给 AI；生成的单文件 HTML 可以直接用浏览器打开。**

技能：[Anatomy](https://skills.wheresryan.sh/anatomy) · [GitHub 仓库](https://github.com/wheresryan22/anatomy)

### 手动安装

```bash
npx skills add wheresryan22/anatomy -g
```

按提示选择使用的客户端，确认客户端已加载技能后发送提示词。

### 让 AI 安装

复制下面的提示词发送给 AI：

```text
请帮我安装 Anatomy 技能：
https://skills.wheresryan.sh/anatomy
官方仓库：https://github.com/wheresryan22/anatomy

先阅读官方安装说明和 SKILL.md，检查脚本及运行依赖，确认当前客户端使用的技能目录后安装。不要覆盖已有配置；如果已经安装，先检查是否可用，不要重复安装。安装后验证能否读取技能说明和示例，并告诉我如何调用。
```

### 制作拉链的提示词

```text
请使用 Anatomy 的 SVG 模式，制作一个交互式的拉链工作原理演示。通过立体剖面展示拉链头如何引导两侧链牙啮合与分离，支持用户拖动拉链头观察整个过程。要求画面精致、原理直观、中文标注、浅色主题，最终输出为可独立运行的单文件 HTML。
```

## 四份原版模型

演示滚动到附近时加载，离开后释放；返回时会重新开始。

### WorkBuddy

拖动模型区域，或用 `←`、`→` 调整拉头；`↖ Home`、`↘ End` 移动到两端。

<AnatomyZipper version="workbuddy" />

### Trae

拖动模型区域，或用方向键调整拉头；`↖ Home`、`↘ End` 移动到两端。

<AnatomyZipper version="trae" />

### ChatGPT

拖动拉头或下方滑杆调整位置；点击“剖面”切换外壳显示，“播放 / 暂停”控制动画。

<AnatomyZipper version="chatgpt" />

### DeepSeek

拖动模型区域，或用方向键调整拉头；按住 `⇧ Shift` 配合方向键加大步长。

<AnatomyZipper version="deepseek" />
