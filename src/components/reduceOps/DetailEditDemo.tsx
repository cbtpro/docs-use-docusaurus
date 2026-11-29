import { useState } from 'react'
import { Button, Descriptions, Input, List, Space, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

const CUSTOMERS = [
  { id: '1', name: '张三', phone: '13800000001', email: 'zhangsan@example.com', status: '跟进中' },
  { id: '2', name: '李四', phone: '13800000002', email: 'lisi@example.com', status: '已成交' },
  { id: '3', name: '王五', phone: '13800000003', email: 'wangwu@example.com', status: '新线索' },
]

type Page = 'list' | 'detail' | 'edit'

/** 改进前：列表操作栏有「详情」「编辑」两个独立按钮，分别打开两个独立页面 */
function DetailBefore() {
  const [page, setPage] = useState<Page>('list')
  const [current, setCurrent] = useState(CUSTOMERS[0])
  const [form, setForm] = useState(current)

  const openDetail = (c: typeof CUSTOMERS[0]) => {
    setCurrent(c)
    setPage('detail')
  }

  const openEdit = (c: typeof CUSTOMERS[0]) => {
    setCurrent(c)
    setForm(c)
    setPage('edit')
  }

  const save = () => {
    setCurrent(form)
    setPage('detail')
    message.success('已保存，跳回详情页（模拟）')
  }

  // 列表页：操作栏有「详情」和「编辑」两个独立入口
  if (page === 'list') {
    return (
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <List
          size="small"
          bordered
          dataSource={CUSTOMERS}
          renderItem={(c) => (
            <List.Item
              actions={[
                <Button type="link" size="small" onClick={() => openDetail(c)}>详情</Button>,
                <Button type="link" size="small" onClick={() => openEdit(c)}>编辑</Button>,
              ]}
            >
              {c.name} - {c.status}
            </List.Item>
          )}
        />
        <Tag color="red">操作栏两个独立入口：「详情」看信息、「编辑」改字段，各自跳到独立页面</Tag>
      </Space>
    )
  }

  // 独立详情页：只读展示
  if (page === 'detail') {
    return (
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Button size="small" onClick={() => setPage('list')}>← 返回列表</Button>
        <Descriptions title="客户详情" bordered size="small">
          <Descriptions.Item label="姓名">{current.name}</Descriptions.Item>
          <Descriptions.Item label="电话">{current.phone}</Descriptions.Item>
          <Descriptions.Item label="邮箱">{current.email}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color="blue">{current.status}</Tag>
          </Descriptions.Item>
        </Descriptions>
        <Tag>这是独立详情页，想改字段得回列表再点「编辑」</Tag>
      </Space>
    )
  }

  // 独立编辑页：表单输入
  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Button size="small" onClick={() => setPage('list')}>← 返回列表</Button>
      <Input addonBefore="姓名" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <Input addonBefore="电话" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      <Input addonBefore="邮箱" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <Space>
        <Button type="primary" onClick={save}>保存</Button>
        <Button onClick={() => setPage('list')}>取消</Button>
      </Space>
      <Tag color="orange">这是独立编辑页，保存后跳回详情页，想再改得回列表重新点</Tag>
    </Space>
  )
}

/** 改进后：列表点名称进单页，页内按钮切换查看/编辑模式 */
function DetailAfter() {
  const [page, setPage] = useState<'list' | 'single'>('list')
  const [mode, setMode] = useState<'view' | 'edit'>('view')
  const [data, setData] = useState(CUSTOMERS[0])
  const [form, setForm] = useState(CUSTOMERS[0])

  const openSingle = (c: typeof CUSTOMERS[0]) => {
    setData(c)
    setForm(c)
    setMode('view')
    setPage('single')
  }

  const enterEdit = () => {
    setForm(data)
    setMode('edit')
  }

  const save = () => {
    setData(form)
    setMode('view')
    message.success('已保存（停留在当前页）')
  }

  if (page === 'list') {
    return (
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <List
          size="small"
          bordered
          dataSource={CUSTOMERS}
          renderItem={(c) => (
            <List.Item>
              <Button type="link" onClick={() => openSingle(c)}>{c.name}</Button>
              <span style={{ marginLeft: 12, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
                点击名称进入单页，页内切换查看/编辑
              </span>
            </List.Item>
          )}
        />
        <Tag color="green">列表只有一个入口：点名称进单页，不再分「详情」「编辑」两个按钮</Tag>
      </Space>
    )
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Button size="small" onClick={() => setPage('list')}>← 返回列表</Button>
        <span style={{ fontSize: 16, fontWeight: 500 }}>客户详情</span>
        {mode === 'view' ? (
          <Button type="link" onClick={enterEdit}>编辑</Button>
        ) : (
          <Space>
            <Button size="small" onClick={() => setMode('view')}>取消</Button>
            <Button size="small" type="primary" onClick={save}>保存</Button>
          </Space>
        )}
      </div>

      {mode === 'view' ? (
        <Descriptions bordered size="small" column={1}>
          <Descriptions.Item label="姓名">{data.name}</Descriptions.Item>
          <Descriptions.Item label="电话">{data.phone}</Descriptions.Item>
          <Descriptions.Item label="邮箱">{data.email}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color="blue">{data.status}</Tag>
          </Descriptions.Item>
        </Descriptions>
      ) : (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Input addonBefore="姓名" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input addonBefore="电话" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input addonBefore="邮箱" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Space>
      )}

      <Tag color="green">同一页面切换「查看 / 编辑」，不跳转，保存后停留在当前页</Tag>
    </Space>
  )
}

export default function DetailEditDemo() {
  return (
    <CompareDemo
      title="客户详情：列表双入口分跳两页 vs 单页切换"
      before={<DetailBefore />}
      after={<DetailAfter />}
      desc="改进前列表操作栏有「详情」「编辑」两个独立按钮，分别打开两个独立页面；改进后列表点名称进单页，页内按钮切换查看/编辑，不跳转。"
      beforeHint="列表 → 详情页 / 编辑页（两个独立入口）"
      afterHint="列表点名称 → 单页内切换查看/编辑"
    />
  )
}
