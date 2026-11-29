import type { CSSProperties, ReactNode } from 'react'
import { BAR_COLORS } from './sortBarsLayout'
import type { AlgorithmMeta, SortStats } from './sortSteps'

const panelStyle: CSSProperties = {
  display: 'flex',
  gap: 24,
  padding: '10px 16px',
  background: 'white',
  borderRadius: 6,
  border: '1px solid #e5e7eb',
  marginBottom: 12,
  fontSize: 13,
  flexWrap: 'wrap',
}

const LEGEND_ITEMS = [
  { color: BAR_COLORS.unsorted, label: '未处理' },
  { color: BAR_COLORS.comparing, label: '比较中' },
  { color: BAR_COLORS.pendingSwap, label: '待交换' },
  { color: BAR_COLORS.swapped, label: '交换/写入' },
  { color: BAR_COLORS.sorted, label: '已排序' },
]

/** 算法复杂度与稳定性信息条 */
export function SortMeta({ meta }: { meta: AlgorithmMeta }) {
  return (
    <div style={panelStyle}>
      <span>
        <span style={{ color: '#9ca3af' }}>平均时间：</span>
        <code>{meta.timeComplexity}</code>
      </span>
      <span>
        <span style={{ color: '#9ca3af' }}>空间：</span>
        <code>{meta.spaceComplexity}</code>
      </span>
      <span>
        <span style={{ color: '#9ca3af' }}>稳定性：</span>
        <span style={{ color: meta.stable ? '#16a34a' : '#dc2626', fontWeight: 500 }}>
          {meta.stable ? '稳定' : '不稳定'}
        </span>
      </span>
    </div>
  )
}

function LegendItem({ color, label }: { color: string; label: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 14, height: 14, background: color, borderRadius: 2 }} />
      <span style={{ color: '#6b7280' }}>{label}</span>
    </div>
  )
}

/** 颜色图例 + 实时统计 */
export default function SortLegend({ stats }: { stats: SortStats | null }) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 20,
        marginTop: 12,
        padding: '8px 12px',
        background: 'white',
        borderRadius: 6,
        border: '1px solid #e5e7eb',
        fontSize: 12,
        flexWrap: 'wrap' as const,
      }}
    >
      {LEGEND_ITEMS.map((item) => (
        <LegendItem key={item.label} color={item.color} label={item.label} />
      ))}
      <div style={{ flex: 1 }} />
      {stats && (
        <>
          <span style={{ color: '#6b7280' }}>
            比较 <strong style={{ color: '#374151' }}>{stats.comparisons.toLocaleString()}</strong>
          </span>
          <span style={{ color: '#6b7280' }}>
            交换/写入 <strong style={{ color: '#374151' }}>{stats.swaps.toLocaleString()}</strong>
          </span>
          <span style={{ color: '#6b7280' }}>
            耗时 <strong style={{ color: '#374151' }}>{stats.timeMs.toFixed(2)}ms</strong>
          </span>
        </>
      )}
    </div>
  )
}
