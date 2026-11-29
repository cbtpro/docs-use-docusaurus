---
title: CRUD 之外 - 对象级权限:每个按 ID 操作的接口都要回答「这是你的吗」
authors: [cbtpro]
description: 详情、编辑、删除接口只校验登录不校验归属,改 URL 里的 ID 就能看别人的数据。修复思路是把归属判断推进 SQL 的 WHERE 子句,一次查询同时完成取数和校验,对外统一返回 404。
tags:
  - crud
  - spring
  - java
  - 后端
  - 安全
  - 防御性编程
  - 软件设计
---

# CRUD 之外 - 对象级权限:每个按 ID 操作的接口都要回答「这是你的吗」

中后台几乎每个系统都有「按 ID 查详情」「按 ID 改数据」的接口。订单详情、用户资料、文档内容、报销单,URL 里都带着 ID。一个常见的实现思路是「登录了就能看」,Controller 拿到 ID 直接丢给 Mapper 查,至于这条数据是不是当前用户的,没人问。

这种实现上线后大概率不会立刻出事,正常用户不会去改 URL 里的数字。但只要有人改一下,数据就裸奔了。这类漏洞有个专门的名字:IDOR(Insecure Direct Object Reference,不安全的直接对象引用),OWASP Top 10 常驻。跟上一篇「空集合越权」是同一族问题,只是一个发生在列表接口,一个发生在详情和写接口。

{/* truncate */}

## 事故现场

一个订单系统,接口长这样:

```java
@GetMapping("/orders/{id}")
public Order getOrder(@PathVariable Long id) {
    return orderService.getById(id);
}
```

测试通过、上线、跑了一年。某天安全团队扫描时发现:`GET /orders/1001` 返回用户 A 的订单,把 URL 改成 `/orders/1002` 返回用户 B 的订单,接口没问一句「这个订单是谁的」。遍历一遍 id,全站订单数据被拖走,包含收货人姓名、手机号、详细地址。

事后排查,这类接口在系统里到处都是:订单详情、订单编辑、订单删除、订单物流、订单发票,每个都踩同一个坑。

## 朴素实现:只校验登录,不校验归属

最直觉的实现是「登录过滤器把用户身份塞进上下文,Controller 拿 ID 查数据」:

```java title="OrderController.java(v0)"
@GetMapping("/orders/{id}")
public Order getOrder(@PathVariable Long id) {
    return orderService.getById(id);
}

@PutMapping("/orders/{id}")
public void updateOrder(@PathVariable Long id, @RequestBody UpdateOrderRequest req) {
    orderService.update(id, req);
}

@DeleteMapping("/orders/{id}")
public void deleteOrder(@PathVariable Long id) {
    orderService.delete(id);
}
```

```java title="OrderService.java(v0)"
public Order getById(Long id) {
    Order order = orderMapper.selectById(id);
    if (order == null) {
        throw new NotFoundException("订单不存在");
    }
    return order;
}

public void update(Long id, UpdateOrderRequest req) {
    Order order = getById(id);
    order.setAddress(req.getAddress());
    orderMapper.updateById(order);
}

public void delete(Long id) {
    orderMapper.deleteById(id);
}
```

这套代码的问题:

第一个坑,所有按 ID 操作的接口都没校验归属。`selectById(id)` 拿到的是任何用户的订单,Controller 直接返回。改 URL 里的数字就能看、改、删任何人的数据。

第二个坑,这种实现很顺手。新需求来了,产品经理说加一个「查询发票」接口,工程师照抄订单详情的写法,又埋一个雷。系统跑一两年,这类接口积少成多,等安全团队扫出来已经是一片。

第三个坑,事后审计困难。接口没记录「谁访问了哪个 ID 的资源」,出了事只能翻 nginx 访问日志,工作量大且容易遗漏。

## 第一层改进:Service 层手动校验

直觉修复是在 Service 层加一个归属判断:

```java title="OrderService.java(v1)"
public Order getById(Long id, Long userId) {
    Order order = orderMapper.selectById(id);
    if (order == null) {
        throw new NotFoundException("订单不存在");
    }
    if (!order.getUserId().equals(userId)) {
        throw new ForbiddenException("无权访问该订单");
    }
    return order;
}
```

漏洞堵住了,但带来三个新坑。

第一个坑,每个接口都要写一遍。详情、编辑、删除、物流、发票,五六个接口每个都得记得调一次归属校验。新加一个接口忘了写,就是新的漏洞。靠人记的防御总会漏。

第二个坑,先查出来再校验,多了一次没必要的 IO。如果 ID 不是当前用户的,这次 select 是浪费的。

第三个坑,403 暴露资源存在性。`GET /orders/10086` 返回 404 说明这单不存在,返回 403 说明存在但不是你的。攻击者能用这个差异遍历 ID,把「存在的订单 ID 列表」枚举出来,再针对性社工或钓鱼。

## 核心方案:归属校验下沉到 SQL

把「这是谁的资源」这个判断推进 SQL 的 WHERE 子句,一次查询同时完成「取数据」和「校验归属」:

