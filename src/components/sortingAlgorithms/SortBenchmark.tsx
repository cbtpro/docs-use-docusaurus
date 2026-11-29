import { useEffect, useMemo, useState } from 'react'
import * as sorts from './sorts'

interface BenchResult {
  key: string
  name: string
  timeMs: number
  verified: boolean
  skipped?: string // 跳过原因
}

function generateArray(count: number, seed: number): number[] {
  let s = seed
  return Array.from({ length: count }, () => {
    s = (s * 16807) % 2147483647
    return Math.floor((s / 2147483647) * 100000) + 1
  })
}

const DATA_PRESETS = [
  { label: '1K', value: 1000 },
  { label: '10K', value: 10000 },
  { label: '50K', value: 50000 },
  { label: '100K', value: 100000 },
]

const DISTRIBUTIONS = [
  { label: '随机', key: 'random' },
  { label: '基本有序', key: 'sorted' },
  { label: '逆序', key: 'reversed' },
  { label: '大量重复', key: 'duplicates' },
] as const

type DistKey = (typeof DISTRIBUTIONS)[number]['key']

function makeData(size: number, dist: DistKey): number[] {
  const base = generateArray(size, 42)
  switch (dist) {
    case 'random':
      return base
    case 'sorted':
      return base.slice().sort((a, b) => a - b).map((v, i) =>
        i % 8 === 0 ? v + Math.floor(Math.random() * 50) : v,
      )
    case 'reversed':
      return base.slice().sort((a, b) => b - a)
    case 'duplicates':
      return base.map((v) => Math.floor(v / 10))
  }
}

// 算法元信息 + O(n²) 标记 + 特殊跳过条件
interface SortEntry {
  key: string
  name: string
  sortFn: (arr: number[]) => number[]
  o2: boolean
  /** 返回跳过原因，不跳过返回 null */
  shouldSkip?: (data: number[]) => string | null
}

const ALL_SORTS: SortEntry[] = [
  { key: 'bubble', name: '冒泡排序', sortFn: sorts.bubbleSort, o2: true },
  { key: 'insertion', name: '插入排序', sortFn: sorts.insertionSort, o2: true },
  { key: 'selection', name: '选择排序', sortFn: sorts.selectionSort, o2: true },
  { key: 'shell', name: '希尔排序', sortFn: sorts.shellSort, o2: false },
  { key: 'quick', name: '快速排序', sortFn: sorts.quickSort, o2: false },
  { key: 'merge', name: '归并排序', sortFn: sorts.mergeSort, o2: false },
  { key: 'heap', name: '堆排序', sortFn: sorts.heapSort, o2: false },
  { key: 'bucket', name: '桶排序', sortFn: sorts.bucketSort, o2: false },
  {
    key: 'counting',
    name: '计数排序',
    sortFn: sorts.countingSort,
    o2: false,
    shouldSkip: (data) => {
      let max = data[0], min = data[0]
      for (const n of data) {
        if (n > max) max = n
        if (n < min) min = n
      }
      const range = max - min + 1
      // 范围过大时退化，直接跳过避免误导
      if (range > 1_000_000) return `跳过（数据范围 ${range.toLocaleString()} 超过 100 万）`
      return null
    },
  },
  {
    key: 'radix',
    name: '基数排序',
    sortFn: sorts.radixSort,
    o2: false,
    shouldSkip: (data) => (data.some((n) => n < 0) ? '跳过（含负数）' : null),
  },
]

