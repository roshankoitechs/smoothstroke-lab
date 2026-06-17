import { Download, Eraser, PenLine, RotateCcw, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import './App.css'
import { Metric } from './components/Metric'
import { ToolbarButton } from './components/ToolbarButton'
import { useDrawingSurface } from './features/drawing/useDrawingSurface'
import type { BrushSettings } from './features/drawing/types'

const colors = ['#17201d', '#137c72', '#e55d4a', '#5568d8', '#d49323']

function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [settings, setSettings] = useState<BrushSettings>({
    color: colors[1],
    size: 7,
    smoothing: 0.72,
  })
  const drawing = useDrawingSurface(canvasRef, settings)

  return (
    <main className="app-shell">
      <aside className="tool-rail" aria-label="Drawing tools">
        <div className="mark">SS</div>
        <ToolbarButton active icon={PenLine} label="Pen tool" onClick={() => undefined} />
        <ToolbarButton icon={RotateCcw} label="Undo last stroke" onClick={drawing.undo} />
        <ToolbarButton icon={Trash2} label="Clear canvas" onClick={drawing.clear} />
        <ToolbarButton icon={Download} label="Export PNG" onClick={drawing.exportPng} />
        <div className="rail-spacer" />
        <ToolbarButton
          icon={Eraser}
          label="White ink"
          onClick={() => setSettings((current) => ({ ...current, color: '#fbfbf8' }))}
        />
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <h1>SmoothStroke Lab</h1>
            <p>Custom smoothed drawing canvas for a fast TestFlight exercise.</p>
          </div>
          <div className="topbar-actions">
            <span className="status-dot" aria-hidden="true" />
            <span>{drawing.stats.fps}fps target</span>
            <button type="button" onClick={drawing.exportPng}>
              Record-ready demo
            </button>
          </div>
        </header>

        <div className="canvas-frame">
          <canvas
            aria-label="Smooth drawing canvas"
            className="drawing-canvas"
            onPointerCancel={drawing.endStroke}
            onPointerDown={drawing.beginStroke}
            onPointerLeave={drawing.endStroke}
            onPointerMove={drawing.addPoint}
            onPointerUp={drawing.endStroke}
            ref={canvasRef}
          />
          <div className="canvas-hint">
            <strong>Try a fast scribble.</strong>
            <span>Pointer events are batched and rendered outside React.</span>
          </div>
        </div>
      </section>

      <aside className="inspector" aria-label="Stroke engine controls">
        <div className="panel-heading">
          <span>Stroke Engine</span>
          <strong>Own smoothing</strong>
        </div>

        <div className="control-group">
          <label htmlFor="brush-size">
            <span>Brush size</span>
            <strong>{settings.size}px</strong>
          </label>
          <input
            id="brush-size"
            max="22"
            min="2"
            onChange={(event) =>
              setSettings((current) => ({ ...current, size: Number(event.target.value) }))
            }
            type="range"
            value={settings.size}
          />
        </div>

        <div className="control-group">
          <label htmlFor="smoothing">
            <span>Smoothing</span>
            <strong>{Math.round(settings.smoothing * 100)}%</strong>
          </label>
          <input
            id="smoothing"
            max="1"
            min="0"
            onChange={(event) =>
              setSettings((current) => ({ ...current, smoothing: Number(event.target.value) }))
            }
            step="0.01"
            type="range"
            value={settings.smoothing}
          />
        </div>

        <div className="swatch-row" aria-label="Ink color">
          {colors.map((color) => (
            <button
              aria-label={`Use ${color} ink`}
              className={settings.color === color ? 'is-selected' : ''}
              key={color}
              onClick={() => setSettings((current) => ({ ...current, color }))}
              style={{ backgroundColor: color }}
              title={`Ink ${color}`}
              type="button"
            />
          ))}
        </div>

        <div className="metrics-grid">
          <Metric label="Velocity" value={`${drawing.stats.velocity}px/s`} />
          <Metric label="Batch" value={`${drawing.stats.queuedEvents} pts`} />
          <Metric label="Points" value={drawing.stats.points.toLocaleString()} />
          <Metric label="Strokes" value={drawing.stats.strokes.toString()} />
        </div>

        <section className="notes-panel">
          <h2>Recording notes</h2>
          <ul>
            <li>Low-pass point filtering adapts to input velocity.</li>
            <li>Quadratic midpoint curves avoid sharp joins during fast moves.</li>
            <li>Canvas rendering stays in refs and requestAnimationFrame.</li>
            <li>Completed strokes are cached as Path2D objects for redraws.</li>
          </ul>
        </section>
      </aside>
    </main>
  )
}

export default App

