import { useState } from 'react'
import { Button, Input, Select, Space, Table, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import CompareDemo from './CompareDemo'

interface Ticket {
  id: string
  title: string
  assignee: string
  status: string
  priority: string
}

const ALL_TICKETS: Ticket[] = [
  { id: '1', title: '登录页样式错位', assignee: 'me', status: 'open', priority: 'high' },
  { id: '2', title: '导出报表慢', assignee: 'zhang', status: 'open', priority: 'medium' },
  { id: '3', title: '密码重置邮件未发出', assignee: 'me', status: 'processing', priority: 'high' },
  { id: '4', title: '列表分页越界', assignee: 'li', status: 'closed', priority: 'low' },
  { id: '5', title: '移动端表单无法提交', assignee: 'me', status: 'closed', priority: 'medium' },
]

const STATUS = [
  { value: 'open', label: '待处理', color: 'red' },
  { value: 'processing', label: '处理中', color: 'orange' },
  { value: 'closed', label: '已关闭', color: 'green' },
]
const PRIORITY = [
  { value: 'high', label: '高', color: 'red' },
  { value: 'medium', label: '中', color: 'blue' },
  { value: 'low', label: '低', color: 'default' },
]

/** 改进前：所有筛选条件堆在顶部表单，要滚动找、要手动填、点搜索 */
function SearchBefore() {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string>()
  const [priority, setPriority] = useState<string>()
  const [assignee, setAssignee] = useState<string>()
  const [result, setResult] = useState<Ticket[]>(ALL_TICKETS)

  const search = () => {
    const filtered = ALL_TICKETS.filter((t) => {
      if (keyword && !t.title.includes(keyword)) return false
      if (status && t.status !== status) return false
      if (priority && t.priority !== priority) return false
      if (assignee && t.assignee !== assignee) return false
      return true
    })
    setResult(filtered)
    message.success(`搜到 ${filtered.length} 条（模拟）`)
  }

  const columns: ColumnsType<Ticket> = [
    { title: '标题', dataIndex: 'title' },
    {
      title: '状态',
      dataIndex: 'status',
      render: (s: string) => <Tag color={STATUS.find((o) => o.value === s)?.color}>{STATUS.find((o) => o.value === s)?.label}</Tag>,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      render: (p: string) => <Tag color={PRIORITY.find((o) => o.value === p)?.color}>{PRIORITY.find((o) => o.value === p)?.label}</Tag>,
    },
  ]

  return (
    <div>
      <Space direction="vertical" size={12} style={{ width: '100%', marginBottom: 16 }}>
        <Input placeholder="关键词" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        <Select style={{ width: '100%' }} placeholder="状态" options={STATUS} value={status} onChange={setStatus} allowClear />
        <Select style={{ width: '100%' }} placeholder="优先级" options={PRIORITY} value={priority} onChange={setPriority} allowClear />
        <Select
          style={{ width: '100%' }}
          placeholder="指派人"
          options={[
            { value: 'me', label: '指派给我' },
            { value: 'zhang', label: '张三' },
            { value: 'li', label: '李四' },
          ]}
          value={assignee}
          onChange={setAssignee}
          allowClear
        />
        <Button type="primary" onClick={search}>搜索</Button>
      </Space>
      <Table size="small" rowKey="id" columns={columns} dataSource={result} pagination={false} />
    </div>
  )
}

const ASSIGNEES = [
  { value: 'me', label: '指派给我' },
  { value: 'zhang', label: '张三' },
  { value: 'li', label: '李四' },
]

/** 改进后：左侧可折叠高级筛选 + 右侧顶部快捷标签 + 右侧列表（两侧共享同一状态，联动） */
function SearchAfter() {
  // 单一数据源：右侧快捷标签和左侧面板读写的都是这一套状态
  const [assignee, setAssignee] = useState<string | undefined>('me')
  const [status, setStatus] = useState<string | undefined>('open')
  const [priority, setPriority] = useState<string | undefined>()
  const [keyword, setKeyword] = useState('')
  const [panelOpen, setPanelOpen] = useState(false)

  const filtered = ALL_TICKETS.filter((t) => {
    if (assignee && t.assignee !== assignee) return false
    if (status && t.status !== status) return false
    if (keyword && !t.title.includes(keyword)) return false
    if (priority && t.priority !== priority) return false
    return true
  })

  // 单选切换：再点一次取消
  const toggle = (current: string | undefined, value: string, setter: (v: string | undefined) => void) =>
    setter(current === value ? undefined : value)

  const columns: ColumnsType<Ticket> = [
    { title: '标题', dataIndex: 'title' },
    {
      title: '状态',
      dataIndex: 'status',
      render: (s: string) => <Tag color={STATUS.find((o) => o.value === s)?.color}>{STATUS.find((o) => o.value === s)?.label}</Tag>,
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      render: (p: string) => <Tag color={PRIORITY.find((o) => o.value === p)?.color}>{PRIORITY.find((o) => o.value === p)?.label}</Tag>,
    },
  ]

  return (
    <div style={{ display: 'flex', gap: 12 }}>
      {/* 左侧高级筛选：默认折叠，点展开 */}
      <div
        style={{
          width: panelOpen ? 220 : 48,
          borderRight: '1px solid #f0f0f0',
          paddingRight: 12,
          transition: 'width 0.2s',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        <Button
          type="text"
          size="small"
          block
          onClick={() => setPanelOpen(!panelOpen)}
        >
          {panelOpen ? '◀ 收起筛选' : '▶ 高级筛选'}
        </Button>
        {panelOpen && (
          <Space direction="vertical" size={12} style={{ width: '100%', marginTop: 8 }}>
            <Input placeholder="关键词" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
            <div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 4 }}>状态</div>
              <Space wrap>
                {STATUS.map((s) => (
                  <Tag.CheckableTag
                    key={s.value}
                    checked={status === s.value}
                    onChange={() => toggle(status, s.value, setStatus)}
                  >
                    {s.label}
                  </Tag.CheckableTag>
                ))}
              </Space>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 4 }}>优先级</div>
              <Space wrap>
                {PRIORITY.map((p) => (
                  <Tag.CheckableTag
                    key={p.value}
                    checked={priority === p.value}
                    onChange={() => toggle(priority, p.value, setPriority)}
                  >
                    {p.label}
                  </Tag.CheckableTag>
                ))}
              </Space>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.45)', marginBottom: 4 }}>指派人</div>
              <Space wrap>
                {ASSIGNEES.map((a) => (
                  <Tag.CheckableTag
                    key={a.value}
                    checked={assignee === a.value}
                    onChange={() => toggle(assignee, a.value, setAssignee)}
                  >
                    {a.label}
                  </Tag.CheckableTag>
                ))}
              </Space>
            </div>
          </Space>
        )}
      </div>

      {/* 右侧：顶部快捷标签 + 下方列表（与左侧共享同一状态） */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <Space wrap style={{ marginBottom: 12 }}>
          <Tag.CheckableTag
            checked={assignee === 'me'}
            onChange={() => toggle(assignee, 'me', setAssignee)}
            style={{ fontSize: 13, padding: '2px 10px' }}
          >
            指派给我的
          </Tag.CheckableTag>
          <Tag.CheckableTag
            checked={status === 'open'}
            onChange={() => toggle(status, 'open', setStatus)}
            style={{ fontSize: 13, padding: '2px 10px' }}
          >
            状态：待处理
          </Tag.CheckableTag>
          <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
            已筛出 {filtered.length} 条
            {assignee && assignee !== 'me' && `（指派人：${ASSIGNEES.find((a) => a.value === assignee)?.label}）`}
            {status && status !== 'open' && `（状态：${STATUS.find((s) => s.value === status)?.label}）`}
          </span>
        </Space>
        <Table size="small" rowKey="id" columns={columns} dataSource={filtered} pagination={false} />
      </div>
    </div>
  )
}

export default function SearchLayoutDemo() {
  return (
    <CompareDemo
      title="列表搜索：顶部长表单 vs 左侧折叠 + 右侧快捷标签"
      before={<SearchBefore />}
      after={<SearchAfter />}
      desc="改进前所有筛选条件堆在顶部，每次都要滚动找字段、填完点搜索；改进后高频条件做成右侧顶部快捷标签点选，低频条件收进左侧可折叠面板，列表始终主视觉。"
      beforeHint="滚动找字段 → 填 → 点搜索（多步）"
      afterHint="点快捷标签即筛（1 步），复杂条件左侧展开"
    />
  )
}
