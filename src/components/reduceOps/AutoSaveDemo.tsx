import { useEffect, useRef, useState } from 'react'
import { Button, Input, Space, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

const DRAFT_KEY = 'reduce-ops-demo-draft'

/** 改进前：填完点保存，误关页面全丢 */
function SaveBefore() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Input placeholder="姓名" value={name} onChange={(e) => setName(e.target.value)} />
      <Input placeholder="电话" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Button
        type="primary"
        onClick={() => {
          message.success('已保存（模拟）')
          localStorage.removeItem(DRAFT_KEY)
        }}
      >
        保存
      </Button>
      <Tag color="red">关页面 = 白填了</Tag>
    </Space>
  )
}

/** 改进后：输入自动存草稿，下次打开接着填 */
function SaveAfter() {
  const [name, setName] = useState(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}')
      return draft.name || ''
    } catch {
      return ''
    }
  })
  const [phone, setPhone] = useState(() => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}')
      return draft.phone || ''
    } catch {
      return ''
    }
  })
  const [lastSaved, setLastSaved] = useState('')
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  // 防抖自动保存
  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, phone }))
      setLastSaved(new Date().toLocaleTimeString())
    }, 800)
    return () => clearTimeout(debounceRef.current)
  }, [name, phone])

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Input placeholder="姓名" value={name} onChange={(e) => setName(e.target.value)} />
      <Input placeholder="电话" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <Space>
        <Button
          type="primary"
          onClick={() => {
            message.success('已保存（模拟）')
            localStorage.removeItem(DRAFT_KEY)
            setName('')
            setPhone('')
            setLastSaved('')
          }}
        >
          提交
        </Button>
        <Button
          onClick={() => {
            localStorage.removeItem(DRAFT_KEY)
            setName('')
            setPhone('')
            setLastSaved('')
            message.info('草稿已清空（模拟）')
          }}
        >
          清空草稿
        </Button>
      </Space>
      <Tag color="green">
        {lastSaved ? `草稿已自动保存于 ${lastSaved}` : '输入后自动保存草稿'}
      </Tag>
    </Space>
  )
}

export default function AutoSaveDemo() {
  return (
    <CompareDemo
      title="表单自动保存：手动保存 vs 草稿"
      before={<SaveBefore />}
      after={<SaveAfter />}
      desc="改进前要手动点保存，误关页面就白填；改进后输入停顿 800ms 自动存草稿，下次打开自动回填。"
      beforeHint="填完 → 点保存 → 忘了点就丢了"
      afterHint="输入 → 自动存草稿 → 关掉再打开接着填"
    />
  )
}
