import { Scene } from './components/Scene.tsx'
import { legend } from './utils/waterways.ts'

export default function App() {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#0a1628' }}>
      {/* ---- 3D canvas ---- */}
      <Scene />

      {/* ---- Title overlay ---- */}
      <div style={{
        position: 'absolute', top: 24, left: 24,
        color: '#e0f0ff', fontFamily: 'system-ui, sans-serif', pointerEvents: 'none',
      }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, letterSpacing: 1 }}>
          Canal Flow Visualizer
        </h1>
        <p style={{ fontSize: 12, color: '#6a9dc0' }}>
          Scroll to zoom · Drag to pan
        </p>
      </div>

      {/* ---- Canal legend ---- */}
      <div style={{
        position: 'absolute', top: 24, right: 24,
        background: 'rgba(10,22,40,0.85)',
        border: '1px solid #1a3a5c',
        borderRadius: 8,
        padding: '14px 18px',
        color: '#e0f0ff',
        fontFamily: 'system-ui, sans-serif',
        minWidth: 200,
        maxHeight: 'calc(100vh - 48px)',
        overflowY: 'auto',
      }}>
        <p style={{ fontSize: 11, color: '#6a9dc0', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
          Waterways
        </p>
        {legend.map(({ name, color }) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{
              width: 24, height: 6, borderRadius: 3,
              background: color,
              opacity: 0.85,
            }} />
            <div style={{ fontSize: 13, fontWeight: 500 }}>{name}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
