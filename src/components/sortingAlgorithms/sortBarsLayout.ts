import type { SortStep } from './sortSteps'

/** 柱子配色 —— 图表与图例共享，单一来源 */
export const BAR_COLORS = {
  unsorted: '#3b82f6',
  comparing: '#f59e0b',
  pendingSwap: '#a855f7',
  swapped: '#ef4444',
  sorted: '#22c55e',
} as const

const BAR_GAP = 2
const BAR_MAX_WIDTH = 40
const BAR_BASE_OFFSET = 8
const VALUE_LABEL_SPACE = 14
const MAX_LIFT = 34
const VALUE_LABEL_LIMIT = 30

export interface SortBarsProps {
  step: SortStep | null
  height?: number
}

/** 单根柱子在某一时刻的视觉状态 */
export interface BarVisual {
  /** 元素 id（身份标识，跨步骤追踪用） */
  id: number
  /** 当前槽位索引 */
  slot: number
  /** x 坐标（CSS 像素，容器内相对左边缘） */
  x: number
  /** 柱高（CSS 像素） */
  h: number
  /** 顶部抬升量（交换动画时用，负数 = 下沉） */
  lift: number
  /** 整体透明度 */
  opacity: number
  /** 填充色 */
  color: string
  /** 下方数值标签 */
  label: string | null
}

/** 整个图表的渲染计划 */
export interface ChartPlan {
  /** 以元素 id 为 key —— 交换/搬移时能找到同一元素的 from/to */
  byId: Map<number, BarVisual>
  /** 槽位数组，按位置顺序遍历 */
  bySlot: BarVisual[]
  geom: ChartGeom
}

export interface ChartGeom {
  /** 容器 CSS 宽度 */
  cssWidth: number
  /** 绘图区 CSS 高度（不含数值标签区） */
  chartHeight: number
  /** 底部基线距容器底的距离 */
  baseOffset: number
  /** 柱子宽度 */
  barWidth: number
  /** 左右实际内边距 */
  padX: number
  /** 是否显示数值标签 */
  showLabels: boolean
  /** 标签区所占高度 */
  labelSpace: number
  /** 容器总高度 */
  totalHeight: number
}

/** 交换动画时柱子的垂直错位量 —— 与 HTML 版本逻辑完全对齐 */
function resolveMotion(
  slot: number,
  array: number[],
  comparing: number[],
  maxVal: number,
  chartHeight: number,
  totalHeight: number,
): { lift: number; opacity: number } {
  const barHeight = (array[slot] / maxVal) * chartHeight
  const headroom = Math.max(0, totalHeight - BAR_BASE_OFFSET - 4 - barHeight)
  const lift = Math.min(MAX_LIFT, headroom)

  if (comparing.length === 2) {
    const otherSlot = comparing[0] === slot ? comparing[1] : comparing[0]
    const otherHeight = (array[otherSlot] / maxVal) * chartHeight
    // 交换：矮柱从上方飘过（正值 lift），高柱略下沉（负值 lift）
    return { lift: barHeight <= otherHeight ? lift : -4, opacity: 0.92 }
  }
  // 归并/桶/计数/基数的覆盖写入：柱子上浮滑向目标位置
  return { lift, opacity: 0.92 }
}

/**
 * 纯函数：根据一个 SortStep 和容器 CSS 宽度，算出整幅图的渲染计划。
 * 不读 DOM、不持有状态，可单测可复用。
 */
export function computeChartPlan(
  step: SortStep,
  cssWidth: number,
  chartHeight: number,
): ChartPlan {
  const { array, ids, comparing, swapped, pendingSwap, sortedUpTo, sortedPrefix, sortedIndices } = step
  const n = array.length
  const showLabels = n <= VALUE_LABEL_LIMIT
  const labelSpace = showLabels ? VALUE_LABEL_SPACE : 0
  const totalHeight = chartHeight + labelSpace + (showLabels ? 12 : 20)

  // 柱子宽度：剩余空间平分，上限 BAR_MAX_WIDTH，保证间距不会被压缩
  const barWidth = Math.min(BAR_MAX_WIDTH, (cssWidth - (n - 1) * BAR_GAP) / n)
  const actualPadX = (cssWidth - barWidth * n - BAR_GAP * (n - 1)) / 2
  const maxVal = Math.max(...array, 1)

  const byId = new Map<number, BarVisual>()
  const bySlot: BarVisual[] = new Array(n)

  for (let slot = 0; slot < n; slot++) {
    const val = array[slot]
    const id = ids[slot]
    const x = actualPadX + slot * (barWidth + BAR_GAP)
    const h = (val / maxVal) * chartHeight

    const isComparing = comparing.includes(slot)
    const isPendingSwap = pendingSwap?.includes(slot) ?? false
    const isSettled =
      (sortedUpTo > 0 && slot >= n - sortedUpTo) ||
      ((sortedPrefix ?? 0) > 0 && slot < (sortedPrefix ?? 0)) ||
      (sortedIndices?.includes(slot) ?? false)

    let color: string = BAR_COLORS.unsorted as string
    if (isPendingSwap) color = BAR_COLORS.pendingSwap
    else if (isComparing) color = swapped ? BAR_COLORS.swapped : BAR_COLORS.comparing
    else if (isSettled) color = BAR_COLORS.sorted

    let lift = 0
    let opacity = 1
    if (swapped && isComparing) {
      const m = resolveMotion(slot, array, comparing, maxVal, chartHeight, totalHeight)
      lift = m.lift
      opacity = m.opacity
    }

    const visual: BarVisual = {
      id,
      slot,
      x,
      h,
      lift,
      opacity,
      color,
      label: showLabels ? String(val) : null,
    }
    bySlot[slot] = visual
    byId.set(id, visual)
  }

  return {
    byId,
    bySlot,
    geom: {
      cssWidth,
      chartHeight,
      baseOffset: BAR_BASE_OFFSET,
      barWidth,
      padX: actualPadX,
      showLabels,
      labelSpace,
      totalHeight,
    },
  }
}

/** easeOutCubic —— 快启动慢停下，适合交换/滑动这类过渡 */
export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3)
}
