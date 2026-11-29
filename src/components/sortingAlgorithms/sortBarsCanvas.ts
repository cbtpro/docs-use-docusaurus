import type { ChartPlan } from './sortBarsLayout'

/** 单次绘制：清空画布 → 画每根柱子 → 画数值标签 */
export function drawChart(ctx: CanvasRenderingContext2D, plan: ChartPlan): void {
  const { geom, bySlot } = plan
  const { cssWidth, chartHeight, baseOffset, barWidth, totalHeight } = geom

  ctx.clearRect(0, 0, cssWidth, totalHeight)

  // 画柱子 —— 从 bySlot 遍历保证顺序，视觉上稳定
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (const bar of bySlot) {
    const bottomY = totalHeight - baseOffset
    const topY = bottomY - bar.h
    // lift 向上为负 → 柱子整体上浮时 topY 也跟着上移
    const effectiveTop = topY + bar.lift
    const rectHeight = bar.h // 柱高本身不变，动画是整个柱子的 y 位移

    ctx.globalAlpha = bar.opacity
    ctx.fillStyle = bar.color

    // 圆角：顶 2px，底直角（贴基线）
    const r = 2
    const x = bar.x
    const w = barWidth
    const y = effectiveTop
    const h = rectHeight
    if (h > 2 * r) {
      ctx.beginPath()
      ctx.moveTo(x + r, y)
      ctx.lineTo(x + w - r, y)
      ctx.quadraticCurveTo(x + w, y, x + w, y + r)
      ctx.lineTo(x + w, y + h)
      ctx.lineTo(x, y + h)
      ctx.lineTo(x, y + r)
      ctx.quadraticCurveTo(x, y, x + r, y)
      ctx.closePath()
      ctx.fill()
    } else if (h > 0) {
      ctx.fillRect(x, y, w, h)
    }

    // 数值标签
    if (bar.label) {
      ctx.fillStyle = '#374151'
      ctx.font = '10px system-ui, -apple-system, sans-serif'
      ctx.fillText(bar.label, bar.x + barWidth / 2, bottomY + 8)
    }
  }

  ctx.globalAlpha = 1
}