export default function SortBenchmark() {
  const [size, setSize] = useState(10000)
  const [dist, setDist] = useState<DistKey>('random')
  const [results, setResults] = useState<BenchResult[] | null>(null)
  const [running, setRunning] = useState(false)
  const [current, setCurrent] = useState<string>('')

  const data = useMemo(() => makeData(size, dist), [size, dist])
  const expectedSorted = useMemo(() => data.slice().sort((a, b) => a - b), [data])

  // 数据变化时自动重跑
  useEffect(() => {
    handleRun()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, dist])

  const handleRun = async () => {
    setRunning(true)
    setResults(null)
    setCurrent('')

    const skipO2 = size > 50000
    const targets = skipO2 ? ALL_SORTS.filter((s) => !s.o2) : ALL_SORTS

    const out: BenchResult[] = []

    for (const entry of targets) {
      // 给 UI 一个刷新机会
      await new Promise((r) => setTimeout(r, 0))
      setCurrent(entry.name)

      // 检查跳过条件
      if (entry.shouldSkip) {
        const reason = entry.shouldSkip(data)
        if (reason) {
          out.push({ key: entry.key, name: entry.name, timeMs: 0, verified: false, skipped: reason })
          continue
        }
      }

      // 预热
      entry.sortFn(data)
      const start = performance.now()
      const result = entry.sortFn(data)
      const elapsed = performance.now() - start
      const verified =
        result.length === expectedSorted.length &&
        result.every((v, i) => v === expectedSorted[i])
      out.push({ key: entry.key, name: entry.name, timeMs: elapsed, verified })
    }

    out.sort((a, b) => {
      // 被跳过的排最后
      if (a.skipped) return 1
      if (b.skipped) return -1
      return a.timeMs - b.timeMs
    })

    setCurrent('')
    setResults(out)
    setRunning(false)
  }

  const maxTime = results
    ? Math.max(...results.filter((r) => !r.skipped).map((r) => r.timeMs), 1)
    : 0
  const finishedCount = results ? results.length : 0
  const totalCount = ALL_SORTS.filter((s) => !(skipO2Calc(size) && s.o2)).length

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
      <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>性能基准测试</h3>

      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#6b7280' }}>数据量：</span>
          {DATA_PRESETS.map((p) => (
            <button
              key={p.value}
              onClick={() => setSize(p.value)}
              style={presetBtn(size === p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#6b7280' }}>分布：</span>
          {DISTRIBUTIONS.map((d) => (
            <button
              key={d.key}
              onClick={() => setDist(d.key)}
              style={presetBtn(dist === d.key)}
            >
              {d.label}
            </button>
          ))}
        </div>

        <button
          onClick={handleRun}
          disabled={running}
          style={{
            padding: '8px 16px',
            background: running ? '#9ca3af' : '#3b82f6',
            color: 'white',
            border: 'none',
            borderRadius: 6,
            cursor: running ? 'not-allowed' : 'pointer',
            fontSize: 13,
            fontWeight: 500,
            marginLeft: 'auto',
          }}
        >
          {running ? `测试中… ${current}` : '▶ 开始测试'}
        </button>
      </div>

      {size > 50000 && (
        <div style={{ fontSize: 11, color: '#f59e0b', marginBottom: 8 }}>
          * 数据量较大，已跳过冒泡/插入/选择排序（O(n²) 算法）
        </div>
      )}

      {/* 运行中进度条 */}
      {running && (
        <div style={{ marginBottom: 8 }}>
          <div
            style={{
              height: 4,
              background: '#e5e7eb',
              borderRadius: 2,
              overflow: 'hidden',
              width: '100%',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${(finishedCount / totalCount) * 100}%`,
                background: '#3b82f6',
                transition: 'width 0.2s',
              }}
            />
          </div>
        </div>
      )}

      {/* 结果列表 */}
      {results && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
          {results.map((r, idx) => {
            if (r.skipped) {
              return (
                <div
                  key={r.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '6px 12px',
                    background: '#fffbeb',
                    border: '1px dashed #fcd34d',
                    borderRadius: 4,
                  }}
                >
                  <div style={{ width: 16 }} />
                  <div style={{ width: 70, fontSize: 13, color: '#9ca3af' }}>{r.name}</div>
                  <div style={{ flex: 1, fontSize: 12, color: '#92400e' }}>{r.skipped}</div>
                </div>
              )
            }
            const widthPct = (r.timeMs / maxTime) * 100
            const isWinner = idx === 0
            return (
              <div
                key={r.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '6px 12px',
                  background: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: 4,
                }}
              >
                <div
                  style={{
                    width: 16,
                    textAlign: 'center',
                    fontSize: 12,
                    fontWeight: 600,
                    color: isWinner ? '#22c55e' : '#9ca3af',
                  }}
                >
                  {isWinner ? '🏆' : idx + 1}
                </div>
                <div style={{ width: 70, fontSize: 13, fontWeight: 500 }}>{r.name}</div>
                <div
                  style={{
                    flex: 1,
                    height: 16,
                    background: '#f3f4f6',
                    borderRadius: 3,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.max(2, widthPct)}%`,
                      background: isWinner ? '#22c55e' : '#3b82f6',
                      borderRadius: 3,
                      transition: 'width 0.15s',
                    }}
                  />
                </div>
                <div
                  style={{
                    width: 90,
                    textAlign: 'right',
                    fontSize: 13,
                    fontWeight: 600,
                    fontFamily: 'monospace',
                  }}
                >
                  {r.timeMs < 1
                    ? `${(r.timeMs * 1000).toFixed(0)}μs`
                    : `${r.timeMs.toFixed(2)} ms`}
                </div>
                <div style={{ width: 36, textAlign: 'center' }}>
                  {r.verified ? (
                    <span style={{ color: '#22c55e', fontSize: 14 }}>✓</span>
                  ) : (
                    <span style={{ color: '#ef4444', fontSize: 14 }}>✗</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {!results && !running && (
        <div style={{ padding: '40px 20px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
          点击上方「开始测试」按钮运行基准测试
        </div>
      )}
    </div>
  )
}

function presetBtn(active: boolean): React.CSSProperties {
  return {
    padding: '4px 10px',
    fontSize: 12,
    border: active ? '2px solid #3b82f6' : '1px solid #d1d5db',
    background: active ? '#eff6ff' : 'white',
    color: active ? '#1d4ed8' : '#374151',
    borderRadius: 4,
    cursor: 'pointer',
  }
}

function skipO2Calc(size: number): boolean {
  return size > 50000
}
