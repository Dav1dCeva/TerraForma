import { createValueNoise, createPerlinNoise } from '../core/noise'
import { createFbm } from '../core/fbm'
import { World } from './world'

export interface TerrainOptions {
  seed: number
  width: number
  height: number
  noiseType: 'value' | 'perlin'
  octaves: number
  landPercent: number 
  scale: number 
}

export function generateTerrain(
  options: TerrainOptions,
  onProgress?: (fraction: number) => void,
): World {
  const { seed, width, height, noiseType, octaves, landPercent, scale } = options

  const base = noiseType === 'perlin' ? createPerlinNoise(seed) : createValueNoise(seed)
  const noise = createFbm(base, { octaves, lacunarity: 2, persistence: 0.5 })
  const world = new World(width, height, seed)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      world.elevation.set(x, y, noise(x / scale, y / scale))
    }
    if (onProgress && y % 16 === 0) onProgress(y / height)
  }

  world.elevation.normalize()
  world.seaLevel = world.elevation.quantile(1 - landPercent / 100)
  return world
}