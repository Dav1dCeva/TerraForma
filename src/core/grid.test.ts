import { describe, it, expect } from 'vitest'
import { Grid } from './grid'

describe('Grid', () => {
  it('index usa la fórmula y * ancho + x', () => {
    expect(new Grid(1024, 512).index(10, 2)).toBe(2058)
  })

  it('data tiene ancho * alto elementos', () => {
    expect(new Grid(8, 4).data.length).toBe(32)
  })

  it('set y get guardan y devuelven el valor', () => {
    const g = new Grid(4, 4)
    g.set(3, 2, 0.5)
    expect(g.get(3, 2)).toBe(0.5)
    expect(g.get(0, 0)).toBe(0) 
  })

  it('inBounds detecta posiciones fuera del mapa', () => {
    const g = new Grid(4, 4)
    expect(g.inBounds(0, 0)).toBe(true)
    expect(g.inBounds(3, 3)).toBe(true)
    expect(g.inBounds(4, 0)).toBe(false)
    expect(g.inBounds(-1, 2)).toBe(false)
  })
})
