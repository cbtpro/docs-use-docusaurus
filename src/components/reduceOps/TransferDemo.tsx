import { useState } from 'react'
import { Button, Select, Space, Transfer, message } from 'antd'
import type { TransferProps } from 'antd'
import CompareDemo from './CompareDemo'

// 模拟 50 个可分配的成员
const ALL_MEMBERS = Array.from({ length: 50 }, (_, i) => ({
  key: String(i + 1),
  title: `成员 ${i + 1}`,
  description: `部门 ${(i % 5) + 1}`,
}))

/** 改进前：多选下拉框，选项多了找不到，已选的挤在输入框里 */
function TransferBefore() {
  const [selected, setSelected] = useState<string[]>(['1', '2'])

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Select
        mode="multiple"
        style={{ width: '100%' }}
        placeholder="选择项目成员（50 人）"
        options={ALL_MEMBERS.map((m) => ({ label: m.title, value: m.key }))}
        value={selected}
        onChange={(v) => setSelected(v as string[])}
        optionFilterProp="label"
        showSearch
      />
      <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
        已选 {selected.length} 人，但已选的塞在输入框里，看不清；想再找某个人要重新展开下拉翻
      </span>
      <Button
        type="primary"
        onClick={() => message.success(`已保存 ${selected.length} 名成员（模拟）`)}
      >
        保存
      </Button>
    </Space>
  )
}

/** 改进后：穿梭框，左侧全部可搜，右侧已选自动回显并置顶勾选 */
function TransferAfter() {
  const [targetKeys, setTargetKeys] = useState<string[]>(['1', '2'])
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])

  const handleChange: TransferProps['onChange'] = (keys) => {
    setTargetKeys(keys.map(String))
    message.success(`已选 ${keys.length} 人（实时）`)
  }

  const handleSelectChange: TransferProps['onSelectChange'] = (sourceSelected, targetSelected) => {
    setSelectedKeys([...sourceSelected, ...targetSelected].map(String))
  }

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Transfer
        dataSource={ALL_MEMBERS}
        targetKeys={targetKeys}
        selectedKeys={selectedKeys}
        onChange={handleChange}
        onSelectChange={handleSelectChange}
        render={(item) => item.title}
        showSearch
        filterOption={(input, item) =>
          item.title.toLowerCase().includes(input.toLowerCase()) ||
          (item.description || '').toLowerCase().includes(input.toLowerCase())
        }
        titles={['待选成员', '已选成员']}
        listStyle={{ width: 220, height: 280 }}
      />
      <span style={{ color: 'rgba(0,0,0,0.45)', fontSize: 12 }}>
        左侧搜名字或部门 → 勾选 → 点右箭头移到右侧；右侧已选自动回显，再点左箭头移除
      </span>
      <Button
        type="primary"
        onClick={() => message.success(`已保存 ${targetKeys.length} 名成员（模拟）`)}
      >
        保存
      </Button>
    </Space>
  )
}

export default function TransferDemo() {
  return (
    <CompareDemo
      title="成员选取：多选下拉 vs 穿梭框（搜索 + 回显）"
      before={<TransferBefore />}
      after={<TransferAfter />}
      desc="改进前 50 个成员塞在一个多选下拉框里，已选的挤在输入框看不清；改进后穿梭框左侧搜索勾选、右侧已选自动回显，两边各自独立可视。"
      beforeHint="展开下拉 → 搜 → 选 → 已选挤在框里看不清"
      afterHint="左侧搜 → 勾选 → 箭头移到右侧，已选一目了然"
    />
  )
}
