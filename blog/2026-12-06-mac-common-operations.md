---
title: Mac 常用操作
authors: [cbtpro]
slug: mac-common-operations
description: Mac 常用操作速查：在 Finder（访达）中显示隐藏文件、复制当前目录或指定项目的路径，以及按路径快速跳转。
tags:
  - macOS
---

## Finder（访达）：显示或隐藏隐藏文件、文件夹

**打开访达窗口，按 <kbd>⌘ Command</kbd> + <kbd>⇧ Shift</kbd> + <kbd>.</kbd>，即可显示隐藏文件和文件夹；再按一次恢复隐藏。**

{/* truncate */}

<details>
<summary>按键位置、使用示例与操作范围</summary>

1. 打开访达，进入要查看的文件夹。
2. 按住 <kbd>⌘ Command</kbd> 和 <kbd>⇧ Shift</kbd>，再按英文句点键 <kbd>.</kbd>（不是中文句号 `。`）。
3. 隐藏项目显示后，可以看到 `.git`、`.env`、`.zshrc` 等以点开头的文件或文件夹（如果当前目录中存在）。
4. 查看完后，再按同一组快捷键，将它们重新隐藏。

这组快捷键切换的是隐藏项目的显示状态，不会删除文件，也不会把普通文件设置为隐藏。

参考：[EagleFiler 使用手册：显示隐藏项目与访问 Library](https://c-command.com/downloads/manual/EagleFilerManual-1.8.pdf#page=130)。

</details>

## Finder（访达）：复制当前目录路径

**按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>P</kbd> 显示底部路径栏，右键点击当前文件夹名称，选择“将……拷贝为路径名称”。**

<details>
<summary>路径栏位置与复制范围</summary>

也可以从菜单栏选择 **显示 → 显示路径栏**。

底部路径栏从磁盘开始，逐级列出文件夹。右键点击哪一级，就复制哪一级的完整路径；要复制当前目录，选择当前打开的文件夹名称。窗口中选中了文件时，路径栏末尾可能还会显示该文件，注意区分。

参考：[Apple：获取文件、文件夹和磁盘的信息](https://support.apple.com/en-gw/guide/mac-help/mchlp1774/mac)。

</details>

## Finder（访达）：复制指定文件夹或文件的路径

**先选中文件夹或文件，再按 <kbd>⌥ Option</kbd> + <kbd>⌘ Command</kbd> + <kbd>C</kbd>，复制它的完整路径。**

<details>
<summary>右键菜单操作与粘贴示例</summary>

也可以右键点击目标项目，再按住 <kbd>⌥ Option</kbd>，选择“将……拷贝为路径名称”。

例如，选中“下载”文件夹后复制，粘贴到文本编辑器或聊天框中，得到类似 `/Users/你的用户名/Downloads` 的路径。

选中文件时，复制的路径会包含文件名，例如 `/Users/你的用户名/Downloads/report.pdf`。普通的 <kbd>⌘ Command</kbd> + <kbd>C</kbd> 是拷贝项目；要获取路径文本，使用上面的组合键。

</details>

## Finder（访达）：快速跳转到目标目录

**按 <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>G</kbd>，输入或粘贴文件夹路径，再按 <kbd>⏎ Enter</kbd> 前往。**

<details>
<summary>常用路径与复制后跳转</summary>

菜单入口是 **前往 → 前往文件夹**。例如：

| 路径 | 目标位置 |
| --- | --- |
| `~` | 当前用户的个人文件夹 |
| `~/Downloads` | 下载文件夹 |
| `~/Library` | 当前用户的资源库 |
| `/Volumes` | 挂载的磁盘和卷 |

已经复制了目标文件夹路径时，按 <kbd>⇧ Shift</kbd> + <kbd>⌘ Command</kbd> + <kbd>G</kbd>，再按 <kbd>⌘ Command</kbd> + <kbd>V</kbd> 粘贴，最后按 <kbd>⏎ Enter</kbd>。

参考：[Apple：直接前往特定文件夹](https://support.apple.com/zh-cn/guide/mac-help/mchlp1236/mac)、[Mac 键盘快捷键](https://support.apple.com/zh-cn/102650)。

</details>
