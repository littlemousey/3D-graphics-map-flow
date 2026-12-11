// Snapshot of measured flow near the waterways -> src/data/flow.json.
// Usage: npm run fetch-flow [-- --hours 24] [-- --max-distance 300] [-- --from 2012-10-01]
// With --from the window starts at that UTC date and lasts --hours; otherwise it ends now.
import { readFile, writeFile } from 'node:fs/promises'
import proj4 from 'proj4'

const API = 'https://ddapi20-waterwebservices.rijkswaterstaat.nl'
const RD = '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs'
const WGS84 = '+proj=longlat +datum=WGS84 +no_defs'
const toRD = proj4(WGS84, RD)

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? Number(process.argv[i + 1]) : fallback
}
const HOURS = arg('hours', 24)
const MAX_DISTANCE = arg('max-distance', 300) // metres from the nearest water polygon
const FROM = process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1] : null
const QUANTITIES = ['STROOMSHD', 'STROOMRTG', 'Q']

async function post(path, body) {
  const res = await fetch(`${API}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.status === 204) return null
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return res.json()
}

// ---- geometry (RD metres) ----
const geojson = JSON.parse(await readFile(new URL('../src/data/vaargeulen.geojson', import.meta.url)))
const features = geojson.features.map(f => ({
  name: f.properties.vaarwegnm,
  polygons: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates,
}))

function inRing(px, py, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

function distToRing(px, py, ring) {
  let best = Infinity
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[j], [x2, y2] = ring[i]
    const dx = x2 - x1, dy = y2 - y1
    const t = dx || dy ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy))) : 0
    best = Math.min(best, Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)))
  }
  return best
}

function distToFeature(px, py, feature) {
  let best = Infinity
  for (const [outer, ...holes] of feature.polygons) {
    if (inRing(px, py, outer) && !holes.some(h => inRing(px, py, h))) return 0
    best = Math.min(best, distToRing(px, py, outer), ...holes.map(h => distToRing(px, py, h)))
  }
  return best
}

// ---- candidate stations from the catalogue ----
const catalogue = await post('METADATASERVICES/OphalenCatalogus', {
  CatalogusFilter: { Grootheden: true, Compartimenten: true, Eenheden: true },
})
const aquo = new Map(catalogue.AquoMetadataLijst.map(a => [a.AquoMetadata_MessageID, a]))
const locations = new Map(catalogue.LocatieLijst.map(l => [l.Locatie_MessageID, l]))

const candidates = new Map()
for (const link of catalogue.AquoMetadataLocatieLijst) {
  const a = aquo.get(link.AquoMetaData_MessageID)
  const l = locations.get(link.Locatie_MessageID)
  if (!a || !l || a.Compartiment.Code !== 'OW' || !QUANTITIES.includes(a.Grootheid.Code)) continue
  const c = candidates.get(l.Code) ?? { code: l.Code, name: l.Naam, lat: l.Lat, lon: l.Lon, quantities: new Set() }
  c.quantities.add(a.Grootheid.Code)
  candidates.set(l.Code, c)
}

const near = []
const SEA = toRD.forward([4.007711, 51.992205]) // Maasmond: landward = away from here

// Direction of the channel at a station, pointing landward, in degrees clockwise from north.
function landwardBearing(waterway, x, y) {
  const all = features.filter(f => f.name === waterway).flatMap(f => f.polygons.flatMap(([outer]) => outer))
  const local = all.filter(([px, py]) => Math.hypot(px - x, py - y) < 3000)
  const pts = local.length >= 3 ? local : all
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length
  const my = pts.reduce((s, p) => s + p[1], 0) / pts.length
  let sxx = 0, sxy = 0, syy = 0
  for (const [px, py] of pts) {
    sxx += (px - mx) ** 2; sxy += (px - mx) * (py - my); syy += (py - my) ** 2
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  let ax = Math.cos(angle), ay = Math.sin(angle)
  if (ax * (x - SEA[0]) + ay * (y - SEA[1]) < 0) { ax = -ax; ay = -ay }
  return (Math.atan2(ax, ay) * 180 / Math.PI + 360) % 360
}

for (const c of candidates.values()) {
  const [x, y] = toRD.forward([c.lon, c.lat])
  let best = { distance: Infinity, waterway: null }
  for (const f of features) {
    const d = distToFeature(x, y, f)
    if (d < best.distance) best = { distance: d, waterway: f.name }
  }
  // Q alone gives no speed, so a station needs STROOMSHD.
  if (best.distance <= MAX_DISTANCE && c.quantities.has('STROOMSHD')) {
    near.push({ ...c, x, y, ...best })
  }
}
console.log(`${near.length} stations with velocity within ${MAX_DISTANCE} m of a waterway`)

// ---- observations ----
const end = FROM ? new Date(new Date(`${FROM}T00:00:00Z`).getTime() + HOURS * 3600_000) : new Date()
const start = FROM ? new Date(`${FROM}T00:00:00Z`) : new Date(end.getTime() - HOURS * 3600_000)
const stamp = d => d.toISOString().replace('Z', '+00:00')

async function series(code, quantity) {
  const data = await post('ONLINEWAARNEMINGENSERVICES/OphalenWaarnemingen', {
    Locatie: { Code: code },
    AquoPlusWaarnemingMetadata: { AquoMetadata: { Compartiment: { Code: 'OW' }, Grootheid: { Code: quantity } } },
    Periode: { Begindatumtijd: stamp(start), Einddatumtijd: stamp(end) },
  })
  const lists = data?.WaarnemingenLijst ?? []
  // Some stations have one series per depth; take the one with most valid values, then nearest the surface.
  const valid = s => s.MetingenLijst.filter(m => Math.abs(m.Meetwaarde.Waarde_Numeriek) < 1e8).length
  const height = s => Number(s.MetingenLijst[0]?.WaarnemingMetadata?.Bemonsteringshoogte ?? 0)
  const longest = lists.reduce((a, b) => {
    if (!a) return b
    return valid(b) > valid(a) || (valid(b) === valid(a) && height(b) > height(a)) ? b : a
  }, null)
  const map = new Map()
  for (const m of longest?.MetingenLijst ?? []) {
    const v = m.Meetwaarde.Waarde_Numeriek
    if (typeof v === 'number' && Math.abs(v) < 1e8) map.set(new Date(m.Tijdstip).getTime(), v)
  }
  return map
}

const stations = []
for (const c of near) {
  const speed = await series(c.code, 'STROOMSHD')
  const bearing = c.quantities.has('STROOMRTG') ? await series(c.code, 'STROOMRTG') : new Map()
  const q = c.quantities.has('Q') ? await series(c.code, 'Q') : new Map()
  const hasBearing = bearing.size > 0
  const hasQ = q.size > 0
  // Older velocity series are signed: positive = landward (rising tide), negative = seaward.
  const signed = [...speed.values()].some(v => v < 0)
  // Without a bearing or a discharge sign the direction would be a guess.
  if (speed.size === 0 || (!hasBearing && !hasQ && !signed)) {
    console.log(`skip ${c.code}: ${speed.size === 0 ? 'no velocity data' : 'no direction information'}`)
    continue
  }
  const points = []
  for (const [t, s] of [...speed].sort((a, b) => a[0] - b[0])) {
    if (hasBearing && bearing.has(t)) points.push({ t, speed: s, bearing: bearing.get(t) })
    else if (!hasBearing && signed) {
      const landward = landwardBearing(c.waterway, c.x, c.y)
      points.push({ t, speed: Math.abs(s), bearing: s > 0 ? landward : (landward + 180) % 360 })
    }
    else if (!hasBearing && q.has(t)) points.push({ t, speed: s, sign: q.get(t) < 0 ? -1 : 1 })
  }
  if (points.length === 0) continue
  const directionFrom = hasBearing ? 'STROOMRTG' : signed ? 'STROOMSHD' : 'Q'
  stations.push({
    code: c.code, name: c.name, x: Math.round(c.x), y: Math.round(c.y),
    waterway: c.waterway, distance: Math.round(c.distance),
    directionFrom,
    points,
  })
  console.log(`ok   ${c.code} -> ${c.waterway} (${Math.round(c.distance)} m, ${points.length} points, ${directionFrom})`)
}

// One station per waterway: prefer measured bearings, then the closest.
const RANK = { STROOMRTG: 0, STROOMSHD: 1, Q: 2 }
const byWaterway = {}
for (const s of stations) {
  const cur = byWaterway[s.waterway]
  const better = !cur || RANK[s.directionFrom] < RANK[cur.directionFrom] ||
    (s.directionFrom === cur.directionFrom && s.distance < cur.distance)
  if (better) byWaterway[s.waterway] = s
}
const chosen = Object.values(byWaterway)

await writeFile(
  new URL('../src/data/flow.json', import.meta.url),
  JSON.stringify({ from: start.getTime(), to: end.getTime(), stations: chosen }),
)
console.log(`wrote ${chosen.length} waterways: ${Object.keys(byWaterway).join(', ')}`)
