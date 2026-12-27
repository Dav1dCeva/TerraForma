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

  it('normalize estira los valores a [0, 1]', () => {
    const g = new Grid(3, 1)
    g.set(0, 0, 2)
    g.set(1, 0, 4)
    g.set(2, 0, 6)
    g.normalize()
    expect(g.get(0, 0)).toBe(0)
    expect(g.get(1, 0)).toBe(0.5)
    expect(g.get(2, 0)).toBe(1)
  })

  it('normalize no rompe un mapa plano (no divide entre cero)', () => {
    const g = new Grid(2, 2)
    g.fill(0.7)
    g.normalize()
    expect(g.get(0, 0)).toBe(0)
  })
  
  it('quantile devuelve el valor de la posición pedida al ordenar', () => {
    const g = new Grid(10, 1)
    for (let i = 0; i < 10; i++) g.set(i, 0, i) 
    expect(g.quantile(0)).toBe(0)
    expect(g.quantile(0.5)).toBe(5)
    expect(g.quantile(1)).toBe(9) 
  })

  it('quantile no modifica el mapa original', () => {
    const g = new Grid(3, 1)
    g.set(0, 0, 3)
    g.set(1, 0, 1)
    g.set(2, 0, 2)
    g.quantile(0.5)
    expect([g.get(0, 0), g.get(1, 0), g.get(2, 0)]).toEqual([3, 1, 2])
  })

  it('con quantile(0.7) quedan exactamente 30 de 100 celdas como tierra', () => {
    const g = new Grid(100, 1)
    for (let i = 0; i < 100; i++) g.set(i, 0, i)
    const sea = g.quantile(0.7)
    let land = 0
    for (let i = 0; i < 100; i++) if (g.get(i, 0) >= sea) land++
    expect(land).toBe(30)
  })
})
