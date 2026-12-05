---
title: Spring 消息订阅与事务传播及一致性设计指南
authors: [cbtpro]
slug: spring-message-subscription-transactions-consistency
description: 从 4 类消息订阅与 3 类事务目标的十二种组合，解释 Spring 本地事务传播、提交后事件、MQ 事务、Outbox 幂等投递和 Saga 业务补偿的边界与取舍。
tags: [spring, java, 后端, 架构]
---

**同一线程、同一事务资源中的同步监听器，可以和发布者一起回滚。异步监听器和跨服务消费者需要自己的事务；提交后可靠执行，另用持久化事件和重试。**

下面以 Spring 命令式事务为背景，按订阅方式和失败后的处理要求选择方案。

> 代码为分段教学示例，省略常见 import、实体和 Mapper 实现；使用 `record` 的示例需 Java 16+，实际 Spring Boot 工程请遵循所用版本的 JDK 要求。`@RequiredArgsConstructor` 依赖 Lombok。各段示例按场景选用，不要将同名类和多组监听器直接全部注册。MySQL / MQ 示例未做集成测试。响应式事务使用 Reactor Context，不能直接套用本文的线程绑定模型。

## 1. 概述

**事务传播决定方法如何参与事务；事务同步决定回调何时执行，两者不能混用。**

先分清三个问题：几个方法是否共用数据库事务、监听器何时执行，以及跨服务失败后如何恢复。

| 概念 | 定义 | 典型技术 |
|--------|--------|--------|
| 事务传播 | 方法加入、创建、挂起或拒绝事务的规则 | `@Transactional`、`Propagation` |
| 事务同步 | 在事务提交前后执行指定逻辑 | `@TransactionalEventListener` |
| 事务一致性 | 多个业务操作最终保持符合业务规则的状态 | Outbox、Saga、事务消息 |

例如，`@TransactionalEventListener(AFTER_COMMIT)` 能够让监听器在事务成功提交后执行，但**不会把已经提交的事务传递给监听器**。

{/* truncate */}

## 2. 消息订阅方式分类

**同线程同步事件满足条件时可共享本地事务；跨线程和跨服务的消费者使用独立事务。**

| 订阅方式 | 是否跨线程 | 是否跨进程 | 是否直接支持共享本地事务 |
|--------|--------|--------|--------|
| 同步 `@EventListener` | 默认否 | 否 | 是，满足条件时 |
| `@TransactionalEventListener` | 默认否 | 否 | 取决于事务阶段 |
| `@Async + @EventListener` | 是 | 否 | 否 |
| RabbitMQ | 通常是 | 支持 | 否 |
| Kafka | 通常是 | 支持 | 否 |
| RocketMQ | 通常是 | 支持 | 否 |
| Redis Pub/Sub | 通常是 | 支持 | 否 |
| 自定义同步事件总线 | 否 | 否 | 满足条件时支持 |
| 数据库 Outbox | 独立投递 | 支持 | 业务写入与事件记录共享事务 |

![同步事件与异步消息的事务边界：同步共享 T1，异步或跨服务使用独立 T2](./images/transaction-boundaries.svg)

图中的异步 T2 只在消费端显式开启事务时存在；单独发布异步事件也可能让消费者早于 T1 提交运行。T2 失败不会自动撤销 T1。

这里的「共享本地事务」特指使用相同事务管理器和数据库事务资源，而不是简单地共享一个事务 ID。

## 3. 三种事务目标

**先明确失败后要一起回滚、彼此独立，还是只在提交成功后继续执行。**

### 3.1 目标一：订阅者异常，发布者一起回滚

要求：

```text
发布者开始事务
    |
执行业务 A
    |
发布事件
    |
订阅者执行业务 B
    |
业务 B 失败
    |
业务 A、B 一起回滚
```

这是典型的本地 ACID 事务需求。

最适合使用同步事件或直接调用业务服务。

### 3.2 目标二：发布者提交成功后，订阅者才执行

要求：

```text
发布者开始事务
    |
执行业务 A
    |
提交成功
    |
订阅者执行业务 B
```

这属于事务生命周期协调。

可以使用 `AFTER_COMMIT`，但如果业务 B 必须可靠完成，还需要持久化事件与失败恢复机制。

### 3.3 目标三：跨模块或跨服务保证事务一致性

要求：

```text
订单服务创建订单
    |
库存服务扣减库存
    |
支付服务处理支付
    |
最终业务状态一致
```

跨服务不能简单依靠 `@Transactional` 传播本地数据库事务。

通常采用最终一致性、可靠消息、幂等消费、重试及业务补偿。

---

## 4. 订阅方式与事务目标交叉矩阵

**按订阅方式和事务目标选方案；本地事务传播不能直接解决跨服务一致性。**

### 4.1 四类订阅 × 三类目标

| 订阅类别 | 目标一：订阅失败回滚发布者 | 目标二：发布者提交后再执行 | 目标三：跨模块或跨服务一致性 |
| --- | --- | --- | --- |
| Spring 应用事件 | 同步、同资源、`REQUIRED` 且符合回滚规则时支持；异步不支持 | `AFTER_COMMIT`；异步需显式组合事务监听器 | 同进程模块可共享本地事务；跨进程需消息桥接和持久化 |
| RabbitMQ / Kafka / RocketMQ | 不能回滚已提交的生产者事务；用业务补偿 | Outbox 或事务消息协议；普通提交后发送有丢失窗口 | 可靠投递 + 幂等 + 重试，必要时 Saga |
| Redis Pub/Sub | 不支持 | 提交后发布可控制时机，但离线丢失且无可靠重试 | 单独使用不适合关键业务；可评估 Streams + Outbox |
| 自定义总线 / 线程池 / 数据库事件表 | 同步总线满足条件时支持；线程池不继承事务 | 事务回调可控制时机；关键任务持久化 | 数据库事件表采用 Outbox，配合投递、幂等与恢复 |

下面再展开各具体实现的差异：

