import { useRef, useState } from 'react'
import { Button, Modal, Space, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

const ITEMS = Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1), name: `线索 #${i + 1}` }))

/** 改进前：逐条勾选 → 逐条删除 */
function BatchBefore() {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  return (
    <>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        {ITEMS.map((item) => (
          <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={selected.has(item.id)}
              onChange={() => toggle(item.id)}
            />
            <span style={{ flex: 1 }}>{item.name}</span>
            <Button size="small" danger onClick={() => setConfirmId(item.id)}>
              删除
            </Button>
          </label>
        ))}
      </Space>
      <Modal
        open={!!confirmId}
        title="确认删除"
        onOk={() => {
          setSelected((s) => {
            const next = new Set(s)
            next.delete(confirmId!)
            return next
          })
          message.success('已删除 1 条（模拟）')
          setConfirmId(null)
        }}
        onCancel={() => setConfirmId(null)}
      >
        将删除这条记录，删除后不可恢复。
      </Modal>
    </>
  )
}

/** 改进后：勾选多条 → 批量删除；Shift 连选范围 */
function BatchAfter() {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [confirming, setConfirming] = useState(false)
  const lastIndexRef = useRef(-1)

  const toggle = (index: number, id: string, shiftKey: boolean) => {
    const next = new Set(selected)
    if (shiftKey && lastIndexRef.current >= 0) {
      const start = Math.min(lastIndexRef.current, index)
      const end = Math.max(lastIndexRef.current, index)
      for (let i = start; i <= end; i++) next.add(ITEMS[i].id)
    } else {
      if (next.has(id)) next.delete(id)
      else next.add(id)
    }
    lastIndexRef.current = index
    setSelected(next)
  }

  return (
    <>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        {ITEMS.map((item, index) => (
          <label key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={selected.has(item.id)}
              onClick={(e) => toggle(index, item.id, e.shiftKey)}
              onChange={() => {}}
            />
            <span style={{ flex: 1 }}>{item.name}</span>
            {selected.has(item.id) && <Tag color="blue">已选</Tag>}
          </label>
        ))}
      </Space>
      <div style={{ marginTop: 12, padding: '8px 12px', background: '#e6f4ff', borderRadius: 4 }}>
        {selected.size === 0 ? (
          <span style={{ color: 'rgba(0,0,0,0.45)' }}>
            勾选多条（可按住 Shift 连选），然后点批量删除
          </span>
        ) : (
          <Space>
            <span>已选择 {selected.size} 条</span>
            <Button size="small" danger onClick={() => setConfirming(true)}>
              批量删除
            </Button>
          </Space>
        )}
      </div>
      <Modal
        open={confirming}
        title="确认删除"
        onOk={() => {
          message.success(`已删除 ${selected.size} 条（模拟）`)
          setSelected(new Set())
          setConfirming(false)
        }}
        onCancel={() => setConfirming(false)}
      >
        将删除 {selected.size} 条记录，删除后不可恢复。
      </Modal>
    </>
  )
}

export default function BatchDemo() {
  return (
    <CompareDemo
      title="批量操作：逐条删 vs 批量 + Shift 连选"
      before={<BatchBefore />}
      after={<BatchAfter />}
      desc="改进前每条都要点删除、确认；改进后勾选多条一次批量删除，按住 Shift 可连续选范围。"
      beforeHint="每条：勾选 → 点删除 → 确认"
      afterHint="勾选多条（Shift 连选）→ 批量删除 → 一次确认"
    />
  )
}
