import { useCallback, useEffect, useRef, useState } from 'react'
import { getVelocity } from './smoothing'
import { StrokeRenderer } from './renderer'
import type { BrushSettings, DrawStats, Point, Stroke } from './types'

const emptyStats: DrawStats = {
  points: 0,
  strokes: 0,
  queuedEvents: 0,
  fps: 60,
  velocity: 0,
}

const eventToPoint = (
  canvas: HTMLCanvasElement,
  event: PointerEvent | React.PointerEvent<HTMLCanvasElement>,
): Point => {
  const rect = canvas.getBoundingClientRect()

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    t: event.timeStamp || performance.now(),
    pressure: event.pressure > 0 ? event.pressure : 0.5,
  }
}

export const useDrawingSurface = (
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  settings: BrushSettings,
) => {
  const rendererRef = useRef<StrokeRenderer | null>(null)
  const strokesRef = useRef<Stroke[]>([])
  const activeStrokeRef = useRef<Stroke | undefined>(undefined)
  const settingsRef = useRef(settings)
  const rafRef = useRef<number | null>(null)
  const lastFrameRef = useRef(0)
  const [stats, setStats] = useState<DrawStats>(emptyStats)

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  const syncStats = useCallback((queuedEvents = 0) => {
    const strokes = strokesRef.current
    const active = activeStrokeRef.current
    const activePoints = active?.points.length ?? 0
    const latestPoints = active?.points ?? strokes.at(-1)?.points ?? []
    const pointCount = strokes.reduce((total, stroke) => total + stroke.points.length, activePoints)
    const latestVelocity =
      latestPoints.length > 1
        ? getVelocity(latestPoints[latestPoints.length - 2], latestPoints[latestPoints.length - 1])
        : 0

    const now = performance.now()
    const delta = Math.max(1, now - lastFrameRef.current)
    lastFrameRef.current = now

    setStats({
      points: pointCount,
      strokes: strokes.length + (active ? 1 : 0),
      queuedEvents,
      fps: Math.round(1000 / delta),
      velocity: Math.round(latestVelocity * 1000),
    })
  }, [])

  const scheduleRender = useCallback(
    (queuedEvents = 0) => {
      if (rafRef.current !== null) {
        return
      }

      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null
        rendererRef.current?.render(strokesRef.current, activeStrokeRef.current)
        syncStats(queuedEvents)
      })
    },
    [syncStats],
  )

  useEffect(() => {
    const canvas = canvasRef.current

    if (!canvas) {
      return
    }

    const renderer = new StrokeRenderer(canvas)
    rendererRef.current = renderer
    lastFrameRef.current = performance.now()

    const resizeObserver = new ResizeObserver(() => {
      renderer.resize()
      renderer.render(strokesRef.current, activeStrokeRef.current)
    })

    resizeObserver.observe(canvas)
    renderer.resize()
    renderer.render(strokesRef.current, activeStrokeRef.current)

    return () => {
      resizeObserver.disconnect()

      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
      }
    }
  }, [canvasRef])

  const beginStroke = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const renderer = rendererRef.current

      if (!canvas || !renderer) {
        return
      }

      canvas.setPointerCapture(event.pointerId)
      const stroke = renderer.createStroke(settingsRef.current)
      stroke.points.push(eventToPoint(canvas, event))
      activeStrokeRef.current = stroke
      scheduleRender(1)
    },
    [canvasRef, scheduleRender],
  )

  const addPoint = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const activeStroke = activeStrokeRef.current

      if (!canvas || !activeStroke) {
        return
      }

      const nativeEvent = event.nativeEvent
      const coalescedEvents =
        'getCoalescedEvents' in nativeEvent ? nativeEvent.getCoalescedEvents() : [nativeEvent]

      for (const coalescedEvent of coalescedEvents) {
        activeStroke.points.push(eventToPoint(canvas, coalescedEvent))
      }

      scheduleRender(coalescedEvents.length)
    },
    [canvasRef, scheduleRender],
  )

  const endStroke = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current
      const activeStroke = activeStrokeRef.current

      if (!canvas || !activeStroke) {
        return
      }

      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId)
      }

      if (activeStroke.points.length > 0) {
        strokesRef.current = [...strokesRef.current, activeStroke]
      }

      activeStrokeRef.current = undefined
      scheduleRender()
    },
    [canvasRef, scheduleRender],
  )

  const undo = useCallback(() => {
    const removed = strokesRef.current.at(-1)
    strokesRef.current = strokesRef.current.slice(0, -1)

    if (removed) {
      rendererRef.current?.invalidate(removed.id)
    }

    scheduleRender()
  }, [scheduleRender])

  const clear = useCallback(() => {
    strokesRef.current = []
    activeStrokeRef.current = undefined
    rendererRef.current?.clearCache()
    scheduleRender()
  }, [scheduleRender])

  const exportPng = useCallback(() => {
    const url = rendererRef.current?.exportPng()

    if (!url) {
      return
    }

    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'smoothstroke-lab.png'
    anchor.click()
  }, [])

  return {
    stats,
    beginStroke,
    addPoint,
    endStroke,
    undo,
    clear,
    exportPng,
  }
}