| 订阅方式 | 异常回滚发布者 | 提交后执行 | 跨服务一致性 |
|--------|--------|--------|--------|
| 同步 Spring 事件 | 支持 | 需事务监听器 | 需额外机制 |
| 异步 Spring 事件 | 不支持 | 需结合 `AFTER_COMMIT`，单独 `@Async` 不保证提交后执行 | 需额外机制 |
| RabbitMQ | 不直接支持 | 需可靠投递 | Outbox / Saga |
| Kafka | 不直接支持 | 需可靠投递 | Outbox / Saga |
| RocketMQ | 不直接支持 | 支持事务消息机制 | 事务消息 / Saga |
| Redis Pub/Sub | 不支持 | 可控制发布时间 | 单独使用不可靠 |
| 自定义同步事件总线 | 满足条件时支持 | 需事务回调 | 需持久化 |
| 数据库 Outbox | 不直接回滚消费者 | 保证事件记录随业务提交 | 支持最终一致性 |

**重要区别：** 跨 Maven 模块不一定是跨服务。如果多个 Maven 模块运行在同一个 Spring 应用中，并使用相同数据库事务资源，仍然可以共享本地事务。

---

下面按四类订阅逐项展开十二种组合。

### 4.2 Spring ApplicationEventPublisher

这是 Spring 应用内部事件机制，不依赖 RabbitMQ、Kafka 或 Redis。

#### 组合 1：订阅者异常，发布者一起回滚

(支持同一事务)

最适合单体应用或同一个 Spring 应用内的模块解耦。

<details>
<summary>查看 Java 示例</summary>

```java
public record OrderCreatedEvent(Long orderId) {}
```

</details>

发布事件：

<details>
<summary>查看 Java 示例</summary>

```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderMapper orderMapper;
    private final ApplicationEventPublisher publisher;

    @Transactional(rollbackFor = Exception.class)
    public void createOrder(Order order) {
        orderMapper.insert(order);

        publisher.publishEvent(
            new OrderCreatedEvent(order.getId())
        );
    }
}
```

</details>

订阅事件：

<details>
<summary>查看 Java 示例</summary>

```java
@Component
@RequiredArgsConstructor
public class InventoryListener {

    private final InventoryService inventoryService;

    @EventListener
    public void handle(OrderCreatedEvent event) {
        inventoryService.deduct(event.orderId());
    }
}
```

</details>

库存服务：

<details>
<summary>查看 Java 示例</summary>

```java
@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryMapper inventoryMapper;

    @Transactional(
        propagation = Propagation.REQUIRED,
        rollbackFor = Exception.class
    )
    public void deduct(Long orderId) {
        int updated =
            inventoryMapper.deductByOrderId(orderId);

        if (updated == 0) {
            throw new IllegalStateException("库存扣减失败");
        }
    }
}
```

</details>

默认同步事件执行流程：

```text
开始事务 T1
  |
  +-- 插入订单
  |
  +-- 发布事件
       |
       +-- 订阅者扣减库存
       |
       +-- 抛出异常
  |
回滚事务 T1
  |
订单回滚 + 库存回滚
```

成立条件：

- 事件使用同步执行器。
- 监听器异常向发布者传播。
- 发布者没有吞掉异常。
- 数据库操作使用相同事务管理器，并参与同一个事务。
- 事务传播行为没有使用 `REQUIRES_NEW` 等独立事务模式。

如果自定义了异步事件广播器，或者配置了吞掉异常的 `ErrorHandler`，结论就可能不同。

#### 组合 2：发布者提交后，订阅者才执行

(支持事务回调)

使用 `@TransactionalEventListener`：

<details>
<summary>查看 Java 示例</summary>

```java
@Component
@RequiredArgsConstructor
public class NotificationListener {

    private final NotificationService notificationService;

    @TransactionalEventListener(
        phase = TransactionPhase.AFTER_COMMIT
    )
    public void handle(OrderCreatedEvent event) {
        notificationService.send(event.orderId());
    }
}
```

</details>

执行顺序：

```text
开始事务 T1
  |
插入订单
  |
发布事件
  |
提交事务 T1
  |
事务提交成功
  |
执行 AFTER_COMMIT 监听器
  |
发送通知
```

它可以保证正常执行时监听器在事务成功提交之后触发。

但无法保证事件一定执行成功。例如：

```text
数据库提交成功
  |
应用进程突然退出
  |
AFTER_COMMIT 未执行
  |
事件丢失
```

因此，`AFTER_COMMIT` 适合非关键的应用内后置处理，不应单独承担关键业务的可靠投递。

如果监听器需要写数据库，应通过另一个 Bean 使用 `REQUIRES_NEW` 开启新事务。

#### 组合 3：跨模块或跨服务一致性

这里需要区分 Maven 模块和微服务。

**多个 Maven 模块运行在同一个 Spring 应用中**，可以使用同步 Spring 事件共享本地事务。

**多个模块分别部署成不同进程**，不能直接通过 `ApplicationEventPublisher` 跨进程传递事件。

例如：

```text
order-service
  |
  +-- ApplicationEventPublisher
         |
         +-- 只能通知当前应用内的监听器
```

跨服务需要引入消息中间件或其他通信机制，并设计事务一致性方案。

---

### 4.3 RabbitMQ / Kafka / RocketMQ

消息中间件最大的特点是**发布者和订阅者通常运行在不同线程、不同进程甚至不同服务器**。

因此，消息消费者不能直接加入生产者已经开启的数据库事务。

#### 组合 4：订阅者异常，发布者一起回滚

(不能直接实现)

假设订单服务发送消息，库存服务消费：

```text
订单服务                  消息队列                 库存服务
   |                        |                       |
开启事务 T1                 |                       |
   |                        |                       |
插入订单                    |                       |
   |                        |                       |
提交事务 T1                 |                       |
   |                        |                       |
发送订单事件 -------------->|                       |
   |                        |                       |
   |                        |---- 投递消息 -------->|
   |                        |                       |
   |                        |                 开启事务 T2
   |                        |                       |
   |                        |                 扣减库存失败
   |                        |                       |
   |                        |                 回滚事务 T2
   |                        |                       |
订单 T1 已提交，无法直接回滚
```

即使消费者抛出异常，也只能回滚消费者自己的事务。

##### RabbitMQ

RabbitMQ 的消息确认和数据库事务是两个独立的机制。

<details>
<summary>查看 Java 示例</summary>

