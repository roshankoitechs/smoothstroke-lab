import { buildSmoothPath } from './smoothing'
import type { BrushSettings, Stroke } from './types'

const paperColor = '#fbfbf8'

type CachedStroke = {
  stroke: Stroke
  path: Path2D
}

const createStrokeId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

export class StrokeRenderer {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly cache = new Map<string, CachedStroke>()
  private dpr = 1
  private width = 0
  private height = 0

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: false })

    if (!context) {
      throw new Error('Canvas 2D context is not available.')
    }

    this.canvas = canvas
    this.ctx = context
    this.ctx.lineCap = 'round'
    this.ctx.lineJoin = 'round'
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect()
    this.dpr = Math.min(window.devicePixelRatio || 1, 2)
    this.width = Math.max(1, Math.floor(rect.width))
    this.height = Math.max(1, Math.floor(rect.height))

    this.canvas.width = Math.floor(this.width * this.dpr)
    this.canvas.height = Math.floor(this.height * this.dpr)
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
  }

  createStroke(settings: BrushSettings): Stroke {
    return {
      id: createStrokeId(),
      points: [],
      settings: { ...settings },
    }
  }

  render(strokes: Stroke[], activeStroke?: Stroke) {
    this.ctx.save()
    this.ctx.fillStyle = paperColor
    this.ctx.fillRect(0, 0, this.width, this.height)

    for (const stroke of strokes) {
      this.drawStroke(stroke)
    }

    if (activeStroke) {
      this.drawStroke(activeStroke, false)
    }

    this.drawSubtleGrid()
    this.ctx.restore()
  }

  invalidate(strokeId: string) {
    this.cache.delete(strokeId)
  }

  clearCache() {
    this.cache.clear()
  }

  exportPng() {
    return this.canvas.toDataURL('image/png')
  }

  private drawStroke(stroke: Stroke, useCache = true) {
    if (stroke.points.length === 0) {
      return
    }

    let path = this.cache.get(stroke.id)?.path

    if (!path || !useCache) {
      path = buildSmoothPath(stroke.points, stroke.settings.smoothing)

      if (useCache) {
        this.cache.set(stroke.id, { stroke, path })
      }
    }

    this.ctx.strokeStyle = stroke.settings.color
    this.ctx.lineWidth = stroke.settings.size
    this.ctx.stroke(path)

    if (stroke.points.length === 1) {
      const [point] = stroke.points
      this.ctx.fillStyle = stroke.settings.color
      this.ctx.beginPath()
      this.ctx.arc(point.x, point.y, stroke.settings.size / 2, 0, Math.PI * 2)
      this.ctx.fill()
    }
  }

  private drawSubtleGrid() {
    this.ctx.globalAlpha = 0.18
    this.ctx.strokeStyle = '#d9ddd7'
    this.ctx.lineWidth = 1

    for (let x = 40; x < this.width; x += 40) {
      this.ctx.beginPath()
      this.ctx.moveTo(x, 0)
      this.ctx.lineTo(x, this.height)
      this.ctx.stroke()
    }

    for (let y = 40; y < this.height; y += 40) {
      this.ctx.beginPath()
      this.ctx.moveTo(0, y)
      this.ctx.lineTo(this.width, y)
      this.ctx.stroke()
    }

    this.ctx.globalAlpha = 1
  }
}

