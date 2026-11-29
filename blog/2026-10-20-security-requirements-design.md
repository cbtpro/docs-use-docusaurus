---
title: 软件开发中的安全需求设计与开发
authors: [cbtpro]
description: 登录、登出、会话、验证码、越权、注入这些安全需求在需求阶段怎么写成可验收的条目，落到代码里怎么跟业务解耦，以及哪些测试能真的发现问题。
tags:
  - 安全
  - 后端
  - 全栈
  - 软件设计
---

产品文档里，登录和登出通常各占一行："用户可以登录""用户可以退出"。很少有人写"用户 A 不能看到用户 B 的订单"，也没人写"登出之后旧凭据要立刻失效"。这些话不进需求，就不会进排期，最后变成上线前一周的补丁。

安全需求和功能需求的区别只在验收方式。功能做错了用户会投诉，安全做错了没人知道，直到有人拿它换钱。

{/* truncate */}

## 需求里的安全，得写成能验收的句子

功能需求描述系统该做什么，安全需求描述系统不该让谁做什么。后者在界面上看不出来，所以必须显式写下来，而且要写到能被验证的程度。

动手之前先问四个问题：保护的是什么，谁可能来，从哪进来，出事会怎样。答案不用写成长篇，落成几条能验收的条目就够了。

| 安全需求 | 验收方式 | 失败时的后果 |
| --- | --- | --- |
| 登录失败不泄露账号是否存在 | 用不存在的账号登录，响应与密码错误一致 | 账号枚举，撞库成功率上升 |
| 登出后旧凭据立即失效 | 登出后重放原 Cookie，返回 401 | 共用设备上他人可继续操作 |
| 只能访问自己的订单 | 用 A 的凭据请求 B 的订单 ID，返回 404 | 水平越权，批量拖库 |
| 排序参数只接受白名单字段 | 传入子查询，请求被拒绝 | SQL 注入 |
| 会话空闲 30 分钟失效 | 伪造时间推进，会话不可用 | 公共电脑长期可被接管 |
| 验证码额度按功能独立 | 把改邮箱的额度用尽，登录仍能收到码 | 一个入口的异常拖垮其他入口 |

这张表可以直接拆任务、写用例、挂到流水线上。它比一份两百页的安全规范有用，因为每条都能被证伪。

## 登录接口

登录是整个系统里唯一一个匿名可达、又能改变状态的入口。

最常见的写法是这样：

```java
@PostMapping("/login")
public Map<String, String> login(@RequestBody LoginCmd cmd) {
    User user = userRepository.findByUsername(cmd.username());
    if (user == null || !user.getPassword().equals(cmd.password())) {
        return Map.of("code", "401", "msg", "账号不存在或密码错误");
    }
    String token = jwt.sign(Map.of("uid", user.getId()));
    return Map.of("token", token);
}
```

这段代码有五个独立的问题。密码明文比对，数据库一泄露等于密码泄露。先判断用户是否存在、再判断密码，两个分支耗时不同，按响应时间就能枚举账号。没有限流，密码可以无限试；没有验证码，跑一晚上字典也没人拦。登录成功之后什么上下文都没记，后面想判断"这次登录是不是本人"都没有依据。

登录实际是一串有顺序的动作：

```java
@Service
public class LoginService {

    public LoginResult login(LoginCommand cmd, LoginContext ctx) {
        // 验证码一次性消费，输错也消费，防止重放
        captchaService.verify(cmd.challengeId(), cmd.captcha(), CaptchaScene.LOGIN);

        // 限流分两个维度：来源 IP 和账号，任一超限都拒绝
        loginRateLimiter.acquire(ctx.ip(), cmd.username());

        User user = credentialAuthorizer.verify(cmd.username(), cmd.password());

        RiskAssessment risk = riskEngine.assess(user, ctx);
        if (risk.requiresSecondFactor()) {
            return sessionService.issueSecondFactorChallenge(user, ctx, risk);
        }

        Session session = sessionService.create(user, ctx, risk);
        auditLog.record(AuditEvent.loginSucceeded(user.id(), ctx, risk));
        return LoginResult.of(session);
    }
}
```

凭据校验里有两个容易漏的细节，时序和失败计数。

```java
public User verify(String username, String rawPassword) {
    User user = userRepository.findByUsername(username);

    if (user == null) {
        // 账号不存在时也做一次等价的哈希，抹平响应时间差
        passwordHasher.matches(rawPassword, DUMMY_HASH);
        throw new BadCredentialsException();
    }

    if (!passwordHasher.matches(rawPassword, user.passwordHash())) {
        loginAttempts.recordFailure(user.id(), clock.instant());
        throw new BadCredentialsException();
    }

    if (passwordHasher.needsUpgrade(user.passwordHash())) {
        userRepository.updatePasswordHash(user.id(), passwordHasher.hash(rawPassword));
    }
    loginAttempts.reset(user.id());
    return user;
}
```

