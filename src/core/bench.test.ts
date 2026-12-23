import { describe, it, expect } from 'vitest'
import { measure, benchmark } from './bench'

describe('measure', () => {
  it('devuelve el resultado de la función y un tiempo no negativo', () => {
    const { result, ms } = measure(() => 2 + 2)
    expect(result).toBe(4)
    expect(ms).toBeGreaterThanOrEqual(0)
  })
})

describe('benchmark', () => {
  it('ejecuta la función runs + 1 veces (1 de calentamiento)', () => {
    let calls = 0
    benchmark('contador', () => { calls++ }, 5)
    expect(calls).toBe(6)
  })

  it('devuelve mínimo <= mediana <= máximo', () => {
    const r = benchmark('suma', () => {
      let s = 0
      for (let i = 0; i < 1000; i++) s += i
    }, 7)
    expect(r.minMs).toBeLessThanOrEqual(r.medianMs)
    expect(r.medianMs).toBeLessThanOrEqual(r.maxMs)
    expect(r.runs).toBe(7)
  })
})