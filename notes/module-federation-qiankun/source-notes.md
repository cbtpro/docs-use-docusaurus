# Module Federation 与 qiankun 文章取材记录

工作目录：`/Volumes/WD_BLACK/github/docs-use-docusaurus`。基线：`f8b3a29`。文章、图、示例均为本次新增。

## 版本依据

2026-12-07 对 npm 注册表执行 `npm view <package> version dist-tags --json`，采用 latest 稳定标签，固定在示例 package.json 与 package-lock.json：

| 依赖 | 版本 |
| --- | --- |
| @module-federation/enhanced | 2.9.7 |
| qiankun | 3.0.0 |
| @qiankunjs/bundler-plugin | 1.0.0 |
| webpack | 5.113.0 |
| webpack-cli | 7.3.1 |
| webpack-dev-server | 6.2.0 |
| html-webpack-plugin | 5.6.8 |

Node.js 实测 v22.22.2，示例要求 >=22.15.0，依据 webpack-dev-server 6.2.0 engines。没有将运行环境宣称为最新 Node 版本。

## 官方资料与文章事实映射

| 事实 | 官方资料 |
| --- | --- |
| 基础模块联邦的容器、远程模块与异步边界 | https://webpack.docschina.org/concepts/module-federation/ |
| 增强版与 Webpack 内置实现的区分 | https://module-federation.io/zh/guide/start/ |
| 当前增强版 Webpack 插件入口 | https://module-federation.io/zh/integrations/bundler/webpack.html |
| Manifest、remoteEntry、Snapshot 关系 | https://module-federation.io/zh/guide/basic/manifest-snapshot.html |
| shared / singleton / requiredVersion | https://module-federation.io/zh/configure/shared.html |
| 动态注册与运行时加载 | https://module-federation.io/zh/guide/runtime/index.html |
| publicPath 与运行时资源基地址 | https://webpack.js.org/guides/public-path/ |
| qiankun 3 当前定位与应用契约 | https://www.qiankunjs.com/zh-CN/guide/what-is-qiankun |
| Webpack 官方 bundler 插件与 classic 入口 | https://www.qiankunjs.com/zh-CN/cookbook/prepare-a-webpack-app |
| loadMicroApp 实参、句柄、unmount 与 unload | https://www.qiankunjs.com/zh-CN/api/load-micro-app |
| bootstrap 不接收业务 props | https://www.qiankunjs.com/zh-CN/concepts/lifecycle-and-props |
| v3 配置归属与 loadTimeout 阶段 | https://www.qiankunjs.com/zh-CN/api/configuration |
| JS 隔离边界与显式副作用清理 | https://www.qiankunjs.com/zh-CN/concepts/js-sandbox |
| v3 原生 @scope，非 Shadow DOM，单向 CSS 约束 | https://www.qiankunjs.com/zh-CN/concepts/style-isolation |
| 原生 ESM 与浏览器矩阵 | https://www.qiankunjs.com/zh-CN/guide/browser-support |
| 路由注册、HTMLElement 容器、configuration | https://www.qiankunjs.com/zh-CN/api/register-micro-apps |
| v3 不依赖 eval，但仍需 CSP 验证 | https://www.qiankunjs.com/zh-CN/guide/csp-requirements |
| 缓存、复用与流式入口加载 | https://www.qiankunjs.com/zh-CN/cookbook/optimize-loading |
| v2 到 v3 的变更 | https://www.qiankunjs.com/zh-CN/cookbook/migrate-from-2x |

文章不将 v2 的 strictStyleIsolation / experimentalStyleIsolation 或全局 start 配置写成 v3 使用方法。不将 Module Federation Enhanced 的 Manifest 选项用于 Webpack 原生插件。不把 singleton 描述成对任意版本、加载顺序都必然生效的兼容保证。

## 自有示例与验证

示例在 `examples/micro-frontends/`：一个包中有四个独立 Webpack 构建目标，最终产物分别写入各自目录。`shared/` 是源文件复用，未将其冒充运行时 shared。