```java
@RabbitListener(queues = "order.created")
@Transactional(rollbackFor = Exception.class)
public void consume(OrderCreatedEvent event) {
    inventoryService.deduct(event.orderId());
}
```

</details>

消费者异常时，可以回滚本地数据库事务，并根据监听容器配置重新投递消息。

但不会回滚生产者已经提交的数据库事务。

生产者确认、消费者确认和数据库提交都需要分别处理。

##### Kafka

Kafka 支持事务生产者，Spring Kafka 也支持事务监听容器。

例如，消费者读取 Kafka 消息、处理数据、再发送 Kafka 消息时，可以在 Kafka 事务中协调输出记录和消费位点。

但 Kafka 的 Exactly Once Semantics 不意味着 MySQL 和 Kafka 自动组成一个全局 ACID 事务。

##### RocketMQ

RocketMQ 的事务消息也不能让下游消费者失败后直接回滚上游已经提交的数据库事务。

RocketMQ 事务消息主要协调**生产者本地事务结果与消息是否可投递**，不负责保证消费者的业务执行结果。

##### 如果必须实现业务回滚怎么办？

可以使用 Saga 补偿模式。

例如：

```text
创建订单成功
      |
发送订单创建事件
      |
库存扣减失败
      |
发送库存扣减失败事件
      |
订单服务执行补偿
      |
订单状态改为已取消
```

这里是**业务补偿**，不是数据库事务回滚。

如果要求订单和库存绝对同时成功或失败，并且必须立即返回确定结果，应优先评估是否能放在同一个本地数据库事务中；跨服务场景才考虑分布式事务协调协议及其成本。

#### 组合 5：发布者提交成功，订阅者才执行

(需要可靠消息设计)

##### RabbitMQ：AFTER_COMMIT + 发布确认

可以在本地事务提交后发送消息：

<details>
<summary>查看 Java 示例</summary>

```java
@TransactionalEventListener(
    phase = TransactionPhase.AFTER_COMMIT
)
public void publish(OrderCreatedEvent event) {
    rabbitTemplate.convertAndSend(
        "order.exchange",
        "order.created",
        event
    );
}
```

</details>

但存在风险：

```text
数据库提交成功
      |
应用崩溃
      |
消息没有发送
```

即使开启 Publisher Confirm，也不能消除数据库提交与消息发送之间的崩溃窗口。

##### Kafka：事务生产者

Kafka 支持事务消息，并能与 Spring 数据库事务进行同步协调。

但是数据库事务和 Kafka 事务依然存在两个提交动作。如果第一个提交成功、第二个提交失败，就需要额外的恢复或补偿机制。Spring Kafka 官方文档也明确指出了这种情况。

##### RocketMQ：事务消息

RocketMQ 在这一场景下有专门机制。

RocketMQ 事务消息流程：

1. 生产者发送半事务消息，Broker 暂不向消费者投递
2. 生产者执行本地数据库事务
3. 本地事务提交成功，向 Broker 确认 Commit
4. Broker 将消息变为可投递状态
5. 消费者收到消息，执行自己的本地事务

如果 Broker 未收到事务结果，可以向生产者回查本地事务状态。

这是 RocketMQ 官方提供的事务消息机制。

需要注意：事务消息的执行顺序和本地事务边界必须按 RocketMQ 客户端协议实现，不能简单地在任意 `@Transactional` 方法中发送半消息，就认为已经实现了可靠事务消息。

#### 组合 6：跨模块或跨服务保证事务一致性

**将业务写入和待发送事件放进同一个本地事务，提交后由独立程序投递。**

对于 RabbitMQ、Kafka 和 RocketMQ，都可以使用 Transactional Outbox 模式。

核心思想是：

**业务数据与待发送消息写入同一个数据库事务，提交后再由独立投递程序发送消息。**

例如订单服务：

<details>
<summary>查看 Java 示例</summary>

```java
@Transactional(rollbackFor = Exception.class)
public void createOrder(Order order) {
    orderMapper.insert(order);

    outboxMapper.insert(
        OutboxEvent.of(
            "ORDER_CREATED",
            order.getId()
        )
    );
}
```

</details>

此时同一数据库事务包含两次写入：

```text
事务 T1
  |
  +-- INSERT orders
  |
  +-- INSERT outbox_event
  |
  +-- COMMIT
```

如果订单写入失败，Outbox 记录也会回滚。

如果事务提交成功，待发送消息就会持久化。

后续投递程序负责：

```text
扫描待投递消息
       |
发送到 MQ
       |
等待 Broker 确认
       |
更新消息投递状态
```

消费者使用自己的数据库事务完成业务处理，并通过消息 ID 实现幂等。

即使生产者或消费者中途崩溃，也可以通过重试恢复处理。

但要注意：Outbox 不能保证消息只投递一次。消息发送成功后、更新 Outbox 状态前如果崩溃，可能重复投递，所以消费者必须具备幂等能力。

---

### 4.4 Redis Pub/Sub

Redis Pub/Sub 是轻量级实时消息发布订阅机制。

它与 RabbitMQ、Kafka 的重要区别是：**Redis Pub/Sub 本身没有持久化消息队列、消费者确认与可靠重试机制。**

#### 组合 7：订阅者异常，发布者一起回滚

(不支持)

<details>
<summary>查看 Java 示例</summary>

```java
redisTemplate.convertAndSend(
    "order.created",
    orderId
);
```

</details>

即使在 `@Transactional` 方法内部调用，也不会把 Redis 订阅者纳入 MySQL 数据库事务。

例如：

```text
MySQL 事务 T1
   |
Redis 发布消息
   |
订阅者处理成功
   |
MySQL 事务 T1 回滚
```

此时消费者已经产生的副作用无法通过 T1 自动撤销。

#### 组合 8：发布者提交成功，订阅者才执行

(可控制发送时机，但不保证送达)

可以通过：

<details>
<summary>查看 Java 示例</summary>

```java
@TransactionalEventListener(
    phase = TransactionPhase.AFTER_COMMIT
)
public void publish(OrderCreatedEvent event) {
    redisTemplate.convertAndSend(
        "order.created",
        event.orderId()
    );
}
```

</details>

确保正常情况下在数据库提交成功之后才发布。

