import type { Point } from './types'

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export const getVelocity = (a: Point, b: Point) => {
  const elapsed = Math.max(8, b.t - a.t)
  return distance(a, b) / elapsed
}

export const midpoint = (a: Point, b: Point): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
  t: (a.t + b.t) / 2,
  pressure: (a.pressure + b.pressure) / 2,
})

export const smoothPoints = (points: Point[], smoothing: number): Point[] => {
  if (points.length < 3) {
    return points
  }

  const strength = clamp(smoothing, 0, 1)
  const smoothed: Point[] = [points[0]]

  for (let index = 1; index < points.length; index += 1) {
    const previous = smoothed[index - 1]
    const current = points[index]
    const velocity = getVelocity(points[index - 1], current)
    const velocityDamping = clamp(1 - velocity / 2.4, 0.16, 0.82)
    const alpha = clamp(0.18 + strength * velocityDamping, 0.18, 0.88)

    smoothed.push({
      x: previous.x + (current.x - previous.x) * alpha,
      y: previous.y + (current.y - previous.y) * alpha,
      t: current.t,
      pressure: previous.pressure + (current.pressure - previous.pressure) * alpha,
    })
  }

  return smoothed
}

export const buildSmoothPath = (points: Point[], smoothing: number) => {
  const path = new Path2D()

  if (points.length === 0) {
    return path
  }

  if (points.length === 1) {
    const [point] = points
    path.arc(point.x, point.y, 0.5, 0, Math.PI * 2)
    return path
  }

  const smoothed = smoothPoints(points, smoothing)
  path.moveTo(smoothed[0].x, smoothed[0].y)

  for (let index = 1; index < smoothed.length - 1; index += 1) {
    const control = smoothed[index]
    const end = midpoint(control, smoothed[index + 1])
    path.quadraticCurveTo(control.x, control.y, end.x, end.y)
  }

  const last = smoothed[smoothed.length - 1]
  path.lineTo(last.x, last.y)

  return path
}

