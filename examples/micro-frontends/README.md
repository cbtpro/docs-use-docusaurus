# Module Federation 与 qiankun 3 对照示例

Node.js >= 22.15.0。在此目录执行：

```bash
npm ci
npm run dev
```

- MF 主应用：http://localhost:4300
- MF 独立订单应用：http://localhost:4301
- qiankun 3 主应用：http://localhost:4400
- qiankun 独立订单应用：http://localhost:4401

只启动一组可用 `npm run dev:mf` 或 `npm run dev:qiankun`。点加载、导出、卸载、再次加载，观察主应用通知与订单视图。

生产构建验证（先退出开发服务器，避免占用相同端口）：

```bash
npm run build
npm run preview
```

演示的 CORS 允许所有来源、缓存为 no-store，仅用于本地静态资源验证，不是生产安全与缓存配置。

预览服务器运行时，在另一个终端执行：

```bash
DEMO_RELEASE=v2 npm run build:remote
```

刷新 4300 页面再加载订单，显示 v2。此命令只构建 mf-remote，不修改 mf-host 产物。已打开页面中的运行时缓存不会自动失效。

两组使用相同的 shared/orders-view.js，均是普通 DOM 视图，不引入 React/Vue。shared 目录只是源文件复用，不是 Module Federation 的运行时 shared 配置。本例只演示本地多端口集成，不含真实接口、登录或生产发布平台。
