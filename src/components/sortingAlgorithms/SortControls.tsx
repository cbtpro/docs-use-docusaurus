import type { CSSProperties, ReactNode } from 'react'
import { BAR_COUNT_PRESETS, DATA_PRESETS, SPEED_PRESETS, type DataPresetKey } from './sortData'
import { ALGORITHMS, type AlgorithmKey } from './sortSteps'
import type { StepPlayer } from './useStepPlayer'

const labelStyle: CSSProperties = { fontSize: 12, color: '#6b7280' }

const BASE_BUTTON: CSSProperties = { border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 13 }

/** 档位按钮：选中态用蓝色描边 + 浅底 */
function PresetButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '4px 10px',
        fontSize: 12,
        border: active ? '2px solid #3b82f6' : '1px solid #d1d5db',
        background: active ? '#eff6ff' : 'white',
        color: active ? '#1d4ed8' : '#374151',
        borderRadius: 4,
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  )
}

function PresetGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </div>
  )
}

/** 算法选择器：仅在未指定算法时渲染 */
export function AlgorithmPicker({
  value,
  onChange,
}: {
  value: AlgorithmKey
  onChange: (key: AlgorithmKey) => void
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ ...labelStyle, marginBottom: 8, fontSize: 13, fontWeight: 500 }}>选择算法</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {ALGORITHMS.map((algo) => {
          const active = value === algo.key
          return (
            <button
              key={algo.key}
              onClick={() => onChange(algo.key)}
              style={{
                padding: '6px 12px',
                fontSize: 13,
                border: active ? '2px solid #3b82f6' : '1px solid #d1d5db',
                background: active ? '#eff6ff' : 'white',
                color: active ? '#1d4ed8' : '#374151',
                borderRadius: 6,
                cursor: 'pointer',
                fontWeight: active ? 600 : 400,
              }}
            >
              {algo.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** 步骤进度滑块，可拖动定位到任意步骤 */
export function SortProgress({ player }: { player: StepPlayer<unknown> }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <input
        type="range"
        min={0}
        max={Math.max(0, player.total - 1)}
        value={player.index}
        onChange={(e) => player.seek(Number(e.target.value))}
        style={{ width: '100%', height: 6, cursor: 'pointer', accentColor: '#3b82f6' }}
      />
      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2, textAlign: 'right' }}>
        步骤 {player.index + 1} / {player.total}（{player.progress}%）
      </div>
    </div>
  )
}

interface SortControlsProps {
  player: StepPlayer<unknown>
  speed: number
  count: number
  preset: DataPresetKey
  onSpeedChange: (value: number) => void
  onCountChange: (value: number) => void
  onPresetChange: (key: DataPresetKey) => void
  onShuffle: () => void
}

/** 播放控制 + 演示参数设置 */
export default function SortControls({
  player,
  speed,
  count,
  preset,
  onSpeedChange,
  onCountChange,
  onPresetChange,
  onShuffle,
}: SortControlsProps) {
  const playLabel = player.isPlaying
    ? '⏸ 暂停'
    : player.isFinished
      ? '↻ 重播'
      : player.isStepMode
        ? '▶ 单步'
        : '▶ 播放'

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onClick={player.toggle}
          style={{
            ...BASE_BUTTON,
            padding: '8px 16px',
            background: player.isPlaying ? '#f59e0b' : '#22c55e',
            color: 'white',
            fontWeight: 500,
          }}
        >
          {playLabel}
        </button>
        <button
          onClick={player.prev}
          disabled={!player.canPrev}
          title="上一步"
          style={{
            ...BASE_BUTTON,
            padding: '8px 12px',
            background: '#6366f1',
            color: 'white',
            cursor: player.canPrev ? 'pointer' : 'not-allowed',
            opacity: player.canPrev ? 1 : 0.5,
          }}
        >
          ◀
        </button>
        <button
          onClick={player.next}
          disabled={!player.canNext}
          title="下一步"
          style={{
            ...BASE_BUTTON,
            padding: '8px 12px',
            background: '#6366f1',
            color: 'white',
            cursor: player.canNext ? 'pointer' : 'not-allowed',
            opacity: player.canNext ? 1 : 0.5,
          }}
        >
          ▶
        </button>
        <button
          onClick={player.reset}
          style={{ ...BASE_BUTTON, padding: '8px 12px', background: '#6b7280', color: 'white' }}
        >
          ↺ 重置
        </button>
      </div>

      <PresetGroup label="速度：">
        {SPEED_PRESETS.map((s) => (
          <PresetButton key={s.label} active={speed === s.value} label={s.label} onClick={() => onSpeedChange(s.value)} />
        ))}
      </PresetGroup>

      <PresetGroup label="数量：">
        {BAR_COUNT_PRESETS.map((c) => (
          <PresetButton key={c.value} active={count === c.value} label={c.label} onClick={() => onCountChange(c.value)} />
        ))}
      </PresetGroup>

      <PresetGroup label="分布：">
        {DATA_PRESETS.map((d) => (
          <PresetButton key={d.key} active={preset === d.key} label={d.label} onClick={() => onPresetChange(d.key)} />
        ))}
      </PresetGroup>

      <button
        onClick={onShuffle}
        style={{
          ...BASE_BUTTON,
          padding: '8px 12px',
          background: '#f0fdf4',
          color: '#16a34a',
          border: '1px solid #86efac',
        }}
      >
        🔀 换一组
      </button>
    </div>
  )
}
