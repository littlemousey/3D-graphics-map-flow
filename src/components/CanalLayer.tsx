import { waterways } from '../utils/waterways.ts'
import { CanalMesh } from './CanalMesh.tsx'

interface CanalLayerProps {
  selectedName: string | null
  onSelect: (name: string) => void
}

/** Renders every waterway polygon from the dataset as an animated water surface. */
export function CanalLayer({ selectedName, onSelect }: CanalLayerProps) {
  return (
    <group>
      {waterways.map(w => (
        <CanalMesh
          key={w.id}
          polygons={w.polygons}
          flowSpeed={w.flowSpeed}
          flowDir={w.flowDir}
          color={w.color}
          selected={w.name === selectedName}
          dimmed={selectedName !== null && w.name !== selectedName}
          onSelect={() => onSelect(w.name)}
        />
      ))}
    </group>
  )
}
