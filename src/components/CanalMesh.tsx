import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { lineStringToRibbon } from '../utils/geoToRibbon.ts'
import { waterVertexShader, waterFragmentShader } from '../shaders/water.ts'
import { flowSpeedToHex } from '../utils/waterColor.ts'

interface CanalMeshProps {
  /** Local XY coordinates (already projected from lon/lat) */
  points: [number, number][]
  /** Full width of the ribbon in scene units */
  width: number
  /** Flow speed (0–2), drives animation and color */
  flowSpeed: number
}

/**
 * Maps a flowSpeed value to a water color.
 *
 * slow flow  → muted gray-blue
 * normal     → medium blue
 * fast flow  → bright cyan-blue
 */
function flowSpeedToColor(flowSpeed: number): THREE.Color {
  return new THREE.Color(flowSpeedToHex(flowSpeed))
}

export function CanalMesh({ points, width, flowSpeed }: CanalMeshProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  // Build the ribbon geometry once from the projected points.
  // useMemo prevents rebuilding on every render cycle.
  const geometry = useMemo(
    () => lineStringToRibbon(points, width),
    [points, width]
  )

  // Build the uniforms object once. The `time` value is mutated directly
  // inside useFrame — this is the standard R3F pattern for animation without
  // causing React re-renders.
  const uniforms = useMemo(
    () => ({
      time:       { value: 0 },
      waterColor: { value: flowSpeedToColor(flowSpeed) },
      flowSpeed:  { value: flowSpeed },
    }),
    [flowSpeed]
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
