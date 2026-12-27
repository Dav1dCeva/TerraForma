import { createRng } from './rng'

function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function createValueNoise(seed: number): (x: number, y: number) => number {
  const rng = createRng(seed)

  const base: number[] = []
  for (let i = 0; i < 256; i++) base.push(i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = base[i]
    base[i] = base[j]
    base[j] = tmp
  }

  const perm = new Uint8Array(512)
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255]

  function lattice(ix: number, iy: number): number {
    return perm[perm[ix & 255] + (iy & 255)] / 255
  }

  return function noise(x: number, y: number): number {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const tx = smooth(x - x0) 
    const ty = smooth(y - y0)

    const v00 = lattice(x0, y0)
    const v10 = lattice(x0 + 1, y0)
    const v01 = lattice(x0, y0 + 1)
    const v11 = lattice(x0 + 1, y0 + 1)

    return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty)
  }
}