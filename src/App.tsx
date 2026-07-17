import { Scene } from './components/Scene.tsx'
import canalsData from './data/canals.geojson'
import { flowSpeedToCSS } from './utils/waterColor.ts'

// ---- Minimal GeoJSON type for the legend ----
interface CanalProperties {
  name: string
  flowSpeed: number
  waterLevel: number
  status: 'normal' | 'low' | 'high'
}
interface FeatureCollection {
  features: { properties: CanalProperties }[]
}

const STATUS_LABELS: Record<string, string> = {
  normal: 'Normal',
  low:    'Low water',
  high:   'High flow',
}

export default function App() {
  const data = canalsData as unknown as FeatureCollection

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
      }}>
        <p style={{ fontSize: 11, color: '#6a9dc0', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>
          Canals
        </p>
        {data.features.map(f => {
          const p = f.properties
          return (
            <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{
                width: 24, height: 6, borderRadius: 3,
                background: flowSpeedToCSS(p.flowSpeed),
                opacity: 0.85,
              }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{p.name}</div>
                <div style={{ fontSize: 11, color: '#6a9dc0' }}>
                  {STATUS_LABELS[p.status]} · {p.flowSpeed.toFixed(1)} m/s · {p.waterLevel.toFixed(1)} m
                </div>
              </div>
            </div>
          )
        })}

        {/* Color key */}
        <div style={{ borderTop: '1px solid #1a3a5c', marginTop: 10, paddingTop: 10 }}>
          <p style={{ fontSize: 11, color: '#6a9dc0', marginBottom: 6 }}>Flow speed</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 10, color: '#4a7a9c' }}>slow</span>
            <div style={{
              flex: 1, height: 6, borderRadius: 3,
              background: 'linear-gradient(to right, #2a5c8a, #1a7abf, #00d4ff)',
            }} />
            <span style={{ fontSize: 10, color: '#4a7a9c' }}>fast</span>
          </div>
        </div>
      </div>
    </div>
  )
}
