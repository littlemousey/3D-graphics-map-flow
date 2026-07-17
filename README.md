# 3D Canal Flow Visualizer

A WebGL learning project that renders an animated canal network on top of a dark map background. Built with **React**, **TypeScript**, **Vite**, and **React Three Fiber** (Three.js).

## What it renders

The application displays a fake Dutch polder canal network — five waterways with different flow speeds and water levels:

| Canal | Flow speed | Status | Color |
|---|---|---|---|
| Hoofdkanaal | 0.8 m/s | Normal | Medium blue |
| Zijkanaal A | 0.5 m/s | Normal | Medium blue |
| Zijkanaal B | 0.3 m/s | Low water | Dark blue |
| Dwarssloot | 0.2 m/s | Low water | Dark blue |
| Poldervaart | 1.3 m/s | High flow | Bright cyan |

Each canal is rendered as a **ribbon mesh** — a thin flat strip whose width reflects the canal's size. The color maps from dark blue (slow) to bright cyan (fast), driven by the `flowSpeed` property in the GeoJSON data.

The surface is animated using a custom **GLSL water shader** that shifts wave patterns along the canal every frame, creating the illusion of flowing water. Faster canals animate more quickly; slower canals barely move.

A panel in the top-right corner lists each canal with its color swatch, flow speed, water level, and status.

## How it works (short version)

```
canals.geojson (lon/lat coordinates)
   ↓
Equirectangular projection → local XY (1 unit = 1 km)
   ↓
LineString → ribbon BufferGeometry with UV coordinates
   ↓
React Three Fiber Canvas
   ↓
Custom ShaderMaterial (water.vert + water.frag)
   ↓
useFrame animates `time` uniform every frame
```

## Project structure

```
src/
  data/
    canals.geojson          fake canal network (5 features)
  utils/
    projection.ts           lon/lat → local XY
    geoToRibbon.ts          LineString coordinates → Three.js BufferGeometry ribbon
    waterColor.ts           shared flowSpeed → color mapping (used by shader + legend)
  shaders/
    water.ts                GLSL vertex + fragment shader strings
  components/
    CanalMesh.tsx           single canal ribbon + ShaderMaterial + animation loop
    CanalLayer.tsx          reads GeoJSON, projects all canals, renders CanalMesh list
    Scene.tsx               React Three Fiber Canvas, camera, OrbitControls, grid
  App.tsx                   layout wrapper + legend UI
  main.tsx                  React root
```

## Requirements

- **Node.js** ≥ 18
- **npm** ≥ 9

## Getting started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

**Controls:**
- **Scroll** — zoom in / out
- **Right-click drag** — pan the view

## Build for production

```bash
npm run build
```

The compiled output goes to `dist/`.

## Learning milestones

This project is structured around four incremental milestones described in the source comments:

1. **Draw canals** — GeoJSON → ribbon geometry (see `geoToRibbon.ts`)
2. **Water shader** — UV coordinates drive a GLSL wave pattern (see `shaders/water.ts`)
3. **Animate** — `useFrame` updates the `time` uniform each frame (see `CanalMesh.tsx`)
4. **Real data** *(next step)* — replace the fake GeoJSON with a real GeoPackage export and add depth/velocity color coding
