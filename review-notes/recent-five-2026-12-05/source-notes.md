# 最近五篇文章核对记录（2026-12-05）

## 范围

按站点博客列表顺序检查：ChatGPT 手册、Mockito、减少用户操作（15 案例与 57 项检查）、Spring 消息订阅与事务传播、报表导出。未改动第六篇开闭原则及其他已有改动。

## 文字与实现

- 每节先给结论，长代码和次要说明折叠。删除无出处的效率百分比、夸张判断和重复结语；保留具体场景、边界和失败后的处理。
- Mockito：更正 EasyMock 的 andReturn 写法与默认顺序策略，补充默认 Answer、严格检查、spy 的实际调用及 Java 版本要求。
- Spring：保留 4 × 3 的十二种组合；区分事务传播、同步回调和最终一致性。Outbox 消费改用唯一键插入处理重复，不用 INSERT IGNORE 忽略其他数据错误；明确 MySQL 与 PostgreSQL 异常后的事务差异。
- 报表：SXSSFWorkbook 显式 dispose 临时文件；游标未严格递增时终止，避免循环读取相同批次；保留金额写成十进制文本的口径。
- 交互演示：修复筛选条在滚动容器之外造成的无效吸顶对照，分类/排序/价格条件现在真正筛选列表；修复清空草稿后重新写入、存储错误无反馈、快改浮层未关闭及折后价丢失小数。通知轮播改为手动切换，避免无法暂停的自动运动。
- 手册：保持 ChatGPT / Codex 的层级及用户纠正；新增 MCP 与 Skill / Plugin 区别、Figma 官方插件安装、CLI / TOML 配置、远程与本地服务边界，以及设计、实现和审核的提示词。

## Java 检查

命令（仓库根目录）：

```sh
mvn -f review-notes/recent-five-2026-12-05/verification/pom.xml test
```

Java 21.0.8；编译目标 Java 17。JUnit 5.11.4、Mockito 5.14.2、Spring 6.2.14、H2 2.3.232、Apache POI 5.2.5。

共 17 项通过、0 失败、0 错误、0 跳过：LoginServiceTest 1 项，MockitoBehaviorTest 3 项，ReportExportTest 5 项，SpringTransactionsTest 8 项。Surefire XML 是截图结果的数据来源，HTML 报告仅把实际结果排版展示。

未验证真实 MySQL / PostgreSQL 锁、MQ 网络故障、分布式事务或大数据量性能。文章中的数据库查询、API 和后台任务仍为教学设计，不是本站运行中的业务后端。

## 图片来源

- reduce-ops-01.jpg 至 reduce-ops-15.jpg：浏览器实际运行文章现有 React 组件的截图；用临时页面逐个展示，截图后删除该临时路由。第 3 张展示列表滚动后筛选条吸顶，第 6 张展示实际保存并恢复的样例草稿。
- mockito-tests.jpg、report-export-tests.jpg、transaction-tests.jpg：实际 Surefire XML 报告展示页截图；分别为 4、5、8 项检查。
- figma-plugin-official.jpg：截取 Figma 官方远程安装文档中的 codex-plugin.png 插图；不是本机安装完成的截图。未给用户账号安装插件或发起授权，未修改 ~/.codex/config.toml。
- 手册其余素材来源和限制见 ../chatgpt-handbook/media-sources.md。未绕过原生客户端自动化限制；本轮没有新增原生应用截图。

## 官方资料

- https://easymock.org/user-guide.html
- https://javadoc.io/doc/org.mockito/mockito-core/5.14.2/org/mockito/Mockito.html
- https://github.com/mockito/mockito
- https://docs.spring.io/spring-framework/reference/data-access/transaction/event.html
- https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/event/TransactionalEventListener.html
- https://poi.apache.org/apidocs/dev/org/apache/poi/xssf/streaming/SXSSFWorkbook.html （以实际测试的 5.2.5 资源清理方式为准）
- https://ant.design/components/cascader/
- https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event
- https://pages.nist.gov/800-63-4/sp800-63b.html （密码规则演示不作为新建系统的推荐安全策略）
- https://learn.chatgpt.com/docs/extend/mcp
- https://learn.chatgpt.com/docs/developer-settings
- https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/
- https://developers.figma.com/docs/figma-mcp-server/local-server-installation/
- https://developers.figma.com/docs/figma-mcp-server/tools-and-prompts/
- https://developers.figma.com/docs/figma-mcp-server/write-to-canvas/

Figma CLI 参数另经本机 codex mcp add --help 与 codex mcp login --help 检查；未实际连接，授权与文件读写未做端到端验证。

## 站点验证

最终 npm run build、npm run typecheck 和 git diff --check 通过。五篇文章的本地图片引用均存在，details 标签成对，桌面浏览器页面无横向溢出。长说明默认折叠；57 个 UX 检查项由 56 个 ChecklistDemo 和 1 个 ShareableModalDemo 组成，未删减。手册内置 / 命令仍为 28 条。

浏览器实际核对了草稿输入、自动保存、重新打开恢复、清空后不再恢复，列表内部滚动时筛选条保持可见，以及分类菜单对列表结果生效。截图中折后价为 299 × 0.85 = 254.15 元。Figma 插图已加载，并核对新增三节的页面排版。未执行 Figma 用户授权或设计稿写入。
