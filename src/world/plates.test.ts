import { describe, it, expect } from 'vitest'
import { generatePlates, type PlateOptions } from './plates'

const options: PlateOptions = { seed: 7, width: 128, height: 64, count: 6 }

describe('generatePlates', () => {
  it('las mismas opciones dan las mismas placas', () => {
    const a = generatePlates(options)
    const b = generatePlates(options)
    expect(a.ids.data).toEqual(b.ids.data)
    expect(a.sites).toEqual(b.sites)
  })

  it('semillas distintas dan placas distintas', () => {
    const a = generatePlates(options)
    const b = generatePlates({ ...options, seed: 8 })
    expect(a.ids.data).not.toEqual(b.ids.data)
  })

  it('crea tantos centros como placas pedidas, dentro del mapa', () => {
    const plates = generatePlates(options)
    expect(plates.sites.length).toBe(6)
    for (const s of plates.sites) {
      expect(s.x).toBeGreaterThanOrEqual(0)
      expect(s.x).toBeLessThan(128)
      expect(s.y).toBeGreaterThanOrEqual(0)
      expect(s.y).toBeLessThan(64)
    }
  })

  it('cada celda tiene un id entero válido y aparecen todas las placas', () => {
    const plates = generatePlates(options)
    const vistas = new Set<number>()
    for (const id of plates.ids.data) {
      expect(Number.isInteger(id)).toBe(true)
      expect(id).toBeGreaterThanOrEqual(0)
      expect(id).toBeLessThan(6)
      vistas.add(id)
    }
    expect(vistas.size).toBe(6)
  })

  it('ninguna placa se come casi todo el mapa', () => {
    const plates = generatePlates(options)
    const conteo = new Array<number>(6).fill(0)
    for (const id of plates.ids.data) conteo[id]++
    expect(Math.max(...conteo) / plates.ids.data.length).toBeLessThan(0.6)
  })

  it('reparte los tipos con al menos una continental y una oceánica', () => {
    const diez = generatePlates({ ...options, count: 10 })
    expect(diez.kinds.filter((k) => k === 'continental').length).toBe(4)

    for (const count of [2, 3]) {
      const kinds = generatePlates({ ...options, count }).kinds
      expect(kinds).toContain('continental')
      expect(kinds).toContain('oceanic')
    }
  })

  it('cada placa tiene una rapidez entre 0.3 y 1', () => {
    const plates = generatePlates({ ...options, count: 10 })
    for (const { vx, vy } of plates.velocities) {
      const speed = Math.hypot(vx, vy)
      expect(speed).toBeGreaterThanOrEqual(0.3 - 1e-9)
      expect(speed).toBeLessThanOrEqual(1 + 1e-9)
    }
  })

  it('tipos y velocidades son deterministas y cambian con otra semilla', () => {
    const a = generatePlates(options)
    const b = generatePlates(options)
    const c = generatePlates({ ...options, seed: 8 })
    expect(a.kinds).toEqual(b.kinds)
    expect(a.velocities).toEqual(b.velocities)
    expect(a.velocities).not.toEqual(c.velocities)
  })

  it('rechaza opciones inválidas con un error claro', () => {
    expect(() => generatePlates({ ...options, count: 1 })).toThrow(RangeError)
    expect(() => generatePlates({ ...options, count: 2.5 })).toThrow(RangeError)
    expect(() => generatePlates({ ...options, count: 100 })).toThrow(RangeError)
    expect(() => generatePlates({ ...options, width: 0 })).toThrow(RangeError)
  })
})