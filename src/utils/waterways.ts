import vaargeulen from '../data/vaargeulen.geojson'
import { rdToLocal } from './projection.ts'
import type { Polygon } from './polygonToGeometry.ts'

type Point = [number, number]

interface Feature {
  properties: { vaarwegnm: string; vwtype: string; cemt: string; oppervlak: number }
  geometry:
    | { type: 'Polygon'; coordinates: Point[][] }
    | { type: 'MultiPolygon'; coordinates: Point[][][] }
}

export interface Waterway {
  id: number
  name: string
  type: string
  /** CEMT ship-size class, e.g. "VIc" */
  cemt: string
  /** Water surface area in m² */
  area: number
  color: string
  flowSpeed: number
  /** Unit vector the water flows along, in scene XY. */
  flowDir: Point
  polygons: Polygon[]
}

// Placeholder: the dataset has no flow speed, so guess from the waterway class.
const FLOW_SPEED_BY_TYPE: Record<string, number> = {
  hoofdtransportas: 0.8,
  hoofdvaarweg: 0.6,
  'overige vaarweg': 0.4,
}
const DEFAULT_FLOW_SPEED = 0.3

const features = (vaargeulen as unknown as { features: Feature[] }).features

const rdPolygons = features.map(f =>
  f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
)

// Scene origin = middle of the data's bounding box (RD New metres).
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
for (const polygons of rdPolygons) {
  for (const [outer] of polygons) {
    for (const [x, y] of outer) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x)
      minY = Math.min(minY, y); maxY = Math.max(maxY, y)
    }
  }
}
const centerX = (minX + maxX) / 2
const centerY = (minY + maxY) / 2

/** Data extent and scene origin in RD New metres; the basemap aligns to these. */
export const rdBounds = { minX, maxX, minY, maxY, centerX, centerY }

// Placeholder direction: long axis of the shape, pointing west (toward the sea).
function flowDirection(polygons: Polygon[]): Point {
  const pts = polygons.flatMap(([outer]) => outer)
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length
  let sxx = 0, sxy = 0, syy = 0
  for (const [x, y] of pts) {
    sxx += (x - mx) ** 2
    sxy += (x - mx) * (y - my)
    syy += (y - my) ** 2
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  return dx > 0 ? [-dx, -dy] : [dx, dy]
}

const names = [...new Set(features.map(f => f.properties.vaarwegnm))]
// Golden-angle hue steps keep neighbouring names visually distinct.
const colorByName = new Map(
  names.map((name, i) => [name, `hsl(${Math.round((i * 137.5) % 360)}, 60%, 50%)`])
)

export const waterways: Waterway[] = features.map((f, id) => {
  const polygons: Polygon[] = rdPolygons[id].map(poly =>
    poly.map(ring => ring.map(([x, y]) => rdToLocal(x, y, centerX, centerY)))
  )
  return {
    id,
    name: f.properties.vaarwegnm,
    type: f.properties.vwtype,
    cemt: f.properties.cemt,
    area: f.properties.oppervlak,
    color: colorByName.get(f.properties.vaarwegnm)!,
    flowSpeed: FLOW_SPEED_BY_TYPE[f.properties.vwtype] ?? DEFAULT_FLOW_SPEED,
    flowDir: flowDirection(polygons),
    polygons,
  }
})

export const legend = names.map(name => ({ name, color: colorByName.get(name)! }))
