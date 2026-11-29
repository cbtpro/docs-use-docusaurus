import { useState } from 'react'
import { Cascader, Select, Space, Tag } from 'antd'
import CompareDemo from './CompareDemo'

const COUNTRIES = [
  { value: 'cn', label: '中国' },
  { value: 'us', label: '美国' },
]

const PROVINCES = [
  { value: 'zj', label: '浙江省' },
  { value: 'js', label: '江苏省' },
]

const CITIES = [
  { value: 'hz', label: '杭州市' },
  { value: 'nb', label: '宁波市' },
]

const DISTRICTS = [
  { value: 'xh', label: '西湖区' },
  { value: 'bj', label: '滨江区' },
]

const CASCADER_OPTIONS = [
  {
    value: 'cn',
    label: '中国',
    children: [
      {
        value: 'zj',
        label: '浙江省',
        children: [
          {
            value: 'hz',
            label: '杭州市',
            children: [
              { value: 'xh', label: '西湖区' },
              { value: 'bj', label: '滨江区' },
            ],
          },
        ],
      },
    ],
  },
]

/** 改进前：四个独立下拉框，每个都要展开 → 选择 → 收起 */
function RegionBefore() {
  const [country, setCountry] = useState<string>()
  const [province, setProvince] = useState<string>()
  const [city, setCity] = useState<string>()
  const [district, setDistrict] = useState<string>()

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Select
        style={{ width: 240 }}
        placeholder="国家"
        options={COUNTRIES}
        value={country}
        onChange={setCountry}
      />
      <Select
        style={{ width: 240 }}
        placeholder="省份"
        options={PROVINCES}
        value={province}
        onChange={setProvince}
      />
      <Select
        style={{ width: 240 }}
        placeholder="城市"
        options={CITIES}
        value={city}
        onChange={setCity}
      />
      <Select
        style={{ width: 240 }}
        placeholder="区县"
        options={DISTRICTS}
        value={district}
        onChange={setDistrict}
      />
      {country && province && city && district && (
        <Tag color="green">
          已选：{country} / {province} / {city} / {district}
        </Tag>
      )}
    </Space>
  )
}

/** 改进后：Cascader，一次展开 → 连点四次 → 自动收起 */
function RegionAfter() {
  const [value, setValue] = useState<string[]>()

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Cascader
        style={{ width: 320 }}
        options={CASCADER_OPTIONS}
        placeholder="请选择所在地区"
        value={value}
        onChange={(v) => setValue(v as string[])}
        allowClear
        showSearch
      />
      {value && (
        <Tag color="green">
          已选：{value.join(' / ')}（一次展开，连点四次完成）
        </Tag>
      )}
    </Space>
  )
}

export default function RegionDemo() {
  return (
    <CompareDemo
      title="省市区：四个下拉 vs Cascader"
      before={<RegionBefore />}
      after={<RegionAfter />}
      desc="改进前每个下拉框都要展开、选择、收起，四级共 8 次点击；改进后 Cascader 一次展开，连点四次后自动收起。"
      beforeHint="点国家 → 收起 → 点省份 → 收起 → 点城市 → 收起 → 点区县 → 收起（8 次）"
      afterHint="点输入框展开 → 点中国 → 点浙江省 → 点杭州市 → 点西湖区（5 次）"
    />
  )
}
