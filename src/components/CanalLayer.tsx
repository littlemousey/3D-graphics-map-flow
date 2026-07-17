import { useMemo } from 'react'
import canalsData from '../data/canals.geojson'
import { lonLatToLocal, computeCenter } from '../utils/projection.ts'
import { CanalMesh } from './CanalMesh.tsx'

// ---- GeoJSON type shapes (minimal, matches our dataset) ----
interface CanalProperties {
  name: string
  color: string
  flowSpeed: number
  waterLevel: number
  width: number
  status: 'normal' | 'low' | 'high'
}

interface LineStringGeometry {
  type: 'LineString'
  coordinates: [number, number][]
}

interface CanalFeature {
  type: 'Feature'
  properties: CanalProperties
  geometry: LineStringGeometry
}

interface FeatureCollection {
  type: 'FeatureCollection'
  features: CanalFeature[]
}

/**
 * CanalLayer
 *
 * Reads the GeoJSON FeatureCollection, projects all coordinates from
 * geographic lon/lat to a local flat XY space, then renders each canal
 * as an animated ribbon mesh.
 *
 * Step-by-step what happens here:
 *  1. Collect every coordinate from every feature
 *  2. Compute the geographic center → becomes the scene origin (0,0)
 *  3. For each LineString, convert its coordinates with lonLatToLocal()
 *  4. Pass the projected points to <CanalMesh /> for geometry + shader
 */
export function CanalLayer() {
  const data = canalsData as unknown as FeatureCollection

  // Project all features once; memoized so it only runs on mount
  const projectedFeatures = useMemo(() => {
    const allCoords = data.features.map(f => f.geometry.coordinates)
    const [centerLon, centerLat] = computeCenter(allCoords)

    return data.features.map(feature => ({
      id: feature.properties.name,
      color: feature.properties.color,
      flowSpeed: feature.properties.flowSpeed,
      width: feature.properties.width,
      points: feature.geometry.coordinates.map(([lon, lat]) =>
        lonLatToLocal(lon, lat, centerLon, centerLat)
      ) as [number, number][],
    }))
  }, [data])

  return (
    <group>
      {projectedFeatures.map(canal => (
        <CanalMesh
          key={canal.id}
          points={canal.points}
          width={canal.width}
          flowSpeed={canal.flowSpeed}
          color={canal.color}
        />
      ))}
    </group>
  )
}
