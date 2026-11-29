import { useState } from 'react'
import { Button, Input, Space, Tag, message } from 'antd'
import CompareDemo from './CompareDemo'

// 一段带空格和多余文字的脏数据，模拟从微信复制的内容
const DIRTY = '备注：身份证 330106 19900307 7750，下次记得更新'

// 身份证校验位算法
function isValidIdCard(id: string): boolean {
  if (!/^\d{17}[\dXx]$/.test(id)) return false
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
  const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']
  let sum = 0
  for (let i = 0; i < 17; i++) sum += parseInt(id[i], 10) * weights[i]
  return checkCodes[sum % 11] === id[17].toUpperCase()
}

/** 改进前：原样粘贴，用户自己清理 */
function IdCardBefore() {
  const [value, setValue] = useState('')

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Input
        placeholder="粘贴身份证号"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <Button onClick={() => setValue(DIRTY)}>模拟粘贴脏数据</Button>
      <Tag color="red">内容原样进框，空格和多余文字要手动删</Tag>
    </Space>
  )
}

/** 改进后：粘贴自动清洗 + 校验 */
function IdCardAfter() {
  const [value, setValue] = useState('')

  const simulatePaste = (raw: string) => {
    const cleaned = raw.replace(/\s+/g, '').match(/\d{17}[\dXx]/)?.[0] || ''
    if (!cleaned) {
      message.warning('未识别到有效的身份证号')
      return
    }
    setValue(cleaned.toUpperCase())
    if (isValidIdCard(cleaned)) {
      message.success('已自动清洗并通过校验')
    } else {
      message.error('身份证号校验位不正确，请检查')
    }
  }

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Input
        placeholder="粘贴身份证号自动识别"
        value={value}
        onPaste={(e) => {
          e.preventDefault()
          simulatePaste(e.clipboardData.getData('text'))
        }}
        onChange={(e) => setValue(e.target.value)}
      />
      <Button onClick={() => simulatePaste(DIRTY)}>模拟粘贴脏数据</Button>
      <Tag color="green" style={{ fontSize: 12 }}>
        {value
          ? isValidIdCard(value)
            ? `识别成功：${value}（校验位正确）`
            : `${value}（校验位不正确）`
          : '自动清洗空格、提取 18 位、校验校验位'}
      </Tag>
    </Space>
  )
}

export default function IdCardDemo() {
  return (
    <CompareDemo
      title="粘贴即识别：手动清洗 vs 自动"
      before={<IdCardBefore />}
      after={<IdCardAfter />}
      desc="改进前粘贴进来的内容带空格和多余文字，要手动删、手动数位数、手动校验；改进后粘贴时自动清洗提取 18 位并校验校验位。"
      beforeHint="粘贴 → 手动删空格 → 手动校验"
      afterHint="粘贴 → 自动清洗 + 自动校验"
    />
  )
}
