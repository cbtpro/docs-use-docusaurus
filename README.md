# docs-use-docusaurus

基于 [Docusaurus 3](https://docusaurus.io/) 的技术文档站，支持 React / Vue 组件嵌入 MDX 文章。

- 正式站点（GitHub Pages）：<https://blog.chenbitao.com/docs-use-docusaurus/>
- 备用站点（Vercel）：<https://docs-use-docusaurus.vercel.app/>
- 包管理器：pnpm
- 博客文章使用 MDX 格式，交互组件放在 `src/components/{feature-name}/`

## 常用命令

```bash
pnpm start          # 启动本地开发服务器，浏览器自动打开，修改实时热更新
pnpm build          # 生产构建，输出到 build/ 目录（baseUrl: /）
pnpm serve          # 本地预览 build/ 产物
pnpm run build:pages # 构建正式站点并核对全部博客（baseUrl: /docs-use-docusaurus/）
pnpm run deploy      # 手动触发 GitHub Actions，发布远端 main（需要 gh 登录）
pnpm clear          # 清除 .docusaurus 缓存和 build 产物
```

## 全部 Scripts 说明

| 命令 | 用途 |
|------|------|
| `docusaurus` | Docusaurus CLI 入口，可直接跟子命令（如 `pnpm docusaurus info`） |
| `start` | 启动本地开发服务器，带热更新 |
| `build` | 生产环境构建，生成静态文件到 `build/`，baseUrl 为 `/` |
| `swizzle` | 抽取/覆盖 Docusaurus 内置组件，用于深度自定义主题 |
| `build:pages` | 构建正式站点，验证每篇公开博客的页面与列表入口 |
| `deploy` | 使用已登录的 GitHub CLI 手动触发 Actions，发布远端 `main` |
| `clear` | 清除 `.docusaurus` 缓存目录和 `build/` 产物 |
| `serve` | 本地启动静态服务器预览 `build/` 构建结果 |
| `write-translations` | 扫描代码提取翻译文案，输出到 `i18n/` 目录 |
| `write-heading-ids` | 为 MDX 文档的标题自动生成锚点 ID |
| `typecheck` | 运行 TypeScript 类型检查 |

## 项目结构

```
├── blog/                  # 博客文章（MDX）
├── docs/                  # 文档页面
├── src/
│   ├── components/        # 交互组件（按功能分目录）
│   ├── pages/             # 自定义页面
│   └── css/               # 全局样式
├── plugins/               # 自定义插件（如 use-vue.js）
├── docusaurus.config.ts   # 站点配置
└── sidebars.ts            # 文档侧边栏配置
```

## 正式站点发布

GitHub Pages 使用 **GitHub Actions** 发布源。推送 `main` 后，`.github/workflows/deploy-pages.yml` 会安装锁定依赖、检查类型和阅读功能、构建 `/docs-use-docusaurus/` 下的完整站点，然后发布验证通过的产物。也可以在 Actions 中手动运行 **Deploy documentation**。

`main` 是文章和代码，`gh-pages` 是以前的静态产物；只更新源码不会更新旧的分支部署。正式站点现在由 Actions 自动构建并发布，不再依赖本机手动更新 `gh-pages`。

`pnpm run build:pages` 验证每篇公开博客均生成 HTML，且博客列表/侧栏包含入口；失败时阻止发布。线上 `/docs-use-docusaurus/deployment.json` 记录实际发布的源码提交和文章数量，可用于排查旧版本或缓存。

手动发布使用 `pnpm run deploy`，不要使用 pnpm 的内置 `pnpm deploy` 命令。先提交并推送本地改动，再触发工作流；`pnpm run build:pages` 只验证本地构建，不会发布。
