import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { CanalLayer } from './CanalLayer.tsx'

/**
 * Scene
 *
 * Sets up the React Three Fiber <Canvas> and everything inside it:
 * - A perspective camera looking down at the canal network
 * - Orbit controls so you can pan/zoom/rotate with the mouse
 * - A subtle grid for spatial reference
 * - The canal layer with all animated water meshes
 *
 * The canvas itself fills the viewport via the style prop.
 * Three.js handles the WebGL context, render loop, and resize events.
 */
export function Scene() {
  return (
    <Canvas
      style={{ position: 'absolute', inset: 0 }}
      camera={{
        // Data spans ~77x35 km (1 unit = 1 km); z=42 at fov=60 fits it at 16:9.
        position: [0, 0, 42],
        fov: 60,
        near: 0.01,
        far: 500,
      }}
      gl={{ antialias: true }}
      onCreated={({ gl }) => {
        // Force-sync the renderer size to the canvas container on first mount.
        // This ensures the scene is visible even if ResizeObserver fires late.
        // Manual resize workaround for a 300x150 canvas; check if R3F resize fixes it.
        const parent = gl.domElement.parentElement
        if (parent) {
          gl.setSize(parent.clientWidth, parent.clientHeight)
        }
      }}
    >
      {/* Ambient light so the scene isn't pitch-black on un-lit materials */}
      <ambientLight intensity={0.4} />

      {/* Grid helper for spatial reference */}
      <gridHelper args={[120, 12, '#1a3a5c', '#1a3a5c']} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]} />

      {/* All canal ribbons with animated water shaders */}
      <CanalLayer />

      {/* Mouse controls: left-drag = rotate, right-drag = pan, scroll = zoom */}
      <OrbitControls
        enableRotate={false}    // keep the view top-down for now
        enablePan={true}
        enableZoom={true}
        zoomSpeed={0.8}
      />
    </Canvas>
  )
}
