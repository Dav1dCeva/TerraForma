import { describe, it, expect } from 'vitest'
import { createValueNoise } from './noise'

describe('createValueNoise', () => {
  it('la misma semilla da el mismo ruido', () => {
    const a = createValueNoise(42)
    const b = createValueNoise(42)
    for (let i = 0; i < 50; i++) {
      expect(a(i * 0.37, i * 0.91)).toBe(b(i * 0.37, i * 0.91))
    }
  })

  it('semillas distintas dan ruido distinto', () => {
    const a = createValueNoise(1)
    const b = createValueNoise(2)
    let diferencias = 0
    for (let i = 0; i < 50; i++) {
      if (a(i * 0.5, i * 0.5) !== b(i * 0.5, i * 0.5)) diferencias++
    }
    expect(diferencias).toBeGreaterThan(0)
  })

  it('todos los valores están en [0, 1]', () => {
    const noise = createValueNoise(7)
    for (let y = -20; y < 20; y += 0.7) {
      for (let x = -20; x < 20; x += 0.7) {
        const v = noise(x, y)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      }
    }
  })

  it('es suave: puntos muy cercanos dan valores muy parecidos', () => {
    const noise = createValueNoise(9)
    for (let i = 0; i < 100; i++) {
      const x = i * 0.31
      const y = i * 0.17
      expect(Math.abs(noise(x, y) - noise(x + 0.001, y))).toBeLessThan(0.01)
      expect(Math.abs(noise(x, y) - noise(x, y + 0.001))).toBeLessThan(0.01)
    }
  })
})