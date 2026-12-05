---
title: Mockito
authors: [cbtpro]
slug: daily-lib-mockito
description: 用 Mockito 替代测试中的数据库和外部接口，区分返回值设置、交互验证与测试边界，并给出可运行的 JUnit 5 示例。
tags:
  - 每日一个库
  - java
  - 单元测试
  - 后端
---

登录服务依赖用户仓库，测试时却不一定需要启动数据库。用 Mockito 为仓库创建一个替身，指定它返回哪个用户，就能单独检查服务如何处理结果。

**Mockito 负责控制依赖的行为，JUnit 负责运行测试，断言负责检查结果。** 通过这类测试，只能说明当前输入下的服务逻辑符合预期；SQL、映射和真实接口还需要另外验证。

{/* truncate */}

## 先跑一个测试

**先用 `when(...).thenReturn(...)` 设置依赖的返回值，执行被测方法，再断言结果；需要检查交互时使用 `verify(...)`。**

下面是完整的 JUnit 5 测试类，示例类型也放在类中：

<details>
<summary>查看完整测试</summary>

```java
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoginServiceTest {
    record User(String name) {}

    interface UserRepository {
        User findByName(String name);
    }

    static class LoginService {
        private final UserRepository repository;

        LoginService(UserRepository repository) {
            this.repository = repository;
        }

        User findUser(String name) {
            return repository.findByName(name);
        }
    }

    @Mock
    UserRepository repository;

    @InjectMocks
    LoginService service;

    @Test
    void returnsUserFromRepository() {
        var alice = new User("alice");
        when(repository.findByName("alice")).thenReturn(alice);

        var actual = service.findUser("alice");

        assertEquals(alice, actual);
        verify(repository).findByName("alice");
    }
}
```

</details>

`@Mock` 创建替身，`MockitoExtension` 在测试生命周期内初始化它。`@InjectMocks` 尝试通过构造器、setter 或字段注入这些替身；它不是 Spring 容器，也不会自动组装任意复杂的对象图。依赖关系不清楚时，直接 `new LoginService(repository)` 更直观。

![JUnit 运行 Mockito 示例，检查返回值、默认返回与交互验证](../static/img/blog/mockito-tests.jpg)

<small>图为本篇核对示例的实际测试结果，不涉及数据库或外部服务。</small>

## 常用 API

**先控制输入和返回值，再决定哪些调用属于业务要求。无需给每个内部方法都加一次验证。**

| API | 用途 |
| --- | --- |
| `mock(Type.class)` | 手动创建替身 |
| `when(call).thenReturn(value)` | 指定匹配调用的返回值 |
| `verify(mock).method(args)` | 验证匹配调用发生过，默认一次 |
| `verify(mock, never()).method(args)` | 验证某个不应发生的调用 |
| `ArgumentCaptor` | 捕获实参，检查发送出去的数据 |
| `spy(object)` | 创建部分替身，未替换的方法通常调用真实实现 |

<details>
<summary>默认返回、严格模式和 spy 的注意事项</summary>

没有设置行为的调用通常返回默认值：例如自定义对象为 `null`、`boolean` 为 `false`，部分集合类型为空集合。具体由返回类型和默认 Answer 决定，不能把所有返回都理解为 `null`。

JUnit 扩展的严格检查还能发现未使用的 stubbing 等问题。修改实现后测试失败，先判断是业务要求变了，还是测试约束了不必要的内部交互。

给 spy 设置行为时，`when(spy.read()).thenReturn(...)` 会先调用一次真实方法。真实方法有副作用或会抛异常时，改用 `doReturn(value).when(spy).read()`。

参考：[Mockito API](https://javadoc.io/doc/org.mockito/mockito-core/5.14.2/org/mockito/Mockito.html)。

</details>

## 和 EasyMock 有什么区别

**两者都能控制依赖；主要区别是默认交互策略，以及设置行为与验证调用的方式。EasyMock 的普通 Mock 默认不校验调用顺序。**

EasyMock 常见写法是录制、回放、验证：

<details>
<summary>查看代码</summary>

```java
UserRepository repository = createMock(UserRepository.class);
expect(repository.findByName("alice")).andReturn(new User("alice"));
replay(repository);

var service = new LoginService(repository);
service.findUser("alice");

verify(repository);
```

</details>

这段只展示流程，类型沿用上文，静态方法来自 `org.easymock.EasyMock`。普通 `createMock` 对未预期调用会报错，但不会默认要求预期调用按录制顺序发生；严格顺序使用 `strictMock` 或相应配置。`niceMock` 则允许未预期调用并返回默认值。

Mockito 通常先执行代码，再用 `verify` 检查关心的交互。是否验证调用次数，应看它是否属于要求：例如“发送一次扣款请求”需要检查；服务内部多做一次无副作用的辅助查询，不一定值得绑定到测试中。

参考：[EasyMock 用户指南](https://easymock.org/user-guide.html)。

## 怎么添加依赖

**独立项目需要 JUnit 5 和 Mockito 的 JUnit 扩展。下面固定版本便于复现，Mockito 5 要求 Java 11 或以上。**

<details>
<summary>查看代码</summary>

```groovy
dependencies {
    testImplementation platform('org.junit:junit-bom:5.11.4')
    testImplementation 'org.junit.jupiter:junit-jupiter'
    testImplementation 'org.mockito:mockito-junit-jupiter:5.14.2'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
}

tasks.named('test') {
    useJUnitPlatform()
}
```

</details>

上面的完整测试用了 `record`，运行它需 Java 16 或以上，本次核对使用 Java 21。Spring Boot 项目先检查 `spring-boot-starter-test` 和依赖管理中已有的版本，避免再引入一套不兼容版本。

Mock 适合隔离数据库、网络等协作者。DTO、金额和简单的纯计算对象通常直接创建真实实例。外部接口升级、SQL 是否正确、事务是否提交，不由 Mock 测试代替。

版本要求见 [Mockito 仓库说明](https://github.com/mockito/mockito)。
