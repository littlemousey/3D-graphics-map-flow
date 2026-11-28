/**
 * Converts RD New (EPSG:28992, metres) to scene XY in km relative to a center.
 * RD New is already flat with x = east and y = north, so no projection maths.
 */
export function rdToLocal(
  x: number,
  y: number,
  centerX: number,
  centerY: number
): [number, number] {
  return [(x - centerX) / 1000, (y - centerY) / 1000]
}
