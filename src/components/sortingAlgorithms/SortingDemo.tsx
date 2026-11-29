import { useMemo, useState } from 'react'
import SortBars from './SortBars'
import SortControls, { AlgorithmPicker, SortProgress } from './SortControls'
import SortLegend, { SortMeta } from './SortInfo'
import { generateArray, type DataPresetKey } from './sortData'
import { ALGORITHMS, STEP_TRACKERS, type AlgorithmKey, type SortStep } from './sortSteps'
import { useStepPlayer } from './useStepPlayer'

export interface SortingDemoProps {
  /** 指定算法时进入单算法模式：隐藏选择器，只演示该算法，多实例互不影响 */
  algorithm?: AlgorithmKey
}

/**
 * 排序算法演示组件（组合根）：
 * 数据生成 → 步骤追踪 → 播放引擎 → 柱状图 / 控件 / 图例，各环节相互独立。
 */
export default function SortingDemo({ algorithm }: SortingDemoProps) {
  const [pickedKey, setPickedKey] = useState<AlgorithmKey>(algorithm ?? 'bubble')
  // 指定算法时锁定，避免选中态与展示态不一致
  const activeKey = algorithm ?? pickedKey

  const [count, setCount] = useState(algorithm ? 20 : 30)
  const [speed, setSpeed] = useState(60)
  const [preset, setPreset] = useState<DataPresetKey>('random')
  const [seed, setSeed] = useState(() => Date.now())

  const data = useMemo(() => generateArray(count, seed, preset), [count, seed, preset])
  const { steps, stats } = useMemo(() => STEP_TRACKERS[activeKey](data), [activeKey, data])
  const player = useStepPlayer<SortStep>(steps, speed)

  const meta = ALGORITHMS.find((a) => a.key === activeKey) ?? ALGORITHMS[0]

  return (
    <div
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: 8,
        padding: 20,
        background: '#fafafa',
        marginTop: 16,
      }}
    >
      {algorithm ? (
        <div style={{ marginBottom: 12, fontSize: 14, fontWeight: 600, color: '#374151' }}>{meta.name} · 演示</div>
      ) : (
        <AlgorithmPicker value={pickedKey} onChange={setPickedKey} />
      )}

      <SortMeta meta={meta} />

      <div
        style={{
          background: 'white',
          borderRadius: 6,
          border: '1px solid #e5e7eb',
          marginBottom: 12,
          overflow: 'hidden',
        }}
      >
        <SortBars step={player.current} />
      </div>

      <SortProgress player={player} />

      <SortControls
        player={player}
        speed={speed}
        count={count}
        preset={preset}
        onSpeedChange={setSpeed}
        onCountChange={setCount}
        onPresetChange={setPreset}
        onShuffle={() => setSeed(Date.now())}
      />

      <SortLegend stats={stats} />
    </div>
  )
}
