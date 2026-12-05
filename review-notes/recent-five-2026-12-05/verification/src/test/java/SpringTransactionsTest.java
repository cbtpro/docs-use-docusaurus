import org.junit.jupiter.api.*;
import org.springframework.context.*;import org.springframework.context.annotation.*;import org.springframework.context.event.EventListener;import org.springframework.jdbc.core.JdbcTemplate;import org.springframework.jdbc.datasource.*;import org.springframework.transaction.*;import org.springframework.transaction.annotation.*;import org.springframework.transaction.event.*;
import javax.sql.DataSource;import java.util.UUID;import java.util.concurrent.*;import static org.junit.jupiter.api.Assertions.*;
class SpringTransactionsTest {
 AnnotationConfigApplicationContext context;JdbcTemplate jdbc;Publisher publisher;record Event(String kind){}
 @Configuration @EnableTransactionManagement static class Config {
  @Bean DataSource source(){return new DriverManagerDataSource("jdbc:h2:mem:"+UUID.randomUUID()+";DB_CLOSE_DELAY=-1","sa","");}
  @Bean JdbcTemplate jdbc(DataSource d){return new JdbcTemplate(d);}
  @Bean PlatformTransactionManager manager(DataSource d){return new DataSourceTransactionManager(d);}
  @Bean Inventory inventory(JdbcTemplate j){return new Inventory(j);}
  @Bean Publisher publisher(JdbcTemplate j,ApplicationEventPublisher e,Inventory i){return new Publisher(j,e,i);}
  @Bean Listener listener(JdbcTemplate j,Inventory i){return new Listener(j,i);}
 }
 static class Publisher {
  final JdbcTemplate jdbc;final ApplicationEventPublisher events;final Inventory inventory;
  Publisher(JdbcTemplate j,ApplicationEventPublisher e,Inventory i){jdbc=j;events=e;inventory=i;}
  @Transactional public void create(String kind){jdbc.update("insert into orders values (1)");events.publishEvent(new Event(kind));if(kind.equals("independent-rollback"))inventory.independent();if(kind.equals("rollback-only")){try{inventory.fail();}catch(IllegalStateException ignored){}}if(kind.equals("async-rollback"))CompletableFuture.runAsync(inventory::normal).join();if(kind.endsWith("-rollback"))throw new IllegalStateException("outer fails");}
 }
 static class Inventory {
  final JdbcTemplate jdbc;Inventory(JdbcTemplate j){jdbc=j;}
  @Transactional public void normal(){jdbc.update("insert into inventory_log values (1)");}
  @Transactional public void fail(){normal();throw new IllegalStateException("inventory fails");}
  @Transactional(propagation=Propagation.REQUIRES_NEW)public void independent(){normal();}
 }
 static class Listener {
  final JdbcTemplate jdbc;final Inventory inventory;Listener(JdbcTemplate j,Inventory i){jdbc=j;inventory=i;}
  @EventListener public void sync(Event e){if(e.kind().equals("sync-ok"))inventory.normal();if(e.kind().equals("sync-fail"))inventory.fail();}
  @TransactionalEventListener public void afterCommit(Event e){if(e.kind().startsWith("after"))inventory.independent();}
 }
 @BeforeEach void setup(){context=new AnnotationConfigApplicationContext(Config.class);jdbc=context.getBean(JdbcTemplate.class);publisher=context.getBean(Publisher.class);jdbc.execute("create table orders(id int primary key)");jdbc.execute("create table inventory_log(id int primary key)");}
 @AfterEach void close(){context.close();}int count(String table){return jdbc.queryForObject("select count(*) from "+table,Integer.class);}
 @Test @DisplayName("同步监听器失败：订单和库存共同回滚")void synchronousFailureRollsBackBoth(){assertThrows(IllegalStateException.class,()->publisher.create("sync-fail"));assertEquals(0,count("orders"));assertEquals(0,count("inventory_log"));}
 @Test @DisplayName("同步监听器成功：订单和库存共同提交")void synchronousSuccessCommitsBoth(){publisher.create("sync-ok");assertEquals(1,count("orders"));assertEquals(1,count("inventory_log"));}
 @Test @DisplayName("AFTER_COMMIT 通过 REQUIRES_NEW 写入日志")void afterCommitStartsIndependentTransaction(){publisher.create("after-ok");assertEquals(1,count("orders"));assertEquals(1,count("inventory_log"));}
 @Test @DisplayName("发布者回滚时不执行 AFTER_COMMIT")void rollbackSkipsAfterCommit(){assertThrows(IllegalStateException.class,()->publisher.create("after-rollback"));assertEquals(0,count("orders"));assertEquals(0,count("inventory_log"));}
 @Test @DisplayName("没有事务时默认不执行事务监听器")void noTransactionSkipsListener(){context.publishEvent(new Event("after-ok"));assertEquals(0,count("inventory_log"));}
 @Test @DisplayName("REQUIRES_NEW 已提交，不随外层回滚")void requiresNewSurvivesOuterRollback(){assertThrows(IllegalStateException.class,()->publisher.create("independent-rollback"));assertEquals(0,count("orders"));assertEquals(1,count("inventory_log"));}
 @Test @DisplayName("另一线程的事务不随发布者回滚")void asynchronousTransactionIsIndependent(){assertThrows(IllegalStateException.class,()->publisher.create("async-rollback"));assertEquals(0,count("orders"));assertEquals(1,count("inventory_log"));}
 @Test @DisplayName("捕获内层异常不会清除 rollback-only")void catchingFailureDoesNotClearRollbackOnly(){assertThrows(UnexpectedRollbackException.class,()->publisher.create("rollback-only"));assertEquals(0,count("orders"));assertEquals(0,count("inventory_log"));}
}
