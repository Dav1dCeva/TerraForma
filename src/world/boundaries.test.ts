import { describe, it, expect } from 'vitest'
import { Grid } from '../core/grid'
import {
  CONVERGENT,
  DIVERGENT,
  NONE,
  TRANSFORM,
  generateBoundaries,
} from './boundaries'
import type { PlateMap, PlateVelocity } from './plates'

function makePlates(velA: PlateVelocity, velB: PlateVelocity): PlateMap {
  const ids = new Grid(8, 4)
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 8; x++) {
      ids.set(x, y, x < 4 ? 0 : 1)
    }
  }
  return {
    count: 2,
    ids,
    sites: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
    ],
    kinds: ['continental', 'oceanic'],
    velocities: [velA, velB],
  }
}

function boundaryCells(plates: PlateMap): Array<{ x: number; y: number; type: number; strength: number }> {
  const { types, strength } = generateBoundaries(plates)
  const cells: Array<{ x: number; y: number; type: number; strength: number }> = []
  for (let y = 0; y < types.height; y++) {
    for (let x = 0; x < types.width; x++) {
      const type = types.get(x, y)
      if (type !== NONE) cells.push({ x, y, type, strength: strength.get(x, y) })
    }
  }
  return cells
}

describe('generateBoundaries', () => {
  it('placas que se acercan dan bordes convergentes', () => {
    const plates = makePlates({ vx: 0.5, vy: 0 }, { vx: -0.5, vy: 0 })
    const cells = boundaryCells(plates)
    expect(cells.length).toBeGreaterThan(0)
    for (const cell of cells) expect(cell.type).toBe(CONVERGENT)
  })

  it('placas que se separan dan bordes divergentes', () => {
    const plates = makePlates({ vx: -0.5, vy: 0 }, { vx: 0.5, vy: 0 })
    const cells = boundaryCells(plates)
    expect(cells.length).toBeGreaterThan(0)
    for (const cell of cells) expect(cell.type).toBe(DIVERGENT)
  })

  it('placas que se deslizan de lado dan bordes transformantes', () => {
    const plates = makePlates({ vx: 0, vy: 0.6 }, { vx: 0, vy: -0.6 })
    const cells = boundaryCells(plates)
    expect(cells.length).toBeGreaterThan(0)
    for (const cell of cells) expect(cell.type).toBe(TRANSFORM)
  })

  it('placas con la misma velocidad dan TRANSFORM con fuerza 0', () => {
    const plates = makePlates({ vx: 0.3, vy: 0.2 }, { vx: 0.3, vy: 0.2 })
    const cells = boundaryCells(plates)
    expect(cells.length).toBeGreaterThan(0)
    for (const cell of cells) {
      expect(cell.type).toBe(TRANSFORM)
      expect(cell.strength).toBe(0)
    }
  })

  it('solo las columnas 3 y 4 tienen borde, dos por fila', () => {
    const plates = makePlates({ vx: 0.5, vy: 0 }, { vx: -0.5, vy: 0 })
    const { types } = generateBoundaries(plates)
    for (let y = 0; y < 4; y++) {
      let count = 0
      for (let x = 0; x < 8; x++) {
        const isEdge = x === 3 || x === 4
        expect(types.get(x, y) !== NONE).toBe(isEdge)
        if (isEdge) count++
      }
      expect(count).toBe(2)
    }
  })

  it('las mismas placas dan el mismo resultado', () => {
    const plates = makePlates({ vx: 0.5, vy: 0 }, { vx: -0.5, vy: 0 })
    const a = generateBoundaries(plates)
    const b = generateBoundaries(plates)
    expect(a.types.data).toEqual(b.types.data)
    expect(a.strength.data).toEqual(b.strength.data)
  })
})
