import { describe, it, expect } from 'vitest'
import { Grid } from '../core/grid'
import { generateBoundaries, type BoundaryMap } from './boundaries'
import { CONTINENTAL_BASE, OCEANIC_BASE, generateTectonics } from './tectonics'
import type { PlateKind, PlateMap, PlateVelocity } from './plates'

function makePlates(
  kind0: PlateKind,
  kind1: PlateKind,
  vel0: PlateVelocity,
  vel1: PlateVelocity,
): PlateMap {
  const ids = new Grid(32, 8)
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 32; x++) {
      ids.set(x, y, x < 16 ? 0 : 1)
    }
  }
  return {
    count: 2,
    ids,
    sites: [
      { x: 0, y: 4 },
      { x: 31, y: 4 },
    ],
    kinds: [kind0, kind1],
    velocities: [vel0, vel1],
  }
}

function emptyBoundaries(): BoundaryMap {
  return {
    types: new Grid(32, 8),
    strength: new Grid(32, 8),
  }
}

describe('generateTectonics', () => {
  it('sin bordes usa solo la altura base por tipo de placa', () => {
    const plates = makePlates(
      'continental',
      'oceanic',
      { vx: 0.5, vy: 0 },
      { vx: -0.5, vy: 0 },
    )
    const grid = generateTectonics(plates, emptyBoundaries(), 3)
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 32; x++) {
        const expected = x < 16 ? CONTINENTAL_BASE : OCEANIC_BASE
        expect(grid.get(x, y)).toBeCloseTo(expected, 5)
      }
    }
  })

  it('un borde convergente continental-continental levanta el borde y no lo lejano', () => {
    const plates = makePlates(
      'continental',
      'continental',
      { vx: 0.5, vy: 0 },
      { vx: -0.5, vy: 0 },
    )
    const boundaries = generateBoundaries(plates)
    const grid = generateTectonics(plates, boundaries, 3)
    expect(grid.get(15, 4)).toBeGreaterThan(CONTINENTAL_BASE)
    expect(grid.get(0, 4)).toBeCloseTo(CONTINENTAL_BASE, 5)
  })

  it('un borde convergente continental-oceánico sube un lado y hace fosa en el otro', () => {
    const plates = makePlates(
      'continental',
      'oceanic',
      { vx: 0.5, vy: 0 },
      { vx: -0.5, vy: 0 },
    )
    const boundaries = generateBoundaries(plates)
    const grid = generateTectonics(plates, boundaries, 3)
    expect(grid.get(15, 4)).toBeGreaterThan(CONTINENTAL_BASE)
    expect(grid.get(16, 4)).toBeLessThan(OCEANIC_BASE)
    expect(grid.get(31, 4)).toBeCloseTo(OCEANIC_BASE, 5)
  })

  it('un borde transformante no cambia la altura base', () => {
    const plates = makePlates(
      'continental',
      'oceanic',
      { vx: 0, vy: 0.6 },
      { vx: 0, vy: -0.6 },
    )
    const boundaries = generateBoundaries(plates)
    const grid = generateTectonics(plates, boundaries, 3)
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 32; x++) {
        const expected = x < 16 ? CONTINENTAL_BASE : OCEANIC_BASE
        expect(grid.get(x, y)).toBeCloseTo(expected, 5)
      }
    }
  })

  it('el relieve decae al alejarse del borde', () => {
    const plates = makePlates(
      'continental',
      'continental',
      { vx: 0.5, vy: 0 },
      { vx: -0.5, vy: 0 },
    )
    const boundaries = generateBoundaries(plates)
    const grid = generateTectonics(plates, boundaries, 3)
    const edge = grid.get(15, 4)
    const oneAway = grid.get(14, 4)
    const twoAway = grid.get(13, 4)
    const threeAway = grid.get(12, 4)
    expect(edge).toBeGreaterThan(oneAway)
    expect(oneAway).toBeGreaterThan(twoAway)
    expect(twoAway).toBeGreaterThan(threeAway)
  })

  it('todos los valores están en [0,1] y el resultado es determinista', () => {
    const plates = makePlates(
      'continental',
      'oceanic',
      { vx: 0.5, vy: 0 },
      { vx: -0.5, vy: 0 },
    )
    const boundaries = generateBoundaries(plates)
    const a = generateTectonics(plates, boundaries, 4)
    const b = generateTectonics(plates, boundaries, 4)
    expect(a.data).toEqual(b.data)
    for (const value of a.data) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})
