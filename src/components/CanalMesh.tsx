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
}

export function CanalMesh({ polygons, flowSpeed, flowDir, color }: CanalMeshProps) {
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
    }),
    [flowSpeed, flowDir, color]
  )

  // useFrame runs every animation frame (60fps).
  // We increment `time` so the shader sees a continuously growing number,
  // making wave patterns animate forward.
  useFrame((_, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.time.value += delta
    }
  })

  return (
    <mesh geometry={geometry}>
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
