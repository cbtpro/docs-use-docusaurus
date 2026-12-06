# Mac 常用操作检查记录

检查日期：2026-12-06。仅本地修改，未提交或推送。

## 正文调整

- 保留 21 节，结论在前，每节的补充说明和图片放在 details 内。
- 修正 ⌘W 在多标签窗口中通常关闭当前标签页的说明。
- 修正路径栏快捷键为显示/隐藏切换，避免已经显示时按键反而隐藏。
- 锁屏改为锁定会话，区分锁屏、睡眠和退出登录。
- 补充录屏麦克风不等同于录制系统声音、同一 Apple 账户的隔空投送可自动接收。
- 回车键统一标为 ⏎ Return；缩短重复的解释。

## 实拍范围

图片位于 `blog/assets/mac-common-operations/`。通过 CUA 拍摄原生访达和系统设置窗口，样例数据单独放在 `/tmp/Mac-Guide-Demo/`。

实测：前往文件夹、隐藏文件切换、快速查看、显示简介、重命名入口、批量重命名入口、路径菜单中的拷贝路径名称，以及 ⌘C 后用 ⌥⌘V 将三个样例文件从“收件箱”移到“归档”。批量重命名对话框只查看后取消，未批量改名。

8 张原生截图：`finder-go-to.png`、`finder-path-bar.png`、`quick-look.png`、`finder-batch-rename.png`、`file-info.png`、`trackpad-settings.png`、`trackpad-more-gestures.png`、`display-settings.png`。

2 个 GIF：`hidden-files.gif`、`move-files.gif`，由实拍关键帧循环播放，非连续录屏。只做裁边、缩放和编码；没有绘制或修改系统界面。系统设置图片裁去边栏；简介图仅保留上部信息。未使用没有拍到浮层菜单的截图。

本机没有连接外屏，显示器截图仅说明设置入口与缩放，不作为扩展、镜像或排列的实测证据。没有实际锁屏、强制退出用户应用、发送文件给其他设备或调整全局快捷键。聚焦浮层无法稳定读取，改用带版本与来源的官方图。

## 官方界面图

- `spotlight-official.png`：[Apple 聚焦手册，macOS Sequoia 15](https://support.apple.com/zh-cn/guide/mac-help/mchlp1008/15.0/mac/15.0)。原图：https://help.apple.com/assets/67D1B1065D0706C4AD080C54/67D1B10D5D0706C4AD080C6D/zh_CN/da02692e79a8f993e144a460c642a542.png
- `window-tiling-official.png`：[Apple 平铺窗口](https://support.apple.com/en-cn/guide/mac-help/mchlef287e5d/mac)。原图：https://ipcdn-web.apple.com/assets/v2/web/22ac83e1-5069-44a7-84ec-293c2fe2a634
- `pdf-merge-official.png`：[Apple 预览合并 PDF](https://support.apple.com/zh-sg/guide/preview/prvw43696/mac)。原图：https://ipcdn-web.apple.com/assets/v2/web/7d584fd2-1974-4354-8fad-9ecd3b04aee2

## 检查

- `git diff --check`。
- 21 节结论、21 个折叠说明、13 个媒体引用完整性检查。
- 图片可解码，GIF 包含多帧。
- `pnpm run build:pages`，生成全部 56 篇公开博客；文章生产 HTML 包含所有折叠区和两个 GIF。
- 逐张查看联系表，移除未拍到菜单的图片，核对图文一致。


## 2026-12-06：再次复查

- 修正平铺图的窗口数量为四个；快速查看图为文本文件；GIF 图注说明循环与关键帧，并补齐快捷键图标。
- 在带部署前缀的生产预览中逐项展开 21 个折叠区，13 处配图全部加载，大图中的移动 GIF 正常显示。
- 图片与 GIF 的生产资源和源文件 SHA-256 一致；构建验证 56 篇公开博客通过。
- 两篇合并检查记录见 `review-notes/chatgpt-handbook/media-sources.md`。
