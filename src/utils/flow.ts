import flowData from '../data/flow.json'

interface Point {
  t: number
  /** Measured speed in m/s */
  speed: number
  /** Direction the water flows toward, degrees clockwise from north */
  bearing?: number
  /** Sign of the discharge: -1 means the water flows against the waterway axis */
  sign?: 1 | -1
}

interface Station {
  code: string
  name: string
  waterway: string
  points: Point[]
}

const data = flowData as unknown as { from: number; to: number; stations: Station[] }

/** Time span of the measurements, in ms since epoch. */
export const flowRange = { from: data.from, to: data.to }

/** Scene km per second of animation for each m/s measured; real speeds are far too slow to see. */
export const FLOW_VISUAL_SCALE = 1

/** The animation is this many times faster than the real water. */
export const FLOW_EXAGGERATION = FLOW_VISUAL_SCALE * 1000

const stationByWaterway = new Map(data.stations.map(s => [s.waterway, s]))

export interface Flow {
  /** m/s */
  speed: number
  /** Unit vector in scene XY */
  dir: [number, number]
  stationName: string
}

function velocity(p: Point, axis: [number, number]): [number, number] {
  if (p.bearing !== undefined) {
    const rad = (p.bearing * Math.PI) / 180
    return [Math.sin(rad) * p.speed, Math.cos(rad) * p.speed]
  }
  const s = p.speed * (p.sign ?? 1)
  return [axis[0] * s, axis[1] * s]
}

/** Measured flow of a waterway at `time` (ms), or null when it has no station. */
export function flowAt(name: string, time: number, axis: [number, number]): Flow | null {
  const station = stationByWaterway.get(name)
  if (!station) return null

  const pts = station.points
  const t = Math.min(Math.max(time, pts[0].t), pts[pts.length - 1].t)
  let hi = pts.findIndex(p => p.t >= t)
  if (hi < 0) hi = pts.length - 1
  const a = pts[Math.max(hi - 1, 0)]
  const b = pts[hi]
  const k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t)

  // Interpolating velocity vectors lets a tidal reversal pass smoothly through zero.
  const va = velocity(a, axis)
  const vb = velocity(b, axis)
  const vx = va[0] + (vb[0] - va[0]) * k
  const vy = va[1] + (vb[1] - va[1]) * k
  const speed = Math.hypot(vx, vy)

  return {
    speed,
    dir: speed > 1e-6 ? [vx / speed, vy / speed] : axis,
    stationName: station.name,
  }
}
