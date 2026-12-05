import { useState } from 'react'
import { Button, Drawer, Input, Popover, Space, Table, Tag, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import CompareDemo from './CompareDemo'

interface Customer {
  id: string
  name: string
  status: string
  phone: string
}

const INITIAL: Customer[] = [
  { id: '1', name: '张三', status: 'following', phone: '13800000001' },
  { id: '2', name: '李四', status: 'new', phone: '13800000002' },
  { id: '3', name: '王五', status: 'closed', phone: '13800000003' },
]

const STATUS_OPTIONS = [
  { value: 'new', label: '新客户', color: 'blue' },
  { value: 'following', label: '跟进中', color: 'orange' },
  { value: 'closed', label: '已成交', color: 'green' },
]

const statusLabel = (s: string) => STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s
const statusColor = (s: string) => STATUS_OPTIONS.find((o) => o.value === s)?.color ?? 'default'

/** 改进前：每行一个「编辑」按钮，点进去开抽屉，改完全部字段再保存 */
function QuickEditBefore() {
  const [data, setData] = useState<Customer[]>(INITIAL)
  const [editing, setEditing] = useState<Customer | null>(null)

  const columns: ColumnsType<Customer> = [
    { title: '姓名', dataIndex: 'name' },
    {
      title: '状态',
      dataIndex: 'status',
      render: (s: string) => <Tag color={statusColor(s)}>{statusLabel(s)}</Tag>,
    },
    { title: '电话', dataIndex: 'phone' },
    {
      title: '操作',
      render: (_, row) => (
        <Button size="small" onClick={() => setEditing(row)}>
          编辑
        </Button>
      ),
    },
  ]

  return (
    <>
      <Table size="small" rowKey="id" columns={columns} dataSource={data} pagination={false} />
      <Drawer
        open={!!editing}
        title="编辑客户"
        width={360}
        onClose={() => setEditing(null)}
        extra={
          <Button
            type="primary"
            onClick={() => {
              if (!editing) return
              setData((d) => d.map((c) => (c.id === editing.id ? editing : c)))
              message.success('已保存（模拟）')
              setEditing(null)
            }}
          >
            保存
          </Button>
        }
      >
        {editing && (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Input
              addonBefore="姓名"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
            <Input
              addonBefore="电话"
              value={editing.phone}
              onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
            />
            <Input
              addonBefore="状态"
              value={statusLabel(editing.status)}
              onChange={(e) => setEditing({ ...editing, status: e.target.value })}
            />
          </Space>
        )}
      </Drawer>
    </>
  )
}

/** 改进后：表格保持纯展示；「状态」列点击弹出 Popover 快改，选完立即保存 */
function QuickEditAfter() {
  const [data, setData] = useState<Customer[]>(INITIAL)
  const [editing, setEditing] = useState<Customer | null>(null)

  const [openId, setOpenId] = useState<string | null>(null)

  const handleQuickStatus = (row: Customer, status: string) => {
    setData((d) => d.map((c) => (c.id === row.id ? { ...c, status } : c)))
    setOpenId(null)
    message.success(`已将「${row.name}」改为「${statusLabel(status)}」（模拟）`)
  }

  const columns: ColumnsType<Customer> = [
    { title: '姓名', dataIndex: 'name' },
    {
      title: '状态（点击快改）',
      dataIndex: 'status',
      render: (s: string, row) => (
        <Popover
          open={openId === row.id}
          onOpenChange={(open) => setOpenId(open ? row.id : null)}
          trigger="click"
          placement="bottomLeft"
          content={
            <Space direction="vertical" size={4} style={{ minWidth: 120 }}>
              {STATUS_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  size="small"
                  type={opt.value === s ? 'primary' : 'text'}
                  block
                  onClick={() => handleQuickStatus(row, opt.value)}
                >
                  <Tag color={opt.color} style={{ marginRight: 0 }}>
                    {opt.label}
                  </Tag>
                </Button>
              ))}
            </Space>
          }
        >
          <Tag color={statusColor(s)} style={{ cursor: 'pointer' }}>
            {statusLabel(s)} ✎
          </Tag>
        </Popover>
      ),
    },
    { title: '电话', dataIndex: 'phone' },
    {
      title: '完整编辑',
      render: (_, row) => (
        <Button size="small" type="link" onClick={() => setEditing(row)}>
          更多字段
        </Button>
      ),
    },
  ]

  return (
    <>
      <Table size="small" rowKey="id" columns={columns} dataSource={data} pagination={false} />
      <Drawer
        open={!!editing}
        title="完整编辑客户"
        width={360}
        onClose={() => setEditing(null)}
        extra={
          <Button
            type="primary"
            onClick={() => {
              if (!editing) return
              setData((d) => d.map((c) => (c.id === editing.id ? editing : c)))
              message.success('已保存（模拟）')
              setEditing(null)
            }}
          >
            保存
          </Button>
        }
      >
        {editing && (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Input
              addonBefore="姓名"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
            <Input
              addonBefore="电话"
              value={editing.phone}
              onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
            />
          </Space>
        )}
      </Drawer>
    </>
  )
}

export default function InlineDemo() {
  return (
    <CompareDemo
      title="高频字段快改：开抽屉 vs 状态列 Popover"
      before={<QuickEditBefore />}
      after={<QuickEditAfter />}
      desc="改进前每次改状态都要开抽屉、改完保存、关闭；改进后表格保持纯展示，只在「状态」列点击弹出 Popover 快改，选完立即保存，其它字段走「更多字段」抽屉。"
      beforeHint="点编辑 → 抽屉 → 改状态 → 保存 → 关闭"
      afterHint="直接点状态标签 → Popover 选新状态 → 立即保存（2 步）"
    />
  )
}
