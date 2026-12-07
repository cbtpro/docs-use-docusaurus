---
title: 初探微前端技术：Module Federation（模块联邦）与 qiankun 对比
authors: [cbtpro]
slug: module-federation-qiankun
description: 从门店后台的独立交付问题出发，使用最新版 Module Federation Enhanced 与 qiankun 3 完成同一份订单应用接入，逐步讲清远程模块、Manifest、共享依赖、应用生命周期、隔离、发布和回滚。
tags: [前端, 架构, 工程实践]
---

一个门店后台，开始只有商品和订单，后来又加上库存、会员、财务。页面按目录分得很清楚，甚至每个目录都有自己的负责人，但发布时仍然要把整个后台一起构建、一起上线。

订单团队只改了导出按钮，库存团队还没完成回归测试。两件业务没有直接关系，却得等同一个发布窗口。继续拆目录已经解决不了这个问题：代码分开了，交付仍然绑在一起。

微前端讨论的正是这一层边界。本文用同一个订单应用，分别接入 Module Federation 和 qiankun，看看“独立开发、独立构建、运行时组合”具体发生在哪里，以及拆开以后需要多承担哪些工作。

{/* truncate */}

import useBaseUrl from '@docusaurus/useBaseUrl';

## 先约定版本，再讨论方案

**本文使用撰写时的最新稳定版本：Module Federation Enhanced 2.9.7、qiankun 3.0.0。示例依赖锁定具体版本，避免以后安装时得到另一套行为。**

| 依赖 | 本文验证版本 | 用途 |
| --- | --- | --- |
| `@module-federation/enhanced` | `2.9.7` | 模块导出、加载、Manifest 与运行时能力 |
| `qiankun` | `3.0.0` | 子应用加载与生命周期管理 |
| `@qiankunjs/bundler-plugin` | `1.0.0` | 让 Webpack 子应用提供 qiankun 入口 |
| `webpack` | `5.113.0` | 两组示例使用同一构建工具 |
| `webpack-cli` | `7.3.1` | 构建命令 |
| `webpack-dev-server` | `6.2.0` | 本地开发服务 |
| `html-webpack-plugin` | `5.6.8` | 生成 HTML 入口 |

核对日期为 2026 年 12 月 7 日。本文不使用 `next`、`rc` 等预发布标签。示例要求 Node.js 22.15.0 或以上，实际验证环境为 Node.js 22.22.2；这一要求包含本例开发服务器的限制，不是说所有微前端方案都要求这个版本。

还要分清两个经常混用的名称。Webpack 5 内置了 `ModuleFederationPlugin`；Module Federation 增强版在基础模块联邦之上，提供 Manifest、运行时插件和类型支持等能力。本文实际使用的是：

```js
const { ModuleFederationPlugin } =
  require('@module-federation/enhanced/webpack');
```