对外只暴露一个失败原因。账号不存在、密码错误、账号被锁，响应码和文案都一样，具体原因写进审计日志。前端不需要知道更多，攻击者更不需要。

限流用滑动窗口。固定窗口在边界上会被打穿：窗口末尾打满，下一秒重置，又能打满一次。

```java
rateLimiter.check("login:ip:" + ip, 60, Duration.ofMinutes(10));
rateLimiter.check("login:user:" + username, 10, Duration.ofMinutes(10));
rateLimiter.check("login:pair:" + username + ":" + ip, 5, Duration.ofMinutes(10));
```

第三个维度是给慢速撞库准备的。只按账号限流，攻击者换 IP；只按 IP 限流，攻击者换账号；两个一起看，每小时能试的次数才真正降下来。

返回体只给前端用得上的东西：短期凭据、过期时间、要不要二次验证。角色列表、内部用户 ID、上次登录 IP 这些一律不返回，对渲染没用，对拼凑画像有用。

## 登出

登出经常被当成纯前端动作：清掉 localStorage，跳回登录页。服务端什么都没变，被复制走的 Token 还能接着用。

完整的登出要清三处。服务端的会话记录要删，refresh token 家族要撤销，客户端的 Cookie 要清干净，同名、同 Path、同 Domain 少一个都清不掉。

```java
@PostMapping("/api/auth/logout")
@ResponseStatus(HttpStatus.NO_CONTENT)
public void logout(@CookieValue(name = "__Host-sid", required = false) String sessionId,
                   HttpServletResponse response) {
    // 幂等：没有会话也返回 204，不泄露"这个会话是否存在"
    if (sessionId != null) {
        sessionStore.delete(sessionId);
        refreshTokenStore.revokeFamilyBySession(sessionId);
    }

    response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie
        .from("__Host-sid", "")
        .httpOnly(true).secure(true).sameSite("Lax")
        .path("/").maxAge(Duration.ZERO)
        .build().toString());
}
```

麻烦的是 JWT 签出去之后服务端没有记录，天然撤销不了。三种处理各有代价：把 access token 的有效期压到十五分钟，登出后最多留十五分钟窗口；维护 jti 黑名单，每个请求多一次 Redis 查询；在用户表上记一个 token 版本号，登出全端时加一，代价是每次校验要读用户。

中后台系统一般用第一种加 refresh 撤销就够了。真要秒级失效的场景，比如后台管理和资金操作，再上版本号。为了撤销能力把所有请求都变成有状态查询，不太划算。

退出所有设备是另一个接口，语义是撤销这个用户的全部 refresh 家族，不是删一条会话：

```java
@PostMapping("/api/auth/logout-all")
public void logoutAll() {
    long userId = CurrentUserHolder.require().userId();
    refreshTokenStore.revokeAllOf(userId);
    sessionStore.deleteAllOf(userId);
    tokenVersionRepository.bump(userId);
}
```

改密码、重置密码、发现凭据泄露，都该走同一个 `revokeAll`。收敛成一个入口，比在每个业务方法里各写一遍可靠得多。

## 会话放在服务端

会话的本质是服务端存一份记录，客户端只拿一个猜不出来的引用。

Session ID 必须是密码学安全的随机数，长度至少 128 位。`java.util.Random`、时间戳、自增 ID、用户 ID 的哈希都不行。

```java
@Component
public class SessionIdGenerator {

    private final SecureRandom random = new SecureRandom();

    public String newId() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
```

存的内容不能只有用户 ID，否则后面的风控、审计、强制下线都无从下手：

```java
public record SessionData(
    String sessionId,
    long userId,
    Set<String> roles,
    Instant createdAt,
    Instant lastSeenAt,
    Instant idleExpireAt,
    Instant absoluteExpireAt,
    String loginIp,
    String userAgentHash,
    String deviceId,
    boolean secondFactorPassed
) {}
```

放 Redis，key 是 `sess:{id}`，TTL 设成空闲超时。多实例部署别用本地内存，也别把 sticky session 当唯一方案，那只是把问题推迟到扩容和发布的时候。

Cookie 的几项属性都要显式设置。`HttpOnly` 让 JS 读不到，`Secure` 只在 HTTPS 下发送，`SameSite=Lax` 挡掉大部分跨站携带，`__Host-` 前缀强制 Secure、Path=/、禁止 Domain，防止子域覆盖。

```java
ResponseCookie cookie = ResponseCookie.from("__Host-sid", sessionId)
    .httpOnly(true)
    .secure(true)
    .sameSite("Lax")
    .path("/")
    .maxAge(Duration.ofMinutes(30))
    .build();
```

会话固定攻击是这里的老问题。登录前后用同一个 Session ID，攻击者可以先把自己的 ID 塞给受害者，等受害者登录，这个 ID 就变成了已认证会话。修复只要在登录成功那一刻换 ID：

