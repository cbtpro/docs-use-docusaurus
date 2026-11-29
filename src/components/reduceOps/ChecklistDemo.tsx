import {useEffect, useState} from 'react'
import CodeBlock from '@theme/CodeBlock'
import {Alert, Button, Input, Progress, Select, Space, Tag, Typography} from 'antd'
import CompareDemo from './CompareDemo'

type Choice = {label: string; next: string; copy?: string}
type Control =
  | {kind: 'input'; label: string; initial?: string}
  | {kind: 'select'; label: string; options: string[]; initial?: string}
type Screen = {
  text: string
  choices?: Choice[]
  control?: Control
  waitFor?: string
  needsValue?: boolean
  shortcut?: string
  progress?: number
  rows?: string[][]
  normalizePhone?: boolean
}
export type Flow = Record<string, Screen>

function DemoFlow({screens}: {screens: Flow}) {
  const [current, setCurrent] = useState('start')
  const initialValue = screens.start.control?.initial ?? ''
  const [value, setValue] = useState(initialValue)
  const [copyError, setCopyError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [steps, setSteps] = useState(0)
  const screen = screens[current]
  const control = screen.control
  const shownValue = screen.normalizePhone ? value.replace(/\s/g, '') : value

  useEffect(() => {
    if (!screen.waitFor) return
    const next = screen.waitFor
    const timer = window.setTimeout(() => setCurrent(next), 1200)
    return () => window.clearTimeout(timer)
  }, [screen, steps, attempt])

  async function advance({next, copy}: Choice) {
    if (copy) {
      try {
        await navigator.clipboard.writeText(copy)
      } catch {
        setCopyError(true)
        return
      }
    }
    setCopyError(false)
    const initial = screens[next].control?.initial
    if (initial !== undefined) setValue(initial)
    setCurrent(next)
    setSteps((count) => count + 1)
  }

  function reset() {
    setCurrent('start')
    setValue(initialValue)
    setSteps(0)
    setCopyError(false)
    setAttempt((count) => count + 1)
  }

  return (
    <Space
      orientation="vertical"
      size="small"
      style={{display: 'flex'}}
      tabIndex={screen.shortcut ? 0 : undefined}
      onKeyDown={(event) => {
        const [choice] = screen.choices ?? []
        if (!choice || !screen.shortcut || event.target !== event.currentTarget) return
        if (!event.ctrlKey && !event.altKey && !event.metaKey && !event.nativeEvent.isComposing
          && event.key.toLowerCase() === screen.shortcut) {
          event.preventDefault()
          void advance(choice)
        }
      }}
    >
      <Alert
        type={screen.choices || screen.waitFor ? 'info' : 'success'}
        title={<span aria-live="polite">{screen.text.replaceAll('$值', () => shownValue || '未填写')}</span>}
      />
      {screen.progress !== undefined && <Progress percent={screen.progress} />}
      {screen.rows && (
        <table style={{marginBottom: 0}}>
          <thead>
            <tr>{screen.rows[0].map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr>
          </thead>
          <tbody>
            {screen.rows.slice(1).map((row) => (
              <tr key={row[0]}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
      {screen.shortcut && <Typography.Text type="secondary">聚焦演示区域后可按 {screen.shortcut.toUpperCase()}。</Typography.Text>}
      {control?.kind === 'input' && (
        <Input
          key={`${current}-${attempt}`}
          aria-label={control.label}
          placeholder={control.label}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      )}
      {control?.kind === 'select' && (
        <Select
          key={`${current}-${attempt}`}
          aria-label={control.label}
          placeholder={control.label}
          value={value || undefined}
          options={control.options.map((option) => ({label: option, value: option}))}
          onChange={setValue}
          style={{minWidth: 180, maxWidth: '100%'}}
          showSearch
        />
      )}
      {copyError && <Alert type="error" title="无法写入剪贴板，请手动选中编号复制。" />}
      <Space wrap>
        {screen.choices?.map((choice, index) => (
          <Button
            key={choice.label}
            type={index === 0 ? 'primary' : 'default'}
            disabled={screen.needsValue && !value.trim()}
            onClick={() => void advance(choice)}
          >
            {choice.label}
          </Button>
        ))}
      </Space>
      <Space wrap>
        <Tag>已执行 {steps} 次步骤操作</Tag>
        <Button size="small" onClick={reset}>
          重来
        </Button>
      </Space>
    </Space>
  )
}

export default function ChecklistDemo({title, before, after}: {title: string; before: Flow; after: Flow}) {
  return (
    <>
      <CompareDemo
        title={title}
        beforeHint="从原操作路径开始"
        afterHint="试试优化后的操作路径"
        before={<DemoFlow key="before" screens={before} />}
        after={<DemoFlow key="after" screens={after} />}
      />
      <details>
        <summary>查看改进后演示的状态配置</summary>
        <CodeBlock language="json">{JSON.stringify(after, null, 2)}</CodeBlock>
      </details>
    </>
  )
}
