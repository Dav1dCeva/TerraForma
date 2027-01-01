import { Grid } from '../core/grid'
import { createRng } from '../core/rng'
import { createPerlinNoise } from '../core/noise'
import { createFbm } from '../core/fbm'

export interface PlateSite {
  x: number
  y: number
}

export type PlateKind = 'continental' | 'oceanic'

// En el mapa la y crece hacia ABAJO, igual que en el canvas: +vy mueve hacia abajo.
export interface PlateVelocity {
  vx: number
  vy: number
}

export const CONTINENTAL_FRACTION = 0.4
export const MIN_SPEED = 0.3
export const MAX_SPEED = 1

export interface PlateMap {
  count: number 
  ids: Grid 
  sites: PlateSite[] 
  kinds: PlateKind[]
  velocities: PlateVelocity[]
}

export interface PlateOptions {
  seed: number
  width: number
  height: number
  count: number
}

function distance(a: PlateSite, b: PlateSite): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function placeSites(
  rng: () => number,
  width: number,
  height: number,
  count: number,
): PlateSite[] {
  const minDistance = 0.5 * Math.sqrt((width * height) / count)
  const sites: PlateSite[] = []

  for (let i = 0; i < count; i++) {
    let candidate: PlateSite = { x: 0, y: 0 }
    for (let attempt = 0; attempt < 50; attempt++) {
      candidate = { x: rng() * width, y: rng() * height }
      if (sites.every((s) => distance(s, candidate) >= minDistance)) break
    }
    sites.push(candidate)
  }
  return sites
}

export function assignKinds(rng: () => number, count: number): PlateKind[] {
  const continentals = Math.max(1, Math.min(count - 1, Math.round(count * CONTINENTAL_FRACTION)))

  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = order[i]
    order[i] = order[j]
    order[j] = temp
  }

  const kinds: PlateKind[] = new Array(count)
  for (let pos = 0; pos < count; pos++) {
    kinds[order[pos]] = pos < continentals ? 'continental' : 'oceanic'
  }
  return kinds
}

export function assignVelocities(rng: () => number, count: number): PlateVelocity[] {
  const velocities: PlateVelocity[] = []
  for (let i = 0; i < count; i++) {
    const angle = rng() * 2 * Math.PI
    const speed = MIN_SPEED + rng() * (MAX_SPEED - MIN_SPEED)
    velocities.push({
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    })
  }
  return velocities
}

export function generatePlates(options: PlateOptions): PlateMap {
  const { seed, width, height, count } = options

  if (width <= 0 || height <= 0) throw new RangeError('width y height deben ser mayores que 0')
  if (!Number.isInteger(count) || count < 2 || count > 64) {
    throw new RangeError('count debe ser un entero entre 2 y 64')
  }

  const sites = placeSites(createRng(seed ^ 0x51ed270b), width, height, count)

  const size = Math.min(width, height)
  const warpAmount = size * 0.12 
  const warpScale = size * 0.25 
  const warp = createFbm(createPerlinNoise(seed ^ 0x2c1b3c6d), {
    octaves: 3,
    lacunarity: 2,
    persistence: 0.5,
  })

  const ids = new Grid(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const wx = x + (warp(x / warpScale, y / warpScale) - 0.5) * 2 * warpAmount
      const wy = y + (warp(x / warpScale + 100, y / warpScale + 100) - 0.5) * 2 * warpAmount

      let best = 0
      let bestDist = Infinity
      for (let i = 0; i < count; i++) {
        const dx = wx - sites[i].x
        const dy = wy - sites[i].y
        const d = dx * dx + dy * dy 
        if (d < bestDist) {
          bestDist = d
          best = i
        }
      }
      ids.set(x, y, best)
    }
  }

  const propsRng = createRng(seed ^ 0x7f4a7c15)
  const kinds = assignKinds(propsRng, count)
  const velocities = assignVelocities(propsRng, count)

  return { count, ids, sites, kinds, velocities }
}