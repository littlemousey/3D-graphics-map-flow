import * as THREE from 'three'

type Point2D = [number, number]

/**
 * Computes a unit perpendicular vector to the segment A→B.
 * Used to offset ribbon vertices left and right of the center line.
 */
function perp(a: Point2D, b: Point2D): Point2D {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.sqrt(dx * dx + dy * dy)
  if (len === 0) return [0, 1]
  // Rotate 90°: [-dy, dx]
  return [-dy / len, dx / len]
}

/**
 * Averages two direction vectors and re-normalizes.
 * Used to smooth the ribbon at bends (miter join).
 */
function avgPerp(p1: Point2D, p2: Point2D): Point2D {
  const mx = (p1[0] + p2[0]) / 2
  const my = (p1[1] + p2[1]) / 2
  const len = Math.sqrt(mx * mx + my * my)
  if (len === 0) return p1
  return [mx / len, my / len]
}

/**
 * Converts a 2D polyline (already in local XY units) into a Three.js
 * BufferGeometry ribbon mesh with UV coordinates.
 *
 * Each point on the line becomes two vertices (left edge, right edge).
 * Those pairs form a triangle strip — the basic building block for
 * rendering thick lines as filled geometry the GPU can shade.
 *
 *   left:   L0 ---- L1 ---- L2 ---- L3
 *            |  \    |  \    |  \    |
 *   right:  R0 ---- R1 ---- R2 ---- R3
 *
 * UV.x runs from 0 (start) to 1 (end) along the canal — used for flow animation.
 * UV.y is 0 on the left edge and 1 on the right edge.
 *
 * @param points  Array of [x, y] positions in local scene units
 * @param width   Full width of the ribbon in scene units
 */
export function lineStringToRibbon(
  points: Point2D[],
  width: number
): THREE.BufferGeometry {
  const n = points.length
  if (n < 2) {
    return new THREE.BufferGeometry()
  }

  // --- Step 1: compute cumulative arc lengths for U coordinate ---
  const distances: number[] = [0]
  for (let i = 1; i < n; i++) {
    const dx = points[i][0] - points[i - 1][0]
    const dy = points[i][1] - points[i - 1][1]
    distances.push(distances[i - 1] + Math.sqrt(dx * dx + dy * dy))
  }
  const totalLen = distances[n - 1]

  // --- Step 2: build vertex arrays ---
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const halfW = width / 2

  for (let i = 0; i < n; i++) {
    const [x, y] = points[i]

    // Compute perpendicular at this point by averaging neighboring segments
    let px: number, py: number
    if (i === 0) {
      ;[px, py] = perp(points[0], points[1])
    } else if (i === n - 1) {
      ;[px, py] = perp(points[n - 2], points[n - 1])
    } else {
      ;[px, py] = avgPerp(
        perp(points[i - 1], points[i]),
        perp(points[i], points[i + 1])
      )
    }

    // U runs from 0→1 along the canal (used to drive flow animation)
    const u = distances[i] / totalLen

    // Left vertex  (UV.y = 0)
    positions.push(x + px * halfW, y + py * halfW, 0)
    uvs.push(u, 0)

    // Right vertex (UV.y = 1)
    positions.push(x - px * halfW, y - py * halfW, 0)
    uvs.push(u, 1)
  }

  // --- Step 3: build triangle indices ---
  // For each pair of consecutive cross-sections we make two triangles:
  //   (L_i, R_i, L_{i+1})  and  (R_i, R_{i+1}, L_{i+1})
  for (let i = 0; i < n - 1; i++) {
    const L0 = i * 2
    const R0 = i * 2 + 1
    const L1 = i * 2 + 2
    const R1 = i * 2 + 3

    indices.push(L0, R0, L1)
    indices.push(R0, R1, L1)
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  return geo
}
