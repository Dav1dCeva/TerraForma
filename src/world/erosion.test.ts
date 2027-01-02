import { describe, it, expect } from 'vitest'
import { Grid } from '../core/grid'
import { hydraulicErosion, thermalErosion } from './erosion'

function makeGrid(width: number, height: number, fill = 0): Grid {
  const grid = new Grid(width, height)
  if (fill !== 0) grid.fill(fill)
  return grid
}

function maxSlope(grid: Grid): number {
  const { width, height, data } = grid
  let max = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const h = data[y * width + x]
      for (let yy = Math.max(0, y - 1); yy <= Math.min(height - 1, y + 1); yy++) {
        for (let xx = Math.max(0, x - 1); xx <= Math.min(width - 1, x + 1); xx++) {
          if (xx === x && yy === y) continue
          const diff = Math.abs(h - data[yy * width + xx])
          if (diff > max) max = diff
        }
      }
    }
  }
  return max
}

function sum(grid: Grid): number {
  let total = 0
  for (const value of grid.data) total += value
  return total
}

function makeCone(size = 64): Grid {
  const grid = new Grid(size, size)
  const center = (size - 1) / 2
  const radius = size / 3
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dist = Math.sqrt((x - center) ** 2 + (y - center) ** 2)
      grid.set(x, y, Math.max(0, 1 - dist / radius))
    }
  }
  return grid
}

describe('thermalErosion', () => {
  it('conserva la masa total', () => {
    const grid = makeGrid(9, 9)
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        grid.set(x, y, 0.5 + 0.3 * Math.sin(x * 0.7) + 0.2 * Math.cos(y * 0.5))
      }
    }
    grid.set(4, 4, 2)
    const before = sum(grid)
    thermalErosion(grid, 20, 0.05, 0.5)
    const after = sum(grid)
    expect(after).toBeCloseTo(before, 3)
  })

  it('un pico baja, sus vecinas suben y la pendiente maxima queda cerca del talus', () => {
    const few = makeGrid(9, 9)
    few.set(4, 4, 1)
    thermalErosion(few, 5, 0.1, 0.5)
    expect(few.get(4, 4)).toBeLessThan(1)
    expect(few.get(3, 4)).toBeGreaterThan(0)

    const many = makeGrid(9, 9)
    many.set(4, 4, 1)
    thermalErosion(many, 500, 0.1, 0.5)
    expect(Math.abs(maxSlope(many) - 0.1)).toBeLessThan(0.01)
  })

  it('un terreno plano y una rampa suave quedan identicos', () => {
    const flat = makeGrid(8, 8, 0.5)
    const flatBefore = flat.data.slice()
    thermalErosion(flat, 10, 0.1, 0.5)
    expect(flat.data).toEqual(flatBefore)

    const ramp = makeGrid(8, 8)
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        ramp.set(x, y, x * 0.05)
      }
    }
    const rampBefore = ramp.data.slice()
    thermalErosion(ramp, 10, 0.1, 0.5)
    expect(ramp.data).toEqual(rampBefore)
  })

  it('con 0 iteraciones no cambia nada y el resultado es determinista', () => {
    const zero = makeGrid(9, 9)
    zero.set(4, 4, 1)
    const before = zero.data.slice()
    thermalErosion(zero, 0, 0.1, 0.5)
    expect(zero.data).toEqual(before)

    const a = makeGrid(9, 9)
    a.set(4, 4, 1)
    const b = makeGrid(9, 9)
    b.set(4, 4, 1)
    thermalErosion(a, 5, 0.1, 0.5)
    thermalErosion(b, 5, 0.1, 0.5)
    expect(a.data).toEqual(b.data)
  })

  it('rechaza argumentos invalidos con RangeError', () => {
    const grid = makeGrid(4, 4)
    expect(() => thermalErosion(grid, -1, 0.1)).toThrow(RangeError)
    expect(() => thermalErosion(grid, 1.5, 0.1)).toThrow(RangeError)
    expect(() => thermalErosion(grid, 1, 0)).toThrow(RangeError)
    expect(() => thermalErosion(grid, 1, 0.1, 2)).toThrow(RangeError)
  })
})

describe('hydraulicErosion', () => {
  it('es determinista con la misma semilla y cambia con otra', () => {
    const a = makeCone(64)
    const b = makeCone(64)
    const c = makeCone(64)
    hydraulicErosion(a, 500, 123)
    hydraulicErosion(b, 500, 123)
    hydraulicErosion(c, 500, 456)
    expect(a.data).toEqual(b.data)
    expect(a.data).not.toEqual(c.data)
  })

  it('con 0 gotas no cambia nada', () => {
    const grid = makeCone(64)
    const before = grid.data.slice()
    hydraulicErosion(grid, 0, 123)
    expect(grid.data).toEqual(before)
  })

  it('en una montaña cónica la cima baja y no hay NaN', () => {
    const grid = makeCone(64)
    const peakBefore = grid.get(31, 31)
    hydraulicErosion(grid, 5000, 123)
    expect(grid.get(31, 31)).toBeLessThan(peakBefore)
    for (const value of grid.data) expect(Number.isFinite(value)).toBe(true)
  })

  it('conserva la masa total dentro del 2 %', () => {
    const grid = makeCone(64)
    const before = sum(grid)
    hydraulicErosion(grid, 2000, 123)
    const after = sum(grid)
    expect(Math.abs(after - before)).toBeLessThan(before * 0.02)
  })

  it('rechaza argumentos invalidos con RangeError', () => {
    const grid = makeCone(8)
    expect(() => hydraulicErosion(grid, -1, 123)).toThrow(RangeError)
    expect(() => hydraulicErosion(grid, 1.5, 123)).toThrow(RangeError)
    expect(() => hydraulicErosion(grid, 10, Number.NaN)).toThrow(RangeError)
  })
})
