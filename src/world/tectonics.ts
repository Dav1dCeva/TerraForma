import { Grid } from '../core/grid'
import type { PlateKind, PlateMap } from './plates'
import {
  CONVERGENT,
  DIVERGENT,
  NONE,
  type BoundaryMap,
  type BoundaryType,
} from './boundaries'

export const CONTINENTAL_BASE = 0.55
export const OCEANIC_BASE = 0.25

const NEIGHBOR_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

function baseFor(kind: PlateKind): number {
  return kind === 'continental' ? CONTINENTAL_BASE : OCEANIC_BASE
}

function edgeFactor(type: BoundaryType, p: PlateKind, q: PlateKind): number {
  if (type === CONVERGENT) {
    if (p === 'continental') {
      return q === 'continental' ? 0.45 : 0.35
    }
    return q === 'continental' ? -0.2 : 0.2
  }
  if (type === DIVERGENT) {
    return p === 'continental' ? -0.15 : 0.1
  }
  return 0
}

export function generateTectonics(
  plates: PlateMap,
  boundaries: BoundaryMap,
  radius: number = Math.round(0.07 * Math.min(plates.ids.width, plates.ids.height)),
): Grid {
  const { ids } = plates
  const width = ids.width
  const height = ids.height
  const size = width * height

  const grid = new Grid(width, height)
  for (let i = 0; i < size; i++) {
    grid.data[i] = baseFor(plates.kinds[ids.data[i]])
  }

  if (radius <= 0) return grid

  const relief = new Float32Array(size)
  const types = boundaries.types.data
  const strength = boundaries.strength.data
  const radiusSq = radius * radius

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      const type = types[index]
      if (type === NONE) continue

      const p = ids.data[index]
      let q = -1
      for (const [dx, dy] of NEIGHBOR_DIRS) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
        const neighbor = ids.data[ny * width + nx]
        if (neighbor !== p) {
          q = neighbor
          break
        }
      }
      if (q < 0) continue

      const factor = edgeFactor(type as BoundaryType, plates.kinds[p], plates.kinds[q])
      if (factor === 0) continue

      const intensity = Math.min(1, strength[index] / 1.5)
      const amplitude = factor * intensity
      if (amplitude === 0) continue

      // Caída (1 - d/R)^2. Ejemplo con R = 36 y aporte 0.45:
      // d = 0 -> 0.45 * 1 = 0.45
      // d = 18 -> 0.45 * (1 - 0.5)^2 = 0.45 * 0.25 = 0.1125 (~0.11)
      // d >= 36 -> 0
      const minY = Math.max(0, Math.floor(y - radius))
      const maxY = Math.min(height - 1, Math.ceil(y + radius))
      const minX = Math.max(0, Math.floor(x - radius))
      const maxX = Math.min(width - 1, Math.ceil(x + radius))

      for (let yy = minY; yy <= maxY; yy++) {
        const dy = yy - y
        const dySq = dy * dy
        const row = yy * width
        for (let xx = minX; xx <= maxX; xx++) {
          const dx = xx - x
          const distSq = dx * dx + dySq
          if (distSq > radiusSq) continue

          const target = row + xx
          if (ids.data[target] !== p) continue

          const dist = Math.sqrt(distSq)
          const falloff = 1 - dist / radius
          const value = amplitude * falloff * falloff
          if (Math.abs(value) > Math.abs(relief[target])) {
            relief[target] = value
          }
        }
      }
    }
  }

  for (let i = 0; i < size; i++) {
    const value = grid.data[i] + relief[i]
    grid.data[i] = Math.max(0, Math.min(1, value))
  }

  return grid
}
