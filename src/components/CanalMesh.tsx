import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { polygonsToGeometry, type Polygon } from '../utils/polygonToGeometry.ts'
import { waterVertexShader, waterFragmentShader } from '../shaders/water.ts'
interface CanalMeshProps {
  /** Water surface polygons in scene XY (km) */
  polygons: Polygon[]
  /** Flow speed (0–2), drives animation speed */
  flowSpeed: number
  /** Unit vector the water flows along, in scene XY */
  flowDir: [number, number]
  /** Base water color as a CSS color string, e.g. "#1976d2" */
  color: string
  selected: boolean
  /** True when a different waterway is selected */
  dimmed: boolean
  onSelect: () => void
}

export function CanalMesh({ polygons, flowSpeed, flowDir, color, selected, dimmed, onSelect }: CanalMeshProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  // Build the surface geometry once; useMemo prevents rebuilding on every render.
  const geometry = useMemo(() => polygonsToGeometry(polygons), [polygons])

  // Build the uniforms object once. The `time` value is mutated directly
  // inside useFrame — this is the standard R3F pattern for animation without
  // causing React re-renders.
  const uniforms = useMemo(
    () => ({
      time:       { value: 0 },
      waterColor: { value: new THREE.Color(color) },
      flowSpeed:  { value: flowSpeed },
      flowDir:    { value: new THREE.Vector2(flowDir[0], flowDir[1]) },
      highlight:  { value: 0 },
      dim:        { value: 0 },
    }),
    [flowSpeed, flowDir, color]
  )

  // useFrame runs every animation frame (60fps).
  // We increment `time` so the shader sees a continuously growing number,
  // making wave patterns animate forward.
  useFrame((_, delta) => {
    if (materialRef.current) {
      const u = materialRef.current.uniforms
      u.time.value += delta
      u.highlight.value = selected ? 1 : 0
      u.dim.value = dimmed ? 1 : 0
    }
  })

  return (
    <mesh
      geometry={geometry}
      onClick={e => { e.stopPropagation(); onSelect() }}
      onPointerOver={e => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
      onPointerOut={() => { document.body.style.cursor = '' }}
    >
      <shaderMaterial
        ref={materialRef}
        vertexShader={waterVertexShader}
        fragmentShader={waterFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
