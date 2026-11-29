---
title: CRUD 之外 - SQL 边界的防御:LIKE、ORDER BY、分页、UPDATE
authors: [cbtpro]
description: 用户输入会沿着四条路径进入 SQL:LIKE 的通配符、ORDER BY 的列名、pageSize 的数值、UPDATE 的 WHERE 子句。每条路径都要显式设防,任何一条失守都可能拖垮数据库或泄露全表数据。
tags:
  - crud
  - spring
  - java
  - 后端
  - 数据管理
  - 安全
  - 防御性编程
---

# CRUD 之外 - SQL 边界的防御:LIKE、ORDER BY、分页、UPDATE

DBA 把一条慢查询甩到群里:`SELECT * FROM product WHERE name LIKE '%'` 跑了 30 秒,扫了 800 万行。看代码,搜索框输入直接拼进 LIKE,用户输入「%」这个字符,LIKE 退化成全表模糊。同一周,另一个接口被打了 `pageSize=1000000`,内存撑爆;再一个接口被发现可以传 `ORDER BY (SELECT password FROM user LIMIT 1)`,SQL 注入入口。

这些事故有一个共同特征:用户输入没经过任何处理就进了 SQL,SQL 的语义被输入扭曲了。PreparedStatement 能挡住「值注入」(比如 `' OR '1'='1`),但挡不住「结构注入」:通配符、列名、数值范围、WHERE 子句本身都是 SQL 结构的一部分,需要单独设防。

{/* truncate */}

## 朴素实现:四条没设防的输入通道

最常见的查询接口长这样:

```java title="ProductController.java(v0)"
@GetMapping("/products")
public Page<Product> search(@RequestParam(required = false) String keyword,
                            @RequestParam(defaultValue = "1") int pageNum,
                            @RequestParam(defaultValue = "20") int pageSize,
                            @RequestParam(required = false) String orderBy,
                            @RequestParam(required = false) String orderDir) {
    return productService.search(keyword, pageNum, pageSize, orderBy, orderDir);
}
```

```java title="ProductService.java(v0)"
public Page<Product> search(String keyword, int pageNum, int pageSize,
                            String orderBy, String orderDir) {
    QueryWrapper<Product> wrapper = new QueryWrapper<>();
    if (StringUtils.isNotBlank(keyword)) {
        // 关键字直接拼进 LIKE,通配符没转义
        wrapper.like("name", keyword);
    }
    if (StringUtils.isNotBlank(orderBy)) {
        // 排序字段直接拼进 SQL,列名没校验
        wrapper.orderBy(true, "asc".equalsIgnoreCase(orderDir), orderBy);
    }
    // pageSize 没上限,前端传多少用多少
    return productMapper.selectPage(new Page<>(pageNum, pageSize), wrapper);
}
```

四个坑:

第一个坑,LIKE 通配符。用户输入「50%」或「_a_」这种含 `%`、`_` 的字符串,SQL 把它们当通配符解析,要么全表扫(单独一个 `%`),要么返回意料之外的结果(下划线匹配任意单字符)。索引失效,扫描行数爆炸。

第二个坑,ORDER BY 列名注入。`orderBy` 参数是字符串拼接,PreparedStatement 帮不上忙。列名是 SQL 的标识符,不是值,不能用占位符。攻击者传 `id, (SELECT sleep(5))` 这种载荷就能做时间盲注。

第三个坑,pageSize 无上限。传 `pageSize=999999`,SQL 一次性拉出几十万行,应用内存溢出,DB 网络传输打满。

第四个坑,UPDATE 缺 WHERE。这套代码里没体现,但同一个项目里大概率有:

