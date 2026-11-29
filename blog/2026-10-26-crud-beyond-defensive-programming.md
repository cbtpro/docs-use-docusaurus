---
title: CRUD 之外 - 防御性编程:空集合查询条件的越权陷阱
authors: [cbtpro]
description: 任务列表查询接口把「空项目集合」当成「不加过滤条件」,新用户注册即看到全量任务。修复核心是把权限边界和业务筛选拆开,空集合直接短路返回,业务筛选必须落在权限边界内。
tags:
  - crud
  - spring
  - java
  - 后端
  - 安全
  - 软件设计
  - 防御性编程
---

# CRUD 之外 - 防御性编程:空集合查询条件的越权陷阱

中后台最常见的需求是按条件查列表。一个典型的产品需求长这样:任务管理页有个筛选框,输入项目 ID,就查这个项目下的任务;不输入,就查这个用户参与的所有项目下的任务。需求清晰,UI 简单,实现就是一个 if-else。

代码评审通过、功能测试通过、上线。三个月后某个凌晨,客服收到反馈:一个刚注册的用户登录后看到了几百条不属于自己的任务。排查发现是那个 if-else 出了事:新用户没有任何项目,后端代码发现「可访问项目列表」是空集合,就把 IN 条件跳过了,SQL 里完全没项目过滤,等于全表扫。这是一次标准的越权事故。

{/* truncate */}

## 事故现场

出事的接口大概长这样。Controller 接收一个可选的 projectId,Service 决定查询条件:

```java title="TaskController.java"
@GetMapping("/tasks")
public List<Task> listTasks(@RequestParam(required = false) Long projectId,
                            @AuthenticationPrincipal User currentUser) {
    return taskService.listTasks(projectId, currentUser.getId());
}
```

```java title="TaskService.java(出事的版本)"
public List<Task> listTasks(Long projectId, Long userId) {
    List<Long> projectIds;
    if (projectId != null) {
        // 用户指定了项目,只查这个项目
        projectIds = List.of(projectId);
    } else {
        // 用户没指定,查他参与的所有项目
        projectIds = projectMemberMapper.findProjectIdsByUserId(userId);
    }

    return taskMapper.findByProjectIds(projectIds);
}
```

Mapper 用 MyBatis 动态 SQL,空集合时跳过 IN 子句,防止 `IN ()` 这种语法错误:

```xml title="TaskMapper.xml"
<select id="findByProjectIds" resultType="Task">
    SELECT id, project_id, title, status, assignee_id, created_at
    FROM task
    <where>
        <if test="projectIds != null and projectIds.size() > 0">
            AND project_id IN
            <foreach collection="projectIds" item="pid" open="(" separator="," close=")">
                #{pid}
            </foreach>
        </if>
    </where>
    ORDER BY created_at DESC
</select>
```

这套代码在正常用户身上跑得很好,问题全藏在「空集合」的边界里。

第一个坑,空集合等于没条件。XML 里的 `projectIds.size() > 0` 判断本意是防 SQL 语法错误,副作用是空集合时整个 IN 子句消失,SQL 退化为 `SELECT * FROM task`。新用户账号下没项目,`findProjectIdsByUserId` 返回空列表,这个保护判断把权限过滤一起吞掉了。

第二个坑,权限边界和可选筛选混在一个变量里。需求里其实有两层语义:用户能看哪些项目(权限边界,空 = 不能看任何数据),用户想筛哪个项目(业务筛选,空 = 在权限边界内全查)。朴素实现把这两层塞进同一个 `projectIds` 变量,空集合到底是「没权限」还是「没筛选」,代码自己也分不清。

第三个坑,测试只覆盖了正常路径。功能测试大概率有「传 projectId 查这个项目」「不传 projectId 查我的所有项目」,很少有人会造一个「0 个项目的新用户」去试,这个分支就漏到了线上。

## 第一层改进:Java 层判空

事故复盘后,直觉修复是在 Service 层判断空集合就返回空:

```java title="TaskService.java(v1)"
public List<Task> listTasks(Long projectId, Long userId) {
    List<Long> projectIds;
    if (projectId != null) {
        projectIds = List.of(projectId);
    } else {
        projectIds = projectMemberMapper.findProjectIdsByUserId(userId);
    }

    // 空集合直接短路,不去查库
    if (projectIds.isEmpty()) {
        return Collections.emptyList();
    }

    return taskMapper.findByProjectIds(projectIds);
}
```

