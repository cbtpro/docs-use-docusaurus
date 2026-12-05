---
title: CRUD 之外 - 怎么写一个报表导出功能
authors: [cbtpro]
slug: report-export
description: 以订单明细和每日销售为例，用 Spring Boot 和 MyBatis-Plus 分批取数、分层计算，检查结果后再交付文件。
tags: [crud, 后端, 数据管理, java, spring]
---

订单列表加一个「导出」，最直接的写法是去掉分页，把查出来的订单写进 Excel。选了二十条订单时，这样写很快就能交付。

到了月底，用户可能要导出几十万行。查询还没跑完，网关就可能超时；用户再点一次，后台又跑一遍。订单明细还只是把数据写出来。要是再加一张每日销售报表，某天的退款金额不对，还得知道是漏查了退款，还是汇总时算错了。

{/* truncate */}

## 先把导出范围说清楚

**选中 ID 和筛选条件都要在服务端重新校验，导出沿用行权限和脱敏规则。**

以订单明细为例，页面可以同时提供「导出选中订单」和「按当前筛选导出」。前者传选中的订单 ID，后者传日期、状态等筛选条件，都由服务端重新查询。报表列由后端定义，前端只提交允许选择的列名或报表类型。

列表和导出可以复用筛选规则、行权限及字段脱敏规则。导出自己的查询只取报表需要的列，也可以使用适合批量读取的顺序。比如页面按更新时间排序，报表按订单 ID 导出；如果顺序会影响使用，就在页面上说明，或者让导出采用同样的排序并补上唯一的排序键。

用户没有任何可访问的门店，就返回空报表。勾选了订单也一样，服务端按订单 ID 和门店权限一起查。空集合的处理见[空集合查询条件的越权陷阱](./2026-10-26-crud-beyond-defensive-programming.md)。

## 小报表直接下载，大报表交给任务

**能在请求时限内生成的小文件直接下载；范围大、耗时不稳定的导出，提交后台任务后再取结果。**

像「导出选中的二十条订单」这种有明确上限、能在请求时限内完成的操作，同步生成就够了。服务端完成校验和生成，再返回文件。需要在生成失败时返回明确的错误，就先把文件写到受限的缓冲区或临时文件；一旦开始返回响应体，后续失败通常只能中断下载。

筛选范围大、生成耗时不稳定的报表走后台任务。用户提交后拿到任务 ID，可以离开页面，文件生成后再回来下载。同步上限根据实际查询耗时、行宽、并发量和网关时限压测得出；同样是一万行，导出几列文本和导出几十列带样式的数据，开销可以差很多。

| 操作 | 接口示例 | 返回内容 |
| --- | --- | --- |
| 创建任务 | `POST /api/report-exports` | `202 Accepted`，附任务 ID 和状态查询地址 |
| 查询任务 | `GET /api/report-exports/{id}` | 状态、已写行数、失败原因或有效期 |
| 下载文件 | `GET /api/report-exports/{id}/file` | 校验权限后返回文件或短时下载地址 |

状态先做 `QUEUED → RUNNING → SUCCEEDED / FAILED`，有取消和过期的需求再分别加 `CANCELLED`、`EXPIRED`。查询任务时，没有可靠的总行数就显示「已写入 32000 行」，没必要为了进度条再跑一次昂贵的 `COUNT(*)`。

## 用订单 ID 分批取数

**用稳定且唯一的排序键推进游标。需要导出同一时刻的数据时，还要单独确定快照或数据版本。**

