import { useState } from 'react'
import { Button, Input, Slider, Space, Statistic, Tag } from 'antd'
import { MinusOutlined, PlusOutlined } from '@ant-design/icons'
import CompareDemo from './CompareDemo'

/** 改进前：纯文本框，用户得自己选单位、自己算百分比、手动敲数字 */
function NumberBefore() {
  const [price, setPrice] = useState<string>('299')
  const [discount, setDiscount] = useState<string>('8.5')

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <div style={{ marginBottom: 4, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>商品价格（元）</div>
        <Input
          style={{ width: 200 }}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="输入价格"
        />
      </div>
      <div>
        <div style={{ marginBottom: 4, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>折扣率（折）</div>
        <Input
          style={{ width: 200 }}
          value={discount}
          onChange={(e) => setDiscount(e.target.value)}
          placeholder="输入折扣"
        />
      </div>
      <Tag color="red">用户得自己想：8.5 折是多少？原价 299 打完折多少？</Tag>
    </Space>
  )
}

/** 改进后：滑块选范围 + 加减按钮微调 + 实时计算结果显示 */
function NumberAfter() {
  const [price, setPrice] = useState<number>(299)
  const [discount, setDiscount] = useState<number>(8.5)

  const finalPrice = Number((price * (discount / 10)).toFixed(2))

  return (
    <Space direction="vertical" size={20} style={{ width: '100%' }}>
      {/* 价格：滑块 + 加减按钮 */}
      <div>
        <div style={{ marginBottom: 8, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>商品价格（元）</div>
        <Space>
          <Slider
            style={{ width: 200 }}
            min={0}
            max={1000}
            step={1}
            value={price}
            onChange={setPrice}
          />
          <Space.Compact>
            <Button icon={<MinusOutlined />} onClick={() => setPrice(Math.max(0, price - 10))} />
            <Input
              style={{ width: 80, textAlign: 'center' }}
              value={price}
              onChange={(e) => {
                const v = Number(e.target.value)
                if (!Number.isNaN(v)) setPrice(Math.min(1000, Math.max(0, v)))
              }}
            />
            <Button icon={<PlusOutlined />} onClick={() => setPrice(Math.min(1000, price + 10))} />
          </Space.Compact>
        </Space>
      </div>

      {/* 折扣：滑块 + 加减按钮 */}
      <div>
        <div style={{ marginBottom: 8, color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>折扣率（折）</div>
        <Space>
          <Slider
            style={{ width: 200 }}
            min={0}
            max={10}
            step={0.1}
            value={discount}
            onChange={setDiscount}
          />
          <Space.Compact>
            <Button icon={<MinusOutlined />} onClick={() => setDiscount(Math.max(0, Math.round((discount - 0.1) * 10) / 10))} />
            <Input
              style={{ width: 80, textAlign: 'center' }}
              value={discount}
              onChange={(e) => {
                const v = Number(e.target.value)
                if (!Number.isNaN(v)) setDiscount(Math.min(10, Math.max(0, v)))
              }}
            />
            <Button icon={<PlusOutlined />} onClick={() => setDiscount(Math.min(10, Math.round((discount + 0.1) * 10) / 10))} />
          </Space.Compact>
        </Space>
      </div>

      {/* 计算结果实时结果 */}
      <div
        style={{
          padding: 16,
          background: '#f6ffed',
          border: '1px solid #b7eb8f',
          borderRadius: 6,
        }}
      >
        <Space size={24}>
          <Statistic title="原价" value={price} suffix="元" />
          <Statistic title="折扣" value={discount} suffix="折" />
          <Statistic title="折后价" value={finalPrice} precision={2} suffix="元" valueStyle={{ color: '#cf1322' }} />
        </Space>
      </div>
    </Space>
  )
}

export default function NumberInputDemo() {
  return (
    <CompareDemo
      title="数字输入：纯文本框 vs 滑块 + 加减按钮 + 实时折后价"
      before={<NumberBefore />}
      after={<NumberAfter />}
      desc="改进前用户得自己选范围、自己算结果、手动敲数字；改进后滑块快速选范围、加减按钮微调、实时显示折后价格。"
      beforeHint="自己想范围 → 手动敲数字 → 自己算结果"
      afterHint="拖滑块选范围 → 加减按钮微调 → 实时看到折后价格"
    />
  )
}
