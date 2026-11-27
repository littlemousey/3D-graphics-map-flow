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

/**
 * Projects geographic lon/lat coordinates to a flat local XY space.
 *
 * Uses a simple equirectangular projection centered on a reference point.
 * Returns coordinates in "km from center" which maps 1:1 to Three.js units.
 *
 * @param lon  Longitude in decimal degrees
 * @param lat  Latitude in decimal degrees
 * @param centerLon  Reference longitude (center of the scene)
 * @param centerLat  Reference latitude (center of the scene)
 */
export function lonLatToLocal(
  lon: number,
  lat: number,
  centerLon: number,
  centerLat: number
): [number, number] {
  const METERS_PER_DEGREE = 111_320 // meters per degree of latitude

  // Correct for longitude compression at higher latitudes
  const cosLat = Math.cos((centerLat * Math.PI) / 180)

  const x = (lon - centerLon) * METERS_PER_DEGREE * cosLat
  const y = (lat - centerLat) * METERS_PER_DEGREE

  // Scale: 1 Three.js unit = 1 km
  // This puts our ~8 km wide canal network comfortably in a ~8-unit scene.
  return [x / 1000, y / 1000]
}

/**
 * Computes the geographic center (centroid) of a list of lon/lat coordinate arrays.
 */
export function computeCenter(
  allCoords: [number, number][][]
): [number, number] {
  let sumLon = 0
  let sumLat = 0
  let count = 0

  for (const coords of allCoords) {
    for (const [lon, lat] of coords) {
      sumLon += lon
      sumLat += lat
      count++
    }
  }

  return [sumLon / count, sumLat / count]
}
