import type { IndicatorStyle } from '../app/settings'
import type { SessionViewModel } from '../app/display'

/** Draws a simplified session view onto a canvas, for video Picture-in-Picture. */
export function drawSession(canvas: HTMLCanvasElement, view: SessionViewModel, indicator: IndicatorStyle) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const css = getComputedStyle(document.documentElement)
  const token = (name: string) => css.getPropertyValue(name).trim() || '#888'
  const { width: w, height: h } = canvas

  ctx.fillStyle = token('--bg')
  ctx.fillRect(0, 0, w, h)

  const color = token(view.colorToken)
  const cx = w / 2
  const font = (px: number, weight = 400) => `${weight} ${px}px system-ui, -apple-system, 'Segoe UI', sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const top = [view.sectionText, view.roundText].filter(Boolean).join('  ·  ')
  const label = view.paused ? 'Paused' : view.label

  if (indicator === 'bar') {
    // The whole frame is the bar, filling from the bottom, with the labels in the middle.
    ctx.fillStyle = token('--track')
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = color
    ctx.fillRect(0, h * (1 - view.level), w, h * view.level)
    ctx.fillStyle = token('--text')
    if (top) {
      ctx.globalAlpha = 0.75
      ctx.font = font(h * 0.055)
      ctx.fillText(top, cx, h * 0.08)
      ctx.globalAlpha = 1
    }
    ctx.font = font(h * 0.09, 500)
    ctx.fillText(label, cx, view.number ? h * 0.43 : h * 0.5)
    if (view.number) {
      ctx.font = font(h * 0.16, 300)
      ctx.fillText(view.number, cx, h * 0.58)
    }
    return
  }

  const cy = h * 0.42
  const max = Math.min(w, h) * 0.3
  ctx.setLineDash([6, 6])
  ctx.strokeStyle = token('--track')
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(cx, cy, max, 0, Math.PI * 2)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.globalAlpha = 0.85
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(cx, cy, max * (0.35 + 0.65 * view.level), 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1

  ctx.fillStyle = token('--muted')
  ctx.font = font(h * 0.055)
  if (top) ctx.fillText(top, cx, h * 0.07)
  ctx.fillStyle = token('--text')
  ctx.font = font(h * 0.075, 500)
  ctx.fillText(label, cx, h * 0.8)
  if (view.number) {
    ctx.font = font(h * 0.1, 300)
    ctx.fillText(view.number, cx, h * 0.91)
  }
}
