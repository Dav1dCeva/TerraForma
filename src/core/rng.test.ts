import { describe, it, expect } from 'vitest'
import { createRng } from './rng'

function take(rng: () => number, n: number): number[] {
  return Array.from({ length: n }, () => rng())
}

describe('createRng', () => {
  it('la misma semilla da la misma secuencia', () => {
    expect(take(createRng(42), 100)).toEqual(take(createRng(42), 100))
  })

  it('semillas distintas dan secuencias distintas', () => {
    expect(take(createRng(1), 10)).not.toEqual(take(createRng(2), 10))
  })

  it('todos los valores están en [0, 1)', () => {
    for (const v of take(createRng(7), 10000)) {
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})
