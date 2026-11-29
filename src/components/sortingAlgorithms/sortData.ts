/** 数组长度可选档位 */
export const BAR_COUNT_PRESETS = [
  { label: '15', value: 15 },
  { label: '30', value: 30 },
  { label: '50', value: 50 },
  { label: '80', value: 80 },
]

/** 播放间隔（毫秒）；0 表示单步模式 */
export const SPEED_PRESETS = [
  { label: '快', value: 16 },
  { label: '中', value: 60 },
  { label: '慢', value: 150 },
  { label: '极慢', value: 300 },
  { label: '单步', value: 0 },
]

/** 数据分布 */
export const DATA_PRESETS = [
  { label: '随机', key: 'random' as const },
  { label: '基本有序', key: 'sorted' as const },
  { label: '逆序', key: 'reversed' as const },
  { label: '大量重复', key: 'duplicates' as const },
]

export type DataPresetKey = (typeof DATA_PRESETS)[number]['key']

/** 伪随机数生成器：同一 seed 永远产出同一序列，保证演示可重现 */
function createRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

/** 按指定分布生成演示数据，值域固定在 5-105 之间，柱状图比例稳定 */
export function generateArray(count: number, seed: number, preset: DataPresetKey = 'random'): number[] {
  const rand = createRandom(seed)
  const base = Array.from({ length: count }, () => Math.floor(rand() * 100) + 5)

  switch (preset) {
    case 'sorted':
      // 接近有序：局部轻微扰动
      return base
        .slice()
        .sort((a, b) => a - b)
        .map((v, i) => (i % 8 === 0 ? Math.max(3, v - 10) : v + (i % 8 === 7 ? 10 : 0)))
    case 'reversed':
      return base.slice().sort((a, b) => b - a)
    case 'duplicates':
      // 大量重复：粗粒度分档
      return base.map((v) => Math.floor(v / 5) * 5)
    case 'random':
    default:
      return base
  }
}
