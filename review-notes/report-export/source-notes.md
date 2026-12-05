# 报表导出文章核对记录

正文：`blog/2026-11-11-crud-beyond-report-export.md`。本仓库是文章站点；订单表、接口和后台任务为教学设计，不是现有业务服务。

- Apache POI SXSSFWorkbook 官方 API：行窗口、临时文件及版本相关的清理方法。
- PostgreSQL Transaction Isolation：同一可重复读事务中查询共享快照。
- SQL 使用命名参数，Java 示例只实现工作簿写入，调用方负责查询、事务和输出流；原稿未运行 Java 与数据库集成测试。
- Docusaurus 构建用于检查文章编译和站内链接。

2026-12-05：新增 5 项 Java 文件写入/回读及核对测试，全部通过；数据库查询和完整后台任务仍未集成验证，见 `../recent-five-2026-12-05/source-notes.md`。
