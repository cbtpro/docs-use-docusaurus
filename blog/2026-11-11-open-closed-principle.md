---
title: 开闭原则：新增一种报表格式，应该改哪里？
authors: [cbtpro]
slug: open-closed-principle
description: 用 Java 报表导出的例子，说明如何把容易变化的文件格式从固定流程中拆出来，以及什么时候保留 switch 就够了。
tags: [java, 后端, 软件设计]
---

订单报表原来只给人看，导出纯文本就够了。后来要把订单交给另一个系统，需要加 CSV。再过一段时间，对方又说它只接收 TSV，也就是用制表符分隔的文本。

每次加格式，应该改哪里？如果只需要加一个写入器，查询、权限检查和任务状态都可以照旧。这个问题就是理解开闭原则的一个入口。

{/* truncate */}

## 先看看直接写是什么样

格式少的时候，一个 `switch` 很好读。下面假设 `report` 已经查好，只展示选择写入方式的部分：

```java
String content = switch (format) {
    case "text" -> renderText(report);
    case "csv" -> renderCsv(report);
    default -> throw new IllegalArgumentException("不支持的格式：" + format);
};
```

如果业务只有这两种格式，而且几乎不变，保留这个分支就行。真正让人不舒服的是：新增 TSV 时，除了改这里，还要在下载接口改一次文件扩展名，在后台任务再改一次格式判断。漏了一处，文件内容已经是 TSV，下载下来却还叫 `orders.csv`。

开闭原则的原意是**对扩展开放，对修改关闭**。放到这里，就是允许增加新的导出格式，同时让调用导出的那段流程保持稳定。它说的是某一种变化：**加格式**。如果订单权限规则变了，权限检查当然要改。

## 把格式自己的事情放在一起

一个格式需要知道两件事：它叫什么，拿到报表以后怎么写。下面把两者放进 `ReportWriter`。调用方只根据格式名找写入器，再把已经查好的数据交给它。

以下是完整的 Java 17 示例，保存为 `ReportExportDemo.java`，执行 `java ReportExportDemo.java`。为了让例子聚焦格式选择，报表只有一行；大文件的分批读写见[报表导出文章](./2026-11-11-crud-beyond-report-export.md)。

```java
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

public class ReportExportDemo {

    record OrderRow(String orderNo, BigDecimal amount) {}

    interface ReportWriter {
        String format();

        String write(List<OrderRow> rows);
    }

    static final class TextWriter implements ReportWriter {
        public String format() {
            return "text";
        }

        public String write(List<OrderRow> rows) {
            return rows.stream()
                    .map(row -> row.orderNo() + ": " + row.amount().toPlainString())
                    .collect(Collectors.joining("\n"));
        }
    }

    static final class CsvWriter implements ReportWriter {
        public String format() {
            return "csv";
        }

        public String write(List<OrderRow> rows) {
            var out = new StringBuilder("订单号,金额\r\n");
            for (var row : rows) {
                out.append('"').append(row.orderNo().replace("\"", "\"\"")).append('"')
                        .append(',').append(row.amount().toPlainString()).append("\r\n");
            }
            return out.toString();
        }
    }

    static final class ReportExporter {
        private final Map<String, ReportWriter> writers;

        ReportExporter(List<ReportWriter> writers) {
            this.writers = writers.stream().collect(
                    Collectors.toUnmodifiableMap(ReportWriter::format, Function.identity()));
        }

        String export(String format, List<OrderRow> rows) {
            var writer = writers.get(format);
            if (writer == null) {
                throw new IllegalArgumentException("不支持的格式：" + format);
            }
            return writer.write(rows);
        }
    }

    public static void main(String[] args) {
        var exporter = new ReportExporter(List.of(new TextWriter(), new CsvWriter()));
        var rows = List.of(new OrderRow("000123", new BigDecimal("80.00")));

        System.out.println(exporter.export("text", rows));
        System.out.print(exporter.export("csv", rows));
    }
}
```

运行后，纯文本会输出 `000123: 80.00`，CSV 则有表头和一行 `"000123",80.00`。示例中的订单号由服务端生成；如果导出用户输入并用电子表格打开，还要处理公式解释等问题。

这里用格式名建索引。两个实现用了同一个名字，构建 `ReportExporter` 时就会报错，免得运行时才发现请求被交给了错误的写入器。

## 加一个 TSV 写入器试试

在示例类中加入下面的实现，并在 `main()` 里的写入器列表追加 `new TsvWriter()`。这个例子使用只含数字的订单号，通用 TSV 要另外约定字段里的制表符和换行如何处理。

```java
static final class TsvWriter implements ReportWriter {
    public String format() {
        return "tsv";
    }

    public String write(List<OrderRow> rows) {
        var out = new StringBuilder("订单号\t金额\n");
        for (var row : rows) {
            out.append(row.orderNo()).append('\t')
                    .append(row.amount().toPlainString()).append('\n');
        }
        return out.toString();
    }
}
```

把调用改成 `exporter.export("tsv", rows)`，就能得到用制表符分隔的两列。回头看改动：加了一个实现，并在组装时注册它，`ReportExporter.export()` 和原来的两个写入器都没有改。

放到 Spring 项目里，可以将各个写入器声明为 `Bean`，由构造器注入 `List<ReportWriter>`。接入新格式时，增加实现和对应的测试。下载需要的扩展名和内容类型也可以由写入器一起提供，避免在控制器再维护一份格式分支。

## 什么时候值得拆

可以看最近几次改动落在哪儿。格式长期固定，分支短，改完能一眼看明白，一个 `switch` 就够用。如果每加一种格式就要改几个入口，而且每种格式还有各自的依赖和测试，写入器接口就有了实际用途。

同一份报表以后也可能增加新指标。那时该改的是报表计算，写入器继续接收计算结果。先找出这次最容易变化的地方，再决定在哪里留一个扩展口。