```java title="OrderService.java(核心方案)"
public Order getById(Long id, Long userId) {
    Order order = orderMapper.selectByIdAndUserId(id, userId);
    if (order == null) {
        // 不区分「不存在」和「没权限」,对外统一 404
        throw new NotFoundException("订单不存在");
    }
    return order;
}

public void update(Long id, Long userId, UpdateOrderRequest req) {
    int affected = orderMapper.updateByIdAndUserId(id, userId, req);
    if (affected == 0) {
        // 没更新到任何行,要么 ID 不存在,要么不是当前用户的
        throw new NotFoundException("订单不存在");
    }
}

public void delete(Long id, Long userId) {
    int affected = orderMapper.deleteByIdAndUserId(id, userId);
    if (affected == 0) {
        throw new NotFoundException("订单不存在");
    }
}
```

```xml title="OrderMapper.xml"
<select id="selectByIdAndUserId" resultType="Order">
    SELECT id, user_id, address, amount, status, created_at
    FROM orders
    WHERE id = #{id}
      AND user_id = #{userId}
</select>

<update id="updateByIdAndUserId">
    UPDATE orders
    SET address = #{req.address},
        updated_at = NOW()
    WHERE id = #{id}
      AND user_id = #{userId}
</update>

<delete id="deleteByIdAndUserId">
    DELETE FROM orders
    WHERE id = #{id}
      AND user_id = #{userId}
</delete>
```

这一版的本质变化:

「归属校验」从应用层判断变成数据库过滤。`WHERE id = ? AND user_id = ?` 一次查询,要么返回数据(说明 ID 存在且属于当前用户),要么返回空(说明不存在或不属于),对外不区分。

写操作靠「受影响行数」判断结果。`UPDATE` 返回 0 表示没改到任何行,可能是 ID 不存在也可能是没权限,对外统一 404。

每个 Mapper 方法签名强制带 `userId` 参数。新加接口时,如果忘了在 SQL 里加 user_id 条件,代码评审或测试时容易发现,因为方法签名层面就在提示「这个查询要带用户范围」。

## 几个工程取舍

### 404 还是 403

返回 403 意味着「资源存在但不是你的」,攻击者能用这个差异枚举存在的 ID。返回 404 不区分两种场景,攻击者拿不到任何信息。

代价是开发者自己调试时分不清「ID 写错了」还是「权限不对」。一种折中:对外统一 404,对内日志记录真实原因,日志里写「user 123 试图访问 order 456,但 order.userId = 789」。

### 查询时校验 vs 查询后校验

把 user_id 写进 WHERE 是首选,一次查询搞定,性能最好,代码最简。

有些场景不得不先查出来再判断。比如要校验「订单归属 + 当前用户角色 + 订单状态」复合条件,SQL 里堆太多条件可读性差;比如关联查询多表,某些字段不在主表。这种场景下先 `selectById` 查出来,在 Service 层用 `if (!order.getUserId().equals(userId))` 判断,可以接受。两种风格在一个项目里可以共存,但要定一个默认风格,另一种作为例外。

### 拦截器自动注入 vs 显式 SQL

MyBatis Interceptor 可以自动给所有 SQL 加 `AND user_id = ?` 条件,业务代码完全不感知。多租户 SaaS 系统常用这套。

代价是 SQL 不直观。看 Mapper XML 不知道实际跑的 SQL 是什么样,排查问题时要在脑子里把拦截器逻辑叠加进去。新人看代码会迷惑,为什么这个查询天然是隔离的。

推荐显式在 Mapper XML 里写 `AND user_id = #{userId}`,把过滤条件暴露在代码里。配合方法命名约定(`selectByIdAndUserId`)和单元测试覆盖,新人看一遍就懂。拦截器适合多租户系统,业务系统用显式 SQL 更合适。

### 批量接口的归属校验

`POST /orders/batch-get` body 里 `[1001, 1002, 1003]`,错误实现是 `WHERE id IN (...)` 直接返回,等于把归属校验完全丢了。

正确做法:

```java
public List<Order> batchGet(List<Long> ids, Long userId) {
    if (ids.isEmpty()) {
        return Collections.emptyList();
    }
    // 在 SQL 里同时过滤 id 列表和 userId
    return orderMapper.selectByIdsAndUserId(ids, userId);
}
```

```xml
<select id="selectByIdsAndUserId" resultType="Order">
    SELECT id, user_id, address, amount, status, created_at
    FROM orders
    WHERE user_id = #{userId}
      AND id IN
    <foreach collection="ids" item="i" open="(" separator="," close=")">
        #{i}
    </foreach>
</select>
```

注意返回的列表可能少于请求的 ID 数量,这是预期的:不在权限范围内的 ID 被静默丢弃。前端要处理「请求 5 个返回 3 个」的场景。

### 测试必须覆盖「改 ID 看别人的」

功能测试很少主动构造「用户 A 的 token + 用户 B 的资源 ID」这种组合,越权用例必须显式写:

