import { useState, type ReactNode } from 'react'
import { Card, Segmented, Tag, Typography } from 'antd'

type Mode = 'before' | 'after'

/**
 * 统一的「改进前 / 改进后」对比容器。
 * 用 Segmented 切换两种交互，同一区域内动手操作，直观感受点击次数差异。
 */
export default function CompareDemo({
  title,
  before,
  after,
  beforeLabel = '改进前',
  afterLabel = '改进后',
  desc,
  beforeHint,
  afterHint,
}: {
  title: string
  before: ReactNode
  after: ReactNode
  beforeLabel?: string
  afterLabel?: string
  desc?: string
  beforeHint?: string
  afterHint?: string
}) {
  const [mode, setMode] = useState<Mode>('after')
  const isBefore = mode === 'before'

  return (
    <Card
      size="small"
      title={title}
      extra={
        <Segmented
          size="small"
          value={mode}
          options={[
            { label: beforeLabel, value: 'before' },
            { label: afterLabel, value: 'after' },
          ]}
          onChange={(v) => setMode(v as Mode)}
        />
      }
    >
      {desc && (
        <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
          {desc}
        </Typography.Paragraph>
      )}

      <div style={{ marginBottom: 12 }}>
        <Tag color={isBefore ? 'red' : 'green'}>
          当前：{isBefore ? beforeLabel : afterLabel}
        </Tag>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          （{isBefore ? beforeHint : afterHint}）
        </Typography.Text>
      </div>

      {isBefore ? before : after}
    </Card>
  )
}
