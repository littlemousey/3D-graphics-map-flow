import { useState } from 'react'
import { Scene } from './components/Scene.tsx'
import { TimeControl } from './components/TimeControl.tsx'
import { legend, waterways } from './utils/waterways.ts'
import { FLOW_EXAGGERATION, flowAt, flowRange } from './utils/flow.ts'

export default function App() {
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [time, setTime] = useState(flowRange.to)

  const parts = waterways.filter(w => w.name === selectedName)
  const selectedColor = legend.find(l => l.name === selectedName)?.color
  const types = [...new Set(parts.map(p => p.type))]
  const cemtClasses = [...new Set(parts.map(p => p.cemt))]
  const areaKm2 = parts.reduce((sum, p) => sum + p.area, 0) / 1e6
  const flow = parts.length ? flowAt(parts[0].name, time, parts[0].axis) : null

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#0a1628' }}>
      {/* ---- 3D canvas ---- */}
      <Scene selectedName={selectedName} time={time} onSelect={setSelectedName} />

      {/* ---- Title overlay ---- */}
      <div style={{
        position: 'absolute', top: 24, left: 24,
        color: '#e0f0ff', fontFamily: 'system-ui, sans-serif', pointerEvents: 'none',
      }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, letterSpacing: 1 }}>
          Canal Flow Visualizer
        </h1>
        <p style={{ fontSize: 12, color: '#6a9dc0' }}>
          Scroll to zoom · Drag to pan · Click a waterway to select
        </p>
        <p style={{ fontSize: 11, color: '#4a7a9c', marginTop: 4 }}>
          Recorded flow only where a station exists · animation ×{FLOW_EXAGGERATION} real speed
        </p>
        <a
          href="#/slides"
          style={{
            display: 'inline-block', marginTop: 12, padding: '6px 14px',
            background: 'rgba(10,22,40,0.85)', border: '1px solid #1a3a5c', borderRadius: 6,
            color: '#8fd0ff', fontSize: 12, textDecoration: 'none', pointerEvents: 'auto',
          }}
        >
          View slides →
        </a>
      </div>

      {/* ---- Basemap credit ---- */}
      <div style={{
        position: 'absolute', bottom: 8, right: 12,
        fontSize: 10, color: '#6a9dc0', fontFamily: 'system-ui, sans-serif', pointerEvents: 'none',
      }}>
        Map: PDOK BRT Achtergrondkaart (Kadaster) · Water and flow: Rijkswaterstaat
      </div>

      <TimeControl time={time} onChange={setTime} />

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
          <div
            key={name}
            onClick={() => setSelectedName(name === selectedName ? null : name)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4,
              padding: '4px 6px', borderRadius: 4, cursor: 'pointer',
              background: name === selectedName ? 'rgba(255,255,255,0.12)' : 'transparent',
            }}
          >
            <div style={{
              width: 24, height: 6, borderRadius: 3,
              background: color,
              opacity: 0.85,
            }} />
            <div style={{ fontSize: 13, fontWeight: 500 }}>{name}</div>
          </div>
        ))}
      </div>

      {/* ---- Selected waterway details ---- */}
      {selectedName && (
        <div style={{
          position: 'absolute', bottom: 24, left: 24,
          background: 'rgba(10,22,40,0.85)',
          border: '1px solid #1a3a5c',
          borderRadius: 8,
          padding: '14px 18px',
          color: '#e0f0ff',
          fontFamily: 'system-ui, sans-serif',
          minWidth: 240,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <div style={{ width: 12, height: 12, borderRadius: 3, background: selectedColor }} />
            <div style={{ fontSize: 16, fontWeight: 600 }}>{selectedName}</div>
          </div>
          <Detail label="Class" value={types.join(', ')} />
          <Detail label="CEMT class" value={cemtClasses.join(', ')} />
          <Detail label="Segments" value={String(parts.length)} />
          <Detail label="Surface area" value={`${areaKm2.toFixed(1)} km²`} />
          <Detail
            label="Flow"
            value={flow ? `${flow.speed.toFixed(2)} m/s · ${flow.stationName}` : 'No measurement'}
          />
        </div>
      )}
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, fontSize: 12, marginBottom: 4 }}>
      <span style={{ color: '#6a9dc0' }}>{label}</span>
      <span>{value}</span>
    </div>
  )
}
