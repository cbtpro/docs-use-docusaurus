"""Generate article-local SVG diagrams. Run from any working directory."""
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'blog/2026-11-18-spring-message-subscription-transactions/images'
OUT.mkdir(parents=True, exist_ok=True)

def render(name, title, subtitle, nodes, edges, height, groups=(), notes=()):
    parts = [f'''<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="{height}" viewBox="0 0 1000 {height}" role="img" aria-labelledby="title desc">
<title id="title">{escape(title)}</title><desc id="desc">{escape(subtitle)}</desc>
<defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="8" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9Z" fill="#536579"/></marker></defs>
<style>text{{font-family:system-ui,-apple-system,'PingFang SC','Microsoft YaHei',sans-serif;fill:#24364b}}.edge{{fill:none;stroke:#536579;stroke-width:2;marker-end:url(#arrow)}}.label{{font-size:16px;paint-order:stroke;stroke:#fff;stroke-width:7px;stroke-linejoin:round}}.body{{font-size:19px}}.note{{font-size:17px;fill:#52647a}}</style>
<rect width="1000" height="{height}" rx="16" fill="#fff"/>
<text x="38" y="48" font-size="27" font-weight="700">{escape(title)}</text>
<text x="38" y="80" class="note">{escape(subtitle)}</text>''']
    for x,y,w,h,label,color in groups:
        parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{color}" stroke="#b9c9d9" stroke-dasharray="7 5"/><text x="{x+18}" y="{y+29}" font-size="18" font-weight="600">{escape(label)}</text>')
    for points,label,lx,ly in edges:
        parts.append(f'<polyline points="{points}" class="edge"/>')
        if label:
            parts.append(f'<text x="{lx}" y="{ly}" text-anchor="middle" class="label">{escape(label)}</text>')
    colors={'normal':('#edf4ff','#87a9d4'), 'ok':('#eaf7f0','#78b494'), 'bad':('#fff1ed','#d99c89'), 'pending':('#fff8e8','#d6b76a')}
    for x,y,w,h,lines,kind in nodes:
        bg,stroke=colors[kind]
        parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{bg}" stroke="{stroke}" stroke-width="1.5"/>')
        for i,line in enumerate(lines):
            baseline=y+h/2-(len(lines)-1)*13+7+i*26
            parts.append(f'<text x="{x+w/2}" y="{baseline}" text-anchor="middle" class="body">{escape(line)}</text>')
    for y,line in notes:
        parts.append(f'<text x="38" y="{y}" class="note">{escape(line)}</text>')
    parts.append('</svg>')
    (OUT/f'{name}.svg').write_text('\n'.join(parts),encoding='utf-8')

render('transaction-boundaries','同步事件与异步消息的事务边界','共享的是本地数据库事务资源；跨线程或跨进程后需独立设计一致性。',[
 (90,170,300,76,['OrderService','写入订单'],'normal'),
 (590,170,300,76,['InventoryListener → Service','REQUIRED 扣减库存'],'normal'),
 (90,460,300,76,['发布者：事务 T1','独立提交 / 回滚'],'normal'),
 (590,460,300,76,['订阅者：事务 T2','显式开启后独立提交 / 回滚'],'pending'),
], [('390,208 590,208','publishEvent',490,194),('390,498 590,498','线程池 / MQ',490,482)],650,
 groups=[(38,112,924,210,'同步：同一线程 · 同一事务管理器与数据库资源 · 事务 T1','#f5f9ff'),(38,390,420,198,'异步 / 跨服务：线程或进程 A','#f5f9ff'),(542,390,420,198,'线程或进程 B','#fffbf2')],
 notes=[(285,'监听异常向外传播并符合回滚规则时，订单与库存可以共同回滚。'),(360,'异步事件不会自动继承 T1；未绑定 AFTER_COMMIT 时，也可能先于 T1 提交执行。'),(625,'T2 回滚不会自动撤销已经提交的 T1；异步执行本身也不会自动开启 T2。')])

render('synchronous-event','Spring 同步事件：统一提交或回滚','前提：同步执行、有效代理、相同事务资源，且异常符合回滚规则。',[
 (310,145,380,64,['OrderService 开启事务 T1'],'normal'),
 (310,250,380,64,['插入订单 → publishEvent'],'normal'),
 (310,355,380,74,['同步监听 → InventoryService','REQUIRED 加入 T1 并扣减库存'],'normal'),
 (70,515,380,70,['成功：提交 T1','订单与库存一起提交'],'ok'),
 (550,515,380,70,['失败：异常传播 → 回滚 T1','订单与库存一起回滚'],'bad'),
], [('500,209 500,250','',0,0),('500,314 500,355','',0,0),('500,429 500,470 260,470 260,515','成功',260,458),('500,470 740,470 740,515','异常',740,458)],650,
 groups=[(38,105,924,505,'同一线程 · 本地事务 T1','#f8fbff')])