```java title="v0 里的另一个隐患"
public void updatePrice(UpdatePriceRequest req) {
    UpdateWrapper<Product> wrapper = new UpdateWrapper<>();
    wrapper.set("price", req.getPrice());
    // 本意是加上 id 条件,但分支判断写错了,eq 没生效
    if (req.getProductId() != null) {
        wrapper.eq("id", req.getProductId());
    }
    // 如果 productId 为 null,这条 SQL 就是 UPDATE product SET price = ?
    productMapper.update(null, wrapper);
}
```

代码逻辑漏洞或参数缺失导致 WHERE 子句整个消失,一条 SQL 改全表。

## 第一层改进:加一个 LIKE 转义

发现 LIKE 问题后,直觉修复是写一个转义方法:

```java title="SqlEscaper.java(v1)"
public class SqlEscaper {

    public static String escapeLike(String input) {
        if (input == null) {
            return null;
        }
        // 顺序敏感:先转义反斜杠,再转义 % 和 _
        return input
            .replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_");
    }
}
```

```java title="Service 调用"
if (StringUtils.isNotBlank(keyword)) {
    wrapper.like("name", SqlEscaper.escapeLike(keyword));
}
```

LIKE 这条通道堵住了。但很快发现,这种「哪儿出问题修哪儿」的思路解决不了根本:ORDER BY 还是裸奔,pageSize 还是没上限,UPDATE 缺 WHERE 的隐患还在。每修一个,都得改一遍代码,每个新接口还得记住要做这些处理。

更系统的思路是把「用户输入 → SQL」的所有通道都列出来,逐条设防。

## 核心方案:四条通道的防御

「用户输入」不止 body 里的字段,还包括 URL query、路径参数、Header。任何进入 SQL 的输入都要走一道闸门。

### LIKE 通配符:转义 + ESCAPE 子句

通配符转义的关键是转义符本身要先转义,以及 SQL 里要显式声明 ESCAPE:

```java title="SqlEscaper.java"
public final class SqlEscaper {

    private SqlEscaper() {}

    /**
     * LIKE 模式的通配符转义。
     * 使用反斜杠作为转义符,SQL 里要配 ESCAPE '\\' 显式声明。
     * 注意顺序:先转义反斜杠,否则 % 和 _ 转义出来的反斜杠会被二次转义。
     */
    public static String escapeLike(String input) {
        if (input == null) {
            return null;
        }
        return input
            .replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_");
    }
}
```