新用户场景堵住了,但只解决了表面。这版留下三个新坑。

第一个坑,用户传了一个不属于自己的 projectId,还是会查出数据。`projectId = 123` 直接放进查询条件里,没校验这个 123 是不是当前用户能访问的,遍历 projectId 就能拖库。

第二个坑,空集合的语义散落了。下次另一个同事写类似的查询,记不记得加这个 isEmpty 判断,全靠自觉。防御性编程不能依赖每个人记得,要把规则钉在代码结构上。

第三个坑,以后再有「用户能访问的资源」类的查询(文件、工单、报表),每个查询都要重复写一遍这套 if-else,某一处漏了就是新的事故。

## 核心方案:权限边界和业务筛选分离

把「能看哪些项目」和「想筛哪个项目」拆成两个变量。前者是不可绕过的权限边界,后者是可选的业务筛选:

```java title="TaskService.java(核心方案)"
public List<Task> listTasks(Long projectId, Long userId) {
    // 第一步:先算权限边界。这一步不可省略,空集合也要继续走下面的分支
    Set<Long> accessibleIds = projectMemberMapper.findProjectIdsByUserId(userId);

    // 权限边界为空 = 这个用户看不到任何项目,直接返回空,不去查库
    if (accessibleIds.isEmpty()) {
        return Collections.emptyList();
    }

    // 第二步:叠加业务筛选。如果传了 projectId,校验它在权限边界内
    List<Long> queryIds;
    if (projectId != null) {
        if (!accessibleIds.contains(projectId)) {
            log.warn("用户 {} 试图访问无权限项目 {}", userId, projectId);
            return Collections.emptyList();
        }
        queryIds = List.of(projectId);
    } else {
        queryIds = List.copyOf(accessibleIds);
    }

    return taskMapper.findByProjectIds(queryIds);
}
```

这一版有三个本质变化。

权限边界先算出来,后面所有逻辑都在这个边界内走。空集合短路返回,含义是「明确返回空列表」,跟「跳过 IN 条件」完全不同。

业务筛选传进来的 projectId 必须在权限边界里,否则拒绝。遍历攻击被堵死,日志里也留下了越权尝试的痕迹,方便后续审计。

「返回空」和「抛 403」的语义分清楚了。前者是「你能看的范围内没有匹配数据」,后者是「你请求了一个明确的越权资源」。两种场景前端处理不一样,后端要选定一种。本例选了返回空,因为列表查询的越权尝试在业务上可以容忍,静默降级更友好;如果是详情接口或写操作,抛 403 更合适。

## 几个工程取舍

### 空集合 IN 的统一处理

MyBatis 的 `<foreach>` 在空集合时不生成 SQL,这个行为几乎每个团队都踩过。一个稳定的方案是封装一个工具方法,空集合时强制返回一个永不命中的占位值,让 SQL 仍然生成 IN 子句但匹配不到任何行:

```java title="SqlGuards.java"
public final class SqlGuards {

    private SqlGuards() {}

    /**
     * 空集合转成 [-1L],保证 IN 子句始终生成,且永不命中。
     * 适合必须走 SQL 路径的场景(比如统一日志、慢查询监控)。
     * 多数场景下推荐 Service 层提前短路,不走数据库。
     */
    public static List<Long> neverMatchIfEmpty(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of(-1L);
        }
        return List.copyOf(ids);
    }
}
```

选择「Service 层短路返回空」还是「IN -1 占位」,看团队偏好。短路返回省一次数据库往返,IN 占位让 SQL 行为一致(监控、慢查询日志都好归因)。两种都比「跳过 IN 条件」强,关键是团队定一个标准,不要混用。

### 权限边界要不要走缓存

`findProjectIdsByUserId` 在每个查询接口都会调一次。项目成员关系变动频率低,可以挂个 5 分钟的 Caffeine 缓存。但缓存有时效窗口,刚被移出项目的用户还能在窗口内看到数据。如果业务对权限实时性敏感,不要用缓存,直接查库;如果可以接受分钟级延迟,缓存能显著降低 DB 压力。这是一个明确的权衡,不存在免费的优化。

### 「不传参 = 查所有」是危险默认值

很多查询接口的隐式约定是「参数为 null 就不加这个条件」。这个约定对业务筛选(状态、时间范围)是合理的,对权限边界是灾难。更稳的设计是把查询范围显式化:

```java title="QueryScope.java"
public enum QueryScope {
    /** 仅我参与的 */
    MINE,
    /** 指定项目 */
    PROJECT,
    /** 全部(仅管理员) */
    ALL
}
```