render('after-commit','AFTER_COMMIT：原事务已提交','提交后执行只控制时机；进程崩溃仍可能丢失内存事件。',[
 (310,120,380,70,['事务 T1：保存业务数据','发布事务事件（注册回调）'],'normal'),
 (310,235,380,60,['尝试提交 T1'],'normal'),
 (60,365,380,70,['提交失败 → 回滚','不执行 AFTER_COMMIT'],'bad'),
 (560,365,380,70,['提交成功','触发 AFTER_COMMIT 监听器'],'ok'),
 (560,495,380,70,['通知 / 后置业务','写数据库：独立 Bean + REQUIRES_NEW'],'pending'),
 (560,620,380,65,['T2 提交或回滚','均不能撤销已提交的 T1'],'normal'),
], [('500,190 500,235','',0,0),('500,295 500,330 250,330 250,365','失败',250,319),('500,330 750,330 750,365','成功',750,319),('750,435 750,495','崩溃窗口',825,470),('750,565 750,620','',0,0)],740,
 notes=[(720,'结合 @Async 时，提交后只是安排异步任务；线程池拒绝和异常同样需要处理。')])

render('cross-service','跨服务：消息连接两个独立事务','示意直接发送的边界；可靠投递需 Outbox 或中间件事务消息机制。',[
 (65,150,360,72,['订单服务：事务 T1','写入订单并提交'],'normal'),
 (65,275,360,65,['发送订单事件到 MQ'],'pending'),
 (575,275,360,65,['库存服务收到事件','开启独立事务 T2'],'normal'),
 (575,395,360,65,['幂等检查 + 扣减库存'],'normal'),
 (65,540,360,75,['成功：提交 T2','随后 ACK / 提交位点'],'ok'),
 (575,540,360,75,['失败：回滚 T2','重试 / 死信 / 触发补偿'],'bad'),
], [('245,222 245,275','存在发送前崩溃窗口',370,254),('425,307 575,307','投递',500,292),('755,340 755,395','',0,0),('755,460 755,495 245,495 245,540','成功',245,484),('755,495 755,540','失败',800,515)],690,
 notes=[(655,'消费端失败只影响 T2；T1 已提交，取消订单需要新的业务补偿事务。')])

render('outbox','Transactional Outbox：持久化事件与幂等恢复','业务提交保障事件记录可恢复；允许重复投递，消费端必须幂等。',[
 (60,150,400,75,['T1：INSERT orders','INSERT outbox_event（稳定 eventId）'],'normal'),
 (60,285,400,65,['提交 T1'],'normal'),
 (560,285,380,65,['失败：订单与事件共同回滚'],'bad'),
 (60,420,400,75,['成功：事件已持久化','Worker 原子领取 / 租约恢复'],'ok'),
 (60,560,400,65,['发送 MQ → 等待 Broker 确认'],'pending'),
 (560,560,380,65,['未确认：保留并退避重试'],'pending'),
 (60,700,400,65,['已确认：标记 SENT'],'normal'),
 (560,700,380,75,['消费者 T2：幂等记录 + 业务写入','共同提交后 ACK / 提交位点'],'ok'),
], [('260,225 260,285','',0,0),('460,317 560,317','失败',510,302),('260,350 260,420','成功',303,389),('260,495 260,560','',0,0),('460,592 560,592','否',510,578),('750,560 750,457 460,457','重试',650,443),('260,625 260,700','是',290,668),('460,732 560,732','投递后处理',510,690)],875,
 notes=[(820,'发送成功但 SENT 未更新时可能重复；消费提交后 ACK 丢失也可能重投。'),(850,'T2 失败时业务与幂等记录一起回滚；幂等表不覆盖外部 HTTP / 支付副作用。')])

render('saga','Saga：独立事务之后的业务补偿','每一步已经提交；补偿是新的业务操作，并非撤销数据库提交。',[
 (60,130,370,65,['T1：创建订单（待完成）'],'normal'),
 (60,245,370,65,['T2：扣减 / 预留库存'],'normal'),
 (60,360,370,65,['T3：执行支付'],'normal'),
 (60,500,370,70,['支付成功','订单完成'],'ok'),
 (570,360,370,65,['支付明确失败 → 触发补偿'],'bad'),
 (570,500,370,70,['补偿事务 C2：恢复库存'],'pending'),
 (570,625,370,70,['补偿事务 C1：取消订单'],'pending'),
 (570,750,370,65,['补偿完成 → 业务状态一致'],'ok'),
], [('245,195 245,245','',0,0),('245,310 245,360','',0,0),('245,425 245,500','成功',280,468),('430,392 570,392','失败',500,378),('755,425 755,500','',0,0),('755,570 755,625','成功',790,610),('755,695 755,750','成功',790,732)],920,
 notes=[(855,'任一补偿失败：持久化进度、幂等重试、告警与人工恢复；不能直接标记完成。'),(885,'支付结果未知时应先查询确认；库存失败也需取消订单，避免无条件退款或恢复。')])
