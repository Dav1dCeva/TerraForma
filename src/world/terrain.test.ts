import { describe, it, expect } from 'vitest'
import { generateTerrain, type TerrainOptions } from './terrain'

const options: TerrainOptions = {
  seed: 123,
  width: 64,
  height: 32,
  noiseType: 'perlin',
  octaves: 3,
  landPercent: 30,
  scale: 16,
  plateCount: 6,
}

describe('generateTerrain', () => {
  it('las mismas opciones dan el mismo terreno', () => {
    const a = generateTerrain(options)
    const b = generateTerrain(options)
    expect(a.elevation.data).toEqual(b.elevation.data)
    expect(a.seaLevel).toBe(b.seaLevel)
  })

  it('semillas distintas dan terrenos distintos', () => {
    const a = generateTerrain(options)
    const b = generateTerrain({ ...options, seed: 456 })
    expect(a.elevation.data).not.toEqual(b.elevation.data)
  })

  it('el porcentaje de tierra pedido se cumple', () => {
    const world = generateTerrain(options)
    const data = world.elevation.data
    let land = 0
    for (let i = 0; i < data.length; i++) if (data[i] >= world.seaLevel) land++
    expect(land / data.length).toBeCloseTo(0.3, 1)
  })

  it('informa el progreso entre 0 y 1, siempre creciente', () => {
    const avances: number[] = []
    generateTerrain(options, (f) => avances.push(f))
    expect(avances.length).toBeGreaterThan(0)
    for (let i = 0; i < avances.length; i++) {
      expect(avances[i]).toBeGreaterThanOrEqual(0)
      expect(avances[i]).toBeLessThan(1)
      if (i > 0) expect(avances[i]).toBeGreaterThan(avances[i - 1])
    }
  })

  it('rechaza opciones inválidas con un error claro', () => {
    expect(() => generateTerrain({ ...options, scale: 0 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, octaves: 0 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, landPercent: 100 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, width: 0 })).toThrow(RangeError)
  })

  it('genera las placas pedidas junto con el terreno', () => {
    const world = generateTerrain(options)
    expect(world.plates.count).toBe(6)
    expect(world.plates.sites.length).toBe(6)
    expect(world.plates.kinds.length).toBe(6)
    expect(world.plates.velocities.length).toBe(6)
    expect(world.plates.ids.data.length).toBe(64 * 32)
  })

  it('genera los mapas de bordes del tamaño del mapa', () => {
    const world = generateTerrain(options)
    expect(world.boundaries.types.data.length).toBe(64 * 32)
    expect(world.boundaries.strength.data.length).toBe(64 * 32)
  })

  it('genera el mapa tectónico y su nivel del mar', () => {
    const world = generateTerrain(options)
    expect(world.tectonics.data.length).toBe(64 * 32)
    expect(world.tectonicSeaLevel).toBeGreaterThanOrEqual(0)
    expect(world.tectonicSeaLevel).toBeLessThanOrEqual(1)
  })
})