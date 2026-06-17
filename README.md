# SmoothStroke Lab

A focused React + TypeScript drawing canvas exercise for a TestFlight-oriented mobile role. The app demonstrates a custom stroke-smoothing approach without drawing or graphics libraries.

## What is implemented

- Pointer-driven drawing canvas with touch-friendly `pointer` events.
- Custom smoothing logic in `src/features/drawing/smoothing.ts`.
- Velocity-aware low-pass filtering before curve generation.
- Quadratic midpoint curves for natural stroke joins during fast scribbling.
- `requestAnimationFrame` rendering so touch input does not force React renders.
- Coalesced pointer event batching when the browser provides it.
- Completed stroke caching as `Path2D` objects.
- Undo, clear, brush size, smoothing, color swatches, and PNG export.

## Architecture

The drawing feature is split into small modules:

- `types.ts` contains the domain model.
- `smoothing.ts` owns the smoothing algorithm.
- `renderer.ts` owns canvas setup, device-pixel-ratio scaling, drawing, caching, and export.
- `useDrawingSurface.ts` bridges React controls to the imperative canvas engine.
- UI components stay separate in `src/components`.

The key performance choice is that raw points and strokes live in refs, not React state. React state is used only for user controls and lightweight stats, while drawing is batched with `requestAnimationFrame`.

## Production considerations

For a production React Native canvas, the same architecture can move behind a platform renderer. I would add stroke simplification for very long sessions, pressure-aware width interpolation, partial dirty-rect redraws, persisted stroke data, and real-device profiling on older iPhones.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