```java
public Session create(User user, LoginContext ctx, RiskAssessment risk) {
    String sessionId = sessionIdGenerator.newId();
    Instant now = clock.instant();

    SessionData data = new SessionData(
        sessionId, user.id(), user.roles(),
        now, now,
        now.plus(idleTimeout),
        now.plus(absoluteTimeout),
        ctx.ip(), ctx.uaHash(), ctx.deviceId(),
        risk.secondFactorPassed()
    );

    sessionStore.save(data, idleTimeout);
    return new Session(sessionId, data.absoluteExpireAt());
}
```

登录前的匿名会话，比如购物车和验证码挑战，单独存一份，不要复用同一个对象。权限提升的每一步，登录、二次验证、切换租户，都应该换一次标识。

## 验证码

验证码不是登录的必需品，它是检测到异常之后追加的成本。设计得好，正常用户几乎感觉不到；设计得差，就是每天点红绿灯。

生成、渲染、存储三个职责分开，测试可以替换生成器，图片样式能单独调，缓存的过期和并发也能独立验证。

```java
public interface CaptchaGenerator {
    Captcha generate();
}

public interface CaptchaRenderer {
    String render(Captcha captcha);
}

public interface CaptchaStore {
    void save(String challengeId, CaptchaAnswer answer, Duration ttl);
    CaptchaAnswer consume(String challengeId);
}
```

`consume` 必须是原子的，用 Lua 或者 `GETDEL`，否则并发请求能把一个验证码用多次。

```java
private static final String CONSUME = """
    local v = redis.call('GET', KEYS[1])
    if v then redis.call('DEL', KEYS[1]) end
    return v
    """;
```

答案只存在服务端，响应里只有挑战 ID 和图片。校验成功失败都消费。图形验证码两分钟过期，短信验证码五分钟。同一个挑战最多校验五次。这些约束任何一条漏掉，验证码就只是个装饰。

验证码按风险分层，不要每次都出：

```text
第一次登录        -> 不出验证码
同一 IP 连续失败  -> 出图形验证码
跨地域/新设备     -> 短信或邮箱二次验证
高频请求          -> 直接限流，不出验证码
```

很多系统的验证码被打码平台绕过，就是因为它在所有场景下都出现，成本全转嫁给了真实用户。

### 不同功能的额度要分开算

验证码的限额最容易写成一个全局计数器：key 用手机号，发一次加一，超了就拒绝。接第二个功能时问题就出来了。用户改邮箱输错几次，把当天额度用光，回头登录收不到码。攻击者知道手机号，用注册或找回密码这种低价值入口把额度刷满，受害者当天就登录不了，这是一种成本极低的定向拒绝。登录和注销账号的风险差着一个数量级，共用一个阈值，必然一边太松一边太严。

所以场景必须是限流键的一部分。

```java
public enum CaptchaScene {
    LOGIN, REGISTER, RESET_PASSWORD,
    CHANGE_PASSWORD, CHANGE_EMAIL, CHANGE_PHONE,
    BIND_DEVICE, UNBIND_DEVICE, DELETE_ACCOUNT;

    public String scope() {
        return name().toLowerCase(Locale.ROOT);   // 进 key，不能随便改
    }
}
```

每个场景的额度不一样，用一张策略表集中管：

| 场景 | 计数目标 | 冷却 | 每小时 | 每天 | 超限动作 |
| --- | --- | --- | --- | --- | --- |
| 登录 | 手机号 + IP | 60s | 5 | 10 | 三次失败后强制图形 |
| 注册 | 手机号 + IP | 60s | 3 | 5 | 直接 429 |
| 重置密码 | 手机号 | 60s | 3 | 5 | 暂停校验 30 分钟 |
| 修改密码 | 用户 + 手机号 | 60s | 3 | 5 | 直接 429 |
| 修改邮箱 | 用户 + 新邮箱 | 60s | 3 | 5 | 直接 429 |
| 修改手机 | 用户 + 新手机号 | 60s | 3 | 5 | 直接 429 |
| 设备绑定 | 用户 + 设备指纹 | 60s | 5 | 20 | 三次失败后强制图形 |
| 设备解绑 | 用户 | 60s | 3 | 5 | 暂停校验 30 分钟 |
| 注销账号 | 用户 | 120s | 2 | 3 | 暂停校验 30 分钟 |

设备绑定给到每天 20 次，是因为换机、重装、多端登录都会触发重新绑定，卡太死会把正常用户挡在外面。注销账号一天 3 次已经够宽松，它本来就是低频且不可逆的操作。

