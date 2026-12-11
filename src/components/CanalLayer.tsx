import { waterways } from '../utils/waterways.ts'
import { flowAt } from '../utils/flow.ts'
import { CanalMesh } from './CanalMesh.tsx'

interface CanalLayerProps {
  selectedName: string | null
  /** Moment to show, in ms since epoch */
  time: number
  onSelect: (name: string) => void
}

/** Renders every waterway polygon from the dataset as a water surface, animated where flow is measured. */
export function CanalLayer({ selectedName, time, onSelect }: CanalLayerProps) {
  return (
    <group>
      {waterways.map(w => (
        <CanalMesh
          key={w.id}
          polygons={w.polygons}
          flow={flowAt(w.name, time, w.axis)}
          color={w.color}
          selected={w.name === selectedName}
          dimmed={selectedName !== null && w.name !== selectedName}
          onSelect={() => onSelect(w.name)}
        />
      ))}
    </group>
  )
}
