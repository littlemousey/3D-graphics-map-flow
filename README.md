# 3D Canal Flow Visualizer

A WebGL learning project that renders real Dutch waterways with an animated water shader on top of a map. Built with **React**, **TypeScript**, **Vite**, and **React Three Fiber** (Three.js).

**Live demo:** [littlemousey.github.io/3D-graphics-map-flow](https://littlemousey.github.io/3D-graphics-map-flow/)

## What it renders

The app shows the main waterways of the Rotterdam / Biesbosch area (Nieuwe Maas, Nieuwe Waterweg, Oude Maas, Hollandsch Diep, Lek and others) over a grey PDOK map:

- **Water surfaces** — 45 real polygons (20 named waterways), each drawn with a custom **GLSL water shader**. Every waterway has its own color.
- **Basemap** — static PDOK BRT Achtergrondkaart tiles (grey theme) under the water.
- **Legend** (top right) — lists the waterways with their colors. Click an entry to select it.
- **Selection** — click a waterway on the map or in the legend. It brightens, the others fade, and a panel (bottom left) shows its class, CEMT ship-size class, number of segments, surface area, and measured flow where available. Click empty map to deselect.
- **Flow** — where a Rijkswaterstaat station recorded flow, the water shows moving waves and chevrons that point the way it flows. A play/pause button and slider (bottom centre) step through a recorded 48-hour period (14–16 April 2009), so you can see the tide reverse the flow. Waterways without a station stay calm.
- **Slides** — a slide deck at `#/slides`, linked from the top-left panel. Its content is in `src/data/slides.json`.

### What is real

| Part | Status |
|---|---|
| Waterway shapes, names, class, CEMT class, area | Real (Rijkswaterstaat) |
| Map tiles | Real (PDOK) |
| **Flow speed and direction** | **Real recordings from 14–16 April 2009, for 5 waterways:** Maasmond/Caland-/Beerkanaal, Haringvliet, Oude Maas, Noord, Dordtsche Kil |
| Flow on other waterways | None — no station with usable data in that period; they stay calm |
| Water level | Not used yet |

Flow speeds are in m/s, far too slow to see at map scale, so the animation runs about 1000× faster than the real water.

**Where the direction comes from**
- Maasmond and Haringvliet record a bearing (`STROOMRTG`, degrees clockwise from north) that is treated as the direction the water flows *toward*.
- Oude Maas, Noord and Dordtsche Kil only record a signed speed (`STROOMSHD`). Positive means landward (the water level rises afterwards); negative means seaward. The map orients it along the local channel axis, away from the Maasmond.
- Both conventions were checked against water-level changes at nearby gauges (rising water follows landward flow), but they are inferred from the data, not stated in the Rijkswaterstaat documentation.

The Hollandsch Diep only has flow data from 2025 on, so it cannot share a period with the others. Run `npm run fetch-flow` for the latest 24 hours (Oude Maas and Hollandsch Diep only).

## Data sources

- **Water:** *Vaargeulen van RWS West-Nederland Zuid* (Rijkswaterstaat), downloaded from the [Nationaal Georegister](https://nationaalgeoregister.nl) as GeoJSON in RD New (EPSG:28992). The app reads the copy in `src/data/vaargeulen.geojson`. The original download lives in `data-source/`, which is git-ignored.
- **Basemap:** PDOK [BRT Achtergrondkaart](https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0?request=getcapabilities&service=wmts) WMTS, `grijs` layer, loaded at run time (internet connection required).
- **Flow:** Rijkswaterstaat Waterwebservices (`ddapi20-waterwebservices.rijkswaterstaat.nl`, no API key). `npm run fetch-flow` downloads the last 24 hours (`-- --hours N` to change) for stations within 300 m of a waterway (`-- --max-distance M`) and writes `src/data/flow.json`, which the app reads. `npm run fetch-flow:demo` fetches the 48-hour April 2009 window (`-- --from YYYY-MM-DD` for any other start) that the app ships with; older stations are up to 3 km from their waterway. The API sends no CORS headers, so the browser cannot call it directly. Run the script again to refresh the data.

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
Custom ShaderMaterial; waves and chevrons run along the measured flow direction
   ↓
useFrame accumulates a `phase` uniform from the measured speed
```

## Project structure

```
scripts/
  fetch-flow.mjs            downloads flow measurements → src/data/flow.json
src/
  data/
    vaargeulen.geojson      waterway polygons (RD New, EPSG:28992)
    flow.json               measured speed and direction per waterway (generated)
    slides.json             slide deck content
  utils/
    projection.ts           RD New metres → scene km
    polygonToGeometry.ts    polygons (with holes) → Three.js ShapeGeometry
    waterways.ts            loads the data; sets colors, long axis, legend
    flow.ts                 looks up measured flow for a waterway at a given time
  shaders/
    water.ts                GLSL vertex + fragment shader strings
  components/
    BaseMap.tsx             PDOK map tiles under the water
    CanalMesh.tsx           one waterway mesh + ShaderMaterial + click handling
    CanalLayer.tsx          renders a CanalMesh per waterway
    TimeControl.tsx         play/pause and slider over the measured period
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
3. **Animate** — `useFrame` accumulates the `phase` uniform (`CanalMesh.tsx`)
4. **Real geometry** — Rijkswaterstaat polygons in RD New
5. **Basemap** — static PDOK tiles (`BaseMap.tsx`)
6. **Selection** — click to highlight and inspect a waterway
7. **Slides** — in-app slide deck (`slides/Slides.tsx`)
8. **Real flow** — recorded speed and direction from Rijkswaterstaat, with a time slider (`utils/flow.ts`, `TimeControl.tsx`)
9. **Flow chevrons** — arrows that show the flow direction in the shader

Ideas for later:

- **Live refresh** — fetch flow in the browser through a dev proxy (the API has no CORS headers) and fall back to the snapshot.
- **More waterways** — the Nieuwe Maas, Nieuwe Waterweg, Lek and others have no flow station in the catalogue. Water-level gradients between gauges could give a direction, but not a speed.
- **Sharper basemap** — tiles are fixed at zoom level 7 (`ZOOM` in `BaseMap.tsx`); load finer levels as the user zooms in.
- **Interactive map library** — MapLibre GL with the water as a custom layer (needs RD New → lon/lat reprojection, e.g. with `proj4`).

## Known workarounds

- `StrictMode` is removed in `main.tsx` because the canvas stayed at 300×150 with it on. The root cause was not confirmed.
- `Scene.tsx` resizes the renderer manually in `onCreated` for the same reason.
