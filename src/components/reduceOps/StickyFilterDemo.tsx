import { useEffect, useRef, useState } from 'react'
import { Button, Dropdown, Input, List, Tag } from 'antd'
import { DownOutlined } from '@ant-design/icons'
import CompareDemo from './CompareDemo'

const PRODUCTS = Array.from({ length: 30 }, (_, i) => ({
  id: String(i + 1),
  name: `商品 ${i + 1}`,
  category: ['数码', '家居', '服饰'][i % 3],
  price: (i + 1) * 30,
}))

const CATEGORIES = ['全部', '数码', '家居', '服饰']
const SORTS = ['综合', '价格升序', '价格降序']
const PRICE_RANGES = ['全部', '0-100', '100-500', '500+']

/** 改进前：筛选组件在顶部，滚下去后想改条件得滚回顶部 */
function FilterBefore() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [category, setCategory] = useState('全部')
  const [sort, setSort] = useState('综合')
  const [price, setPrice] = useState('全部')

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => setScrollTop(el.scrollTop)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const renderMenu = (items: string[], value: string, onChange: (v: string) => void) => ({
    items: items.map((v) => ({ key: v, label: v })),
    onClick: ({ key }: { key: string }) => onChange(key),
  })

  return (
    <>
      {/* 筛选组件：在普通文档流里，滚出视野就看不到了 */}
      <div style={{ display: 'flex', gap: 8, padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
        <Dropdown menu={renderMenu(CATEGORIES, category, setCategory)} trigger={['click']}>
          <Button>分类：{category} <DownOutlined /></Button>
        </Dropdown>
        <Dropdown menu={renderMenu(SORTS, sort, setSort)} trigger={['click']}>
          <Button>排序：{sort} <DownOutlined /></Button>
        </Dropdown>
        <Dropdown menu={renderMenu(PRICE_RANGES, price, setPrice)} trigger={['click']}>
          <Button>价格：{price} <DownOutlined /></Button>
        </Dropdown>
      </div>
      <div ref={scrollRef} style={{ height: 240, overflow: 'auto', marginTop: 8 }}>
        <List
          size="small"
          dataSource={PRODUCTS.slice(0, 15)}
          renderItem={(p) => <List.Item>{p.name} - {p.category} - ¥{p.price}</List.Item>}
        />
      </div>
      <div style={{ marginTop: 8 }}>
        <Tag>滚动位置：{scrollTop}px（滚下去后筛选条看不见，要改条件得滚回顶部）</Tag>
      </div>
    </>
  )
}

/** 改进后：筛选条吸顶，滚出初始位置时吸附在顶部 */
function FilterAfter() {
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [sticky, setSticky] = useState(false)
  const [category, setCategory] = useState('全部')
  const [sort, setSort] = useState('综合')
  const [price, setPrice] = useState('全部')

  useEffect(() => {
    const root = scrollRef.current
    const sentinel = sentinelRef.current
    if (!root || !sentinel) return

    const measure = () => {
      const rootRect = root.getBoundingClientRect()
      const sentinelRect = sentinel.getBoundingClientRect()
      // 哨兵还在可视区内，说明筛选条还在原位；滚出后吸附
      setSticky(sentinelRect.bottom < rootRect.top)
    }

    root.addEventListener('scroll', measure, { passive: true })
    measure()
    return () => root.removeEventListener('scroll', measure)
  }, [])

  const renderMenu = (items: string[], value: string, onChange: (v: string) => void) => ({
    items: items.map((v) => ({ key: v, label: v })),
    onClick: ({ key }: { key: string }) => onChange(key),
  })

  return (
    <>
      {/* 吸顶容器：吸附时 top:0 */}
      <div
        style={{
          position: sticky ? 'sticky' : 'relative',
          top: 0,
          zIndex: 10,
          background: '#fff',
          display: 'flex',
          gap: 8,
          padding: '8px 0',
          borderBottom: sticky ? '1px solid #f0f0f0' : 'none',
        }}
      >
        <Dropdown menu={renderMenu(CATEGORIES, category, setCategory)} trigger={['click']}>
          <Button size="small">分类：{category} <DownOutlined /></Button>
        </Dropdown>
        <Dropdown menu={renderMenu(SORTS, sort, setSort)} trigger={['click']}>
          <Button size="small">排序：{sort} <DownOutlined /></Button>
        </Dropdown>
        <Dropdown menu={renderMenu(PRICE_RANGES, price, setPrice)} trigger={['click']}>
          <Button size="small">价格：{price} <DownOutlined /></Button>
        </Dropdown>
        {sticky && <Tag color="orange" style={{ marginLeft: 'auto' }}>吸顶中</Tag>}
      </div>
      <div ref={scrollRef} style={{ height: 240, overflow: 'auto' }}>
        {/* 哨兵：用来判断筛选条是否滚出了初始位置 */}
        <div ref={sentinelRef} style={{ height: 1 }} aria-hidden />
        <List
          size="small"
          dataSource={PRODUCTS}
          renderItem={(p) => <List.Item>{p.name} - {p.category} - ¥{p.price}</List.Item>}
        />
      </div>
      <div style={{ marginTop: 8 }}>
        <Tag color={sticky ? 'orange' : 'green'}>
          {sticky ? '筛选条已吸顶，随时可以切换条件' : '筛选条在原位，往下滚试试'}
        </Tag>
      </div>
    </>
  )
}

export default function StickyFilterDemo() {
  return (
    <CompareDemo
      title="移动端列表筛选：普通头部 vs 吸顶筛选条"
      before={<FilterBefore />}
      after={<FilterAfter />}
      desc="改进前筛选条在顶部，滚下去后想改条件得滚回顶部；改进后筛选条吸顶，滚出初始位置后吸附在容器顶部，随时切换条件。"
      beforeHint="滚下去 → 想改条件 → 滚回顶部"
      afterHint="滚下去 → 筛选条吸顶 → 随时切换"
    />
  )
}
