---
title: Mac 常用操作
authors: [cbtpro]
slug: mac-common-operations
toc_min_heading_level: 2
toc_max_heading_level: 3
description: 按日常办公使用频率整理 Mac 常用操作：应用与窗口切换、Spotlight、文件管理、截屏录屏、分屏、多桌面、PDF、隔空投送和外接显示器。
tags:
  - macOS
---

按应用操作、文件管理、窗口整理、截屏与文件处理、安全与故障处理分类，常用操作放在各类前面。快捷键以系统默认设置为例。

## 应用与日常操作

### 切换应用与同一应用的窗口

**<kbd>⌘ Command</kbd> + <kbd>⇥ Tab</kbd> 切换应用；<kbd>⌘ Command</kbd> + <kbd>&#96; 反引号</kbd> 切换同一应用的窗口。**

{/* truncate */}

<details>
<summary>连续切换与反向选择</summary>

按住 <kbd>⌘ Command</kbd>，连续按 <kbd>⇥ Tab</kbd> 选择目标应用，松开后切换。加上 <kbd>⇧ Shift</kbd> 可以反向选择。

反引号键通常位于数字 1 左侧，键帽上还印有 `~`；不是单引号键。键盘布局不同，可在应用的“窗口”菜单查看实际快捷键。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>

### Spotlight（聚焦）：启动应用、查找文件

**按 <kbd>⌘ Command</kbd> + <kbd>␣ 空格</kbd> 打开 Spotlight，输入应用名或文件关键词，用 <kbd>↑</kbd>、<kbd>↓</kbd> 选择结果，再按 <kbd>⏎ Return</kbd> 打开。**

<details>
<summary>常见用法、计算换算与快捷键设置</summary>

![Spotlight 搜索栏与文件搜索结果](./assets/mac-common-operations/spotlight-official.png)

<small>图源：<a href="https://support.apple.com/zh-cn/guide/mac-help/mchlp1008/15.0/mac/15.0">Apple 聚焦使用手册（macOS Sequoia 15）</a>；布局随系统版本变化。</small>

| 想做什么 | 输入示例 | 操作 |
| --- | --- | --- |
| 打开应用 | `终端`、`Safari` | 选中应用，按 <kbd>⏎ Return</kbd> |
| 查找文件或文件夹 | 文件名中的关键词，如 `周报`、`合同` | 在结果中确认名称和类型，再打开 |
| 计算 | `128*6`、`1024/8` | 直接查看计算结果 |
| 换算单位 | `5 英里转换为公里`、`32F` | 直接查看换算结果 |

Spotlight 可以在其他应用前台时唤出，不必先切换到访达。再次按 <kbd>⌘ Command</kbd> + <kbd>␣ 空格</kbd> 可以关闭聚焦窗口。

如果这组按键被输入法或其他软件占用，可到 **系统设置 → 键盘 → 键盘快捷键 → 聚焦** 查看或修改。

找不到某个文件时，先确认文件名，并检查所在位置是否被排除在聚焦搜索范围外；新复制或新挂载的文件可能需要等待索引完成。

