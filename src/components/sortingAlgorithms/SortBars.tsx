import { useEffect, useRef, useState } from 'react'
import type { SortStep } from './sortSteps'
import {
  computeChartPlan,
  easeOutCubic,
  type BarVisual,
  type ChartGeom,
  type ChartPlan,
} from './sortBarsLayout'
import { drawChart } from './sortBarsCanvas'

const CHART_HEIGHT = 280
const TRANSITION_MS = 150

export interface SortBarsProps {
  step: SortStep | null
  height?: number
}

/**
 * Canvas 柱状图渲染组件（最佳实践）：
 *
 *   1) ResizeObserver 感知容器宽度变化，动态更新 canvas backing store
 *      —— 避免在 window resize 上重新算，响应式布局下也准确
 *   2) devicePixelRatio 适配：canvas.width = cssWidth * dpr，ctx.scale(dpr)
 *      —— Retina / HiDPI 上不糊，低 DPI 也不浪费像素
 *   3) requestAnimationFrame 驱动过渡动画，step 变化时在 150ms 内 ease-out 插值
 *      —— 每根柱子按 id 追踪 from → to，槽位交换时呈现真实滑动而非瞬移
 *   4) 新 step 在动画中途到达时，当前帧画面成为新的起点
 *      —— 永不跳变，连续流畅
 *   5) rAF ID 保存在 ref 中，卸载时 cancelAnimationFrame，无内存泄露
 */
export default function SortBars({ step, height = CHART_HEIGHT }: SortBarsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  const [cssSize, setCssSize] = useState({ w: 600, h: height + 40 })

  // --- ResizeObserver：发现容器实际尺寸 ---
  useEffect(() => {
    if (!wrapRef.current) return
    const el = wrapRef.current
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const { width } = e.contentRect
        // height 由 geom.totalHeight 决定，不在此处覆盖
        setCssSize((s) => {
          const nextW = Math.max(40, Math.floor(width))
          if (Math.abs(nextW - s.w) < 1) return s
          return { ...s, w: nextW }
        })
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // --- Canvas backing store + DPR ---
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2) // 上限 2，防止 3x 屏上过度分配
    canvas.width = Math.round(cssSize.w * dpr)
    canvas.height = Math.round(cssSize.h * dpr)
    canvas.style.width = `${cssSize.w}px`
    canvas.style.height = `${cssSize.h}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    // 立刻按当前 step 重绘一次（防止 resize 后画布留空）
    if (step) {
      const plan = computeChartPlan(step, cssSize.w, height)
      drawChart(ctx, plan)
    }
    // 只依赖尺寸和 step 变更 —— DPR 在页面生命周期内基本不变
  }, [cssSize.w, cssSize.h, height, step])

  // --- 平滑过渡动画：rAF 驱动，按元素 id 插值 ---
  // 设计意图：step 变化不是"立刻画新图"，而是"把上一帧的画面缓动到新状态"。
  // 这样交换/搬移呈现为真实的滑动。

  /** 动画状态：from/to 两个 ChartPlan + 起止时间戳 */
  const animRef = useRef<{
    from: ChartPlan
    to: ChartPlan
    startTs: number
    endTs: number
    // 当前动画画面（按 id 插值后的视觉状态）
    interpolated: Map<number, BarVisual>
    geom: ChartGeom
  } | null>(null)

  const rafRef = useRef<number | null>(null)

  /** 按 id 建一个当前画面的 Map，作为新动画的起点 */
  function snapshotCurrent(): Map<number, BarVisual> | null {
    if (!animRef.current) return null
    return new Map(animRef.current.interpolated)
  }

  function cancelRaf() {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }

  useEffect(() => {
    if (!step || cssSize.w < 10) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const to = computeChartPlan(step, cssSize.w, height)

    // 起点：要么用动画快照（动画中途切 step），要么用上一次 to（首次 / 已静止），要么空
    const prevSnapshot = snapshotCurrent()
    const prevFromMidAnim = animRef.current?.to
    // 确定起点：优先用快照（当前正在显示的画面），否则用上一步的 to，否则第一次就直接显示
    let fromById: Map<number, BarVisual>
    let firstRun = false
    if (prevSnapshot && prevSnapshot.size > 0) {
      fromById = prevSnapshot
    } else if (prevFromMidAnim) {
      fromById = prevFromMidAnim.byId
    } else {
      firstRun = true
      fromById = to.byId // 第一帧：from = to，动画 0 时长
    }

    // 合并起点与终点：fromById 可能缺少新出现的 id（理论上不会发生，但防御一下）
    const mergedFrom = new Map<number, BarVisual>()
    for (const [id, v] of to.byId) {
      mergedFrom.set(id, fromById.get(id) ?? v)
    }

    const now = performance.now()
    animRef.current = {
      from: { ...to, byId: mergedFrom, bySlot: [] as BarVisual[] },
      to,
      startTs: now,
      endTs: now + TRANSITION_MS,
      interpolated: new Map(mergedFrom),
      geom: to.geom,
    }

    if (firstRun) {
      // 首次渲染直接画，不开动画
      drawChart(ctx, to)
      animRef.current = null
      return
    }

    cancelRaf()

    function frame(ts: number) {
      if (!animRef.current) return
      const a = animRef.current
      const rawT = (ts - a.startTs) / (a.endTs - a.startTs)
      const t = easeOutCubic(Math.min(1, rawT))

      // 按 id 插值：fromById 里找起点，a.to.byId 里找终点
      const interpById = new Map<number, BarVisual>()
      const interpBySlot: BarVisual[] = new Array(a.to.bySlot.length)

      for (let slot = 0; slot < a.to.bySlot.length; slot++) {
        const target = a.to.bySlot[slot]
        const source = a.from.byId.get(target.id) ?? target
        const interp: BarVisual = {
          id: target.id,
          slot: target.slot,
          x: source.x + (target.x - source.x) * t,
          h: source.h + (target.h - source.h) * t,
          lift: source.lift + (target.lift - source.lift) * t,
          opacity: source.opacity + (target.opacity - source.opacity) * t,
          color: target.color,
          label: target.label,
        }
        interpById.set(target.id, interp)
        interpBySlot[slot] = interp
      }

      const interpPlan: ChartPlan = { byId: interpById, bySlot: interpBySlot, geom: a.geom }
      drawChart(ctx, interpPlan)
      a.interpolated = interpById

      if (rawT >= 1) {
        // 到达终点 —— 再画一次 to 本身，避免浮点累加误差
        drawChart(ctx, a.to)
        animRef.current = null
        rafRef.current = null
        return
      }
      rafRef.current = requestAnimationFrame(frame)
    }

    rafRef.current = requestAnimationFrame(frame)
    return () => {
      cancelRaf()
      // 组件卸载 / step 变化时，保留当前动画快照给下一轮做 from
      // 这是 useEffect cleanup，不负责清理 animRef（下一轮 effect 会覆盖）
    }
  }, [step, cssSize.w, height])

  // 卸载时取消 rAF
  useEffect(() => {
    return () => cancelRaf()
  }, [])

  return (
    <div
      ref={wrapRef}
      style={{
        width: '100%',
        height: cssSize.h,
        boxSizing: 'border-box',
        background: 'white',
        borderRadius: 6,
        overflow: 'hidden',
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  )
}
