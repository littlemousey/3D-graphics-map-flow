import { Suspense, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { rdBounds } from '../utils/waterways.ts'

// PDOK BRT Achtergrondkaart WMTS grid in RD New (from the service capabilities).
const LAYER = 'grijs'
const ZOOM = 7 // 72 tiles at ~27 m/px; level 8 would need 253 tiles
const GRID_ORIGIN_X = -285401.92
const GRID_ORIGIN_Y = 903401.92
const LEVEL_0_TILE_SIZE = 880803.84 // metres
const TILE_SIZE = LEVEL_0_TILE_SIZE / 2 ** ZOOM

interface Tile { col: number; row: number }

function tileUrl({ col, row }: Tile) {
  const z = String(ZOOM).padStart(2, '0')
  return `https://service.pdok.nl/kadaster/brt-achtergrondkaart/wmts/v2_0/${LAYER}/EPSG:28992/${z}/${col}/${row}.png`
}

function TilePlane({ col, row }: Tile) {
  const texture = useLoader(THREE.TextureLoader, tileUrl({ col, row }))
  texture.colorSpace = THREE.SRGBColorSpace

  // Tile center in scene km; tile rows count downward from the grid's top edge.
  const x = (GRID_ORIGIN_X + (col + 0.5) * TILE_SIZE - rdBounds.centerX) / 1000
  const y = (GRID_ORIGIN_Y - (row + 0.5) * TILE_SIZE - rdBounds.centerY) / 1000
  const size = TILE_SIZE / 1000

  return (
    <mesh position={[x, y, -0.05]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  )
}

/** Static PDOK map tiles covering the data extent, drawn beneath the water. */
export function BaseMap() {
  const tiles = useMemo(() => {
    const { minX, maxX, minY, maxY } = rdBounds
    const col0 = Math.floor((minX - GRID_ORIGIN_X) / TILE_SIZE)
    const col1 = Math.floor((maxX - GRID_ORIGIN_X) / TILE_SIZE)
    const row0 = Math.floor((GRID_ORIGIN_Y - maxY) / TILE_SIZE)
    const row1 = Math.floor((GRID_ORIGIN_Y - minY) / TILE_SIZE)

    const result: Tile[] = []
    for (let col = col0; col <= col1; col++) {
      for (let row = row0; row <= row1; row++) result.push({ col, row })
    }
    return result
  }, [])

  return (
    <group>
      {tiles.map(t => (
        // Own Suspense per tile so each one appears as soon as it loads.
        <Suspense key={`${t.col}/${t.row}`} fallback={null}>
          <TilePlane {...t} />
        </Suspense>
      ))}
    </group>
  )
}
