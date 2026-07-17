/**
 * Shared color utility — used by both the water shader material and the UI legend.
 * Keeping them in the same place guarantees they always agree.
 *
 * Mapping:
 *   slow flow (0.0) → medium blue  #1055a0
 *   normal    (0.75)→ standard blue #1a7abf
 *   fast flow (1.5+) → bright cyan  #00d4ff
 */

// Color stops as [r, g, b] (0–255)
const SLOW   = [16,  85, 160] as const
const NORMAL = [26, 122, 191] as const
const FAST   = [0,  212, 255] as const

function lerp(a: readonly number[], b: readonly number[], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

function fromFlowSpeed(flowSpeed: number): [number, number, number] {
  const t = Math.min(flowSpeed / 1.5, 1.0) // normalize to 0–1
  return t < 0.5 ? lerp(SLOW, NORMAL, t * 2) : lerp(NORMAL, FAST, (t - 0.5) * 2)
}

/** Returns a CSS rgb() string — use this in React/HTML contexts. */
export function flowSpeedToCSS(flowSpeed: number): string {
  const [r, g, b] = fromFlowSpeed(flowSpeed)
  return `rgb(${r}, ${g}, ${b})`
}

/** Returns a 0xRRGGBB hex number — use this for THREE.Color. */
export function flowSpeedToHex(flowSpeed: number): number {
  const [r, g, b] = fromFlowSpeed(flowSpeed)
  return (r << 16) | (g << 8) | b
}