```java
@Component
public class CaptchaQuotaGuard {

    private static final Map<CaptchaScene, CaptchaPolicy> POLICIES = Map.ofEntries(
        entry(LOGIN,           new CaptchaPolicy(60,  5, 10, 3, REQUIRE_GRAPHIC)),
        entry(REGISTER,        new CaptchaPolicy(60,  3,  5, 3, THROTTLE)),
        entry(RESET_PASSWORD,  new CaptchaPolicy(60,  3,  5, 3, LOCK_VERIFY)),
        entry(CHANGE_PASSWORD, new CaptchaPolicy(60,  3,  5, 3, THROTTLE)),
        entry(CHANGE_EMAIL,    new CaptchaPolicy(60,  3,  5, 3, THROTTLE)),
        entry(CHANGE_PHONE,    new CaptchaPolicy(60,  3,  5, 3, THROTTLE)),
        entry(BIND_DEVICE,     new CaptchaPolicy(60,  5, 20, 3, REQUIRE_GRAPHIC)),
        entry(UNBIND_DEVICE,   new CaptchaPolicy(60,  3,  5, 3, LOCK_VERIFY)),
        entry(DELETE_ACCOUNT,  new CaptchaPolicy(120, 2,  3, 3, LOCK_VERIFY))
    );

    public void reserve(CaptchaScene scene, String principal) {
        CaptchaPolicy policy = POLICIES.get(scene);
        String scope = scene.scope();

        boolean acquired = redis.setIfAbsent(
            "captcha:send:cd:" + scope + ":" + digest(principal),
            "1", Duration.ofSeconds(policy.cooldownSeconds()));
        if (!acquired) {
            throw new TooManyRequestsException(scene, policy.cooldownSeconds());
        }

        long hourly = incrementWithTtl("captcha:send:h:" + scope + ":" + digest(principal),
            Duration.ofHours(1));
        long daily = incrementWithTtl("captcha:send:d:" + scope + ":" + digest(principal),
            Duration.ofDays(1));

        if (hourly > policy.hourlyLimit() || daily > policy.dailyLimit()) {
            throw new QuotaExceededException(scene, policy.overflow());
        }
    }
}
```

自增和过期要原子，不然第一次自增之后进程挂了，这个 key 永远不过期：

```java
private static final String INCR_WITH_TTL = """
    local n = redis.call('INCR', KEYS[1])
    if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
    return n
    """;
```

挑战本身也要带场景，登录验证码拿到改密接口是换不出结果的：

```java
public static String challenge(CaptchaScene scene, String challengeId) {
    return "captcha:challenge:" + scene.scope() + ":" + challengeId;
}
```

手机号这样的主体先哈希再进 key，别让它在 Redis 的慢查询日志里明文躺着。

已经登录的用户要双向计数。一边按 userId 记，防止同一个人换目标绕过额度；一边按新邮箱或新手机号记，防止拿别人的地址当靶子。两个 key 都过了才放行。

改邮箱要同时验证旧邮箱和新邮箱，两个挑战各自消费，通知发到旧邮箱。改密码先校验原密码再收验证码，成功后撤销全部会话。改手机号成功后，旧号码要收到一条变更通知，这是用户发现账号被盗的最后一道信号。

最后加一层跨场景总额，只用来兜成本，不参与单场景判定：手机号每天 30 条，IP 每小时 100 条。超过就不发短信，直接告警转人工。这一层不是为了安全，是为了财务，短信按条计费，被刷一晚上能烧掉一个月的预算。

监控按场景打标签，否则前面分开计数就白做了。`change_email` 的失败数某天翻十倍，基本可以确定有人在试邮箱归属。前端倒计时也别写死 60 秒，用服务端返回的 `retryAfterSeconds`，策略一改前端就不准了。

测试上，场景隔离单独写一条：

```java
@Test
@DisplayName("改邮箱额度耗尽后，登录验证码仍可正常获取")
void scenesHaveIndependentQuotas() {
    String phone = "13800000000";
    quotaStore.set(CaptchaKeys.send(CaptchaScene.CHANGE_EMAIL, phone),
                   5, Duration.ofDays(1));

    assertThrows(QuotaExceededException.class,
        () -> guard.reserve(CaptchaScene.CHANGE_EMAIL, phone));

    assertDoesNotThrow(() -> guard.reserve(CaptchaScene.LOGIN, phone));
}
```

## 会话有效期

会话过期不是一个数字，是三个。

空闲过期管多久没操作就失效，常见三十分钟。绝对过期管从登录算起最长能用多久，常见十二小时。凭据有效期管 access token 本身，常见十五分钟。

只有空闲过期，会话可以被无限续命，攻击者拿到一个活跃会话就能一直用。只有绝对过期，用户白天会被莫名其妙踢下线。两个都得有。

```java
public Optional<SessionData> load(String sessionId) {
    SessionData data = sessionStore.get(sessionId);
    if (data == null) {
        return Optional.empty();
    }
    Instant now = clock.instant();
    if (now.isAfter(data.absoluteExpireAt())) {
        sessionStore.delete(sessionId);
        return Optional.empty();
    }
    if (now.isAfter(data.idleExpireAt())) {
        sessionStore.delete(sessionId);
        return Optional.empty();
    }
    sessionStore.touch(sessionId, min(now.plus(idleTimeout), data.absoluteExpireAt()));
    return Optional.of(data);
}
```

刷新凭据要轮换。每次刷新签发新的 refresh 并作废旧的，旧的被再用一次就说明泄露了，整条链撤销。