但存在两个问题：

1. 数据库提交后、Redis 发布前，应用可能崩溃。
2. Redis Pub/Sub 发布时，如果消费者离线，消息不会为它保留。

因此不能用于必须可靠完成的核心业务。

#### 组合 9：跨模块或跨服务一致性

(单独使用不适合)

Redis Pub/Sub 更适合：

- 在线状态广播。
- WebSocket 实时通知。
- 非关键缓存失效提示。
- 允许丢失的实时事件。

如果业务需要消息持久化、消费确认和失败重试，可以考虑 Redis Streams。

Redis Streams 支持持久化消息流、消费者组和待确认消息管理，但它同样不能直接与 MySQL 组成原子事务。

对于核心业务，仍然需要 Outbox、幂等、重试和故障恢复设计。

---

### 4.5 其他消息订阅机制

这里主要分析自定义事件总线、线程池任务和数据库事件表。

#### 组合 10：订阅者异常，发布者一起回滚

如果是自定义同步事件总线：

<details>
<summary>查看 Java 示例</summary>

```java
public void publish(OrderCreatedEvent event) {
    for (OrderListener listener : listeners) {
        listener.onEvent(event);
    }
}
```

</details>

只要所有监听器同步执行，并且数据库操作参与当前 Spring 事务，就可以实现共同回滚。

但是如果改成：

<details>
<summary>查看 Java 示例</summary>

```java
executorService.submit(
    () -> listener.onEvent(event)
);
```

</details>

任务进入另一个线程，就不会自动继承原来的数据库事务。

即使使用 `CompletableFuture.join()` 等待异步任务完成，也不意味着两个线程共享同一个数据库事务。

如果异步任务已经提交了自己的事务，发布者之后回滚，也无法撤销异步任务已提交的数据。

#### 组合 11：发布者提交后才执行

可以通过 Spring 的事务同步回调：

<details>
<summary>查看 Java 示例</summary>

```java
TransactionSynchronizationManager
    .registerSynchronization(
        new TransactionSynchronization() {

            @Override
            public void afterCommit() {
                taskExecutor.execute(
                    () -> processEvent(event)
                );
            }
        }
    );
```

</details>

这个示例要求调用时存在适当的活动事务同步上下文，实际实现应先检查事务状态。

注册前应检查 `TransactionSynchronizationManager.isActualTransactionActive()` 和 `isSynchronizationActive()`，不满足时按业务明确拒绝或走非事务分支；不能把非事务执行当成提交后执行。

它能够控制正常情况下的任务提交时机，但无法保证进程崩溃后任务不丢失。

因此不适合关键业务。

#### 组合 12：跨模块或跨服务一致性

如果采用数据库事件表：

```text
业务事务
  |
  +-- 保存业务数据
  |
  +-- 保存事件数据
  |
提交事务
  |
事件投递程序
  |
消息中间件
  |
消费者事务
```

这就是 Transactional Outbox 的数据库事件表做法。

可以配合：

- 定时扫描。
- 数据库 CDC。
- Debezium。
- RabbitMQ、Kafka、RocketMQ。
- 消费端幂等与失败补偿。

其中 CDC 可以减少轮询成本，但仍需要处理重复事件、投递失败和消费异常。

---


## 5. Spring 内部事件与事务传播

**同步调用可以加入发布者事务；REQUIRES_NEW 会挂起外层事务，并独立提交或回滚。**

### 5.1 同步事件共享事务

Spring 默认的同步事件监听器通常在发布事件的线程中执行。传统命令式事务上下文绑定到当前线程，并由事务管理器协调数据库连接。传递 event ID 或 Trace ID 不会传递这条连接及其提交权限。

定义事件：

<details>
<summary>查看 Java 示例</summary>

```java
public record OrderCreatedEvent(Long orderId) {}
```

</details>

发布者：

<details>
<summary>查看 Java 示例</summary>

```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderMapper orderMapper;
    private final ApplicationEventPublisher publisher;

    @Transactional(rollbackFor = Exception.class)
    public void createOrder(Order order) {
        orderMapper.insert(order);

        publisher.publishEvent(
            new OrderCreatedEvent(order.getId())
        );
    }
}
```

</details>

订阅者：

<details>
<summary>查看 Java 示例</summary>

```java
@Component
@RequiredArgsConstructor
public class InventoryListener {

    private final InventoryService inventoryService;

    @EventListener
    public void onOrderCreated(OrderCreatedEvent event) {
        inventoryService.deduct(event.orderId());
    }
}
```

</details>

业务服务：

<details>
<summary>查看 Java 示例</summary>

```java
@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryMapper inventoryMapper;

    @Transactional(
        propagation = Propagation.REQUIRED,
        rollbackFor = Exception.class
    )
    public void deduct(Long orderId) {
        int updated =
            inventoryMapper.deductByOrderId(orderId);

        if (updated == 0) {
            throw new IllegalStateException("库存扣减失败");
        }
    }
}
```

</details>

执行过程：

```text
OrderService.createOrder()
    |
    | 开启事务 T1
    |
    +-- 插入订单
    |
    +-- publishEvent()
          |
          +-- InventoryListener
                 |
                 +-- InventoryService.deduct()
                       |
                       | 加入事务 T1
                       |
                       +-- 扣减库存
    |
    +-- 提交事务 T1
```

如果库存扣减抛出异常，并且异常向外传播：

```text
库存扣减失败
    |
异常传播至发布者
    |
Spring 事务拦截器执行回滚
    |
订单和库存共同回滚
```

#### 成立条件

必须满足以下条件：

1. 事件监听器同步执行。
2. 发布者存在有效的 Spring 管理事务。
3. 监听器执行时仍处于发布者事务范围内。
4. 数据库操作参与相同的事务管理器和事务资源。
5. 监听器异常没有被吞掉。
6. 异常符合事务回滚规则。
7. 订阅者没有使用独立事务传播模式。

需要特别注意，Spring 事件广播器可以配置异步执行器和异常处理器，因此不能在所有配置下都假定 `@EventListener` 一定同步执行、异常一定向发布者传播。

![同步事件在同一线程加入 T1，异常传播时统一回滚](./images/synchronous-event.svg)

### 5.2 事务传播行为