不是把增强版配置交给 `require('webpack').container.ModuleFederationPlugin`。两者有共同概念，但选项并不能随意互换。可以对照[增强版介绍](https://module-federation.io/zh/guide/start/)与 [Webpack 接入说明](https://module-federation.io/zh/integrations/bundler/webpack.html)确认所处的实现层。

模块联邦也不只搭配 Webpack。当前生态还有 Rspack、Rsbuild、Vite 等集成；这里选择同一构建工具，是为了让两组示例的差别集中在接入方式。

qiankun 同样如此。本文按 3.0 的接口接入，不会把 2.x 的样式隔离参数和全局 `start()` 配置直接搬过来。读到旧教程时，先核对版本，再复制代码。

## 一、先看需要拆开的究竟是什么

### 目录拆开，不代表可以单独上线

**微前端值得解决的是跨团队交付的耦合，而不是给每个页面再建一个项目。**

假设后台有三个团队：订单团队负责查询、导出与售后；库存团队负责库存变更；平台团队负责菜单、登录和权限。现在所有人提交到同一应用，构建得到一批静态文件，最后统一发布。

把 `src/orders` 移到另一个 Git 仓库，构建前再拉回来，仍然是一次构建。订单代码更新后，主应用必须重新构建才能带上它。这种拆分可以改善仓库权限与代码归属，但没有改变交付方式。

真正需要检查的是：订单团队完成一项兼容性修改后，能否只构建、测试和发布订单应用；平台团队是否只维护约定的接入接口，而不必重新打包订单代码。

![单体统一发布与运行时组合的交付边界](./images/delivery-boundary.svg)

这并不意味着两个团队从此不用沟通。订单应用若删掉主应用还在调用的函数，或者改变参数含义，仍然会把工作台弄坏。独立交付以稳定的接口为前提，不能把“可以单独上传文件”当作“随时上线都安全”。

拆分粒度也不是越小越好。查询表单、订单表格和分页器，如果每次需求都一起改、一起验收，把它们拆成三个远程应用只会增加网络请求和联调步骤。先按一个能独立承担业务责任的边界拆，比如完整的订单工作区。

### 路由懒加载、组件库和 Monorepo 各解决一部分问题

路由懒加载让访问库存页面的人暂时不下载订单页面，主要改变资源加载时机。订单代码通常仍然属于主应用这次构建，发布关系未必变化。

把订单视图封装成 npm 包，则把源码复用变成包版本复用。订单团队发布新包，使用方通常要升级依赖、重新构建并部署。若更新频率不高，这样反而更容易控制：依赖版本明确，测试和上线都围绕一个应用进行。

Monorepo 关注多个项目怎样放在同一仓库里管理，可以共享工具链、统一代码检查、按依赖关系执行构建。它既可以容纳一个单体，也可以容纳多个独立部署的微前端。反过来，多个 Git 仓库也不自动等于微前端。

`iframe` 则把另一个页面放进当前页面。它有浏览器提供的文档边界，适合嵌入相对独立的系统；同时要处理高度、路由、跨窗口通信，以及弹窗只能覆盖自身区域等体验问题。它不天然比所有方案都慢，实际成本要看加载的应用、缓存和资源。需要承载不可信页面时，应结合独立来源、`sandbox` 与最小权限设计，不能把同页面的 JavaScript 沙箱当作替代品。

先把这些问题分开，后面才不会因为后台变大，就跳过代码拆分、组件库这些成本更低的选择。

## 二、把模块联邦想成“跨构建的模块接口”

**Module Federation 让一份构建公开模块，另一份构建在运行时取得这些模块。取得之后，仍然需要应用代码决定怎样使用它。**

在普通项目里：

```js
import { mount } from './orders/app';
```

构建工具能沿文件路径找到模块，把需要的代码放入本次构建。改成：

```js
const { mount } = await import('orders/App');
```

`orders/App` 不是浏览器凭这个字符串自动找到的网络地址。构建插件识别 `orders` 这个远程别名，运行时再根据配置找到订单应用，取得它公开的 `./App`。

这里有四个角色，先认名字就够了：

| 名称 | 在例子里指什么 |
| --- | --- |
| Host，宿主 | 工作台，消费订单模块 |
| Remote，远端 | 订单构建，公开可以被其他构建使用的模块 |
| Expose，公开项 | `./App`，映射到订单应用的一个源码模块 |
| Container，容器 | 远端构建提供的模块访问入口，处理初始化与取得模块 |

一个应用可以既是 Host 又是 Remote。工作台消费订单模块，同时也可以把自己的某些能力公开给别的构建。“宿主”描述本次依赖关系，不是一种必须永久固定的项目身份。

![宿主别名、Manifest、远程容器与公开模块之间的关系](./images/federation-parts.svg)

这里的容器也不是 Docker 容器，更不是一个新的浏览器进程。远端代码最终仍然在当前页面的 JavaScript 环境里执行。加载订单函数，不等于获得 CSS 隔离、路由系统或应用卸载机制；这些要继续设计。

这也是模块联邦不局限于微前端的原因。远端可以公开一个完整应用入口，也可以只公开计算函数、组件或业务能力。把几个独立构建组成一个应用，是它可以支撑的一种架构用途。[Webpack 的概念说明](https://webpack.docschina.org/concepts/module-federation/)明确区分了本地模块与运行时加载的远程模块。

## 三、先跑通一个订单应用

### 下载并启动示例

**两组示例使用同一份订单视图，不引入 React 或 Vue，先把远程加载这件事单独看清楚。**

<a href={useBaseUrl('/downloads/module-federation-qiankun-demo.zip')} download>下载完整示例源码（含依赖锁文件）</a>

解压后，在 `micro-frontends` 目录执行：

```bash
npm ci
npm run dev
```

这个命令同时启动四个本地服务：

| 地址 | 内容 |
| --- | --- |
| `http://localhost:4300` | Module Federation 工作台 |
| `http://localhost:4301` | 可独立打开的订单应用 |
| `http://localhost:4400` | qiankun 工作台 |
| `http://localhost:4401` | 可独立打开的订单应用 |

只看一组时，也可以执行 `npm run dev:mf` 或 `npm run dev:qiankun`。先不要同时启动开发服务和后面的生产预览，它们使用相同端口。

文件主要分成三部分：

```text
micro-frontends/
├── mf/
│   ├── host/          # 模块联邦宿主
│   └── remote/        # 公开订单模块
├── qiankun/
│   ├── host/          # qiankun 主应用
│   └── remote/        # 导出应用生命周期
├── shared/
│   ├── orders-view.js # 两组示例复用的订单视图源码
│   └── shell.js       # 工作台页面与按钮
└── webpack.config.cjs
```

这个 `shared` 目录只是为了减少示例源码的重复，各个构建会分别处理引用的文件。它和稍后介绍的 Module Federation `shared` 配置不是一回事，更不会因为目录叫这个名字，就自动实现运行时共享。

### 远端公开什么

订单视图接收一个 DOM 容器和门店信息，创建表格，绑定导出按钮，并返回清理函数。它使用三条演示订单，不调用真实接口；“导出订单”只演示结果回调，不生成下载文件。

`mf/remote/app.js` 的公开入口很小：

```js
import { renderOrders } from '../../shared/orders-view';

export function mount(container, props) {
  return renderOrders(container, props);
}
```

`renderOrders` 内部的关键关系可以压缩成下面这样，完整的表格与样式见下载源码：

```js
export function renderOrders(container, { storeId, onExport }) {
  const root = document.createElement('section');
  const button = document.createElement('button');
  button.textContent = '导出订单';

  const click = () => onExport({ storeId, count: 3 });
  button.addEventListener('click', click);
  root.append(button);
  container.append(root);

  return () => {
    button.removeEventListener('click', click);
    root.remove();
  };
}
```

这里先约定清理，而不等功能堆多以后再补。主应用移除订单页时，必须知道该怎么释放订单视图。`mount` 这个名字和返回清理函数的方式，都是本文自行约定的接入接口，不是模块联邦强制要求的生命周期。

### 配置远端与宿主

下面两段摘自完整配置中的对应分支，分别放在订单构建与工作台构建的 `plugins` 中。不要把它们当成一个应用的两份重复配置。

订单构建：

```js
new ModuleFederationPlugin({
  name: 'orders',
  filename: 'remoteEntry.js',
  manifest: true,
  dts: false,
  exposes: {
    './App': './mf/remote/app.js',
  },
});
```

工作台构建：

```js
new ModuleFederationPlugin({
  name: 'workbench',
  manifest: true,
  dts: false,
  remotes: {
    orders: 'orders@http://localhost:4301/mf-manifest.json',
  },
});
```

先看名字怎样对应。宿主代码里的 `orders` 是 `remotes` 的键；地址前面的 `orders@` 用来标识远程容器；`/App` 则对应远端公开的 `./App`。本例刻意让宿主别名与容器名称相同，方便初次阅读，它们承担的角色仍有区别。

`manifest: true` 明确生成清单。`dts: false` 关闭本例不需要的类型产物处理，因为这组例子是普通 JavaScript。换成 TypeScript 项目后，应按实际工程开启并验证类型链路，不能据此认为增强版没有类型支持。

同一页会运行不同构建，还要给各自的 `output.uniqueName` 不同的值。完整示例分别使用 `mf-host`、`mf-remote` 等名称，避免不同 Webpack runtime 的全局标识冲突。

### 让宿主真正调用远端

宿主入口先保留一个异步边界：

```js
// mf/host/index.js
import('./bootstrap');
```

`bootstrap.js` 负责页面和按钮。点击加载时，关键动作只有两步：

```js
const { mount } = await import('orders/App');
dispose = mount(ui.slot, ui.props);
```

第一步拿到函数，第二步才创建界面。远端模块不需要知道宿主页面上有多少菜单，也不需要自己寻找一个全局固定 ID。主应用给它什么容器，它就在那个容器内工作。

实际示例还会在加载中禁用按钮，捕获失败，并在卸载时执行 `dispose()`。这样可以避免用户连点两次，把两份订单表格挂进同一位置。先把异步操作的所有权交代清楚，远程入口才不会只在演示时能跑。

打开 4300 页面，点击“加载订单应用”，再点订单区里的“导出订单”。工作台应显示收到门店 S001、共 3 条的导出通知。点击卸载，表格消失；再次加载，会创建新的视图。

![Module Federation 工作台加载订单并接收导出通知](./images/mf-workbench.jpg)

## 四、Manifest、remoteEntry 和 chunk 分别装什么

**Manifest 是描述信息，remoteEntry 是容器入口，业务代码通常还分布在后续的 chunk 中。成功请求一个文件，不等于整个远程模块已经可用。**

增强版示例先指向 `mf-manifest.json`。这个清单描述公开模块、远程入口、资源和共享依赖等信息，运行时据此解析后续加载。它不是订单表格本身，也不是把代码包进 JSON 再直接执行。

`remoteEntry.js` 则是实际的容器入口。取得它之后，运行时还需要初始化容器，并通过公开模块键取得相应模块。订单表格、第三方依赖以及异步内容，可能位于另外的 JS 或 CSS 文件中。

因此，Network 里可能先后出现清单、入口以及业务资源。实际请求还会受到缓存、预加载、共享策略和构建切块影响，不应把某一次请求排列当成所有项目都相同的固定协议。[Manifest 与 Snapshot 文档](https://module-federation.io/zh/guide/basic/manifest-snapshot.html)说明了清单与解析后的运行时信息之间的关系。

![从清单解析到取得模块并调用 mount 的加载过程](./images/load-sequence.svg)

### get 拿到的为什么还不是界面

从容器接口理解，取得公开模块可以概括成：

```js
// 容器访问过程示意；增强版运行时会处理这些步骤。
await container.init(shareScope);
const factory = await container.get('./App');
const moduleExports = factory();
```

这段用于说明“准备共享环境、取得模块工厂、执行后拿到导出”的层次，不是让示例再手动初始化一次。实际代码已交给增强版插件和运行时管理，另写一套初始化容易造成共享域不一致。

模块导出里可以是 `mount`，也可以是组件或其他函数。只有应用代码拿着导出去渲染，才产生界面。因此，模块成功下载、模块执行成功和订单应用挂载成功，应该分开记录。一个阶段成功，不能证明下一阶段没有异常。

### 地址对了，为什么后续资源仍然 404

最常见的情况是：远端入口能访问，业务 chunk 却发到了宿主域名。入口来自 4301，后续请求跑到 4300，说明资源基地址没有和远端部署位置对应上。

本例在 Webpack 输出中使用 `publicPath: 'auto'`，让运行时根据加载的脚本等信息确定资源路径。生产中若统一走 CDN，也可以显式指定基地址，但要同时核对清单描述、JS chunk、CSS 和图片地址。不能只给入口文件换了一个域名，就认为里面所有请求都会自动正确。

这里还有一个容易混淆的路径：`publicPath` 决定资源去哪里找，路由的 `base` 或 `basename` 决定页面地址怎样解释。修改其中一个，不会替另一个把问题解决。[Webpack publicPath 指南](https://webpack.js.org/guides/public-path/)可以用来核对自动路径与运行时赋值的适用方式。

## 五、共享依赖：怎样复用，何时不能共用

**`shared` 用于协商依赖复用，不是把所有应用的状态放到一起，也不会自动保证版本兼容。**

前面的示例没有使用 React、Vue，所以不需要为了演示模块联邦，额外制造一个共享依赖。真实的 React 项目里，工作台和订单模块可能都依赖 React。如果各自携带的实例被不恰当地混用，就可能出现 Hook、Context 或渲染器配合方面的问题。

如果两侧约定使用兼容的 React 版本，可以分别在对应构建里声明共享。下面是 React 工程的配置示意，`dependencies` 来自各自的 `package.json`；它不是要求给本例补装 React：

```js
shared: {
  react: {
    singleton: true,
    requiredVersion: dependencies.react,
  },
  'react-dom': {
    singleton: true,
    requiredVersion: dependencies['react-dom'],
  },
}
```

同样写了 `shared` 还不够，要确认依赖名、共享域、版本范围以及实际加载路径对应。别名、嵌套依赖或另外打包进去的副本，仍然可能打破“我以为只有一个实例”的假设。

![共享域中的依赖协商与单实例范围](./images/shared-scope.svg)

### singleton 约束的是哪个范围

`singleton: true` 的含义是，在相应共享域中按单版本方式使用这个依赖。它不是整个浏览器只有一份，更不是所有页面、所有 iframe 和所有共享域共用同一个对象。

若不同应用使用互不兼容的 React 主版本，不能靠加一行 `singleton` 强行变成兼容。此时要么协调框架版本，要么把接口收窄到 DOM 挂载或其他明确边界，让各自的渲染体系保持完整。跨 React 与 Vue 也一样，导入一个 Vue 组件对象并不会让 React 自动知道怎样渲染它。

这里不应简单记成“总会选最高版本”。版本是否满足要求、某个版本是否已经被加载、运行时采用什么共享策略，都会影响结果。版本一旦被使用，也不能指望后来加载的远端把正在使用的实例无缝替换掉。

增强版的[共享依赖配置](https://module-federation.io/zh/configure/shared.html)可以约束复用范围，但配置仍然需要结合依赖实际兼容性验证。减少重复下载的前提是允许复用，不能为了节省一份包就跳过兼容测试。

### 别把所有 dependencies 都塞进 shared

把整个依赖表展开进去，看起来省事，却可能把没有必要的协商、资源发现和版本关系都引入运行时。一个小工具函数在两个构建里各带一份，成本可能比维护它的跨应用共享规则更低。

优先考虑体积较大、实例身份重要或确实需要统一版本的依赖。业务接口、格式化函数这些是否共享，要看更新频率与兼容承诺，而不是看到重复就立刻改成远程调用。

`eager` 也不是“加载更快”的通用开关。它会改变共享依赖进入初始资源的方式，可能增加入口体积。遇到初始化时机的问题，应先检查异步启动边界、依赖范围和调用顺序，而不是把所有依赖改成 eager。

更不能把框架共享和业务状态共享混为一谈。两边复用了 React，订单筛选条件仍然可以是两个独立状态；两边各有自己的框架实例，也可以通过明确的接口传递门店 ID。

## 六、独立发布，究竟独立到哪一步

**模块联邦允许远端产物独立更新，但是否需要修改宿主，取决于入口映射和接口是否保持兼容。**

先做一个很小的实验。退出开发服务，构建四份生产产物，再启动本地静态预览：

```bash
npm run build
npm run preview
```

打开 4300 页面并加载订单，视图显示 `订单应用 v1`。保持预览服务运行，在另一个终端执行：

```bash
DEMO_RELEASE=v2 npm run build:remote
```

这个脚本只选择 `mf-remote` 目标重新构建，输出仍在 `dist/mf-remote`。刷新 4300 页面，再加载订单，视图应显示 `v2`。工作台构建目录不需要参与这次更新。

![只重新构建订单远端后，工作台加载到 v2](./images/mf-remote-v2.jpg)

这就是独立交付最直接的观察方式：宿主资源没有变化，兼容的远端内容变了。演示用一个版本标签来显示区别，生产里可以是新增列、修复导出问题，但对外入口与参数约定需要继续成立。

### 不刷新页面，为什么还是旧版

浏览器缓存、增强版运行时缓存以及已经执行的模块，都可能保留旧内容。卸载视图时调用清理函数，只是移除 DOM 与业务副作用，不等于删除整个模块加载系统的缓存。

因此，前面的实验要求刷新宿主页面。它证明新的一次页面启动能拿到新远端，不是在证明老页面中的模块实例会自动被热替换。若产品需要让老用户平滑切换版本，必须另做升级提示、页面刷新或应用重建策略。

qiankun 同样不是每次 mount 都重新下载全部内容。它会复用已经加载的工作，`unmount` 和完整释放也有区别。不要把“点击菜单后重新挂载”当成“已经验证了最新发布”。

### 别只发布一个 remoteEntry.js

远端发布目录是一组相互引用的产物。新的入口可能引用新的哈希 chunk，如果只把入口先传上去、业务文件还没传完，用户就会拿到一份指向不存在资源的入口。

旧文件也不能马上删。用户打开工作台时加载了旧入口，几分钟后才点开某个功能，那次异步请求仍可能要找旧 chunk。服务器已经删掉旧文件，错误就会发生在发布之后，而不是发布当时。

![上传完整版本、切换映射、观察灰度与回滚的发布过程](./images/release-rollback.svg)

一个可操作的发布顺序是：先上传新版本全部资源，验证它们能访问；再切换小范围用户的版本映射；观察加载错误和实际业务结果，最后扩大范围。入口与清单应能够重新校验，带内容哈希的资源则可以使用较长缓存。

本文静态预览故意使用 `no-store`，方便观察版本变化，不是生产缓存模板。下载源码中的 CORS `*` 也只服务于不带凭证的本地静态演示，不能照搬到需要登录的生产接口。

### 回滚也需要一份稳定的接口

假设宿主仍然调用 `mount(container, { storeId })`，订单 v2 却改成必须传 `tenant.store.id`，两边各自构建都成功，组合后仍会失败。独立发布省掉的是不必要的联合构建，不会取消兼容责任。

可以给应用接入契约单独设版本，记录必填参数、可选参数、事件、清理方式和错误行为。新增可选字段通常容易向后兼容；删除字段或改变含义，则要按不兼容升级处理。

回滚时不止要知道“刚才发的是哪个 Git 提交”，还要知道某个用户实际拿到了哪个宿主版本、订单版本和资源入口。退回版本映射，只影响后续解析；已经在页面里执行的错误代码，不会因为服务器改了指针就自动撤销。

## 七、现在换 qiankun 装同一份订单应用

**qiankun 的接入单位是子应用。主应用给出 HTML 入口和容器，子应用提供生命周期；加载、挂载和卸载围绕这个约定展开。**

模块联邦示例公开的是 `./App` 模块，qiankun 示例提供的是可以独立打开的订单页面。它们最终显示相同的表格，但主应用接入时使用的接口不一样。

打开 4401，可以单独看到订单视图；打开 4400，点击加载，qiankun 读取 4401 的 HTML 入口，发现相应资源并解析生命周期，然后把应用挂到工作台提供的区域。

![qiankun 3 通过 HTML Entry 挂载相同订单视图](./images/qiankun-workbench.jpg)

### 子应用怎样导出生命周期

本文使用 Webpack 的 Classic 脚本接入路径。qiankun 3 也支持[原生 ESM 子应用](https://www.qiankunjs.com/zh-CN/concepts/esm-sandbox)，该路径需要另行核对动态 import map 等浏览器能力，不必把所有应用都先改成旧式打包产物。

本文用 Webpack 的官方接入插件处理入口：

```js
const { QiankunWebpackPlugin } =
  require('@qiankunjs/bundler-plugin');

new QiankunWebpackPlugin({
  packageName: 'ordersQk',
});
```

它与 `html-webpack-plugin` 配合，让构建产物可以被 qiankun 正确识别。不要在此基础上再随意叠加旧教程里的 `libraryTarget`、`globalObject` 或手写全局导出。入口处理方式应按[当前 Webpack 接入指南](https://www.qiankunjs.com/zh-CN/cookbook/prepare-a-webpack-app)选择。

子应用入口先设置运行时资源路径，再导出生命周期：

```js
// qiankun/remote/public-path.js
if (
  window.__POWERED_BY_QIANKUN__ &&
  window.__INJECTED_PUBLIC_PATH_BY_QIANKUN__
) {
  __webpack_public_path__ =
    window.__INJECTED_PUBLIC_PATH_BY_QIANKUN__;
}
```

```js
// qiankun/remote/index.js
import './public-path';
import { renderOrders } from '../../shared/orders-view';

const instances = new WeakMap();

export async function bootstrap() {}

export async function mount(props) {
  const slot = props.container.querySelector('#app');
  if (!slot) throw new Error('缺少订单应用挂载节点');
  instances.set(props.container, renderOrders(slot, props));
}

export async function unmount(props) {
  instances.get(props.container)?.();
  instances.delete(props.container);
}

if (!window.__POWERED_BY_QIANKUN__) {
  renderOrders(document.getElementById('app'), {
    storeId: 'STANDALONE',
  });
}
```

`bootstrap` 做与本次挂载位置无关的初始化；门店信息等业务 props 应在 `mount` 或 `update` 中读取。qiankun 3 的 bootstrap 上下文只包含应用名称和入口这些稳定信息，不是把主应用的业务参数都传一遍。

例子按容器保存清理函数，避免把所有实例都塞进一个模块级 `dispose` 变量。两个订单窗口同时出现时，每个实例都需要自己的容器、视图和状态；一个全局变量很容易让关闭 A 的操作清掉 B。

### 主应用持有应用句柄

对应的加载代码如下：

```js
import { loadMicroApp } from 'qiankun';

const app = loadMicroApp(
  {
    name: 'orders-app',
    entry: 'http://localhost:4401/',
    container: ui.slot,
    props: ui.props,
  },
  {
    sandbox: { styleIsolation: true },
    loadTimeout: 8000,
  },
);

await app.mountPromise;
```

这里的 `container` 是实际的 `HTMLElement`，不是 `'#subapp'` 这样的选择器字符串。配置放在本次加载的第二个参数中。

`loadTimeout` 只限制加载阶段，不包含 `bootstrap`、`mount` 或 `unmount` 的执行时间。

`loadMicroApp` 返回句柄时，异步加载不一定完成；等 `mountPromise` 成功，才可以把界面状态改为“已经挂载”。示例把这个过程和按钮禁用状态放在一起，失败后显示错误，不让用户对着空白区域猜原因。

移除时则明确调用：

```js
await app.unmount();
await app.unload();
```

本例先卸载界面，再释放不再复用的实例资源。如果只是暂时切走、稍后还要复用同一实例，应根据句柄与缓存行为决定是否执行完整释放，而不是把这两步理解成同一个动作。[loadMicroApp 文档](https://www.qiankunjs.com/zh-CN/api/load-micro-app)说明了实例句柄的管理方式。

![qiankun 从入口加载到 bootstrap、mount、unmount 的关系](./images/qiankun-lifecycle.svg)

到这里可以看出差别：模块联邦例子的清理协议由我们自己制定，qiankun 则已经定义了应用生命周期。两种方式都要写清理，只是一个从模块导出开始，一个从应用契约开始。

## 八、隔离要拆成 JavaScript、CSS 和安全三件事

**模块加载成功，不代表应用之间不会互相影响；减少误干扰，也不等于可以安全运行不可信代码。**

### Module Federation 不自动隔离页面

订单模块如果写入 `window.currentStore`，或者给所有 `button` 加一条全局样式，它影响的仍然是当前文档。模块联邦处理构建间的模块访问，并没有给这个模块新建一个私有 DOM、私有全局对象或独立来源。

本文订单视图统一使用 `.orders-panel` 前缀，目的就是把示例样式控制在订单区域。实际项目可以采用 CSS Modules、明确的组件根类、Shadow DOM 等方式建立边界，但每种方式都要考虑继承、主题与弹层位置。

例如订单页的下拉菜单默认挂到 `document.body`，即使页面主体样式有根类限定，菜单也可能落在边界外。此时需要给组件库配置合适的弹层容器，而不是继续叠加选择器权重。

### qiankun 3 的默认 JS 隔离解决什么

qiankun 默认给子应用提供隔离的全局视图。子应用给自己的 `window` 写一个属性，不会简单地把这个属性发布到宿主或其他应用上。这有助于减少原本各自独立运行的应用进入同一页面后互相覆盖全局变量。

但读到宿主提供的对象，再修改对象内部字段，与给自己的全局对象赋一个新值不是一回事。Cookie、存储、网络服务等也不会因此变成各应用私有。不能把它理解成一份新的浏览器来源。

沙箱能管理一部分副作用，也无法替应用判断所有资源的生命周期。框架根节点、WebSocket、请求、Observer 和容器外的节点，仍应由应用明确释放。具体边界见[JavaScript 隔离说明](https://www.qiankunjs.com/zh-CN/concepts/js-sandbox)。

### qiankun 3 的 CSS 隔离不等于双向隔离

本文开启的配置是：

```js
sandbox: {
  styleIsolation: true,
}
```

qiankun 3 使用原生 CSS `@scope` 把子应用规则限制在应用容器范围，默认并不开启。它没有把整个应用搬进 Shadow DOM；宿主样式、继承属性和共享 CSS 变量仍可能影响里面的内容。

所以“子应用的红色按钮不再污染主应用”，不代表“主应用的全局字体和 reset 永远不会影响子应用”。两件事方向不同。挂到容器外的弹窗，也不会自动获得容器内的作用域样式。[样式隔离文档](https://www.qiankunjs.com/zh-CN/concepts/style-isolation)还列出了字体、动画和动态样式处理的限制。

启用前要核对浏览器对 `@scope` 的支持。样式隔离路径与原生 ESM 路径有各自的浏览器要求，不能只测试“HTML 能打开”就认为所有能力都兼容。以[当前浏览器支持表](https://www.qiankunjs.com/zh-CN/guide/browser-support)为准，不再按旧文章宣称支持 IE。

### 两种方案都只应加载可信代码

远程地址代表一份会在产品页面里执行的程序，不是普通展示素材。把入口域名和发布权限交给另一个团队，就需要同时约定审核、发布记录、回滚和异常处理。

Module Federation 没有自动提供安全隔离；qiankun 的隔离也主要用于可信应用之间减少意外干扰。若业务要执行第三方不可信内容，应重新评估独立来源与浏览器隔离边界，不能只因为配置里有 `sandbox` 这个词就放行。

CORS 允许读取资源，和授权访问业务数据也是两回事。远端按钮被隐藏、菜单被限制，都不能替代后端对门店与操作权限的检查。

## 九、通信、路由与卸载，决定拆完后好不好维护

### 传递业务能力，少共享内部对象

**主应用与子应用可以共享必要的业务契约，尽量不要共享彼此的内部实现。**

示例只传入：

```js
{
  storeId: 'S001',
  onExport(result) {
    // 主应用接收结果，更新自己的通知区域。
  },
}
```

订单视图知道自己属于哪家门店，完成操作后通知工作台。它不需要导入工作台内部的 Store，也不需要知道工作台怎样展示消息。

这层约定还可以继续收窄：由主应用提供打开新页、记录埋点或获取当前上下文的能力，但不要把整套内部服务对象原样交出去。传得越多，远端越容易依赖宿主的私有结构，表面上的独立构建就会退化成运行时紧耦合。

事件总线也不是天然更解耦。把回调改成字符串事件名，只是换了一种调用方式，事件内容、订阅时机和退订责任仍然要约定。跨团队事件至少写清事件名、字段、触发条件和兼容规则；不要靠“大家都知道这个事件”维护系统。

若涉及登录与权限，明确谁维护会话、谁负责续期、怎样让子应用获取必要身份。不要为了演示通信，直接把长期有效的凭证到处存储。页面层可以负责体验，授权边界仍在后端。

### 路由由谁解释，要在接入前说清楚

模块联邦没有规定路由。工作台可以把 `/orders/*` 交给订单模块，也可以只加载一个卡片。订单应用若自己启动路由，必须确认使用的路径前缀，以及浏览器后退、刷新和深链接由谁处理。

qiankun 可以手动加载，也可以通过 `registerMicroApps` 和 `start()` 按 URL 激活应用。本文使用手动方式，是为了把加载与卸载看得更清楚，不代表 qiankun 只能做页面里的小组件。

如果改成按路由接入，qiankun 3 的配置形态如下，代码表示另一种接入方式，不要再和前面的手动加载同时控制同一个区域：

```js
registerMicroApps([
  {
    name: 'orders-app',
    entry: 'http://localhost:4401/',
    container,
    activeRule: '/orders',
    configuration: {
      sandbox: { styleIsolation: true },
    },
  },
]);
start();
```

`activeRule` 决定什么时候激活应用，不能代替子应用内部路由的前缀设置。路由容器还必须在注册期间保持稳定，不能随着宿主组件的重新渲染，被换成另一个看起来相同的节点。[路由注册 API](https://www.qiankunjs.com/zh-CN/api/register-micro-apps)给出了当前约束。

开发服务器的 history fallback 只保证本地刷新能返回 HTML。生产部署还要让正确的路径回到正确的应用入口，同时避免把不存在的 JS 请求也回退成 HTML；否则浏览器报语法或 MIME 错误，容易被误判成模块联邦配置错误。

### 卸载不只是把一块 DOM 清空

把容器 `innerHTML` 设为空，只能移除眼前的节点。定时器、全局监听、订阅或网络连接可能仍在运行；下次挂载以后，就出现重复回调、重复请求和状态串线。

模块联邦入口可以返回 disposer，也可以导出明确的 `unmount`；qiankun 则把 `unmount` 纳入生命周期。无论走哪条路，都要让创建和释放对应：在哪次 mount 创建的路由、状态、观察器和连接，就在哪次 unmount 释放。

异步加载还会带来另一类问题。用户打开订单后马上切走，远端稍后才加载完成，如果旧回调继续操作容器，就可能把界面插回已经关闭的页面。示例通过禁用交互，把最小演示的操作串行化；实际路由中还要取消业务请求、校验本次挂载是否仍有效，并处理迟到的结果。

“防止迟到结果影响当前页面”和“取消已经执行的 JavaScript”也不同。前者可以通过挂载标记或版本号判断，后者并不能靠一个取消按钮把已经执行的模块追溯撤回。

## 十、加载失败和性能，别等上线后才补

### 让失败停在订单区域

**订单远端不可用时，工作台应保留导航、说明失败原因，并给用户一个可执行的恢复办法。**

本例捕获加载异常后，在工作台操作区提示检查远端服务，恢复后刷新重试。主应用本身仍然显示，用户不会只看到一整页空白。

![远端资源不可用时，工作台保留页面并显示加载失败](./images/mf-load-error.jpg)

生产中可以进一步提供重试、切回已验证版本或暂时关闭入口，但每种处理都要区分失败阶段。一次网络超时可以有节制地重试；模块执行已经抛错、挂载只完成一半时，先要清理残留，不能把同一个副作用反复执行。

也要注意有些失败会被运行时缓存。恢复服务器后，重新调用原来的 import，不一定等于一次全新的加载。本文选择刷新恢复，是为了给最小例子一个明确、可验证的边界，没有把“无限重试”包装成容错。

排查时按资源链路看，比反复修改插件配置有效：

| 现象 | 优先检查 |
| --- | --- |
| 清单或 HTML 入口失败 | 地址、状态码、CORS、CSP、网络 |
| 入口成功，业务 JS 404 | 资源基地址、版本目录、是否删了旧 chunk |
| 返回 200，仍报语法或 MIME 错误 | 是否把缺失资源回退成了 HTML |
| 找不到公开模块或生命周期 | exposes 键、导出方式、插件与版本是否对应 |
| JS 已执行，区域仍然空白 | 容器、框架渲染、路由和 mount 中的异常 |
| 切换后越来越慢 | 重复挂载、未清理监听与连接、持续运行的离屏内容 |

跨来源资源不能只检查入口请求。增强版读取 Manifest，qiankun 读取 HTML 和相关资源，都要考虑 CORS；浏览器最终执行脚本、加载样式时，还要满足宿主页面的 CSP。

qiankun 3 的脚本求值器不依赖 `eval` 或 `new Function`，不能再笼统地说它必须开启 `unsafe-eval`。但它的相关执行路径会使用 Blob URL，原生 ESM 还涉及动态 import map，仍需按[当前 CSP 要求](https://www.qiankunjs.com/zh-CN/guide/csp-requirements)验证。开发工具或业务依赖自身使用 eval，则是另一件事。

### 先测用户何时能操作

拆成微前端，既可能减少某一入口不需要下载的代码，也可能多出清单、容器、重复依赖和协调成本。不能因为“按需加载”，就直接下结论说首屏一定更快。

把测量起点放在用户进入订单区，终点放在表格与主要按钮可用。分别记录冷启动、浏览器有缓存、同一页面再次挂载，以及弱网失败后的恢复。入口文件下载完成只是中间阶段。

有多个远程区域时，优先加载当前需要的应用，再考虑为高概率的下一步做预加载。把全部子应用提前拉下来，可能把懒加载省下的资源又一次性花掉；预加载也不等于应当提前挂载并运行动画、定时刷新和连接。

qiankun 3 已有流式 HTML 资源发现等加载处理，不应继续照抄 2.x 的预取策略。先检查缓存、资源大小、重复挂载和入口内容，再按[加载优化指南](https://www.qiankunjs.com/zh-CN/cookbook/optimize-loading)测量。本文没有在网络、设备与功能都不同的情况下比较两组示例的耗时，也不给出“谁快几倍”的数字。

## 十一、放在同一张表里，再看区别

**Module Federation 更接近跨构建的模块连接层；qiankun 更接近子应用的运行与调度层。两者有交集，但没有完全覆盖彼此。**

| 问题 | Module Federation Enhanced | qiankun 3 |
| --- | --- | --- |
| 从哪里接入 | 公开模块、Manifest 或远程容器入口 | 子应用 HTML 入口 |
| 本文拿到什么 | 模块导出，自己约定 mount 与清理 | 管理生命周期的 MicroApp 句柄 |
| 复用粒度 | 函数、组件、完整应用入口都可以 | 以可挂载应用为主要接入契约 |
| 应用什么时候出现 | 宿主代码或配套应用桥接方案决定 | 手动加载，或按 URL 激活 |
| 依赖共享 | 提供 shared 协商与运行时能力 | 不等同于模块联邦的 shared 协议 |
| 默认 JS 隔离 | 不自动提供应用沙箱 | 提供子应用全局视图隔离 |
| CSS 隔离 | 基础模块加载不能替代 CSS 边界设计 | 可选原生 @scope，有明确范围限制 |
| 技术栈混用 | 模块可加载，渲染还需桥接 | 子应用遵守生命周期，内部技术栈可独立 |
| 独立发布 | 入口、资源和模块契约需要兼容 | 入口、资源和应用契约需要兼容 |
| 安全边界 | 不用于隔离不可信代码 | 同样不用于隔离不可信代码 |

“模块联邦一定比 qiankun 更细，qiankun 只能整页切换”也不准确。模块联邦可以公开整个应用的挂载入口，qiankun 的 `loadMicroApp` 可以用于卡片、弹窗或标签内容。应比较具体的接入契约和团队需要承担的工作，而不是用页面面积判断技术类别。

增强版还提供应用 Bridge、运行时插件等配套能力，可以进一步承担应用集成的工作。不能把本文自行约定的最小挂载接口，当成整个 Module Federation 生态的能力上限；也不能把生态中存在的插件，说成所有基础配置都会默认开启。

## 十二、回到门店项目，怎样做第一轮选择

**先选一个可以独立负责的业务区，验证交付与回滚，再决定要不要扩大拆分。**

如果平台和订单都由同一小组维护、每次需求一起验收，先把代码边界、懒加载和测试做清楚，通常比搭一套远端版本平台更有收益。要解决的只是公共按钮复用，组件包也可能足够。

如果几个应用使用接近的框架与工具链，确实需要跨应用复用业务组件、函数或应用入口，可以从 Module Federation 开始。它把可复用单元暴露得比较直接，但仍要安排路由、样式、状态和清理的接入约定。

如果已有多个能独立运行的应用，希望把不同技术栈的工作区接进统一后台，qiankun 的 HTML 入口、生命周期和隔离机制值得评估。先验证入口资源、框架适配、弹层与目标浏览器，尤其不要把已有的 2.x 方案当成不需要改造就能升级到 3.0。

也可以组合两者，比如 qiankun 负责应用装卸，一个子应用内部再通过模块联邦消费业务模块。但每多一层，就多一层资源地址、版本、共享与错误排查关系。没有实际需求，不必在第一轮就叠满。

第一轮试点可以限定为订单工作区：只传门店 ID 与明确回调，做一个独立发布实验；让远端失效，确认工作台仍能使用；切走再回来，确认视图没有重复；保留两个版本，实际走一次回滚。生产日志至少带上宿主与远端的真实版本，便于定位组合问题。

这些检查通过以后，再考虑让库存或会员加入。微前端的收益最终要落到“谁能独立完成什么、发生问题谁能恢复”上。页面拆开只是起点，交付责任与运行边界清楚，独立发布才有意义。

## 延伸阅读

- [Module Federation 官方文档](https://module-federation.io/zh/guide/start/)：增强版能力与使用入口。
- [Webpack 模块联邦概念](https://webpack.docschina.org/concepts/module-federation/)：基础远程模块与容器机制。
- [增强版 Runtime](https://module-federation.io/zh/guide/runtime/index.html)：运行时注册与加载的另一条接入路径。
- [qiankun 3 官方文档](https://www.qiankunjs.com/zh-CN/guide/what-is-qiankun)：当前应用接入与运行模型。
- [qiankun 2.x 迁移指南](https://www.qiankunjs.com/zh-CN/cookbook/migrate-from-2x)：旧配置与接口的替换关系。