```java
public TokenPair refresh(String refreshToken) {
    RefreshRecord record = refreshTokenStore.find(refreshToken);
    if (record == null) {
        throw new InvalidTokenException();
    }
    if (record.used()) {
        refreshTokenStore.revokeFamily(record.familyId());
        auditLog.record(AuditEvent.refreshReplay(record.userId()));
        throw new InvalidTokenException();
    }
    refreshTokenStore.markUsed(refreshToken);
    return tokenIssuer.issue(record.userId(), record.familyId());
}
```

具体数值按业务调。面向消费者的应用，空闲过期可以放到几天，绝对过期放到三十天；企业后台空闲十五到三十分钟、绝对八到十二小时更常见。这些值配置化，按角色甚至按租户区分，财务角色的会话有效期不该和浏览者一样。

## 异地登录

这是最容易做歪的一类需求。太严，出差、切 Wi-Fi、运营商出口变化都会把人踢下线；太松，等于没做。

IP 本来就不可靠。移动网络切基站会换 IP，同一城市内跳变很常见；企业出口 NAT 让一栋楼共用一个公网地址；IPv6 隐私地址频繁轮换；VPN、代理、云手机可以让 IP 看起来在任何地方。`X-Forwarded-For` 还能被客户端伪造，必须从可信代理右侧开始解析。

所以 IP 只能当风险信号，不能当拒绝依据。用一组策略打分，新设备加三十分，UA 与历史完全不符加二十分，登录时间落在从未出现过的时段加十分，近期有失败尝试加十五分。再配一条不可能旅行：两次登录间隔太短、距离太远，速度快过民航客机。

```java
@Component
public class ImpossibleTravelPolicy implements RiskPolicy {

    public Optional<RiskSignal> evaluate(User user, LoginContext ctx) {
        Optional<LoginLocation> last = loginHistory.lastLocation(user.id());
        if (last.isEmpty()) {
            return Optional.empty();
        }
        GeoPoint from = last.get().point();
        GeoPoint to = geoIp.locate(ctx.ip()).orElse(null);
        if (to == null) {
            return Optional.empty();
        }
        double km = geo.distanceKm(from, to);
        Duration elapsed = Duration.between(last.get().at(), ctx.now());
        double speed = km / Math.max(elapsed.toHours(), 0.1);
        return speed > 900
            ? Optional.of(new RiskSignal("IMPOSSIBLE_TRAVEL", 60, km + "km in " + elapsed))
            : Optional.empty();
    }
}
```

分数不是用来拒绝的，是用来决定下一步要什么。三十分以下正常放行，只记日志；三十到五十九放行，但给用户发一条通知；六十到七十九要求二次验证；八十以上拒绝，走邮箱验证码或者人工。

同时给用户一个"这不是我"的入口，能一键改密并退出所有设备。这条路径比任何检测都有效，用户比系统更清楚自己有没有出过差。

## 越权

认证回答你是谁，授权回答你能做什么。绝大多数数据泄露跟密码没关系，是接口没校验这条数据是不是你的。

```java
@GetMapping("/api/orders/{id}")
public OrderDetail detail(@PathVariable long id) {
    return orderRepository.findById(id)
        .map(OrderDetail::from)
        .orElseThrow(NotFoundException::new);
}
```

换个 ID 就能读别人的订单。ID 是自增的话，写个循环就能把全站拖走。

修的时候别在查出来之后加个 if，很容易在某个分支里忘掉。把归属条件写进查询：

```java
public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("""
        select o from Order o
        where o.id = :id and o.tenantId = :tenantId and o.ownerId = :ownerId
        """)
    Optional<Order> findOwnedBy(@Param("id") long id,
                                @Param("tenantId") long tenantId,
                                @Param("ownerId") long ownerId);
}
```

```java
@GetMapping("/api/orders/{id}")
public OrderDetail detail(@PathVariable long id) {
    AuthenticatedUser user = CurrentUserHolder.require();
    return orderRepository.findOwnedBy(id, user.tenantId(), user.userId())
        .map(OrderDetail::from)
        .orElseThrow(NotFoundException::new);
}
```

这里返回 404 而不是 403。403 等于告诉攻击者"这个 ID 存在，只是不属于你"，那就是一个枚举成功的信号。

垂直越权是普通用户调管理接口。根源通常是权限只做在前端，或者只做在菜单层。

```java
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RequirePermission {
    String value();
}
```

```java
@Aspect
@Component
public class PermissionAspect {

    private final PermissionEvaluator evaluator;

    @Before("@annotation(required)")
    public void check(JoinPoint joinPoint, RequirePermission required) {
        AuthenticatedUser user = CurrentUserHolder.require();
        if (!evaluator.has(user, required.value())) {
            throw new AccessDeniedException("forbidden");
        }
    }
}
```

前端藏按钮只是体验优化，不是安全措施。所有判断服务端都要再做一次，而且默认拒绝：没标注权限的接口，要么在白名单里，要么直接 403。漏标比错标危险。

