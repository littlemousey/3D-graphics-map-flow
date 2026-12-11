# 3D Canal Flow Visualizer

A WebGL learning project that renders real Dutch waterways with an animated water shader on top of a map. Built with **React**, **TypeScript**, **Vite**, and **React Three Fiber** (Three.js).

## What it renders

The app shows the main waterways of the Rotterdam / Biesbosch area (Nieuwe Maas, Nieuwe Waterweg, Oude Maas, Hollandsch Diep, Lek and others) over a grey PDOK map:

- **Water surfaces** — 45 real polygons (20 named waterways), each drawn with a custom **GLSL water shader**. Every waterway has its own color.
- **Basemap** — static PDOK BRT Achtergrondkaart tiles (grey theme) under the water.
- **Legend** (top right) — lists the waterways with their colors. Click an entry to select it.
- **Selection** — click a waterway on the map or in the legend. It brightens, the others fade, and a panel (bottom left) shows its class, CEMT ship-size class, number of segments, and surface area. Click empty map to deselect.
- **Slides** — a slide deck at `#/slides`, linked from the top-left panel. Its content is in `src/data/slides.json`.

### What is real and what is a placeholder

| Part | Status |
|---|---|
| Waterway shapes, names, class, CEMT class, area | Real (Rijkswaterstaat) |
| Map tiles | Real (PDOK) |
| **Flow speed** | **Placeholder** — guessed from the waterway class (`FLOW_SPEED_BY_TYPE` in `utils/waterways.ts`) |
| **Flow direction** | **Placeholder** — long axis of each shape, pointing west |
| Water level | Not used yet — the dataset has none |

The dataset has no flow information, so the wave animation is illustrative only.

## Data sources

- **Water:** *Vaargeulen van RWS West-Nederland Zuid* (Rijkswaterstaat), downloaded from the [Nationaal Georegister](https://nationaalgeoregister.nl) as GeoJSON in RD New (EPSG:28992). The app reads the copy in `src/data/vaargeulen.geojson`. The original download lives in `data-source/`, which is git-ignored.
- **Basemap:** PDOK [BRT Achtergrondkaart](https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?request=getcapabilities&service=wmts) WMTS, `grijs` layer, loaded at run time (internet connection required).

To use another dataset, replace `src/data/vaargeulen.geojson` with polygons in RD New and update the property names in `utils/waterways.ts`.

## How it works (short version)

```
vaargeulen.geojson (polygons, RD New metres)
   ↓
rdToLocal() → scene XY, centered on the data (1 unit = 1 km)
   ↓
Polygon → ShapeGeometry (UV = scene XY)
   ↓
React Three Fiber Canvas  (PDOK tiles drawn underneath)
   ↓
Custom ShaderMaterial; waves run along a per-waterway flowDir
   ↓
useFrame animates `time` uniform every frame
```

## Project structure

```
src/
  data/
    vaargeulen.geojson      waterway polygons (RD New, EPSG:28992)
    slides.json             slide deck content
  utils/
    projection.ts           RD New metres → scene km
    polygonToGeometry.ts    polygons (with holes) → Three.js ShapeGeometry
    waterways.ts            loads the data; sets colors, placeholder flow, legend
  shaders/
    water.ts                GLSL vertex + fragment shader strings
  components/
    BaseMap.tsx             PDOK map tiles under the water
    CanalMesh.tsx           one waterway mesh + ShaderMaterial + click handling
    CanalLayer.tsx          renders a CanalMesh per waterway
    Scene.tsx               React Three Fiber Canvas, camera, controls
  slides/
    Slides.tsx              slide deck at #/slides
  App.tsx                   layout, legend, details panel, selection state
  main.tsx                  React root; switches between the map and the slides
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
- **Drag** (left or right button, or one finger) — pan the view
- **Click** a waterway — select it; click empty map to deselect

**Slides controls:**
- **←** / **→**, **Space**, **PageUp** / **PageDown** — previous / next slide
- **Home** / **End** — first / last slide
- **F** — toggle fullscreen

## Build for production

```bash
npm run build
```

The compiled output goes to `dist/`.

## Progress and next steps

Done:

1. **Draw the water** — GeoJSON → geometry (`utils/polygonToGeometry.ts`)
2. **Water shader** — GLSL wave pattern (`shaders/water.ts`)
3. **Animate** — `useFrame` updates the `time` uniform (`CanalMesh.tsx`)
4. **Real geometry** — Rijkswaterstaat polygons in RD New
5. **Basemap** — static PDOK tiles (`BaseMap.tsx`)
6. **Selection** — click to highlight and inspect a waterway
7. **Slides** — in-app slide deck (`slides/Slides.tsx`)

Ideas for later:

- **Real flow data** — Rijkswaterstaat publishes water-level and discharge measurements; match stations to waterways to replace the placeholder speed and direction.
- **Sharper basemap** — tiles are fixed at zoom level 7 (`ZOOM` in `BaseMap.tsx`); load finer levels as the user zooms in.
- **Interactive map library** — MapLibre GL with the water as a custom layer (needs RD New → lon/lat reprojection, e.g. with `proj4`).

## Known workarounds

- `StrictMode` is removed in `main.tsx` because the canvas stayed at 300×150 with it on. The root cause was not confirmed.
- `Scene.tsx` resizes the renderer manually in `onCreated` for the same reason.
