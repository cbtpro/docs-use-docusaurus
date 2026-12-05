# Spring 消息订阅指南维护记录

核对日期：2026-11-18（Asia/Shanghai）。

## 维护位置

- 仓库：/Users/pe7er/Developer/github/docs-use-docusaurus
- 工作分支：main；开始时 HEAD：e2e53755259ea539eca0c1c99b37867d750acc32。
- 正文：/Users/pe7er/Developer/github/docs-use-docusaurus/blog/2026-11-18-spring-message-subscription-transactions/index.md
- 资源：正文同目录 images/，共六张 SVG。
- 路由：/blog/spring-message-subscription-transactions-consistency/
- 图形维护入口：/Users/pe7er/Developer/github/docs-use-docusaurus/review-notes/spring-message-subscription-transactions/render-diagrams.py

沿用 blog 的日期目录、index.md、文章内 images/、authors/slug/description/tags 元数据与摘要分隔约定。使用已有 spring/java/后端/架构标签；博客自动收录，无需修改教程侧边栏。未修改站点配置或依赖。

## 原材料与章节对应

源对话：6afc3181-f6b4-83e9-979b-0de876b6c805，标题“编写唐宫写实提示词”。本次通过 read_thread 读取完整可用历史，并非只根据缓存预览重写。

| 内容 | 原消息 | 维护结果 |
| --- | --- | --- |
| 完整指南第 1–4 章 | b9e9881a-7c74-4639-8c55-66aee5359a6a | 保留第 1–4 章，增加四类订阅 × 三类目标的明确矩阵 |
| 完整指南第 5–14 章、代码与参考 | cbeeb4e1-1761-4d90-9ee5-f550c3daf63c | 保留全部章节、18 段原 Java/SQL 代码（消费消息类型有说明性修正）及 10 个原参考链接 |
| 十二种组合详解 | aff5efa2-0432-4e1a-b112-18f7251a3260 | 合入第 4.2–4.5 节，保留同步总线、线程池、事务回调等额外代码 |
| 同步 / 异步事务边界 | 0639b7ac-65a9-4979-a552-0bd5db89342c | 根据原文内容制作 transaction-boundaries.svg |
| 五张 Mermaid 流程图 | 975f228d-123d-4c79-9e3f-365698987bd5 | 转为五张随文 SVG，补充提交失败、重试与补偿边界 |

原回答中的平台引用标记改成普通 Markdown 链接，去掉对话引导语和旧交互占位内容。主要事实以 Spring 事务与事件文档、Spring Kafka Transactions、RabbitMQ Confirms、RocketMQ Transaction Message、Redis Pub/Sub/Streams 官方资料以及 Microservices.io Outbox/Saga 模式资料核对；原链接全部保留，另增 TransactionalEventListener API 链接。

## 技术修正与示例边界

- 单独 @Async 不保证提交后执行；需要与 AFTER_COMMIT 组合。异步也不会自动开启 T2。
- 本地 OrderCreatedEvent(Long orderId) 与跨服务 OrderCreatedMessage(Long eventId, Long orderId) 分开，修复原消费示例读取不存在的 eventId() 的问题。
- Outbox 工厂和 Mapper 为示意接口，需实现完整 payload、状态、时间与稳定事件 ID；明确 INSERT IGNORE 的其他警告不能被误判为重复。
- 增加事务同步回调的活动事务检查、异步配置、rollback-only 和 REQUIRES_NEW 连接资源说明。
- 补偿操作本身可能失败，支付结果未知要先查询，不把业务补偿画成原事务回滚。
- 示例省略 import、实体和 Mapper，未宣称复制整篇即可运行；适用命令式事务，响应式事务另有上下文模型。

## 验证结果

- npm run build：通过；产物包含正文路由、博客列表和六张图。
- 内容核对：14 个主章节、12 种组合、30 段 Java 和 2 段 SQL。原指南全部 18 段 Java/SQL 均保留，唯一有意调整是消费参数消息类型。
- 外部链接：正文全部 11 个不同 URL 均实际 GET 返回 HTTP 200，无重定向到其他 URL。
- 本地页面：14 章可见，正文目录锚点无缺失，六张图均加载成功。
- 图形：逐张查看渲染结果，并检查 SVG 文字未越过画布或节点框。
- 手机宽度 390px：页面宽度与滚动宽度均为 390px，无整页横向溢出；同时检查桌面首屏。
- git diff --check：通过；新增文章及 SVG 另做了内容与渲染检查。
- 未运行 Java、MySQL 或消息中间件集成测试，文中代码仍为教学片段。
- 构建提示来自已有文章的未定义标签、缺摘要分隔，以及过期 Browserslist 数据；本篇使用的标签已定义。

仓库开始时已有 blog/tags.yml 修改、多篇未跟踪文章、组件和 review-notes；均保留。本次只新增本文目录与对应维护记录，未提交、推送或部署。
