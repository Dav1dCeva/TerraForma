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
  tectonicWeight: 0.7,
  erosionIterations: 20,
  rainDrops: 2000,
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

  it('con tectonicWeight 0 las placas no afectan la elevación; con 0.7 sí', () => {
    const zeroA = generateTerrain({ ...options, tectonicWeight: 0, plateCount: 6 })
    const zeroB = generateTerrain({ ...options, tectonicWeight: 0, plateCount: 10 })
    expect(zeroA.elevation.data).toEqual(zeroB.elevation.data)
    expect(zeroA.seaLevel).toBe(zeroB.seaLevel)

    const mixedA = generateTerrain({ ...options, tectonicWeight: 0.7, plateCount: 6 })
    const mixedB = generateTerrain({ ...options, tectonicWeight: 0.7, plateCount: 10 })
    expect(mixedA.elevation.data).not.toEqual(mixedB.elevation.data)
  })

  it('con tectonicWeight 0.7 cumple el porcentaje de tierra y queda en [0,1]', () => {
    const world = generateTerrain({ ...options, tectonicWeight: 0.7 })
    const data = world.elevation.data
    let land = 0
    for (let i = 0; i < data.length; i++) {
      expect(data[i]).toBeGreaterThanOrEqual(0)
      expect(data[i]).toBeLessThanOrEqual(1)
      if (data[i] >= world.seaLevel) land++
    }
    expect(land / data.length).toBeCloseTo(0.3, 1)
  })

  it('rechaza tectonicWeight fuera de [0,1] o no finito', () => {
    expect(() => generateTerrain({ ...options, tectonicWeight: -0.1 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, tectonicWeight: 1.5 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, tectonicWeight: Number.NaN })).toThrow(RangeError)
  })

  it('con tectonicWeight 0 y 1 el resultado es determinista', () => {
    for (const tectonicWeight of [0, 1]) {
      const a = generateTerrain({ ...options, tectonicWeight })
      const b = generateTerrain({ ...options, tectonicWeight })
      expect(a.elevation.data).toEqual(b.elevation.data)
      expect(a.seaLevel).toBe(b.seaLevel)
    }
  })

  it('con erosion 0 y 20 la elevación cambia; con 20 cumple el porcentaje y el rango', () => {
    const withoutErosion = generateTerrain({ ...options, erosionIterations: 0 })
    const eroded = generateTerrain({ ...options, erosionIterations: 20 })
    expect(eroded.elevation.data).not.toEqual(withoutErosion.elevation.data)

    let land = 0
    for (const value of eroded.elevation.data) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
      if (value >= eroded.seaLevel) land++
    }
    expect(land / eroded.elevation.data.length).toBeCloseTo(0.3, 1)
  })

  it('rechaza erosionIterations inválidas', () => {
    expect(() => generateTerrain({ ...options, erosionIterations: -1 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, erosionIterations: 1.5 })).toThrow(RangeError)
  })

  it('con rainDrops 0 y 2000 la elevación cambia; con 2000 cumple el porcentaje y el rango', () => {
    const withoutRain = generateTerrain({ ...options, rainDrops: 0 })
    const withRain = generateTerrain({ ...options, rainDrops: 2000 })
    expect(withRain.elevation.data).not.toEqual(withoutRain.elevation.data)

    let land = 0
    for (const value of withRain.elevation.data) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
      if (value >= withRain.seaLevel) land++
    }
    expect(land / withRain.elevation.data.length).toBeCloseTo(0.3, 1)
  })

  it('rechaza rainDrops inválidas', () => {
    expect(() => generateTerrain({ ...options, rainDrops: -1 })).toThrow(RangeError)
    expect(() => generateTerrain({ ...options, rainDrops: 1.5 })).toThrow(RangeError)
  })
})