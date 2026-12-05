import { useMemo, useState } from 'react'
import { Button, Dropdown, List, Tag } from 'antd'
import { DownOutlined } from '@ant-design/icons'
import CompareDemo from './CompareDemo'

const PRODUCTS = Array.from({ length: 30 }, (_, i) => ({
  id: String(i + 1), name: `商品 ${i + 1}`,
  category: ['数码', '家居', '服饰'][i % 3], price: (i + 1) * 30,
}))

function FilterPanel({ sticky }: { sticky: boolean }) {
  const [category, setCategory] = useState('全部')
  const [sort, setSort] = useState('综合')
  const [price, setPrice] = useState('全部')
  const [scrollTop, setScrollTop] = useState(0)
  const products = useMemo(() => {
    const items = PRODUCTS.filter((p) =>
      (category === '全部' || p.category === category) &&
      (price === '全部' || (price === '0-100' ? p.price <= 100 :
        price === '100-500' ? p.price > 100 && p.price <= 500 : p.price > 500)))
    return sort === '综合' ? items : items.sort((a, b) =>
      sort === '价格升序' ? a.price - b.price : b.price - a.price)
  }, [category, sort, price])
  const menu = (items: string[], change: (value: string) => void) => ({
    items: items.map((value) => ({ key: value, label: value })),
    onClick: ({ key }: { key: string }) => change(key),
  })
  return <>
    <div style={{ height: 240, overflow: 'auto', border: '1px solid #eee' }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}>
      <div style={{ position: sticky ? 'sticky' : 'static', top: 0, zIndex: 2,
        background: '#fff', display: 'flex', flexWrap: 'wrap', gap: 8, padding: 8, borderBottom: '1px solid #eee' }}>
        <Dropdown menu={menu(['全部', '数码', '家居', '服饰'], setCategory)} trigger={['click']}>
          <Button size="small">分类：{category} <DownOutlined /></Button>
        </Dropdown>
        <Dropdown menu={menu(['综合', '价格升序', '价格降序'], setSort)} trigger={['click']}>
          <Button size="small">排序：{sort} <DownOutlined /></Button>
        </Dropdown>
        <Dropdown menu={menu(['全部', '0-100', '100-500', '500+'], setPrice)} trigger={['click']}>
          <Button size="small">价格：{price} <DownOutlined /></Button>
        </Dropdown>
      </div>
      <List<(typeof PRODUCTS)[number]> size="small" dataSource={products}
        renderItem={(p) => <List.Item>{p.name} · {p.category} · ¥{p.price}</List.Item>} />
    </div>
    <Tag style={{ marginTop: 8 }} color={sticky ? 'green' : 'default'}>
      {scrollTop > 40 ? (sticky ? '筛选条吸顶，可继续切换条件' : '筛选条已滚出视野') : '在商品列表内向下滚动，查看筛选条位置'}
    </Tag>
  </>
}

export default function StickyFilterDemo() {
  return <CompareDemo title="移动端列表筛选：普通头部 vs 吸顶筛选条"
    before={<FilterPanel key="before" sticky={false} />} after={<FilterPanel key="after" sticky />}
    desc="两个筛选条都在列表滚动容器内；改进后使用 CSS sticky 保持可见，分类、排序和价格条件会更新列表。"
    beforeHint="滚下去 → 想改条件 → 滚回顶部"
    afterHint="滚下去 → 筛选条吸顶 → 随时切换" />
}