Spring 常用事务传播类型如下：

| 传播类型 | 当前存在事务时 | 当前不存在事务时 |
|--------|--------|--------|
| `REQUIRED` | 加入当前事务 | 创建新事务 |
| `REQUIRES_NEW` | 挂起当前事务，创建新事务 | 创建新事务 |
| `SUPPORTS` | 加入当前事务 | 非事务执行 |
| `MANDATORY` | 加入当前事务 | 抛出异常 |
| `NOT_SUPPORTED` | 挂起当前事务 | 非事务执行 |
| `NEVER` | 抛出异常 | 非事务执行 |
| `NESTED` | 创建嵌套事务保存点（需支持） | 通常创建新事务 |

对于需要与发布者一起回滚的监听器，优先使用 `REQUIRED`。

`REQUIRES_NEW` 会创建独立事务，内层事务一旦提交，即使外层事务后来回滚，也不会自动撤销内层提交。

`REQUIRED` 内层若已标记 rollback-only，外层即使捕获异常，提交时仍可能得到 `UnexpectedRollbackException`。`REQUIRES_NEW` 常需要额外数据库连接，要评估连接池容量和外层持锁的影响。

`NESTED` 的行为取决于事务管理器、数据库和保存点支持情况，不能简单视为独立事务。

![Spring 与 H2 验证同步回滚、提交后监听和独立事务的测试结果](./images/transaction-tests.jpg)

<small>图为 Spring 6.2.14 与 H2 的事务边界测试；不包含 MySQL 锁行为、消息确认或跨服务集成测试。</small>

### 5.3 Spring AOP 代理限制

下面这种调用需要特别注意：

<details>
<summary>查看 Java 示例</summary>

```java
@Service
public class OrderService {

    public void createOrder() {
        saveOrder();
    }

    @Transactional
    public void saveOrder() {
        // 数据库操作
    }
}
```

</details>

默认代理模式下，同一个对象内部通过 `this` 调用事务方法，可能绕过 Spring AOP 代理，导致事务注解不生效。

推荐将事务方法放在独立的 Spring Bean 中，通过依赖注入调用。

---

## 6. TransactionalEventListener 事务阶段

**BEFORE_COMMIT 仍可能影响提交；AFTER_COMMIT 已无法撤销发布者，需要落库时另开事务。**

`@TransactionalEventListener` 用于将事件监听器绑定到事务生命周期。

### 6.1 四种事务阶段

| 阶段 | 执行时机 | 典型用途 |
|--------|--------|--------|
| `BEFORE_COMMIT` | 事务提交之前 | 提交前校验、同步写入 |
| `AFTER_COMMIT` | 事务成功提交之后 | 通知、缓存更新、后置任务 |
| `AFTER_ROLLBACK` | 事务回滚之后 | 回滚通知、失败记录 |
| `AFTER_COMPLETION` | 事务结束之后 | 清理、监控、审计辅助操作 |

默认阶段是 `AFTER_COMMIT`。

### 6.2 BEFORE_COMMIT

<details>
<summary>查看 Java 示例</summary>

```java
@TransactionalEventListener(
    phase = TransactionPhase.BEFORE_COMMIT
)
public void handle(OrderCreatedEvent event) {
    inventoryService.deduct(event.orderId());
}
```

</details>

监听器在事务提交前执行。

如果监听器中的数据库操作加入原事务，相关操作可以与发布者一起提交或回滚。

但是它并不是发布事件时立即执行，而是在事务提交阶段执行。

因此，如果业务要求立即获取监听器结果，优先使用同步 `@EventListener` 或直接调用业务服务。

另外，`BEFORE_COMMIT` 适合需要参与原事务的操作，但不宜将所有关键业务校验都延迟到提交阶段。

### 6.3 AFTER_COMMIT

<details>
<summary>查看 Java 示例</summary>

```java
@TransactionalEventListener(
    phase = TransactionPhase.AFTER_COMMIT
)
public void handle(OrderCreatedEvent event) {
    notificationService.send(event.orderId());
}
```

</details>

只有事务成功提交后才触发。

但它不能保证事件可靠送达：

```text
数据库提交成功
    |
应用进程崩溃
    |
监听器没有执行
    |
事件丢失
```

因此它适合允许失败或可以通过其他方式恢复的后置操作。

![AFTER_COMMIT 只在 T1 成功提交后触发，后续数据库写入使用独立 T2](./images/after-commit.svg)

### 6.4 提交后写数据库的注意事项

事务提交后，Spring 可能仍然保留绑定在线程上的事务资源。

如果此时执行数据库写操作，可能错误地参与已经完成提交的事务，导致写入无法按预期提交。

推荐将后置数据库操作放在独立 Bean 中，并使用：

<details>
<summary>查看 Java 示例</summary>

```java
@Transactional(
    propagation = Propagation.REQUIRES_NEW,
    rollbackFor = Exception.class
)
public void saveLog(Long orderId) {
    orderLogMapper.insert(orderId);
}
```

</details>

`REQUIRES_NEW` 会创建独立事务。

但是，新事务失败不会使已经提交的原事务回滚。

### 6.5 无事务时的行为

默认情况下，`@TransactionalEventListener` 需要事件发布时存在可参与的事务上下文。

如果没有事务，监听器通常不会执行。

可以通过：

<details>
<summary>查看 Java 示例</summary>

```java
@TransactionalEventListener(
    phase = TransactionPhase.AFTER_COMMIT,
    fallbackExecution = true
)
```

</details>

允许无事务时执行监听器。

但无事务时的执行不代表发生了数据库提交，也不提供任何事务一致性保证。

---

## 7. 异步事件与事务

**切到异步线程后，发布者的线程绑定事务不会随任务传过去；监听器需自行决定事务边界。**

### 7.1 `@Async` 不会自动继承数据库事务

<details>
<summary>查看 Java 示例</summary>

```java
@Async
@EventListener
public void handle(OrderCreatedEvent event) {
    inventoryService.deduct(event.orderId());
}
```

</details>

异步监听器在其他线程中执行。

传统 Spring JDBC 事务上下文通常绑定到线程，因此不会自动传递给异步线程。

可能出现：