订单 ID 全局唯一、不可修改时，可以用它作为游标。第一页省略 `id > :last_id`；后面每页都以上一批最后一条的 ID 作为起点。本文用 Spring Boot 3、MyBatis-Plus 和 PostgreSQL。项目需要 `mybatis-plus-spring-boot3-starter` 和 PostgreSQL JDBC 驱动；从 MyBatis-Plus `3.5.9` 起，分页插件还需要单独引入同版本的 `mybatis-plus-jsqlparser`。已有拦截器配置时，把分页插件放到现有拦截器链末尾。参见 [MyBatis-Plus 分页插件文档](https://baomidou.com/en/plugins/pagination/)。

<details>
<summary>查看 Java 实现</summary>

```java
import com.baomidou.mybatisplus.annotation.DbType;
import com.baomidou.mybatisplus.extension.plugins.MybatisPlusInterceptor;
import com.baomidou.mybatisplus.extension.plugins.inner.PaginationInnerInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class MybatisPlusConfig {

    @Bean
    MybatisPlusInterceptor mybatisPlusInterceptor() {
        var interceptor = new MybatisPlusInterceptor();
        interceptor.addInnerInterceptor(new PaginationInnerInterceptor(DbType.POSTGRE_SQL));
        return interceptor;
    }
}
```

</details>

示例沿用项目中映射到 `orders` 表的 `OrderEntity`，用到 `id`、`orderNo`、`totalAmount`、`tenantId`、`storeId` 和 `createdAt` 字段的 getter；其中 `createdAt` 示例采用 `OffsetDateTime`，金额采用 `BigDecimal`。把 Mapper 放在 Spring Boot 应用的扫描范围内，或通过 `@MapperScan` 显式指定。任务执行时，用注入的 Mapper 和服务端解析出的权限范围创建 `OrderPageQuery`，再把它传给下文的写入器：

<details>
<summary>查看 Java 实现</summary>

```java
import java.time.OffsetDateTime;
import java.util.List;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Mapper;

@Mapper
interface OrderMapper extends BaseMapper<OrderEntity> {}

record OrderPageQuery(
        OrderMapper mapper,
        long tenantId,
        List<Long> allowedStoreIds,
        OffsetDateTime fromTime,
        OffsetDateTime toTime
) implements OrderReportWriter.PageReader {

    @Override
    public List<OrderReportWriter.OrderRow> readAfter(Long lastId, int limit) {
        if (allowedStoreIds.isEmpty()) {
            return List.of();
        }
        if (limit < 1) {
            throw new IllegalArgumentException("批大小必须为正数");
        }

        var query = Wrappers.<OrderEntity>lambdaQuery()
                .select(OrderEntity::getId, OrderEntity::getOrderNo, OrderEntity::getTotalAmount)
                .eq(OrderEntity::getTenantId, tenantId)
                .in(OrderEntity::getStoreId, allowedStoreIds)
                .ge(OrderEntity::getCreatedAt, fromTime)
                .lt(OrderEntity::getCreatedAt, toTime)
                .orderByAsc(OrderEntity::getId);

        if (lastId != null) {
            query.gt(OrderEntity::getId, lastId);
        }

        var page = new Page<OrderEntity>(1, limit, false);
        return mapper.selectPage(page, query).getRecords().stream()
                .map(order -> new OrderReportWriter.OrderRow(
                        order.getId(), order.getOrderNo(), order.getTotalAmount()))
                .toList();
    }
}
```

</details>

每次都用 `Page(1, limit, false)`：页码固定为 `1`，只从游标之后取一批；最后一个参数关闭总数查询。下一批由 `lastId` 推进，页码不递增。

时间范围用左闭右开：导出某个月，就从当月第一天到下月第一天，先按业务时区算好边界，再转换成数据库使用的时间类型。参数由数据库驱动绑定。门店集合为空时直接返回空报表；门店数量很大时，可用权限关系表做连接或 `EXISTS`，避免把几千个值塞进 `IN`。索引结合实际筛选和排序，用 `EXPLAIN` 看查询计划。

游标能避免越翻越深的 `OFFSET`，但数据口径要另外处理：

- 普通运营明细可以约定按任务执行时读取的结果导出，并说明生成期间订单更新可能影响结果。
- 要求同一次导出前后一致时，PostgreSQL 可在同一个只读 `REPEATABLE READ` 事务中分批查询。快照取自该事务第一条非事务控制语句；每批另开事务就没有这个保证。长事务会占用连接，并可能延迟旧版本回收。
- 财务对账要按结账时的数据复现，可以直接导出已冻结的账期明细或有版本的报表数据。只保存筛选条件、记录最大 ID，或者固定一批订单 ID，都无法冻结金额和状态。

## 汇总报表先确定每一行代表什么

**先确定日期、人员等维度及计算口径，再写查询和汇总。**

订单明细是一行一张订单。换成「每日销售报表」，一行就是一个日期；换成「人员业绩报表」，一行就是一个人员。日期和人员是**维度**，某一天、某个人是这个维度下的一个值。如果一行要表示某个人在某天的业绩，行键就是 `(日期, 人员 ID)`。订单量、实收金额和退款金额则是按这个行键计算出来的**指标**。

先定行键，再定指标。比如「每日销售」要先说清按下单日还是支付日归属，退款算在退款当天还是冲回原订单日期。没有订单的日期是否要显示，也会影响取数方式：如果要补零，应先生成报表范围内的日期列表，再把计算结果填进去。人员报表同理，用人员 ID 分组，同名人员各算一行。

先算 11 月 1 日，把订单数、实收和退款都对回明细，再扩到整个月。取数时按日期区间或人员 ID 集合分批查，拿到一批后再按行键分别计算。一百个人各出一行，数据库可以分几批查完。

如果原 SQL 同时连接订单、支付和退款明细，先检查连接会不会把记录乘起来：一笔订单有两条支付和三条退款，直接连接可能得到六行，再求和就错了。可以先把支付和退款各自汇总到订单粒度，再按日期或人员聚合；复杂的计算也可以分批取数，放到应用层或离线任务中完成。

单表的 `GROUP BY` 可以先交给数据库。遇到连接后行数暴涨、排序落盘，或相同小计反复重算时，再试着拆开。用同一批数据核对结果后，比较从开始查询到文件生成的耗时，再看数据库扫描、应用内存和临时盘开销。

## 把取数、清洗和汇总拆开

**取数负责权限和数据范围，清洗统一单位与空值，汇总只处理已经明确口径的数据。**

11 月 1 日的合计不对时，可以先对门店小计，再往前查支付和退款明细。每一步写一份临时文件，核对时可以只重跑出问题的那一层：

| 阶段 | 做什么 | 临时产物 |
| --- | --- | --- |
| 取数 | 按业务日期和权限读取订单、支付、退款，保留核对所需的源记录 ID | `01-source.jsonl` |
| 清洗 | 统一时区和金额单位，处理重复记录；无法处理的记录单独保存原因 | `02-clean.jsonl`、`02-rejected.jsonl` |
| 门店小计 | 先按订单归并支付和退款，再按门店计算订单数、实收和退款 | `03-store-totals.jsonl` |
| 日汇总 | 汇总当天各门店的小计，产出这个日期对应的一行 | `04-report-rows.jsonl` |

一批日期可以共用一份阶段文件，每条记录保留日期或人员 ID。`JSONL` 便于逐行查看，文件太大就按批切分。以后加区域汇总，也给这一层留一份可单独核对的结果。

每层写完后记录任务 ID、执行批次、维度范围、数据快照或版本、口径版本、输入输出行数和失败原因。读下一层前确认上一层已经完整写入，失败重试时用新的尝试目录，避免读到半份文件。调试时就能回答两个具体问题：哪一天从哪一层开始算错，以及用原来的输入重新跑这一层会得到什么结果。

中间文件同样可能包含敏感数据，要放在私有目录或私有对象存储，限制访问、大小和保留时间。多层报表需要追查时保留各层文件；普通任务也可以在成功后尽快清理原始和清洗文件，只保留统计信息和必要的核对产物。

### 一份结果，多种交付方式

计算层最终交付的是带行键、指标、数据版本和口径版本的结果。输出层读取这份结果：

- **Excel**：生成工作表、列头、金额格式和合计展示。
- **Word**：把同样的指标放进报告模板，生成表格或摘要。
- **网页**：先将结果写入可分页查询的结果表，页面按任务或报表版本读取，翻页时不用重新算整份报表。
- **数据湖**：写入约定的表结构和分区，供后续分析使用，并保留版本以便核对。

测试也可以按层写。给清洗层一组含重复支付、跨时区和退款的数据，核对清洗后的明细；给聚合层一份固定的清洗文件，核对门店小计和日期合计；最后给 Excel 输出层一份结果，检查列名、数字格式和分页或拆表规则。某个日期金额不对，就先从该日期的中间文件往前找。将 Excel 换成 Word 或网页时，可以沿用已经核对过的计算结果。

## 分批写入 Excel

**SXSSF 可以把已写行刷到临时盘；行窗口限制的是可访问的行，不是整个工作簿的内存。**

需要格式、日期列或多个工作表时，用 `.xlsx`。只交换平铺数据时，可以提供 `CSV`，并约定字符编码、分隔符、日期和小数格式。CSV 应交给支持引号和换行转义的库写；如果用户用电子表格打开，还要处理不可信文本被识别为公式的问题。给字段加 CSV 双引号只能完成语法转义，不能阻止公式解释。需要保留原始文本又面向 Excel 用户时，优先用 `.xlsx` 的字符串单元格。

写 Excel 用 Apache POI 的 `SXSSFWorkbook` 逐批写入。调用方提供打开的输出流和分页查询函数；查询函数负责使用上述条件并按 ID 升序返回，空批次代表结束。这里把金额按十进制字符串保存，保证原值；如果业务要求在 Excel 中参与计算，则按约定精度写数值单元格，并验证精度边界。

<details>
<summary>查看 Java 实现</summary>

```java
import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.util.List;
import org.apache.poi.ss.SpreadsheetVersion;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;

final class OrderReportWriter {
    record OrderRow(long id, String orderNo, BigDecimal amount) {}

    @FunctionalInterface
    interface PageReader {
        List<OrderRow> readAfter(Long lastId, int limit);
    }

    static void write(OutputStream out, PageReader reader) throws IOException {
        var workbook = new SXSSFWorkbook(200);
        try (workbook) {
            workbook.setCompressTempFiles(true);
            var sheet = workbook.createSheet("订单明细");
            var header = sheet.createRow(0);
            header.createCell(0).setCellValue("订单编号");
            header.createCell(1).setCellValue("订单金额");

            Long lastId = null;
            int rowIndex = 1;
            int maxRows = SpreadsheetVersion.EXCEL2007.getMaxRows();
            while (true) {
                var page = reader.readAfter(lastId, 1_000);
                if (page.isEmpty()) {
                    break;
                }
                for (var order : page) {
                    if (lastId != null && order.id() <= lastId) {
                        throw new IOException("查询结果的订单 ID 必须严格递增");
                    }
                    if (rowIndex == maxRows) {
                        throw new IOException("单表行数已达上限，请缩小导出范围");
                    }
                    var row = sheet.createRow(rowIndex++);
                    row.createCell(0).setCellValue(order.orderNo());
                    row.createCell(1).setCellValue(order.amount().toPlainString());
                    lastId = order.id();
                }
            }

            workbook.write(out);
        } finally {
            workbook.dispose(); // 清理 SXSSF 写入期间的临时文件
        }
    }
}
```

</details>

示例用 POI `5.2.5` 核对：`try-with-resources` 关闭工作簿，`finally` 中的 `dispose()` 删除 SXSSF 临时文件。升级 POI 时再对照对应版本的资源清理约定。游标检查会拒绝重复或倒序 ID，避免查询实现有误时一直导出同一批。流式工作簿只保留一定数量的可访问行，其余行落到临时文件。临时目录也要有容量预算，样式尽量复用。超过单表容量时可以按报表约定拆表或拆文件；本文示例选择失败并提示缩小范围，避免悄悄丢数据。参见 [Apache POI 的 SXSSFWorkbook 文档](https://poi.apache.org/apidocs/dev/org/apache/poi/xssf/streaming/SXSSFWorkbook.html)。

## 数据量大时，怎么避免 OOM

**分批取数还不够，聚合状态、文件缓冲、线程队列和并发任务都要有上限。**

把导出放到后台，只是让浏览器不用等。假如任务里还是先 `findAll()`，再把结果转成一个大列表，最后用 `ByteArrayOutputStream` 接住整个文件，数据仍会堆在同一个 JVM 里。大报表要控制的是每一步同时留在内存里的数据量。

数据库分批读取，当前批清洗和计算完成后写入阶段文件或最终文件，再释放这一批并读取下一批。文件生成后上传到私有存储。

### 每一步都有上限

- **读取**：只查报表需要的列，按稳定的游标取下一批；批大小按行宽和压测结果调整。几千行短文本和几千行带大字段的数据，占用差得很多。用 ORM 时优先读投影；如果必须读实体，确认持久化上下文不会跨批累积实体。
- **清洗和聚合**：一批处理完就写阶段文件，不把所有批次收集成一个列表。人员、客户等维度值很多时，聚合用的 `Map` 也会越来越大。可以按维度键分区后逐个处理，或者把中间状态写入结果表。金额、计数可以合并分批小计；平均值需要同时保存总和与数量，精确去重也不能直接相加各批的去重数。
- **写文件**：CSV 逐行写入带缓冲的输出流；Excel 使用上文的 `SXSSFWorkbook` 和有限的行窗口。样式按列或用途复用，图片、合并区域和共享字符串也可能占用内存，行窗口不会限制这些开销。生成后的文件用流上传，避免调用 `readAllBytes()` 或在内存里再复制一份。Word 模板如果会一次构造整份文档，也要限制表格大小，大明细可另附 CSV。
- **交付**：大任务先写私有临时文件，生成并上传成功后再发布下载入口。下载时按块传输，不把整个文件读进应用内存。失败、取消或超时后关闭查询、文件和上传流，并清理阶段产物。

如果取数、计算、写入分成多个线程，线程间队列也要有容量限制。写入跟不上时，让取数暂停或降低速度。否则写入端的内存降下来了，数据只是换了个地方排队。顺序处理一批再读一批，往往是最容易验证的起点。

### 并发和临时磁盘一起算

单个任务不溢出，不代表同时跑十个也没问题。工作进程先设全局并发上限，再按租户限制运行中的任务数；队列满时延后或拒绝新任务。报表类型差别很大时，可以给带图片的 Excel、超宽表格等任务单独设更低的并发。

压测时记录业务空闲时的堆占用、最宽报表的单任务峰值、多个任务同时跑时的堆和进程内存峰值，以及 GC 后的存活对象。容器内存还包含堆外缓冲、线程栈等开销，不能只看 `-Xmx`。临时盘也要有独立预算：阶段文件、SXSSF 临时 XML、最终文件和失败重试的产物可能同时存在。磁盘不足就停止领取任务或让当前任务明确失败，别等到把实例的盘写满。

验收时至少跑一份最大允许范围的报表，再用预期并发量重跑，覆盖宽行、长文本、高基数维度和中途取消。既要看峰值是否留有余量，也要看下一批任务开始前内存和临时盘占用是否回落。用这些结果定批大小、并发数和文件上限，比先给 JVM 加内存更容易知道瓶颈在哪。

## 后台任务如何重试和交付

**按任务隔离临时文件，成功后再发布下载地址；重试前明确如何清理上一次的产物。**

任务记录至少保存报表类型、归一化筛选条件、申请人、租户、状态和过期时间。规模不大时，可以先用数据库任务表和固定并发的工作进程。创建任务时，用租户、申请人和客户端幂等键建立唯一约束；同一个键用于不同条件时返回冲突。这样用户双击或网络重试，只会拿到原来的任务。

工作进程原子领取任务，领取后记下租约和本次执行标识。执行时间长就续租，进程退出后允许重新领取。每次尝试写自己的临时文件或私有对象，写完并确认文件可读，再用任务 ID 和执行标识更新状态为 `SUCCEEDED`。假如旧进程恢复时任务已经被另一个进程接手，它的更新应失败，它写出来的文件也不能成为下载结果。失败、取消或过期的产物统一清理；进程崩溃后遗留的文件交给定期清理任务。重试从头生成，比向半成品 Excel 追加更容易保证正确性。

权限分三次看：创建时确认谁能导出；后台执行时按申请人当前权限查询，不用工作进程的服务账号替代业务权限；查询任务和下载时再次检查任务归属及权限。已生成的文件也可能包含后来失去访问权的数据。如果权限变更无法精确比对，就使相关旧产物失效并要求重新生成。文件放私有存储，下载链接短期有效；要求立即撤销访问时，由应用鉴权并代理下载。日志记申请人、报表类型、耗时、行数和结果，别把报表内容或签名下载地址写进去。

## 下载前检查报表

**先检查行数、行键和字段类型，再抽取边界日期独立重算。检查通过后才开放下载。**

报表能打开，只能说明文件格式大致没问题。拿每日销售来说，少一天、同一天出现两次、退款符号写反，用户照样能打开 Excel。可以把检查放在后台任务里：先核对计算结果和待交付文件，通过后才将任务标记为 `SUCCEEDED`。

### 全量检查：用固定规则找明显错误

| 检查位置 | 检查什么 |
| --- | --- |
| 取数到清洗 | 每条输入有明确去向；如果一条输入只会被保留、去重或拒收，核对输入数是否等于三者之和 |
| 聚合结果 | 行键唯一；如果约定补齐无数据日期，核对是否每天都有一行；金额和计数按业务规则核对 |
| 待交付文件 | 核对列名、类型、各工作表的数据行数和结果版本；金额、前导零编号等字段要验证写入后仍符合约定 |

检查也要遵守上一节的内存预算。结果已经按行键排序时，逐行比较相邻键就能查重；未排序时，可以用结果表的唯一约束或按分区核对。文件检查用流式读取，别为了核对行数再把整个 Excel 载入内存。

### 抽检程序：拿几行回到原始数据重算

全量规则可以发现漏行和重复行，但报表与合计都用了同一套错误逻辑时，两边仍可能对得上。抽检要走另一条计算路径：比如主流程先归并支付和退款，再按门店汇总；抽检程序直接从同一数据版本的支付、退款明细重算某天的金额。两边共享业务口径，尽量不共享聚合实现。

先选容易出问题的行，再补一批随机样本。日期报表至少关注起止日期、无数据日期和退款较多的日期；人员报表可以覆盖跨门店人员和同名人员。随机样本记录种子，抽样候选来自预期行键或独立取数结果，别只从已生成的报表里抽，否则漏掉的行永远不会被选中。授权范围、权限撤销这类要求仍由服务端完整校验，不能靠抽检代替。

下面用 Java 17 实现抽检入口。调用方提供预期行键、按原始数据独立重算的函数，以及读取报表行的函数。每次取样只保留固定数量的行键，边界样本则由业务单独指定。相同种子和相同的候选顺序会得到相同的随机样本。

<details>
<summary>查看 Java 实现</summary>

```java
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.function.Function;

final class ReportCheck {
    record Totals(long orders, BigDecimal netAmount) {}

    record Difference(LocalDate day, Totals expected, Totals actual) {}

    static List<Difference> inspect(
            Iterator<LocalDate> expectedDays,
            List<LocalDate> boundaryDays,
            long seed,
            Function<LocalDate, Totals> recompute,
            Function<LocalDate, Totals> readReport
    ) {
        var days = new LinkedHashSet<>(boundaryDays);
        days.addAll(sample(expectedDays, seed));

        var differences = new ArrayList<Difference>();
        for (var day : days) {
            var expected = recompute.apply(day);
            var actual = readReport.apply(day);
            if (actual == null
                    || actual.orders() != expected.orders()
                    || actual.netAmount().compareTo(expected.netAmount()) != 0) {
                differences.add(new Difference(day, expected, actual));
            }
        }
        return List.copyOf(differences);
    }

    private static List<LocalDate> sample(Iterator<LocalDate> days, long seed) {
        int limit = 20;
        var sample = new ArrayList<LocalDate>(limit);
        var random = new Random(seed);
        long seen = 0;
        while (days.hasNext()) {
            var day = days.next();
            seen++;
            if (sample.size() < limit) {
                sample.add(day);
                continue;
            }
            long index = random.nextLong(seen);
            if (index < limit) {
                sample.set((int) index, day);
            }
        }
        return sample;
    }
}
```

</details>

工作进程先执行全量检查，再调用 `inspect()`。传入的 `expectedDays` 按固定顺序提供唯一日期；`recompute` 绑定本次任务的数据版本和口径版本，零数据日期返回零值，无法复核时抛出异常并阻止发布。`readReport` 找不到对应行时返回 `null`。差异为空且全量检查通过后，才按当前执行标识发布文件。

例如抽到 11 月 1 日，按口径独立查出实收 `100.00`、退款 `20.00`，预期净额就是 `80.00`。报表如果写成 `120.00`，检查结果要留下行键、指标、预期值、实际值，以及对应的阶段文件位置。金额用十进制按约定精度比较。若源数据已更新，又没有冻结明细或历史版本可供重算，应记录「无法按原口径复核」，不要用当前数据硬对历史报表。

关键检查失败就保留受控的诊断记录，将任务标记为失败，文件继续留在私有暂存区。这样开发可以从差异找到出错阶段，测试也能用同一批输入和样本复现问题。

上线前再用几份实际形状的报表跑一遍：空结果、带前导零的订单号、跨日退款，以及生成到一半时工作进程重启。前几项可以直接看输出文件；重试则要检查旧进程生成的文件有没有机会盖掉新结果。

![报表写入和抽检的实际核对结果](/img/blog/report-export-tests.jpg)

<small>图为 POI 文件读回及抽检用例的结果，未连接业务数据库，也不代表生产数据压测。</small>

数据一致性的具体语义见 [PostgreSQL 事务隔离文档](https://www.postgresql.org/docs/current/transaction-iso.html)。
