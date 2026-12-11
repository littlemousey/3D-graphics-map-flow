import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { polygonsToGeometry, type Polygon } from '../utils/polygonToGeometry.ts'
import { FLOW_VISUAL_SCALE, type Flow } from '../utils/flow.ts'
import { waterVertexShader, waterFragmentShader } from '../shaders/water.ts'
interface CanalMeshProps {
  /** Water surface polygons in scene XY (km) */
  polygons: Polygon[]
  /** Measured flow, or null when the waterway has no station */
  flow: Flow | null
  /** Base water color as a CSS color string, e.g. "#1976d2" */
  color: string
  selected: boolean
  /** True when a different waterway is selected */
  dimmed: boolean
  onSelect: () => void
}

export function CanalMesh({ polygons, flow, color, selected, dimmed, onSelect }: CanalMeshProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  // Build the surface geometry once; useMemo prevents rebuilding on every render.
  const geometry = useMemo(() => polygonsToGeometry(polygons), [polygons])

  // Uniforms are mutated in useFrame (no React re-renders). They must not depend
  // on `flow`, or every time step would rebuild them and reset the animation.
  const uniforms = useMemo(
    () => ({
      phase:      { value: 0 },
      waterColor: { value: new THREE.Color(color) },
      showFlow:   { value: 0 },
      flowDir:    { value: new THREE.Vector2(1, 0) },
      highlight:  { value: 0 },
      dim:        { value: 0 },
    }),
    [color]
  )

  // Accumulating the phase here (instead of time * speed in the shader) keeps
  // the pattern continuous when the speed changes with the tide.
  useFrame((_, delta) => {
    if (materialRef.current) {
      const u = materialRef.current.uniforms
      if (flow) {
        u.phase.value += delta * flow.speed * FLOW_VISUAL_SCALE
        u.flowDir.value.set(flow.dir[0], flow.dir[1])
      }
      u.showFlow.value = flow ? 1 : 0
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
