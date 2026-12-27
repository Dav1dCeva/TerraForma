import { describe, it, expect } from 'vitest'
import { buildPalette, TERRAIN_STOPS } from './palette'

describe('buildPalette', () => {
  it('la tabla tiene 256 colores de 3 valores cada uno', () => {
    expect(buildPalette(TERRAIN_STOPS).length).toBe(768)
  })

  it('el primer color es la primera parada y el último es la última', () => {
    const t = buildPalette(TERRAIN_STOPS)
    expect([t[0], t[1], t[2]]).toEqual([8, 24, 80])
    expect([t[765], t[766], t[767]]).toEqual([255, 255, 255])
  })

  it('mezcla linealmente entre dos paradas', () => {
    const t = buildPalette([
      { at: 0, r: 0, g: 0, b: 0 },
      { at: 1, r: 255, g: 255, b: 255 },
    ])
    expect(t[128 * 3]).toBe(128) 
  })
})