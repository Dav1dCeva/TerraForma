import { describe, it, expect } from 'vitest'
import { hashString } from './hash'

describe('hashString', () => {
  it('el mismo texto da el mismo número', () => {
    expect(hashString('David')).toBe(hashString('David'))
  })

  it('textos distintos dan números distintos', () => {
    expect(hashString('David')).not.toBe(hashString('david'))
  })

  it('coincide con valores conocidos de FNV-1a', () => {
    expect(hashString('')).toBe(2166136261)
    expect(hashString('a')).toBe(3826002220)
  })
})
