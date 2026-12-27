import { createRng } from './rng'

function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function buildPermutation(seed: number): Uint8Array {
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
  return perm
}

export function createValueNoise(seed: number): (x: number, y: number) => number {
  const perm = buildPermutation(seed)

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

export function createPerlinNoise(seed: number): (x: number, y: number) => number {
  const perm = buildPermutation(seed)

  const gradX = new Float32Array(256)
  const gradY = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    const angle = (i / 256) * Math.PI * 2
    gradX[i] = Math.cos(angle)
    gradY[i] = Math.sin(angle)
  }

  function corner(ix: number, iy: number, dx: number, dy: number): number {
    const h = perm[perm[ix & 255] + (iy & 255)]
    return gradX[h] * dx + gradY[h] * dy
  }

  return function noise(x: number, y: number): number {
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = x - x0
    const fy = y - y0

    const n00 = corner(x0, y0, fx, fy)
    const n10 = corner(x0 + 1, y0, fx - 1, fy)
    const n01 = corner(x0, y0 + 1, fx, fy - 1)
    const n11 = corner(x0 + 1, y0 + 1, fx - 1, fy - 1)

    const u = fade(fx)
    const v = fade(fy)
    const raw = lerp(lerp(n00, n10, u), lerp(n01, n11, u), v)

    const normalized = (raw * Math.SQRT2 + 1) / 2
    return Math.min(1, Math.max(0, normalized))
  }
}