参考：[Apple：通过聚焦查找所需内容](https://support.apple.com/zh-cn/guide/mac-help/mchlp1008/mac)、[聚焦中的计算和转换](https://support.apple.com/zh-cn/guide/mac-help/mchldd6ba066/mac)、[聚焦键盘快捷键](https://support.apple.com/zh-cn/guide/mac-help/mh26783/mac)。

</details>

### 关闭窗口与退出应用

**<kbd>⌘ Command</kbd> + <kbd>W</kbd> 关闭当前标签页或窗口；<kbd>⌘ Command</kbd> + <kbd>Q</kbd> 退出当前应用。**

<details>
<summary>关闭窗口后，应用是否还在运行</summary>

窗口有多个标签页时，<kbd>⌘ Command</kbd> + <kbd>W</kbd> 通常先关闭当前标签页。关闭最后一个窗口后，应用也可能继续运行；要退出应用，按 <kbd>⌘ Command</kbd> + <kbd>Q</kbd>。有未保存的文稿时，先按提示保存。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>

### 粘贴文字并匹配目标样式

**在支持的应用中，按 <kbd>⌥ Option</kbd> + <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>V</kbd>，让粘贴的文字沿用目标文稿的样式。**

<details>
<summary>适用场景与应用差异</summary>

从网页复制内容到文稿时，可以减少字体、字号和颜色不一致的问题。“匹配样式”不等于纯文本粘贴，链接等内容可能保留。

应用可能使用不同快捷键，或不支持此功能；可在“编辑”菜单查看“粘贴并匹配样式”的实际按键。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>

### 触控板常用手势

**双指滚动、双指辅助点按；用三指或四指手势查看窗口、切换桌面。**

<details>
<summary>手势速查与自定义设置</summary>

![触控板设置中的辅助点按选项](./assets/mac-common-operations/trackpad-settings.png)

<small>实拍：在“光标与点按”中查看辅助点按方式。</small>

在 **系统设置 → 触控板** 查看动画演示并调整：

| 手势 | 常用功能 |
| --- | --- |
| 双指上下或左右移动 | 滚动页面 |
| 双指轻点或双指按下触控板 | 辅助点按，打开右键菜单 |
| 双指捏合或张开 | 在支持的应用中缩小、放大 |
| 三指或四指向上轻扫 | 打开调度中心 |
| 三指或四指左右轻扫 | 切换桌面与全屏应用 |

手指数和轻点方式可在设置中改变，以本机显示的配置为准。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102482)。

</details>

## Finder 文件管理

### 快速预览文件

**在访达中选中文件，按 <kbd>␣ 空格</kbd> 预览，再按一次关闭。**

<details>
<summary>适合预览的文件与打开方式</summary>

![选中文本文件后按空格打开快速查看](./assets/mac-common-operations/quick-look.png)

<small>实拍：按空格查看文稿内容，再按空格关闭。</small>

图片、PDF、文本和视频等常见格式可以直接查看；不支持的格式可能只显示文件信息。需要编辑时，再从预览窗口打开对应应用。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/guide/mac-pro/apddf030866a/mac)。

</details>

### 复制与移动文件

**先选中文件按 <kbd>⌘ Command</kbd> + <kbd>C</kbd>；到目标目录按 <kbd>⌘ Command</kbd> + <kbd>V</kbd> 复制，或按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>V</kbd> 移动。**

<details>
<summary>移动流程与结果确认</summary>

![演示文件从收件箱移动到归档目录](./assets/mac-common-operations/move-files.gif)

<small>实拍关键帧：在“收件箱”复制，前往“归档”后按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>V</kbd>，三个文件出现在目标目录。动图循环展示移动前后，并非反复移动文件。</small>

在访达中，先拷贝项目，再到目标目录执行“将项目移到这里”。移动成功后，项目会出现在目标位置，原位置不再保留该项目。

跨磁盘移动可能需要较长时间；等待操作完成，再断开磁盘。遇到同名文件时，先看清合并、替换或保留两者的提示。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>

### 文件重命名与批量重命名

**选中一个文件按 <kbd>⏎ Return</kbd> 重命名；选中多个文件后右键选择“重新命名”。**

<details>
<summary>批量命名方式与扩展名</summary>

![访达的批量重命名对话框](./assets/mac-common-operations/finder-batch-rename.png)

<small>实拍：选中三个演示文件后打开“重新命名”，可替换名称中的文字。</small>

单个文件输入新名称后，再按 <kbd>⏎ Return</kbd> 确认。

批量重命名可以替换名称中的文字、添加文字，或按名称与编号统一格式。先检查示例名称，再执行。修改名称时保留原扩展名，如 `.pdf`、`.png`。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/guide/mac-help/mchlp1144/mac)。

</details>

### 查看文件信息

**在访达中选中文件或文件夹，按 <kbd>⌘ Command</kbd> + <kbd>I</kbd> 查看大小、位置、打开方式和权限。**