数据权限是另一个维度。角色管能不能做这个动作，数据范围管能对哪些数据做。多租户系统里，租户条件应该由框架统一注入，而不是每个查询手写。

```java
public class TenantScopeInterceptor implements StatementHandlerInterceptor {

    public String rewrite(String sql) {
        return sql + " and tenant_id = ?";
    }

    public Object[] bindExtraArgs(Object[] args) {
        Long tenantId = CurrentUserHolder.require().tenantId();
        return ArrayUtils.add(args, tenantId);
    }
}
```

集中注入的好处是可审计：加一条规则检查所有 SQL 有没有租户条件，漏掉的直接让构建失败。

容易漏的地方有规律可循。批量接口单个 ID 校验了，批量接口忘了逐条校验。导出接口把列表查询改成导出，条件被简化掉了。文件下载按路径读磁盘，没校验归属。订单校验了，订单里的收货地址没校验。删除关联关系时只校验了主对象。还有状态流转，能退款不等于能对已完成的订单退款。

把这些做成一张资源和操作的矩阵，每个格子写清楚前置条件，用例直接从矩阵生成。普通用户读自己的订单是 200，读别人的是 404，读别人订单的地址是 404，导出全部是 403；客服能读别人的订单但看不到地址；财务都能看但不能导出；管理员全开。矩阵画出来，缺哪一格一眼就能看见。

## 注入和 XSS

SQL 注入的根因只有一个，把用户输入拼进了 SQL。防御手段也只有一个，参数绑定。

```java
String sql = "select * from orders where name like ? escape '\\'";
jdbcTemplate.query(sql, ps -> ps.setString(1, "%" + escapeLike(keyword) + "%"), rowMapper);
```

参数绑定解决不了标识符，表名、列名、排序方向不能当参数，只能用白名单。

```java
private static final Map<String, String> SORTABLE = Map.of(
    "createdAt", "created_at",
    "amount", "amount",
    "status", "status"
);

public String resolveSort(String clientField, String direction) {
    String column = SORTABLE.get(clientField);
    if (column == null) {
        throw new IllegalArgumentException("unsupported sort field");
    }
    return column + ("desc".equalsIgnoreCase(direction) ? " desc" : " asc");
}
```

ORM 不会自动安全。`@Query` 里拼字符串、MyBatis 里用 `${}` 而不是 `#{}`、JPA 里 `createNativeQuery` 拼表名，都是同一个洞。把 `${}` 加进代码扫描规则，比评审时靠眼睛看可靠。

数据库账号也要收着给。业务账号只给增删改查，不给 drop、file、super。这样即使注入成功，能做的事也被限制在几张表里。错误页不要回显 SQL 和堆栈，报错信息本身就是一份数据库结构说明书。

XSS 的本质是用户输入被当成代码执行了。按存储位置分三类：存储型把恶意内容存进库里，别人访问时执行；反射型把 URL 里的内容原样回显；DOM 型是前端把不可信数据写进 DOM。

防御原则是按输出上下文编码，而不是过滤输入。HTML 文本节点做实体编码，属性值加引号再编码，JS 字符串用 JS 转义而不是 HTML 编码，URL 参数做 URL 编码，样式里尽量别放用户输入。

React 默认转义文本节点，唯一的出口是 `dangerouslySetInnerHTML`。这个 API 的名字已经是一种警告：

```tsx
import DOMPurify from 'dompurify';

export function RichText({ html }: { html: string }) {
  const clean = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'code', 'pre'],
    ALLOWED_ATTR: ['href', 'title'],
  });
  return <div dangerouslySetInnerHTML={{ __html: clean }} />;
}
```

前端清洗是兜底，服务端也必须再来一遍，因为接口能被直接调用。服务端用白名单，比如 jsoup 的 `Safelist`，别用黑名单去匹配 `<script>`。绕过方式有几十种，`<img onerror>`、`<svg onload>`、大小写混写、实体编码，黑名单永远列不全。

Cookie 设 `HttpOnly` 能让 XSS 拿不到会话，只能做页面内的操作。CSP 不阻止漏洞产生，但能压住利用之后的收益：

```text
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-<random>'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
```

`nonce` 每次请求在服务端生成，不能写死。`frame-ancestors 'none'` 顺手把点击劫持也挡住了。

剩下的几类问题处理思路差不多。CSRF 靠 `SameSite=Lax` 挡掉大部分，资金操作再加一次性 token 或自定义头。SSRF 要把目标网段和协议限死，禁止跟随重定向进内网。文件上传用扩展名白名单加内容嗅探，重命名，存储目录不可执行。反序列化不要碰不可信数据，Jackson 关掉默认多态。日志脱敏，响应裁剪，错误页不露堆栈。依赖锁版本，跑 SCA，关注 Log4Shell 这类组件漏洞。

## 把安全逻辑从业务里拿出来

每个 Service 方法第一行都是 `if (!hasPermission(...)) throw ...`，安全和业务就长在一起了。加一种鉴权方式要改几十个文件，测一个业务方法要构造一堆权限上下文。

