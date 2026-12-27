import { describe, it, expect } from 'vitest'
import { createFbm } from './fbm'
import { createPerlinNoise } from './noise'

const options = { octaves: 5, lacunarity: 2, persistence: 0.5 }

describe('createFbm', () => {
  it('con 1 octava es igual al ruido base', () => {
    const base = createPerlinNoise(3)
    const fbm = createFbm(base, { octaves: 1, lacunarity: 2, persistence: 0.5 })
    for (let i = 0; i < 20; i++) {
      expect(fbm(i * 0.4, i * 0.7)).toBeCloseTo(base(i * 0.4, i * 0.7), 10)
    }
  })

  it('la misma semilla da el mismo resultado', () => {
    const a = createFbm(createPerlinNoise(42), options)
    const b = createFbm(createPerlinNoise(42), options)
    for (let i = 0; i < 50; i++) {
      expect(a(i * 0.37, i * 0.91)).toBe(b(i * 0.37, i * 0.91))
    }
  })

  it('todos los valores están en [0, 1]', () => {
    const fbm = createFbm(createPerlinNoise(7), options)
    for (let y = -20; y < 20; y += 0.7) {
      for (let x = -20; x < 20; x += 0.7) {
        const v = fbm(x, y)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      }
    }
  })

  it('con más octavas hay más detalle fino (más curvatura entre puntos cercanos)', () => {
    const base = createPerlinNoise(9)
    const pocas = createFbm(base, { octaves: 1, lacunarity: 2, persistence: 0.5 })
    const muchas = createFbm(base, { octaves: 6, lacunarity: 2, persistence: 0.5 })

    // Segunda diferencia: mide qué tan "ondulado" es el terreno a escala fina.
    function rugosidad(f: (x: number, y: number) => number): number {
      const h = 0.01
      let total = 0
      for (let i = 0; i < 200; i++) {
        const x = i * 0.05 + 0.013
        total += Math.abs(f(x + h, 1.3) - 2 * f(x, 1.3) + f(x - h, 1.3))
      }
      return total
    }
    expect(rugosidad(muchas)).toBeGreaterThan(rugosidad(pocas))
  })
})