```java title="TaskController.java(显式 scope 版本)"
@GetMapping("/tasks")
public List<Task> listTasks(@RequestParam QueryScope scope,
                            @RequestParam(required = false) Long projectId,
                            @AuthenticationPrincipal User currentUser) {
    // scope 是必填的,前端必须显式声明意图
    // 后端根据 scope + projectId 做权限校验
    return taskService.listTasks(scope, projectId, currentUser.getId());
}
```

显式 scope 让「用户没传 projectId」和「用户想看全部」变成两种明确的意图,后端可以分别校验。代码可读性、测试用例覆盖、API 文档都更清晰。

### 测试用例必须显式覆盖空集合

这类 bug 几乎不会被功能测试发现,因为功能测试的测试数据通常很全。必须有针对性的边界用例:

```java title="TaskServiceTest.java"
@Test
void 新用户没有任何项目时_查询任务应返回空() {
    Long newUserId = createUserWithoutAnyProject();
    List<Task> tasks = taskService.listTasks(null, newUserId);
    assertThat(tasks).isEmpty();
}

@Test
void 用户传入不属于自己的项目ID_查询任务应返回空() {
    Long userId = createUserWithProject(100L);
    // 999 不属于这个用户
    List<Task> tasks = taskService.listTasks(999L, userId);
    assertThat(tasks).isEmpty();
}

@Test
void 用户传入自己的项目ID_查询任务应只返回该项目的任务() {
    Long userId = createUserWithProject(100L);
    createTask(100L, "任务A");
    createTask(200L, "任务B"); // 别的项目的任务
    List<Task> tasks = taskService.listTasks(100L, userId);
    assertThat(tasks).extracting(Task::getTitle).containsExactly("任务A");
}
```

断言本身不复杂,重要的是「构造一个空的项目集合」这个动作要写在测试里。它在告诉未来的维护者:这是一个明确的边界,改代码时不能破。

## 完整代码骨架

把上面的设计合到一起,一份能直接套用的骨架:

```java title="TaskQueryService.java"
@Service
@RequiredArgsConstructor
@Slf4j
public class TaskQueryService {

    private final ProjectMemberMapper projectMemberMapper;
    private final TaskMapper taskMapper;

    /**
     * 查询任务列表。
     *
     * 权限模型:
     * 1. 先算权限边界(当前用户能访问的项目集合)
     * 2. 边界为空 = 不能看任何数据,返回空列表
     * 3. 业务筛选必须落在边界内,否则拒绝
     */
    public List<Task> listTasks(Long projectId, Long userId) {
        Set<Long> accessibleIds = projectMemberMapper.findProjectIdsByUserId(userId);

        if (accessibleIds.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> queryIds;
        if (projectId != null) {
            if (!accessibleIds.contains(projectId)) {
                log.warn("用户 {} 试图访问无权限项目 {}", userId, projectId);
                return Collections.emptyList();
            }
            queryIds = List.of(projectId);
        } else {
            queryIds = List.copyOf(accessibleIds);
        }

        return taskMapper.findByProjectIds(queryIds);
    }
}
```

```xml title="TaskMapper.xml"
<select id="findByProjectIds" resultType="Task">
    SELECT id, project_id, title, status, assignee_id, created_at
    FROM task
    WHERE project_id IN
    <foreach collection="projectIds" item="pid" open="(" separator="," close=")">
        #{pid}
    </foreach>
    ORDER BY created_at DESC
</select>
```

Mapper 层不再需要 `<if>` 判空,因为 Java 层保证了传进来的 `projectIds` 一定非空。XML 里的判断逻辑越薄越好,复杂的条件判断放在 Java 代码里,可以被单元测试覆盖,也可以被静态分析工具检查。

## 小结

这次的越权事故表面看是 if-else 写错了,根因是把权限边界当成了可选筛选条件。修复时只补一个 isEmpty 判断不够,得把权限边界从业务筛选里拆出来,提到方法的最前面,空集合直接短路,业务筛选必须落在边界内。

防御性编程在这里的具体形态:不信任「上游会传正确的值」,不信任「下游 ORM 会按我期望的方式拼 SQL」,把「空集合的语义」用代码显式表达出来,把「权限边界不为空」用测试显式锁住。

中后台所有带权限的查询接口,都值得对照这个模式自查一遍。当「不传参 = 查所有」出现在任何一处,那就是一颗还没爆的雷。