按请求经过的顺序分层，每层只拧自己那颗螺丝。协议层用 Filter 管 CORS、安全响应头、请求体大小和限流；会话层用 Interceptor 解析 Cookie 或 Token、加载会话、填上下文；授权层用注解加切面管动作权限和数据范围；领域层在查询条件里管资源归属。

```java
http
  .addFilterBefore(new SecurityHeadersFilter(), CorsFilter.class)
  .addFilterAfter(new RateLimitFilter(), SecurityHeadersFilter.class)
  .addFilterAfter(new SessionLoadingFilter(), RateLimitFilter.class)
  .addInterceptor(new TenantScopeInterceptor())
  .addInterceptor(new AuditInterceptor());
```

会话解析完写进 `CurrentUserHolder`，后面所有层都从这里取。这个上下文必须是请求级的，ThreadLocal 或者 Spring 的 `RequestContextHolder`，请求结束必须清，否则线程池复用会把上一个用户的身份带给下一个请求。

```java
public final class CurrentUserHolder {

    private static final ThreadLocal<AuthenticatedUser> HOLDER = new ThreadLocal<>();

    public static void set(AuthenticatedUser user) { HOLDER.set(user); }

    public static AuthenticatedUser require() {
        AuthenticatedUser user = HOLDER.get();
        if (user == null) {
            throw new UnauthorizedException();
        }
        return user;
    }

    public static void clear() { HOLDER.remove(); }
}
```

清理一定要放 finally，`chain.doFilter` 抛异常也不能漏。

解耦之后换实现就便宜了。验证码存储从内存换 Redis，限流从单机换分布式，风险策略从固定规则换成可配置的评分，都只换一个实现类。

```java
public interface RateLimiter {
    void acquire(String key, int limit, Duration window);
}

@Component
@ConditionalOnProperty(name = "security.rate-limit.mode", havingValue = "redis")
class RedisRateLimiter implements RateLimiter { ... }

@Component
@ConditionalOnProperty(name = "security.rate-limit.mode", havingValue = "memory",
                       matchIfMissing = true)
class InMemoryRateLimiter implements RateLimiter { ... }
```

超时、次数、阈值都放配置类，测试里注入一个一秒的空闲超时，就能毫秒级验证会话过期，不用真的等三十分钟。

## 怎么测

策略、编码器、限流器、哈希器都是纯逻辑，单测覆盖边界最划算。

```java
@Test
@DisplayName("空闲超时后会话不可用，即使绝对过期未到")
void idleTimeoutInvalidatesSession() {
    MutableClock clock = MutableClock.at(Instant.parse("2026-10-20T09:00:00Z"));
    SessionService service = new SessionService(store, clock, Duration.ofMinutes(30), Duration.ofHours(12));

    Session session = service.create(user, ctx, RiskAssessment.none());
    clock.advance(Duration.ofMinutes(31));

    assertFalse(service.load(session.id()).isPresent());
}
```

绝对过期也一样，只是要一路上滑动续期，最后越过十二小时再看结果。

越权适合用矩阵覆盖，再用参数化测试翻译成用例：

```java
@ParameterizedTest
@CsvSource({
  "USER,    404",
  "AGENT,   200",
  "ADMIN,   200"
})
@DisplayName("跨用户读取订单：只有具备数据权限的角色可见")
void crossUserOrderAccess(String role, int expectedStatus) throws Exception {
    mockMvc.perform(get("/api/orders/{id}", orderOfBob.getId())
            .header("Authorization", "Bearer " + tokenWithRole(role)))
        .andExpect(status().is(expectedStatus));
}
```

手工用例至少要有这么几条：不存在的账号登录，响应和耗时都要和密码错一样；同一个验证码提交两次，第二次失败；登录前后 Session ID 必须变；登出后重放旧 Cookie 返回 401；并发刷新同一个 refresh，只有一个成功；排序参数传子查询返回 400；搜索框提交 `<img src=x onerror=alert(1)>` 只显示文本；上传 `.jsp` 或双扩展名被拒；响应头里有 CSP、X-Content-Type-Options、HSTS。

流水线上能跑的先跑起来：

```yaml
- name: 依赖漏洞扫描
  run: ./gradlew dependencyCheckAnalyze

- name: 静态代码扫描
  run: semgrep --config p/owasp-top-ten --error

- name: 密钥泄露扫描
  run: gitleaks detect --source . --redact

- name: 动态扫描
  uses: zaproxy/action-baseline@v0.12.0
  with:
    target: http://localhost:8080
    fail_action: true
```

这些都是已知模式的检查，能挡住低级错误，挡不住业务逻辑漏洞。越权、并发、状态机这类问题只能靠针对性用例和人工渗透。上线前做一次威胁建模复盘，比跑十遍扫描器有用。

## 没有绝对安全的系统

这句话不是免责声明，是设计前提。