```text
线程 A                     线程 B
  |                          |
开启事务 T1                  |
  |                          |
插入订单                     |
  |                          |
发布异步事件 ---------------->|
  |                          |
  |                       扣减库存
  |                          |
  |                       提交事务 T2
  |
回滚事务 T1
```

此时库存事务可能已经提交，而订单事务回滚。

### 7.2 异步监听器独立事务

推荐通过独立业务服务创建事务：

<details>
<summary>查看 Java 示例</summary>

```java
@Component
@RequiredArgsConstructor
public class AsyncOrderListener {

    private final InventoryService inventoryService;

    @Async
    @EventListener
    public void handle(OrderCreatedEvent event) {
        inventoryService.deduct(event.orderId());
    }
}
```

</details>

`InventoryService.deduct()` 由 Spring 代理调用，可以开启自己的事务。

但异步执行的时机不受发布者提交结果约束。

### 7.3 AFTER_COMMIT 与异步结合

可以使用：

<details>
<summary>查看 Java 示例</summary>

```java
@Async
@TransactionalEventListener(
    phase = TransactionPhase.AFTER_COMMIT
)
public void handle(OrderCreatedEvent event) {
    inventoryService.deduct(event.orderId());
}
```

</details>

这种方式适合事务提交后的异步处理。

需启用 `@EnableAsync`，并配置合适的任务执行器；`void` 异步监听器的异常应由日志、监控或 `AsyncUncaughtExceptionHandler` 接收。

不过，`@Async` 依赖异步支持配置和线程池，任务仍可能因线程池拒绝、进程崩溃等原因未执行。

关键业务仍应使用持久化事件机制。

---

## 8. RabbitMQ、Kafka、RocketMQ 事务一致性

**MQ 的确认、重试和事务机制各有边界；不要把消息发送成功等同于业务数据库与消费者都成功。**

![跨服务消费者使用自己的 T2，失败后重试或业务补偿](./images/cross-service.svg)

此图展示事务边界，提交 T1 后直接发送仍有崩溃窗口；关键消息应采用第 10 章的 Outbox 或适合中间件的事务消息协议。ACK / 位点提交的准确顺序由监听容器配置决定。

### 8.1 三种中间件的事务能力比较

| 能力 | RabbitMQ | Kafka | RocketMQ |
|--------|--------|--------|--------|
| 生产者消息确认 | 支持 | 支持 | 支持 |
| 消费者确认或位点管理 | 支持 | 支持 | 支持 |
| 消息重试 | 支持，依赖配置 | 支持，依赖消费框架 | 支持 |
| 消息事务机制 | AMQP 事务等 | Kafka 事务 | 事务消息 |
| 直接共享 MySQL 事务 | 不支持 | 不支持 | 不支持 |
| 消费失败回滚生产者事务 | 不支持 | 不支持 | 不支持 |
| Outbox 模式 | 支持 | 支持 | 支持 |

消息中间件的事务与数据库事务不是同一个概念。

### 8.2 RabbitMQ

RabbitMQ 的 Publisher Confirm 用于确认 Broker 是否接收到消息。

消费者 ACK 用于确认消息消费情况。

数据库事务则由 Spring 的事务管理器负责。

这三者需要分别设计。

消费者示例：

<details>
<summary>查看 Java 示例</summary>

```java
@RabbitListener(queues = "order.created")
public void consume(OrderCreatedEvent event) {
    inventoryService.deduct(event.orderId());
}
```

</details>

推荐让数据库事务在 `inventoryService.deduct()` 返回前完成，再由监听容器根据处理结果确认消息。

如果数据库处理失败，消费者应抛出异常，并通过重试、死信队列等机制处理。

不能简单地认为开启 RabbitMQ 消息事务就能保证 MySQL 和 RabbitMQ 原子提交。

### 8.3 Kafka

Kafka 支持事务生产者，并可以在 Kafka 事务中协调消息写入与消费位点提交。

典型流程：

```text
读取 Kafka 消息
    |
处理业务
    |
发送 Kafka 消息
    |
提交 Kafka 事务
```

但如果处理业务包含 MySQL 写入，MySQL 提交和 Kafka 提交仍然属于不同事务系统。

因此 Kafka Exactly Once Semantics 不能直接替代数据库幂等和分布式一致性设计。

### 8.4 RocketMQ

RocketMQ 提供事务消息机制。

典型流程：

```text
发送半事务消息
    |
执行生产者本地事务
    |
提交成功？
    |
    +-- 是：确认提交消息
    |
    +-- 否：回滚消息
    |
Broker 根据事务结果决定是否投递
```

如果事务结果未知，Broker 可以发起事务状态回查。

这种机制解决的是生产者本地事务与消息投递之间的一致性协调。

消费者失败后，仍然需要重试、幂等或补偿。

---

## 9. Redis Pub/Sub 与 Redis Streams

**Redis Pub/Sub 不保存待消费消息；需要消费确认和待处理记录时，应评估 Streams 或专门的消息队列。**

### 9.1 Redis Pub/Sub

Redis Pub/Sub 是实时发布订阅机制。

<details>
<summary>查看 Java 示例</summary>

```java
redisTemplate.convertAndSend(
    "order.created",
    event
);
```

</details>

它不提供持久化的消息积压、消费者确认和可靠重试能力。

因此：

- 订阅者异常不能回滚发布者事务。
- 发布者提交后再发送消息，可以控制正常执行顺序。
- 消费者离线时可能丢失消息。
- 不适合单独承担关键业务的一致性保障。

适合在线状态广播、实时通知、允许丢失的缓存失效提示等场景。

### 9.2 Redis Streams

Redis Streams 支持消息流、消费者组和待确认消息管理。

相比 Pub/Sub，更适合需要保留消息并进行失败恢复的场景。

但 Redis Streams 仍不能直接与 MySQL 共享同一个数据库事务。

如果业务要求可靠性，仍需要 Outbox、幂等、重试与恢复机制。

---

## 10. Transactional Outbox 模式

**把业务数据和待投递事件放进同一个数据库事务，再独立投递；消费端用事件 ID 做幂等。**

Transactional Outbox 是跨服务最终一致性的常用方案。

核心原则：

**业务数据与待发送事件记录写入同一个本地数据库事务。**

