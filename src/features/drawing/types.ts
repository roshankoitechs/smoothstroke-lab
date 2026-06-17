export type BrushSettings = {
  color: string
  size: number
  smoothing: number
}

export type Point = {
  x: number
  y: number
  t: number
  pressure: number
}

export type Stroke = {
  id: string
  points: Point[]
  settings: BrushSettings
}

export type DrawStats = {
  points: number
  strokes: number
  queuedEvents: number
  fps: number
  velocity: number
}