安全目标是提高攻击成本，不是消灭攻击。密码从 MD5 换 bcrypt、会话从七天缩到三十分钟、验证码从无到有，每一步都没让系统变得不可攻破，但每一步都让攻击者多花时间。

第二件事是假设某层一定会被突破。边界防火墙、WAF、应用层鉴权、数据脱敏、审计告警，任何一层失效还有别的层兜着。只靠一层，比如只靠前端藏按钮，等于没防。

第三件事是承认成本。会话短了体验差，二次验证多了转化率降，加密字段多了查询慢。这些取舍写进设计文档，登记剩余风险，比假装风险不存在专业。

另外几条原则：默认拒绝，没明确允许的一律禁止；最小权限，能用只读账号就别用读写账号；失败安全，鉴权服务挂了要拒绝请求，不是放行；不可预测，ID、令牌、挑战码都不能被猜到；可观测，认证、授权、敏感操作都要有审计日志，而且日志不能被普通账号删掉。

审计日志要能回答谁、什么时候、对什么做了什么。日志里别写密码、完整卡号、身份证号，写用户 ID、IP、UA、操作对象、结果。留存时间按合规要求，通常不少于六个月。

## 社会工程

上面所有设计都建立在"攻击者从技术入口进来"这个假设上。现实中很大一部分入侵，入口是人。

推荐一部电影，《我是谁：没有绝对安全的系统》（Who Am I – Kein System ist sicher，2014，德国）。主角 Benjamin 技术很强但不太会社交，他加入的黑客组织 CLAY，很多行动的第一步不是找漏洞，而是冒充内部人员、混进大楼、从人嘴里套出门禁和密码。电影用层层反转讲了一件事：你看到的证据，也可能是被设计过的。

它比很多安全教材直观。冒充 IT 或 HR 要一份权限、伪造发件人骗一次登录、打电话让财务紧急转账、跟着员工刷卡进门、入侵目标常看的行业网站、从外包和开源组件下手，这些手法技术防御基本无效，因为请求本身看起来是合法的。

对应的防御大多不是代码。关键操作，比如改密、转账、加白名单，要求带外二次确认，电话回拨到通讯录里的号码，而不是邮件里给的那个。密码重置别依赖"回答安全问题"这种能被社工问出来的信息。最小权限加定期复核，让一个被盗账号能做的事有限。新员工培训和钓鱼演练把"点开链接"变成一件会被记录的事，并且要有报告可疑的渠道，而且不惩罚报告的人。

电影里那句话值得记着，人是最薄弱的环节。技术能做的，是不让一个人的失误变成全系统的失守。

## 几个真实的案例

2013 年 Target 的事，攻击链几乎每一步都对应上面某一节。钓鱼拿到外包制冷公司的账号，从供应商门户进内网，横向移动到 POS，最后把恶意软件装到收银机上。POS 其实做了分区隔离，但规则配错了；供应商账号没限制可访问范围；安全设备报了警，告警没被处理。三个环节任意一个做对，损失都小很多。最后是四千万张卡、七千万人的信息，成本两亿多美元。

2017 年 Equifax 更简单。一个已知漏洞，补丁发了两个月，资产清单里没有那台机器，没人知道要修。它不是被高级攻击打穿的，是被资产管理和补丁流程漏掉的。所以依赖扫描和资产台账属于安全需求，不是运维杂事。

2018 年万豪的喜达屋预订系统，2014 年就被进了，四年没发现，三亿八千三百万人的信息受影响。英国 ICO 罚了一千八百四十万英镑。这个案例讲的是检测和驻留时间，不是入口。

2019 年 Capital One 是 SSRF 打到云元数据，加上角色权限给大了，一亿零六百万人受影响，罚款加和解超过两亿七千万美元。

2020 年 Twitter 是纯粹的社会工程。打电话冒充 IT，套到内部工具的权限，重置了 130 个高影响力账号，最后换成大约十一万八千美元的比特币。技术上内部工具有权限控制，流程上没人验证来电者身份，也没人对"批量重置高价值账号"做二次确认。

2021 年 Colonial Pipeline 是 VPN 账号密码复用，没上 MFA，输油管线停了几天，赎金四百四十万美元。同年 Log4Shell 说明开源组件的账也要算在自己头上。

2023 年 MOVEit 的零日影响两千七百多家组织、九千万人以上。2024 年 Change Healthcare 是一个没上 MFA 的远程入口，一点九亿人受影响，损失以十亿美元计。一个单点，停摆以周计，卡住的是整个行业的现金流。

这些数字来自公开报道，不同来源略有出入，但失效的环节都很清楚。大多数事故不是因为对手多强，是因为某个本该有的校验没做，或者做了没生效。

安全设计没有终点。所有措施都只能提高攻击难度，没有一个系统是绝对安全的。真正决定损失大小的，往往不是有没有被攻破，而是被攻破之后多久被发现、影响范围有多大、能不能追溯。把这三件事设计进去，比追求一个不存在的绝对安全更现实。