MyBatis-Plus 的 `like` 方法生成的 SQL 是 `LIKE '%...%'`,默认不带 ESCAPE 子句,MySQL 会把 `\` 当转义符,但 PostgreSQL、Oracle 默认行为不同。最稳妥的写法是手写 SQL 片段并显式声明 ESCAPE:

```xml title="ProductMapper.xml"
<select id="searchByName" resultType="Product">
    SELECT id, name, price, stock
    FROM product
    WHERE name LIKE CONCAT('%', #{keyword}, '%') ESCAPE '\\'
</select>
```

```java
// Service 调用前必须先转义
String escaped = SqlEscaper.escapeLike(keyword);
return productMapper.searchByName(escaped);
```

ESCAPE 子句把「哪个字符是转义符」写死在 SQL 里,跨数据库行为一致,不依赖 DB 默认值。

### ORDER BY 列名:白名单校验

列名是 SQL 标识符,不能参数化,只能白名单:

```java title="SortableColumn.java"
public enum SortableColumn {
    ID("id"),
    NAME("name"),
    PRICE("price"),
    CREATED_AT("created_at");

    private final String columnName;

    SortableColumn(String columnName) {
        this.columnName = columnName;
    }

    public String getColumnName() {
        return columnName;
    }

    public static SortableColumn from(String input) {
        if (input == null) {
            return null;
        }
        for (SortableColumn c : values()) {
            if (c.columnName.equalsIgnoreCase(input)) {
                return c;
            }
        }
        // 不在白名单里,直接拒绝,不要降级为不排序(避免静默忽略异常输入)
        throw new IllegalArgumentException("不支持的排序字段: " + input);
    }
}
```

```java title="Service 使用"
if (StringUtils.isNotBlank(orderBy)) {
    SortableColumn column = SortableColumn.from(orderBy);
    // 从枚举取列名,前端传过来的字符串只用于查表,不进 SQL
    wrapper.orderBy(true, "asc".equalsIgnoreCase(orderDir), column.getColumnName());
}
```

要点是「前端传的值只用来查表,不进 SQL」。哪怕白名单校验被绕过,枚举取出来的列名是后端写死的常量,跟用户输入没关系。

### pageSize 钳制:配置化上限

```java title="PageRequest.java"
public class PageRequest {

    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 200;

    private final int pageNum;
    private final int pageSize;

    public PageRequest(Integer pageNum, Integer pageSize) {
        this.pageNum = pageNum == null || pageNum < 1 ? 1 : pageNum;
        // 超过上限静默钳制,不抛异常。前端可能传 1000,后端按 200 处理。
        this.pageSize = pageSize == null || pageSize < 1
            ? DEFAULT_PAGE_SIZE
            : Math.min(pageSize, MAX_PAGE_SIZE);
    }

    public int getPageNum() { return pageNum; }
    public int getPageSize() { return pageSize; }
    public int getOffset() { return (pageNum - 1) * pageSize; }
}
```

选择「静默钳制」还是「超上限抛异常」看场景。对外的开放 API 抛异常更清晰,避免调用方误以为拿到了全部数据;对内的中后台接口静默钳制更友好,前端不用处理 400 错误。阈值 200 是经验值,根据行大小调整。

### UPDATE/DELETE 无 WHERE:拦截器兜底

MyBatis-Plus 提供了 `BlockAttackInnerInterceptor`,在 SQL 执行前检查 UPDATE/DELETE 是否带 WHERE:

```java title="MybatisPlusConfig.java"
@Configuration
public class MybatisPlusConfig {

    @Bean
    public MybatisPlusInterceptor mybatisPlusInterceptor() {
        MybatisPlusInterceptor interceptor = new MybatisPlusInterceptor();
        // 拦截全表 UPDATE/DELETE,SQL 没有 WHERE 或 WHERE 是 1=1 这种恒真条件时抛异常
        interceptor.addInnerInterceptor(new BlockAttackInnerInterceptor());
        return interceptor;
    }
}
```

效果:

```java
// 这条会抛 SQLException:全表更新被拦截
productMapper.update(null, new UpdateWrapper<Product>().set("price", 99));

// 这条正常执行
productMapper.update(null, new UpdateWrapper<Product>()
    .set("price", 99)
    .eq("category_id", 100));
```

BlockAttackInnerInterceptor 只是兜底,业务代码里的条件判断还是要写。它拦截的是「意外漏写」,不是替代主动设计。每次 UPDATE/DELETE 都要解析 SQL 检查 WHERE,对性能影响很小但存在,高并发场景要评估。

## 几个工程取舍

### 转义放在哪一层

LIKE 转义放在 Service 层、Mapper 层、还是 Controller 层?

放在 Controller 层,后续每个调用方都要记得转义,容易漏。放在 Mapper 层(注解 SQL 里 CONCAT + 自定义函数),Java 代码看不见转义动作,排查 LIKE 行为时容易迷惑。

推荐放在 Service 层调用 Mapper 之前。Service 是业务逻辑边界,在这里做输入处理语义最清晰:Controller 拿到的 keyword 是「用户输入原文」,Service 处理成「SQL LIKE 模式串」,Mapper 拿到的就是「已经转义好的字符串」。

### ORDER BY 白名单的粒度

枚举硬编码是最严的,加新列要改代码。松散一点的做法是从 Entity 的字段反射生成白名单,新增字段自动可排序,但需要排除敏感字段(password、token)。

对外接口用枚举硬编码,对内管理后台可以用反射。原则:暴露面越大,白名单越严。

### pageSize 上限是配置还是常量

写成常量 200 简单,但不同接口的合理上限不一样。列表接口 200 够,导出接口可能要 10000,移动端接口可能 50 都嫌多。

可以把上限做成配置项,或者按接口自定义。`PageRequest` 提供一个带 maxPageSize 参数的构造函数,各接口自己声明上限:

```java
// 列表接口
PageRequest req = new PageRequest(pageNum, pageSize);

// 导出接口,自定义上限
PageRequest exportReq = new PageRequest(pageNum, pageSize, 10000);
```

### 拦截器的覆盖范围

BlockAttackInnerInterceptor 拦所有 UPDATE/DELETE,包括定时任务、数据迁移脚本。如果项目里有合理的全表 UPDATE(比如初始化脚本、数据订正),要么单独写 JDBC 绕过 MyBatis-Plus,要么在执行前临时关掉拦截器。

不要为了让某个特殊场景通过就把拦截器全局关掉。正确的做法是白名单化:特殊场景用单独的 DataSource 或 SqlSessionFactory,跟业务 SQL 走不同链路。

## 完整代码骨架

把四道闸门合到一起:

```java title="ProductController.java"
@RestController
@RequestMapping("/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public Page<Product> search(@RequestParam(required = false) String keyword,
                                @RequestParam(required = false) Integer pageNum,
                                @RequestParam(required = false) Integer pageSize,
                                @RequestParam(required = false) String orderBy,
                                @RequestParam(required = false) String orderDir) {
        return productService.search(keyword, new PageRequest(pageNum, pageSize), orderBy, orderDir);
    }
}
```

```java title="ProductService.java"
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductMapper productMapper;

    public Page<Product> search(String keyword, PageRequest page,
                                String orderBy, String orderDir) {
        QueryWrapper<Product> wrapper = new QueryWrapper<>();

        // LIKE 通道:转义通配符
        if (StringUtils.isNotBlank(keyword)) {
            wrapper.like("name", SqlEscaper.escapeLike(keyword));
        }

        // ORDER BY 通道:白名单校验,前端输入只用于查表
        if (StringUtils.isNotBlank(orderBy)) {
            SortableColumn column = SortableColumn.from(orderBy);
            boolean asc = "asc".equalsIgnoreCase(orderDir);
            wrapper.orderBy(true, asc, column.getColumnName());
        }

        // 分页通道:pageSize 已在 PageRequest 构造时钳制
        return productMapper.selectPage(new Page<>(page.getPageNum(), page.getPageSize()), wrapper);
    }
}
```

```java title="MybatisPlusConfig.java(UPDATE 通道兜底)"
@Configuration
public class MybatisPlusConfig {

    @Bean
    public MybatisPlusInterceptor mybatisPlusInterceptor() {
        MybatisPlusInterceptor interceptor = new MybatisPlusInterceptor();
        interceptor.addInnerInterceptor(new BlockAttackInnerInterceptor());
        return interceptor;
    }
}
```

四条通道各自的防御独立工作,不互相依赖。任何一个被绕过或失效,其他三个还在。

## 小结

PreparedStatement 解决了「值注入」,让 `'; DROP TABLE user; --` 这种攻击失效。但值之外的 SQL 结构(LIKE 通配符、列名、数值范围、WHERE 子句本身)还是暴露在用户输入面前,这四条通道每一条都得单独设防。

共性思路是把「用户输入」和「SQL 语义」之间隔一层。LIKE 用转义把通配符降级为字面字符,ORDER BY 用白名单把列名固定在后端常量,pageSize 用钳制把数值限制在合理范围,UPDATE 用拦截器兜底防止 WHERE 意外消失。

每一道闸门都不复杂,复杂的是记得在所有入口都装上。给代码评审 checklist 加一行「这个接口的用户输入会进 SQL 吗?走哪条通道?」,比事后修锅便宜得多。
