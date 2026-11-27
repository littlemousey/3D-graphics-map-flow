import { waterways } from '../utils/waterways.ts'
import { CanalMesh } from './CanalMesh.tsx'

/** Renders every waterway polygon from the dataset as an animated water surface. */
export function CanalLayer() {
  return (
    <group>
      {waterways.map(w => (
        <CanalMesh
          key={w.id}
          polygons={w.polygons}
          flowSpeed={w.flowSpeed}
          flowDir={w.flowDir}
          color={w.color}
        />
      ))}
    </group>
  )
}