### 10.1 工作流程

```text
订单服务
   |
开启数据库事务
   |
   +-- INSERT orders
   |
   +-- INSERT outbox_event
   |
提交事务
   |
后台消息投递程序
   |
发送到 MQ
   |
Broker 确认
   |
更新 Outbox 状态
   |
库存服务消费消息
   |
开启本地事务
   |
   +-- 写入幂等记录
   |
   +-- 扣减库存
   |
提交事务
   |
确认消息消费
```

![Outbox 业务与事件原子提交，发送确认后标记，消费端幂等与业务共同提交](./images/outbox.svg)

### 10.2 Outbox 表

<details>
<summary>查看 SQL 示例</summary>

```sql
CREATE TABLE outbox_event (
    id BIGINT PRIMARY KEY,
    event_type VARCHAR(100) NOT NULL,
    aggregate_id VARCHAR(100) NOT NULL,
    payload JSON NOT NULL,
    status VARCHAR(20) NOT NULL,
    retry_count INT NOT NULL DEFAULT 0,
    next_retry_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    KEY idx_status_retry (status, next_retry_at)
);
```

</details>

`id` 可以使用雪花算法生成。

状态建议：

| 状态 | 含义 |
|--------|--------|
| `PENDING` | 等待发送 |
| `PROCESSING` | 正在投递 |
| `SENT` | Broker 已确认接收 |
| `FAILED` | 达到重试阈值，等待人工处理 |

生产环境还应增加领取时间、租约到期时间、最后错误原因等字段。

### 10.3 业务与事件共同提交

<details>
<summary>查看 Java 示例</summary>

```java
@Transactional(rollbackFor = Exception.class)
public void createOrder(Order order) {
    orderMapper.insert(order);

    outboxMapper.insert(
        OutboxEvent.of(
            "ORDER_CREATED",
            order.getId()
        )
    );
}
```

</details>

这能保证：

- 订单插入失败，事件记录回滚。
- 事件记录插入失败，订单回滚。
- 两者提交成功后，事件可由投递程序继续处理。

但它不能保证消息只投递一次。

### 10.4 消费端幂等

本地事件与跨服务消息分开定义。前面的 `OrderCreatedEvent(Long orderId)` 用于应用内演示；这里的消息携带稳定的事件 ID：

<details>
<summary>查看 Java 示例</summary>

```java
public record OrderCreatedMessage(Long eventId, Long orderId) {}
```

</details>

创建 Outbox 记录时生成 `eventId`，作为 `outbox_event.id` 并序列化进 payload。投递重试始终沿用同一 ID；不能每次重发时重新生成。`OutboxEvent.of(...)` 是示意工厂，实际实现还需填充事件 ID、完整 payload、`PENDING` 状态和时间字段。

创建幂等记录表：

<details>
<summary>查看 SQL 示例</summary>

```sql
CREATE TABLE consumed_event (
    consumer_name VARCHAR(100) NOT NULL,
    event_id BIGINT NOT NULL,
    consumed_at DATETIME(3) NOT NULL,
    PRIMARY KEY (consumer_name, event_id)
);
```

</details>

消费逻辑：

<details>
<summary>查看 Java 示例</summary>

```java
@Transactional(rollbackFor = Exception.class)
public void consume(OrderCreatedMessage event) {

    try {
        consumedEventMapper.insertReceipt(
            "inventory-consumer", event.eventId()
        );
    } catch (org.springframework.dao.DuplicateKeyException duplicate) {
        return; // 主键相同，说明该消费者已经处理过这个事件
    }

    inventoryService.deduct(event.orderId());
}
```

</details>

`insertReceipt()` 是自定义 MyBatis Mapper 方法，使用普通 `INSERT` 写入 `consumer_name`、`event_id` 和 `CURRENT_TIMESTAMP(3)`。上表只有这组主键作为唯一约束，因此只把对应的重复键异常当作已消费，其他数据库错误继续抛出。不要改成 `INSERT IGNORE` 后把所有零行结果都当作重复。

这段处理针对 MySQL：Mapper 插入语句与库存扣减由外层同一个 Spring 事务管理。若把登记操作放进另一个 `@Transactional(REQUIRED)` 服务，异常可能先将事务标记为 rollback-only；换成 PostgreSQL 时，重复键还会使当前事务进入失败状态，不能直接照搬捕获后继续的做法。

幂等记录和库存扣减必须参与同一个本地事务。

如果扣减失败，幂等记录也回滚，后续重试才能重新处理。

如果消费成功但消息确认失败，Broker 可能再次投递，此时幂等记录可以防止重复扣减。

### 10.5 Outbox 需要考虑的异常场景

| 异常情况 | 处理方式 |
|--------|--------|
| 业务事务回滚 | 事件记录一起回滚 |
| 数据库提交后应用崩溃 | 后台任务恢复后继续投递 |
| MQ 暂时不可用 | 指数退避重试 |
| MQ 已接收但状态未更新 | 允许重复投递，消费端幂等 |
| 多实例同时扫描事件 | 原子领取、租约或数据库锁 |
| 投递任务执行中崩溃 | 租约到期后重新领取 |
| 消费者数据库异常 | 回滚本地事务并重试 |
| 消息长期失败 | 死信处理、告警、人工介入 |

---

## 11. Saga 业务补偿模式

**Saga 通过补偿处理已经完成的业务步骤，不能恢复成一次数据库回滚。**

Outbox 解决消息可靠投递，但不能自动解决多个服务之间的业务回滚问题。

例如：

```text
创建订单成功
    |
扣减库存成功
    |
支付失败
```

此时订单和库存都已经提交了各自的本地事务。

可以通过 Saga 进行业务补偿：

```text
创建订单
    |
扣减库存
    |
支付失败
    |
恢复库存
    |
取消订单
```

![Saga 正向步骤提交后，支付失败触发恢复库存和取消订单，补偿失败继续恢复](./images/saga.svg)

Saga 有两种常见协调方式：

| 模式 | 特点 |
|--------|--------|
| Choreography（事件协同） | 各服务通过事件自主触发下一步和补偿 |
| Orchestration（集中编排） | 由协调器统一控制执行步骤与补偿 |

Saga 不是数据库级回滚。

