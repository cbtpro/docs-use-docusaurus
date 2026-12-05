# 阅读功能迁移

来源：`/Volumes/WD_BLACK/github/interview-question/apps/blog/.vitepress/theme/` 中的 `ArticleImageGallery.vue`、`useImageGestures.mts`、`ArticleOutline.vue`、`ArticleOutlineList.vue` 和 `reading-outline.css`。

## 接入

- Vue 实现改为 React。使用 Docusaurus 主题覆盖接入博客文章和文档页，博客列表不启用阅读工具。
- `ArticleReading` 管理当前文章与路由生命周期；`ImageGallery` 管理预览、双缓冲、焦点、历史和清理；手势计算独立为 `createImageGestures`。
- `ReadingOutline` 接收 Docusaurus 的 toc 数据，保留分层轨迹、可见章节高亮、当前条目自动滚入目录视野和滚动更新 hash。
- 桌面使用右侧目录，窄屏使用吸顶折叠目录。窄屏展开后可按 Escape 或点击外部收起。
- 图片预览参数为 `?image=1`（从 1 起），与章节 hash 及其他查询参数共存。打开建立一条历史，连续翻页替换该条，关闭返回原文，浏览器前进可以再次打开。直接进入图片分享链接时，关闭只移除 image 参数。
- 默认增强 Markdown 正文图片；头像、按钮、上传区、Ant Design 图片预览和交互卡片中的图片不接管。可在外层添加 `data-no-image-preview` 主动排除图片。
- 保持 HTML Details 和 Docusaurus Collapsible 状态一致，展开完成后再滚动到隐藏章节。
- 目录上的分享按钮复制当前章节地址；文章工具栏复制当前阅读位置。

## 验证

```sh
npm run typecheck
npm run build
npm run test:reading
```

独立测试使用 Node 22.6+ 的 TypeScript 类型剥离能力，不引入测试运行时依赖。覆盖图片参数合法性、子路径及其他查询参数/章节保留、内嵌图片标题、缩放限制、拖动边界、滑动与点击/取消/双指手势区分。

浏览器检查及截图记录在本目录。手势自动检查不代替实体触屏设备测试。

## 类型依赖

显式声明 React 19 类型，避免新组件的 hooks 和 JSX 靠隐式 any 通过检查；同步 npm 与 pnpm 锁文件。补齐类型后修正了旧权限演示中的权限码推断、Transfer Key 类型，以及 react-live 的实际 enableTypeScript 属性，均为兼容检查所需的局部修正。

## 本次结果（2026-12-05）

- 构建、全站类型检查、git diff --check 和 7 项专项测试通过。
- 桌面浏览器验证：图片点击与 Enter 打开、左右键切换、Escape 关闭、滚轮缩放；窄屏模拟验证拖动翻页和折叠目录选择后收起。
- 图片 URL：关闭返回原文、前进重新打开、刷新重新打开；直接分享的图片关闭时保留其他查询参数和章节。
- 目录：滚动同步 hash、高亮及复制章节链接；折叠区中的四级标题点击后展开，刷新保留同一章节，定位在导航栏下方约 80px。
- 文档路由通过站内链接进入 `/docs/crud-beyond/report-export/`，图片预览及目录正常；已恢复浏览器默认视口。
- 截图：`gallery-desktop.jpg`、`gallery-mobile.jpg`、`outline-desktop.jpg`、`outline-mobile.jpg`。
- 未修改来源仓库；验证截图记录迁移后的初始样式，随后已移除目录外框竖线。
