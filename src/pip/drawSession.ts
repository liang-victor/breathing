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
  const cy = h * 0.42
  if (indicator === 'bar') {
    const bw = w * 0.22
    const bh = h * 0.5
    const x = cx - bw / 2
    const y = cy - bh / 2
    ctx.fillStyle = token('--track')
    roundRect(ctx, x, y, bw, bh, 14)
    ctx.fill()
    ctx.save()
    roundRect(ctx, x, y, bw, bh, 14)
    ctx.clip()
    ctx.fillStyle = color
    ctx.fillRect(x, y + bh * (1 - view.level), bw, bh * view.level)
    ctx.restore()
  } else {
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
  }

  const font = (px: number, weight = 400) => `${weight} ${px}px system-ui, -apple-system, 'Segoe UI', sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.fillStyle = token('--muted')
  ctx.font = font(h * 0.055)
  const top = [view.sectionText, view.roundText].filter(Boolean).join('  ·  ')
  if (top) ctx.fillText(top, cx, h * 0.07)

  ctx.fillStyle = token('--text')
  ctx.font = font(h * 0.075, 500)
  ctx.fillText(view.paused ? 'Paused' : view.label, cx, h * 0.8)
  if (view.number) {
    ctx.font = font(h * 0.1, 300)
    ctx.fillText(view.number, cx, h * 0.91)
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