| 行为 | 代码位置 | 实际验证 |
| --- | --- | --- |
| MF Manifest 与公开模块接入 | webpack.config.cjs、mf/host/bootstrap.js、mf/remote/app.js | 浏览器加载成功，版本 v1 |
| 导出业务通知 | shared/orders-view.js、shared/shell.js | 两组均收到 S001、3 条回调 |
| 清理与重新挂载 | MF disposer；qiankun remote 的 WeakMap 生命周期 | 两组从 1 个视图卸载至 0，再挂载至 1 |
| qiankun 3 HTML Entry / styleIsolation | qiankun/host/index.js、qiankun/remote/index.js | 生产构建挂载成功；成功路径控制台无错误 |
| 独立运行 | 两组 remote/index.js | 4301、4401 直接打开均有订单表格 |
| 订单远端单独更新 | build:remote 与 DEMO_RELEASE=v2 | 浏览器显示 v2；mf-host 全部文件 SHA-256 与更新前相同 |
| 远端不可访问 | 临时移走本例生成的 mf-remote 目录 | 主页面保留，加载失败提示显示，截图后已恢复目录 |
| 手机布局 | CUA 390px 视口 | MF 页面宽度与滚动宽度均 390px |

`npm run build` 的四份生产构建成功。`npm run preview` 使用仓库自有静态服务进行浏览器验证；开发命令也已实测：npm run dev 成功启动四个服务，两组主应用均可加载 v1。静态服务的 CORS * 与 no-store 仅供本地演示，不作为生产配置。

截图为 CUA 实际浏览器截图，不是生成的界面效果图：mf-workbench.jpg、qiankun-workbench.jpg、mf-remote-v2.jpg、mf-load-error.jpg。六张 SVG 图为原创结构示意，不从第三方站点复制图片。没有采集跨方案性能基准，不给出耗时与帧率排名。

没有验证真实后端、登录、生产 CDN、灰度平台、SSR、React shared 集成或所有浏览器。正文相应段落为工程边界与建议，不冒充已完成的集成。

下载包为 `static/downloads/module-federation-qiankun-demo.zip`，含源码、README、package.json 和 package-lock.json，不含 node_modules 或 dist。ZIP 完整性检查通过。

六张 SVG 均已在浏览器逐张检查；调整了生命周期图的 bootstrap 连线与回滚图标注位置，避免跳过初始化或文字压线。

## 最终交付检查

正文约 10247 个汉字（去除代码块后计数），包含六张原创 SVG 与四张实测截图。18 项 reading 测试和 TypeScript 检查通过，Docusaurus 生产构建及 58 篇文章的 HTML、目录入口检查通过。源码下载链接以原生 a 配合 useBaseUrl 输出，避免给 ZIP 地址追加路由尾斜杠；浏览器实际下载与 static 中 ZIP 的字节一致，SHA-256 为 `142d075c249822f4de94a5a226ee271d57bee4ff3b7f489a83959797e9970816`。

浏览器逐张验证了十张图的大图加载。电脑端目录定位到对比章节时标题顶部为 80px；390px 手机视口下页面滚动宽度为 390px，目录定位后的标题顶部为 126px，无横向溢出。已关闭本次临时预览服务。

本地站点验证使用临时配置关闭 faster，走 Webpack 生产构建；未修改仓库默认构建配置，临时配置已删除。

## 提交前复核

重新对照 qiankun 官方文档检查生命周期、实例释放与样式隔离；修正 shared 小节标题，避免将运行时依赖复用描述成减少本地安装。10 张图片的文件完整性与六张 SVG 的 XML 结构检查通过，下载 ZIP 的 20 个条目与 examples 中的源文件逐字节一致。

按用户要求，正文及取材记录中的 Module Federation 与 qiankun 文档改用官方中文路径；Webpack 模块联邦概念改用印记中文文档。中文页面已通过文档检索逐项确认可访问（普通脚本访问部分站点返回 403，未将其判为链接失效）。

最终复核：18 项 reading 测试、TypeScript 检查、四份示例生产构建通过；隔离并行开发预览对生成目录的写入后，站点完整生产构建及 58 篇文章的发布路径、HTML 和索引检查通过。产物中已确认中文文档链接与修正后的小节标题。临时构建配置已删除。尝试恢复开发预览时，原进程已退出，未重新启动。构建仍有原有 CSS Minimizer 动画值警告，无新增错误。
