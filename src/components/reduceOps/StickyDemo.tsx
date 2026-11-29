import { useEffect, useRef, useState } from 'react'
import { Button, Space, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

/** 改进前：保存按钮固定在底部，表单很长时要滚到底部才能点 */
function StickyBefore() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => setScrollTop(el.scrollTop)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <p style={{ color: 'rgba(0,0,0,0.65)' }}>
        往下滚动表单，保存按钮始终在底部，滚不到它就点不到。
      </p>
      <div
        ref={scrollRef}
        style={{
          height: 240,
          overflow: 'auto',
          border: '1px solid #f0f0f0',
          borderRadius: 6,
          padding: '0 16px',
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              height: 48,
              margin: '8px 0',
              background: '#fafafa',
              borderRadius: 4,
              padding: 12,
              color: 'rgba(0,0,0,0.45)',
            }}
          >
            字段 {i}（模拟长表单）
          </div>
        ))}
        <div style={{ textAlign: 'right', padding: '12px 0' }}>
          <Space>
            <Button>取消</Button>
            <Button type="primary" onClick={() => message.success('已保存（模拟）')}>
              保存
            </Button>
          </Space>
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <Tag>当前滚动位置：{scrollTop}px</Tag>
      </div>
    </>
  )
}

/** 改进后：按钮滚出视野时吸底，回到底部时恢复原位 */
function StickyAfter() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [anchorVisible, setAnchorVisible] = useState(true)

  useEffect(() => {
    const root = scrollRef.current
    const sentinel = sentinelRef.current
    if (!root || !sentinel) return

    const measure = () => {
      const rootRect = root.getBoundingClientRect()
      const anchorRect = sentinel.getBoundingClientRect()
      // 锚点完全在滚动可视区内即恢复原位
      const visible =
        anchorRect.top >= rootRect.top - 1 &&
        anchorRect.bottom <= rootRect.bottom + 1
      setAnchorVisible(visible)
    }

    const observer = new IntersectionObserver(measure, { root })
    observer.observe(sentinel)
    root.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      root.removeEventListener('scroll', measure)
    }
  }, [])

  const sticky = !anchorVisible

  return (
    <>
      <p style={{ color: 'rgba(0,0,0,0.65)' }}>
        往下滚动，按钮会吸附到区域底部；滚回底部时自动恢复原位。
      </p>
      <div
        ref={scrollRef}
        style={{
          height: 240,
          overflow: 'auto',
          border: '1px solid #f0f0f0',
          borderRadius: 6,
          padding: '0 16px',
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              height: 48,
              margin: '8px 0',
              background: '#fafafa',
              borderRadius: 4,
              padding: 12,
              color: 'rgba(0,0,0,0.45)',
            }}
          >
            字段 {i}（模拟长表单）
          </div>
        ))}
        <div ref={sentinelRef} style={{ height: 1 }} aria-hidden />
        <div
          style={{
            position: sticky ? 'sticky' : 'relative',
            bottom: 0,
            textAlign: 'right',
            padding: '12px 0',
            background: 'var(--ifm-background-surface-color, #fff)',
            borderTop: sticky ? '1px solid #f0f0f0' : 'none',
          }}
        >
          <Tag color={sticky ? 'orange' : 'green'}>
            {sticky ? 'sticky（吸底）' : 'inline（原位）'}
          </Tag>
          <Space style={{ marginLeft: 8 }}>
            <Button>取消</Button>
            <Button type="primary" onClick={() => message.success('已保存（模拟）')}>
              保存
            </Button>
          </Space>
        </div>
      </div>
    </>
  )
}

export default function StickyDemo() {
  return (
    <CompareDemo
      title="长表单保存按钮：固定 vs 吸附"
      before={<StickyBefore />}
      after={<StickyAfter />}
      desc="改进前按钮固定在底部，滚到中间想保存得手动滚回去；改进后按钮在滚出视野时自动吸底，始终可达。"
      beforeHint="滚到中间 → 想保存 → 滚回底部 → 点保存"
      afterHint="滚到中间 → 按钮自动吸底 → 直接点"
    />
  )
}