补偿操作本身也可能失败，因此必须考虑幂等、重试、状态机和人工干预。

---

## 12. 上线前检查

**先验证失败路径：重复、丢失、顺序变化、超时和补偿失败都要有可检查的结果。**

### 12.1 事务边界

优先保持事务短小。

不建议在数据库事务中执行耗时的外部 HTTP 请求、长时间消息等待或其他不可控操作。

外部调用可能导致数据库连接、行锁和事务资源长期占用。

### 12.2 异常传播

如果希望事务回滚，不应随意捕获并吞掉异常。

如果业务必须捕获异常，需要明确后续事务状态，并根据需要主动标记回滚。

### 12.3 幂等设计

每个事件应具备全局唯一的事件 ID。

消费幂等不能只依赖消息中间件的投递语义。

对于数据库写入，优先使用唯一约束和事务保证幂等。

### 12.4 消息顺序

不能默认不同消费者、不同分区或不同队列之间存在全局顺序。

如果业务要求同一订单事件按顺序处理，可以按照订单 ID 进行分区或路由，并结合业务版本号控制状态更新。

### 12.5 可观测性

建议记录：

- 事件 ID、业务 ID、事件类型。
- 消息创建、投递、消费时间。
- 消费者名称。
- 重试次数与失败原因。
- 业务事务结果。
- Trace ID 和相关调用链信息。

Trace ID 可以跨服务传递，用于日志关联，但不能代替事务上下文。

### 12.6 测试要求

至少覆盖以下测试：

| 测试场景 | 预期结果 |
|--------|--------|
| 同步监听器异常 | 发布者事务回滚 |
| 同步监听器正常执行 | 所有操作一起提交 |
| `REQUIRES_NEW` 独立提交 | 外层回滚不撤销已提交内层事务 |
| `AFTER_COMMIT` | 原事务提交后才触发 |
| `AFTER_ROLLBACK` | 原事务回滚后触发 |
| 异步监听器异常 | 不直接回滚发布者事务 |
| Outbox 插入失败 | 业务事务回滚 |
| Broker 不可用 | 事件保留并重试 |
| 重复消息 | 不重复执行业务 |
| 多实例并发投递 | 不发生不可控的重复处理 |
| 消费者执行中崩溃 | 可以恢复处理 |
| Saga 补偿失败 | 可重试、告警和人工恢复 |

对于数据库事务、MQ 确认、并发领取等行为，应优先使用真实 MySQL 和对应消息中间件的集成测试，而不是只依赖 Mock 单元测试。

---

## 13. 技术选型决策

**同进程强一致优先考虑同步本地事务；跨服务可靠执行需要持久化、重试和幂等。**

| 业务场景 | 推荐方案 | 原因 |
|--------|--------|--------|
| 同一应用、同步处理、统一回滚 | `@EventListener` + `REQUIRED` | 实现简单，共享本地事务 |
| 同一应用、提交前处理 | `BEFORE_COMMIT` | 参与提交前事务阶段 |
| 同一应用、提交后通知 | `AFTER_COMMIT` | 控制执行时机 |
| 同一应用、异步非关键任务 | `@Async` + `AFTER_COMMIT` | 简单、低成本 |
| 同一应用、异步关键任务 | Outbox + Worker | 持久化与失败恢复 |
| RabbitMQ 跨服务业务 | Outbox + RabbitMQ + 幂等 | 可靠投递与最终一致性 |
| Kafka 事件驱动系统 | Outbox / CDC + Kafka + 幂等 | 适合事件流处理 |
| RocketMQ 事务消息 | RocketMQ 事务消息 + 幂等 | 协调生产端本地事务与消息投递 |
| Redis 实时通知 | Redis Pub/Sub | 轻量实时广播 |
| Redis 可靠消息处理 | Redis Streams + 可靠性设计 | 支持消费者组与恢复 |
| 跨服务多步骤业务 | Saga + 可靠消息 | 通过补偿实现最终一致性 |
| 必须严格跨资源原子提交 | 评估 XA / 2PC 或重构事务边界 | 成本和可用性约束较高 |

## 14. 失败后从哪里恢复

**恢复入口取决于失败发生在哪一步：数据库回滚、事件重投、消费重试和业务补偿分别处理。**

| 失败位置 | 恢复方式 |
| --- | --- |
| 同步监听器失败，业务仍在 T1 内 | 按回滚规则回滚 T1，调用方决定是否重试 |
| T1 已提交，提交后监听器未执行 | 从持久化事件或待办记录恢复；只有内存事件时无法可靠补发 |
| MQ 已接收，但 Outbox 尚未标记 | 重发同一事件 ID，由消费者去重 |
| 消费者业务失败 | 回滚消费者事务，按消费配置重试 |
| Saga 补偿失败 | 记录补偿状态，继续重试或人工处理 |

先根据业务是否允许丢失、是否跨服务、是否要求立即返回结果选择方案，再核对每个失败点的恢复入口。

### 官方文档与模式参考

Spring、消息中间件链接为各自官方文档；Outbox 与 Saga 链接为 Microservices.io 模式原始资料。文档入口可能随版本更新，接入时需对照项目依赖版本。

- [Spring Framework — Transaction Propagation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html)
- [Spring Framework — TransactionalEventListener API](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/transaction/event/TransactionalEventListener.html)
- [Spring Framework — Transaction-bound Events](https://docs.spring.io/spring-framework/reference/data-access/transaction/event.html)
- [Spring Framework — Application Events](https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html)
- [Spring Kafka — Transactions](https://docs.spring.io/spring-kafka/reference/kafka/transactions.html)
- [RabbitMQ — Consumer Acknowledgements and Publisher Confirms](https://www.rabbitmq.com/docs/confirms)
- [Apache RocketMQ — Transaction Message](https://rocketmq.apache.org/docs/featureBehavior/04transactionmessage/)
- [Redis — Pub/Sub](https://redis.io/docs/latest/develop/pubsub/)
- [Redis — Streams](https://redis.io/docs/latest/develop/data-types/streams/)
- [Transactional Outbox Pattern](https://microservices.io/patterns/data/transactional-outbox.html)
- [Saga Pattern](https://microservices.io/patterns/data/saga.html)