<details>
<summary>查找信息与修改默认打开应用</summary>

![演示文稿的显示简介窗口](./assets/mac-common-operations/file-info.png)

<small>实拍：查看文稿的大小、位置、名称与扩展名。</small>

展开信息窗口中的“通用”“打开方式”“共享与权限”等区域查看详情。

要改变某类文件的默认应用，在该文件的简介中展开“打开方式”，选择应用，再点击“全部更改”；只想临时用其他应用打开，使用右键菜单中的“打开方式”即可。

参考：[Apple 使用说明](https://support.apple.com/en-gw/guide/mac-help/mchlp1774/mac)。

</details>

### Finder（访达）：快速跳转到目标目录

**按 <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>G</kbd>，输入或粘贴文件夹路径，再按 <kbd>⏎ Return</kbd> 前往。**

<details>
<summary>常用路径与复制后跳转</summary>

![在前往文件夹中输入目标路径](./assets/mac-common-operations/finder-go-to.png)

<small>实拍：输入演示目录，按 <kbd>⏎ Return</kbd> 打开；`/tmp` 会解析为 `/private/tmp`。</small>

菜单入口是 **前往 → 前往文件夹**。例如：

| 路径 | 目标位置 |
| --- | --- |
| `~` | 当前用户的个人文件夹 |
| `~/Downloads` | 下载文件夹 |
| `~/Library` | 当前用户的资源库 |
| `/Volumes` | 挂载的磁盘和卷 |

已经复制了目标文件夹路径时，按 <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>G</kbd>，再按 <kbd>⌘ Command</kbd> + <kbd>V</kbd> 粘贴，最后按 <kbd>⏎ Return</kbd>。

参考：[Apple：直接前往特定文件夹](https://support.apple.com/zh-cn/guide/mac-help/mchlp1236/mac)、[Mac 键盘快捷键](https://support.apple.com/zh-cn/102650)。

</details>

### Finder（访达）：复制指定文件夹或文件的路径

**先选中文件夹或文件，再按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>C</kbd>，复制它的完整路径。**

<details>
<summary>右键菜单操作与粘贴示例</summary>

也可以右键点击目标项目，再按住 <kbd>⌥ Option</kbd>，选择“将……拷贝为路径名称”。

例如，选中“下载”文件夹后复制，粘贴到文本编辑器或聊天框中，得到类似 `/Users/你的用户名/Downloads` 的路径。

选中文件时，复制的路径会包含文件名，例如 `/Users/你的用户名/Downloads/report.pdf`。普通的 <kbd>⌘ Command</kbd> + <kbd>C</kbd> 是拷贝项目；要获取路径文本，使用上面的组合键。

</details>

### Finder（访达）：复制当前目录路径

**如果窗口底部没有路径栏，按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>P</kbd> 显示；右键点击当前文件夹名称，选择“将……拷贝为路径名称”。**

<details>
<summary>路径栏位置与复制范围</summary>

![访达底部的路径栏显示当前目录和所选文件](./assets/mac-common-operations/finder-path-bar.png)

<small>实拍：当前目录为 Mac-Guide-Demo；末尾的“操作说明.txt”是选中的文件。</small>

也可以从菜单栏选择 **显示 → 显示路径栏**。这组快捷键用于切换显示状态，路径栏已显示时再按会隐藏。

底部路径栏从磁盘开始，逐级列出文件夹。右键点击哪一级，就复制哪一级的完整路径；要复制当前目录，选择当前打开的文件夹名称。窗口中选中了文件时，路径栏末尾可能还会显示该文件，注意区分。

参考：[Apple：获取文件、文件夹和磁盘的信息](https://support.apple.com/en-gw/guide/mac-help/mchlp1774/mac)。

</details>

### Finder（访达）：显示或隐藏隐藏文件、文件夹

**打开访达窗口，按 <kbd>⌘ Command</kbd> + <kbd>⇧ Shift</kbd> + <kbd>.</kbd>，即可显示隐藏文件和文件夹；再按一次恢复隐藏。**

<details>
<summary>按键位置、使用示例与操作范围</summary>

![用快捷键切换隐藏文件的显示状态](./assets/mac-common-operations/hidden-files.gif)

<small>实拍关键帧：按 <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>.</kbd> 后，隐藏的示例文件出现，再按恢复隐藏；并非连续录屏。</small>

1. 打开访达，进入要查看的文件夹。
2. 按住 <kbd>⌘ Command</kbd> 和 <kbd>⇧ Shift</kbd>，再按英文句点键 <kbd>.</kbd>（不是中文句号 `。`）。
3. 隐藏项目显示后，可以看到 `.git`、`.env`、`.zshrc` 等以点开头的文件或文件夹（如果当前目录中存在）。
4. 查看完后，再按同一组快捷键，将它们重新隐藏。

这组快捷键切换的是隐藏项目的显示状态，不会删除文件，也不会把普通文件设置为隐藏。

参考：[EagleFiler 使用手册：显示隐藏项目与访问 Library](https://c-command.com/downloads/manual/EagleFilerManual-1.8.pdf#page=130)。

</details>

## 窗口与工作区

### 窗口分屏与平铺

**把指针停在窗口左上角的绿色按钮上，选择左右平铺或分屏布局，方便同时查看两个窗口。**

<details>
<summary>新版平铺与全屏分屏的区别</summary>

![Mac 桌面上的四个平铺窗口](./assets/mac-common-operations/window-tiling-official.png)

<small>图源：<a href="https://support.apple.com/en-cn/guide/mac-help/mchlef287e5d/mac">Apple 窗口平铺使用手册</a>。</small>

macOS Sequoia 15 及后续版本支持将窗口拖到屏幕左、右边缘进行平铺；也可通过绿色按钮菜单或“窗口”菜单选择布局。

“分屏浏览”会把两个应用放进一个全屏空间；桌面平铺则仍在当前桌面。不同系统版本、应用支持的选项可能不同。

参考：[Apple 使用说明](https://support.apple.com/en-cn/guide/mac-help/mchlef287e5d/mac)。

</details>

### 多桌面：按工作场景整理窗口

**按 <kbd>⌃ Control</kbd> + <kbd>↑</kbd> 打开调度中心，在顶部添加桌面；用 <kbd>⌃ Control</kbd> + <kbd>←</kbd> / <kbd>→</kbd> 切换。**

<details>
<summary>创建桌面、移动窗口与关闭桌面</summary>

![更多手势中配置调度中心与切换全屏应用](./assets/mac-common-operations/trackpad-more-gestures.png)

<small>实拍：本机使用四指手势，其他设备可按设置选择三指或四指。</small>

将指针移到调度中心顶部的空间栏，点击 **＋** 添加桌面，再把窗口拖到对应桌面。

将指针停在桌面缩略图上，点击关闭按钮可移除该桌面，其中的普通窗口会移到其他桌面。应用本身不会因此退出。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/guide/mac-help/mh14112/mac)。

</details>

### 外接显示器：扩展桌面与调整排列

**连接显示器后，打开“系统设置 → 显示器”，选择扩展或镜像，并把屏幕排列调整为实际摆放位置。**

<details>
<summary>两种模式、缩放与连接检查</summary>

![显示器设置中的缩放选项](./assets/mac-common-operations/display-settings.png)

<small>实拍：未连接外屏时只显示内建显示器，不会出现多屏排列选项。</small>

- **扩展显示器**：两块屏幕显示不同窗口，适合把资料和工作区分开。
- **镜像显示器**：两块屏幕显示相同内容，适合演示。

多屏时点击“排列”，拖动显示器示意图，让鼠标跨屏方向与实际摆放一致。文字太小，可调整显示器的缩放设置。

没有检测到显示器时，先检查线材、转接器、显示器输入源，以及 Mac 机型支持的显示器数量、分辨率和刷新率。

参考：[Apple：显示器设置](https://support.apple.com/en-gb/guide/mac-help/mh40768/27/mac/27)、[连接外接显示器](https://support.apple.com/en-gb/102555)。

</details>

## 截屏与文件处理

### 截屏与录屏

**<kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>4</kbd> 框选截屏；<kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>5</kbd> 打开截屏和录屏工具栏。**

<details>
<summary>全屏、窗口截屏与保存位置</summary>

- 全屏截屏：<kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>3</kbd>。
- 窗口截屏：先按 <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>4</kbd>，再按 <kbd>␣ 空格</kbd>，点击目标窗口。
- 录屏：在工具栏选择录制整个屏幕或选定部分，完成后点击菜单栏的停止按钮。
- 保存位置、倒计时和录音麦克风：在工具栏的“选项”中设置。

录屏工具栏中的麦克风选项用于收录麦克风声音，不代表能录到系统内播放的声音。

截图默认保存为文件；截屏时额外按住 <kbd>⌃ Control</kbd>，可将截图复制到剪贴板。取消当前截屏选择可按 <kbd>⎋ Esc</kbd>。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>

### 用预览 App 合并 PDF

**在“预览”中打开两份 PDF，显示缩略图，再把需要的页面从一份文稿的边栏拖到另一份的目标位置。**

<details>
<summary>保留原件、调整顺序与保存</summary>

![将页面缩略图从一份 PDF 拖到另一份 PDF](./assets/mac-common-operations/pdf-merge-official.png)

<small>图源：<a href="https://support.apple.com/zh-sg/guide/preview/prvw43696/mac">Apple 预览使用手册</a>。</small>

1. 先在访达中选中目标 PDF，按 <kbd>⌘ Command</kbd> + <kbd>D</kbd> 制作副本，在副本上操作。
2. 在两个预览窗口中选择 **显示 → 缩略图**。
3. 选择要加入的页面缩略图，拖到目标 PDF 的缩略图边栏中；确认插入位置后松开。
4. 拖动缩略图调整页面顺序，检查页数，再按 <kbd>⌘ Command</kbd> + <kbd>S</kbd> 保存。

预览可能自动保存修改，所以需要保留原件时先制作副本。

参考：[Apple 使用说明](https://support.apple.com/zh-sg/guide/preview/prvw43696/mac)。

</details>

### 隔空投送：向附近的 Apple 设备传文件

**选中文件，打开“共享 → 隔空投送”，选择附近的接收设备，让对方确认接收。**

<details>
<summary>设备发现与接收设置</summary>

两台设备都需打开 Wi-Fi 与蓝牙，并保持在附近。发送到登录同一 Apple 账户的自有设备时，通常会自动接收。接收方需允许被发现；“仅限联系人”无法识别时，可临时调整接收范围，完成后恢复。

也可以打开访达边栏的“隔空投送”，将文件拖到目标设备上。没有出现目标设备时，检查设备是否唤醒、接收设置和无线连接。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/guide/mac-help/mh35868/mac)。

</details>

## 安全与故障处理

### 快速锁屏

**离开电脑前按 <kbd>⌃ Control</kbd> + <kbd>⌘ Command</kbd> + <kbd>Q</kbd>，立即锁定屏幕。**

<details>
<summary>锁屏与任务运行</summary>

锁屏会锁定当前会话，已打开的应用通常保持运行。解锁后回到原来的工作。

锁屏后电脑仍可能睡眠。下载、构建等长任务是否继续，还取决于电源、睡眠设置和应用本身。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>

### 应用卡住：强制退出

**应用无响应时，按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>⎋ Esc</kbd>，选中卡住的应用，再点击“强制退出”。**

<details>
<summary>正常退出与未保存内容</summary>

先尝试正常退出；无响应时再使用强制退出。强制退出可能丢失尚未保存的内容，重新打开应用后检查文稿恢复情况。

参考：[Apple 使用说明](https://support.apple.com/zh-cn/102650)。

</details>
