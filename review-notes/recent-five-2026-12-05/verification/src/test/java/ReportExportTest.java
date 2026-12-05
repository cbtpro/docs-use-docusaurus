import org.junit.jupiter.api.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.ss.usermodel.CellType;
import java.io.*;import java.math.BigDecimal;import java.time.LocalDate;import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class ReportExportTest {
 @Test @DisplayName("1201 行分批写入读回，保留前导零、金额精度和公式状文本")
 void writesAndReadsBatches() throws Exception {
  var rows=new ArrayList<OrderReportWriter.OrderRow>();
  for(long i=1;i<=1201;i++)rows.add(new OrderReportWriter.OrderRow(i,i==1?"000001":i==2?"=1+1":"O"+i,new BigDecimal("1234567890123456.78")));
  var out=new ByteArrayOutputStream();OrderReportWriter.write(out,(last,limit)->rows.stream().filter(r->last==null||r.id()>last).limit(limit).toList());
  try(var book=new XSSFWorkbook(new ByteArrayInputStream(out.toByteArray()))){var sheet=book.getSheetAt(0);assertEquals(1202,sheet.getPhysicalNumberOfRows());assertEquals("000001",sheet.getRow(1).getCell(0).getStringCellValue());assertEquals("1234567890123456.78",sheet.getRow(1).getCell(1).getStringCellValue());assertEquals(CellType.STRING,sheet.getRow(2).getCell(0).getCellType());assertEquals("=1+1",sheet.getRow(2).getCell(0).getStringCellValue());}
 }
 @Test @DisplayName("空结果仍写入表头") void writesHeaderForEmptyResult()throws Exception{var out=new ByteArrayOutputStream();OrderReportWriter.write(out,(last,limit)->List.of());try(var book=new XSSFWorkbook(new ByteArrayInputStream(out.toByteArray()))){assertEquals(1,book.getSheetAt(0).getPhysicalNumberOfRows());}}
 @Test @DisplayName("重复游标立即失败，避免反复导出同一批") void rejectsNonAdvancingCursor(){var row=new OrderReportWriter.OrderRow(1,"O1",BigDecimal.ONE);assertThrows(IOException.class,()->OrderReportWriter.write(new ByteArrayOutputStream(),(last,limit)->List.of(row)));}
 @Test @DisplayName("独立重算发现净额错误与缺失日期") void findsDifferences(){var day=LocalDate.of(2026,11,1);var days=List.of(day,day.plusDays(1));var differences=ReportCheck.inspect(days.iterator(),List.of(day),42,d->new ReportCheck.Totals(1,new BigDecimal("80.00")),d->d.equals(day)?new ReportCheck.Totals(1,new BigDecimal("120.00")):null);assertEquals(2,differences.size());assertEquals(day,differences.get(0).day());}
 @Test @DisplayName("相同种子复现抽样，BigDecimal 按数值比较") void samplingIsRepeatable(){var days=LocalDate.of(2026,11,1).datesUntil(LocalDate.of(2026,12,1)).toList();var first=new ArrayList<LocalDate>();var second=new ArrayList<LocalDate>();var a=ReportCheck.inspect(days.iterator(),List.of(days.get(0)),9,d->{first.add(d);return new ReportCheck.Totals(1,new BigDecimal("80.00"));},d->new ReportCheck.Totals(1,new BigDecimal("80.0")));var b=ReportCheck.inspect(days.iterator(),List.of(days.get(0)),9,d->{second.add(d);return new ReportCheck.Totals(1,new BigDecimal("80.00"));},d->new ReportCheck.Totals(1,new BigDecimal("80.0")));assertEquals(first,second);assertTrue(a.isEmpty());assertTrue(b.isEmpty());}
}
