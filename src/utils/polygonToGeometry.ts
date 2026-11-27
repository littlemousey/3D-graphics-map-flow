import * as THREE from 'three'

/** A polygon is an outer ring followed by optional hole rings (GeoJSON order). */
export type Polygon = [number, number][][]

/**
 * Triangulates polygons into one mesh. ShapeGeometry sets each vertex's UV to
 * its own XY position, so the shader works in scene coordinates (km).
 */
export function polygonsToGeometry(polygons: Polygon[]): THREE.BufferGeometry {
  const toVectors = (ring: [number, number][]) => ring.map(([x, y]) => new THREE.Vector2(x, y))

  const shapes = polygons.map(([outer, ...holes]) => {
    const shape = new THREE.Shape(toVectors(outer))
    shape.holes = holes.map(ring => new THREE.Path(toVectors(ring)))
    return shape
  })

  return new THREE.ShapeGeometry(shapes)
}
