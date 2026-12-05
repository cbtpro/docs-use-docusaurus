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