```java title="OrderServiceTest.java"
@Test
void 用户A查询用户B的订单_应返回404() {
    Long userA = createUser();
    Long userB = createUser();
    Long orderBId = createOrder(userB);

    assertThatThrownBy(() -> orderService.getById(orderBId, userA))
        .isInstanceOf(NotFoundException.class);
}

@Test
void 用户A修改用户B的订单_应返回404且数据未变化() {
    Long userA = createUser();
    Long userB = createUser();
    Long orderBId = createOrder(userB);
    String originalAddress = getOrderAddress(orderBId);

    UpdateOrderRequest req = new UpdateOrderRequest("新地址");
    assertThatThrownBy(() -> orderService.update(orderBId, userA, req))
        .isInstanceOf(NotFoundException.class);

    // 关键:验证数据没改
    assertThat(getOrderAddress(orderBId)).isEqualTo(originalAddress);
}

@Test
void 用户A删除用户B的订单_应返回404且数据未删除() {
    Long userA = createUser();
    Long userB = createUser();
    Long orderBId = createOrder(userB);

    assertThatThrownBy(() -> orderService.delete(orderBId, userA))
        .isInstanceOf(NotFoundException.class);

    assertThat(orderExists(orderBId)).isTrue();
}
```

写操作的测试要断言两件事:抛了异常,数据没被改到。只断言异常不够,有一种「半越权」场景:接口返回 404 但 SQL 已经执行,数据其实被改了,这种情况更隐蔽。

## 完整代码骨架

一份可以直接套用的实现:

```java title="OrderController.java"
@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @GetMapping("/{id}")
    public Order getOrder(@PathVariable Long id,
                          @AuthenticationPrincipal User currentUser) {
        return orderService.getById(id, currentUser.getId());
    }

    @PutMapping("/{id}")
    public void updateOrder(@PathVariable Long id,
                            @RequestBody @Valid UpdateOrderRequest req,
                            @AuthenticationPrincipal User currentUser) {
        orderService.update(id, currentUser.getId(), req);
    }

    @DeleteMapping("/{id}")
    public void deleteOrder(@PathVariable Long id,
                            @AuthenticationPrincipal User currentUser) {
        orderService.delete(id, currentUser.getId());
    }

    @PostMapping("/batch-get")
    public List<Order> batchGet(@RequestBody @NotEmpty List<Long> ids,
                                @AuthenticationPrincipal User currentUser) {
        return orderService.batchGet(ids, currentUser.getId());
    }
}
```

```java title="OrderService.java"
@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderMapper orderMapper;

    /**
     * 按 ID 查询订单,带归属校验。
     *
     * 实现要点:
     * 1. SQL 里同时过滤 id 和 user_id,一次查询完成取数 + 校验
     * 2. 查不到统一抛 NotFoundException,不区分「不存在」和「没权限」
     * 3. 越权访问打 warn 日志,便于安全审计
     */
    public Order getById(Long id, Long userId) {
        Order order = orderMapper.selectByIdAndUserId(id, userId);
        if (order == null) {
            // 日志里区分两种场景,便于审计和调试
            if (orderMapper.existsById(id)) {
                log.warn("越权访问:user {} 试图访问 order {}", userId, id);
            }
            throw new NotFoundException("订单不存在");
        }
        return order;
    }

    public void update(Long id, Long userId, UpdateOrderRequest req) {
        int affected = orderMapper.updateByIdAndUserId(id, userId, req);
        if (affected == 0) {
            if (orderMapper.existsById(id)) {
                log.warn("越权修改:user {} 试图修改 order {}", userId, id);
            }
            throw new NotFoundException("订单不存在");
        }
    }

    public void delete(Long id, Long userId) {
        int affected = orderMapper.deleteByIdAndUserId(id, userId);
        if (affected == 0) {
            if (orderMapper.existsById(id)) {
                log.warn("越权删除:user {} 试图删除 order {}", userId, id);
            }
            throw new NotFoundException("订单不存在");
        }
    }

    public List<Order> batchGet(List<Long> ids, Long userId) {
        if (ids.isEmpty()) {
            return Collections.emptyList();
        }
        return orderMapper.selectByIdsAndUserId(ids, userId);
    }
}
```

注意 `getById` 里的 `existsById` 多查了一次,仅用于日志区分「不存在」和「越权」。如果不在意日志精度,可以省掉这次查询,只打「访问失败:user {} order {}」。

## 小结

IDOR 跟上一篇「空集合越权」是同一族问题,都源于把「权限」当成可选的过滤条件。区别是空集合越权发生在列表接口,问题在「边界条件消失」;IDOR 发生在按 ID 操作的接口,问题在「归属判断缺席」。

防御的通用思路是把权限判断推进 SQL 的 WHERE 子句:`WHERE id = ? AND user_id = ?`,让数据库一次性返回「存在且属于你」的数据。配合受影响行数判断写操作、对外统一 404、对内日志区分越权、测试用例显式覆盖「用户 A 操作 用户 B 的资源」,这套模式可以挡住绝大多数 IDOR 攻击。

中后台系统上线前,可以扫一遍所有按 ID 操作的接口:URL 里带 ID 的、body 里带 ID 的、批量接口里的 ID 列表。每一个都要回答同一个问题:「这是你的吗?」答不上来的,都是潜在的越权入口。
