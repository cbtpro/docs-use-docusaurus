import { useState } from 'react'
import { Button, Input, List, Space, Tag, message } from 'antd'
import { CheckOutlined, CloseOutlined } from '@ant-design/icons'
import CompareDemo from './CompareDemo'

interface RuleResult {
  key: string
  label: string
  pass: boolean
}

/** 校验密码：返回所有规则的结果 */
function validatePassword(pwd: string): RuleResult[] {
  return [
    { key: 'length', label: '长度 8-20 位', pass: pwd.length >= 8 && pwd.length <= 20 },
    { key: 'letter', label: '包含大小写字母', pass: /[a-z]/.test(pwd) && /[A-Z]/.test(pwd) },
    { key: 'digit', label: '包含数字', pass: /\d/.test(pwd) },
    { key: 'special', label: '包含特殊字符（!@#$%）', pass: /[!@#$%]/.test(pwd) },
    { key: 'notCommon', label: '不是弱密码（如 123456、password）', pass: !/^(123456|password|888888)$/i.test(pwd) },
  ]
}

/** 改进前：多个错误时只展示最先判断的那一个，修完才显示下一个 */
function ValidateBefore() {
  const [pwd, setPwd] = useState('')
  const [error, setError] = useState<string>('')

  const submit = () => {
    const results = validatePassword(pwd)
    // 只拿第一个未通过的规则展示
    const firstFail = results.find((r) => !r.pass)
    if (firstFail) {
      setError(firstFail.label)
      message.error(`请先解决：${firstFail.label}`)
      return
    }
    setError('')
    message.success('密码校验通过')
  }

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Input.Password
        placeholder="输入新密码，试试 'abc'"
        value={pwd}
        onChange={(e) => {
          setPwd(e.target.value)
          setError('')
        }}
      />
      <Button type="primary" onClick={submit}>提交</Button>

      {/* 只显示第一个未通过的规则 */}
      {error && <Tag color="red">{error}</Tag>}
      {!error && pwd && <Tag color="green">校验通过</Tag>}

      <Tag color="red">多个错误时只展示最先判断的那一个，用户不知道后面还有多少坑</Tag>
    </Space>
  )
}

/** 改进后：实时列出所有规则的通过状态，改一项少一项 */
function ValidateAfter() {
  const [pwd, setPwd] = useState('')
  const results = validatePassword(pwd)
  const fails = results.filter((r) => !r.pass)

  const submit = () => {
    if (fails.length > 0) {
      message.error(`还有 ${fails.length} 项未通过，请一次修完`)
      return
    }
    message.success('密码校验通过')
  }

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <Input.Password
        placeholder="输入新密码，试试 'abc'"
        value={pwd}
        onChange={(e) => setPwd(e.target.value)}
        status={pwd && fails.length > 0 ? 'error' : ''}
      />
      <Button type="primary" onClick={submit}>提交</Button>

      {/* 实时展示所有规则的通过状态：绿勾已通过、红叉未通过 */}
      {pwd && (
        <List
          size="small"
          header={
            fails.length === 0
              ? <Tag color="green">全部通过</Tag>
              : <Tag color="red">还有 {fails.length} 项未通过</Tag>
          }
          dataSource={results}
          renderItem={(r) => (
            <List.Item>
              {r.pass
                ? <CheckOutlined style={{ color: '#52c41a' }} />
                : <CloseOutlined style={{ color: '#ff4d4f' }} />}
              <span style={{ marginLeft: 8 }}>{r.label}</span>
            </List.Item>
          )}
        />
      )}

      <Tag color="green">实时列出所有规则的通过状态，改一项少一项，进度一目了然</Tag>
    </Space>
  )
}

export default function ValidateAllDemo() {
  return (
    <CompareDemo
      title="密码校验：只报第一个错误 vs 实时列出全部规则状态"
      before={<ValidateBefore />}
      after={<ValidateAfter />}
      desc="改进前多个错误时只展示最先判断的那一个，修完才显示下一个；改进后实时列出所有规则的通过状态，改一项少一项。"
      beforeHint="报错 → 修 → 再报错 → 再修（循环多次）"
      afterHint="实时显示全部规则状态 → 一次修完"
    />
  )
}
