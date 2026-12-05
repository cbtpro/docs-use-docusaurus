import { useState } from 'react'
import { Select, Space, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

const ALL_GENDERS = [
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
  { value: 'unknown', label: '未知' },
  { value: 'other', label: '其它' },
]

// 最常用的两个，平铺出来；剩下的收进下拉
const COMMON = [
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
]
const RARE = ALL_GENDERS.filter((g) => !COMMON.some((c) => c.value === g.value))

/** 改进前：一个下拉框，展开 → 选 → 收起 */
function SelectBefore() {
  const [value, setValue] = useState<string>()

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Select
        style={{ width: 200 }}
        placeholder="请选择性别"
        options={ALL_GENDERS}
        value={value}
        onChange={(v) => {
          setValue(v)
          message.success(`已选：${ALL_GENDERS.find((g) => g.value === v)?.label}`)
        }}
      />
      <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
        展开下拉 → 点选项 → 自动收起（2 次点击）
      </span>
    </Space>
  )
}

/** 改进后：常用标签平铺，冷门收进「更多」下拉 */
function SelectAfter() {
  const [value, setValue] = useState<string>()

  const pick = (v: string) => {
    setValue(v)
    message.success(`已选：${ALL_GENDERS.find((g) => g.value === v)?.label}`)
  }

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Space wrap>
        {COMMON.map((g) => (
          <Tag.CheckableTag
            key={g.value}
            checked={value === g.value}
            onChange={() => pick(g.value)}
            style={{ fontSize: 14, padding: '4px 12px' }}
          >
            {g.label}
          </Tag.CheckableTag>
        ))}
        <Select
          style={{ width: 120 }}
          placeholder="更多"
          value={RARE.some((r) => r.value === value) ? value : undefined}
          options={RARE}
          onChange={pick}
          suffixIcon={undefined}
        />
      </Space>
      <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
        常用项直接点标签（1 次操作）；冷门项走「更多」下拉
      </span>
    </Space>
  )
}

export default function SelectQuickDemo() {
  return (
    <CompareDemo
      title="选项选取：下拉框 vs 常用平铺 + 冷门下拉"
      before={<SelectBefore />}
      after={<SelectAfter />}
      desc="改进前所有选项都塞在下拉框里，要展开、选、收起；改进后把高频项直接平铺成标签，点一下即选，冷门项才收进「更多」下拉。"
      beforeHint="展开下拉 → 点选项 → 自动收起（2 次点击）"
      afterHint="直接点标签（1 次），冷门才点更多"
    />
  )
}
