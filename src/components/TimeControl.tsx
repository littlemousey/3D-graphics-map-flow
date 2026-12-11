import { useEffect, useState } from 'react'
import { flowRange } from '../utils/flow.ts'

const STEP_MS = 10 * 60_000
const PLAY_DATA_MS_PER_SECOND = 3600_000
const TICK_MS = 50

const formatTime = (t: number) =>
  new Date(t).toLocaleString('nl-NL', {
    timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })

interface TimeControlProps {
  time: number
  onChange: (update: (t: number) => number) => void
}

/** Play/pause and scrub through the measured period. */
export function TimeControl({ time, onChange }: TimeControlProps) {
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      onChange(t => {
        const next = t + (PLAY_DATA_MS_PER_SECOND * TICK_MS) / 1000
        return next > flowRange.to ? flowRange.from : next
      })
    }, TICK_MS)
    return () => clearInterval(id)
  }, [playing, onChange])

  return (
    <div style={{
      position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(10,22,40,0.85)', border: '1px solid #1a3a5c', borderRadius: 8,
      padding: '10px 16px', color: '#e0f0ff', fontFamily: 'system-ui, sans-serif',
      display: 'flex', alignItems: 'center', gap: 12, width: 'min(460px, 90vw)',
    }}>
      <button
        onClick={() => setPlaying(p => !p)}
        style={{
          background: 'none', border: '1px solid #1a3a5c', color: '#8fd0ff',
          borderRadius: 6, padding: '2px 10px', cursor: 'pointer', width: 36,
        }}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {playing ? '❚❚' : '▶'}
      </button>
      <input
        type="range"
        min={flowRange.from}
        max={flowRange.to}
        step={STEP_MS}
        value={time}
        onChange={e => { setPlaying(false); onChange(() => Number(e.target.value)) }}
        style={{ flex: 1 }}
      />
      <span style={{ fontSize: 12, minWidth: 150, textAlign: 'right' }}>{formatTime(time)}</span>
    </div>
  )
}
