import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { CanalLayer } from './CanalLayer.tsx'
import { BaseMap } from './BaseMap.tsx'

interface SceneProps {
  selectedName: string | null
  time: number
  onSelect: (name: string | null) => void
}

/**
 * Scene
 *
 * Sets up the React Three Fiber <Canvas> and everything inside it:
 * - A perspective camera looking down at the canal network
 * - Orbit controls so you can pan/zoom/rotate with the mouse
 * - A PDOK map-tile background under the water
 * - The canal layer with all animated water meshes
 *
 * The canvas itself fills the viewport via the style prop.
 * Three.js handles the WebGL context, render loop, and resize events.
 */
export function Scene({ selectedName, time, onSelect }: SceneProps) {
  return (
    <Canvas
      style={{ position: 'absolute', inset: 0 }}
      onPointerMissed={() => onSelect(null)}
      camera={{
        // Data spans ~77x35 km (1 unit = 1 km); z=42 at fov=60 fits it at 16:9.
        position: [0, 0, 42],
        fov: 60,
        near: 0.01,
        far: 500,
      }}
      gl={{ antialias: true }}
      onCreated={({ gl }) => {
        // Manual resize workaround for a 300x150 canvas; check if R3F resize fixes it.
        const parent = gl.domElement.parentElement
        if (parent) {
          gl.setSize(parent.clientWidth, parent.clientHeight)
        }
      }}
    >
      {/* Ambient light so the scene isn't pitch-black on un-lit materials */}
      <ambientLight intensity={0.4} />

      {/* PDOK background map tiles under the water */}
      <BaseMap />

      {/* All waterway surfaces with animated water shaders */}
      <CanalLayer selectedName={selectedName} time={time} onSelect={onSelect} />

      {/* Top-down view: left/right-drag pans, scroll zooms, rotation is off */}
      <OrbitControls
        enableRotate={false}
        enablePan={true}
        enableZoom={true}
        zoomSpeed={0.8}
        mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
        touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }}
      />
    </Canvas>
  )
}
