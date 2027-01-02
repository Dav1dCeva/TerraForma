import { createValueNoise, createPerlinNoise } from '../core/noise'
import { createFbm } from '../core/fbm'
import { Grid } from '../core/grid'
import { World } from './world'
import { generatePlates } from './plates'
import { generateBoundaries } from './boundaries'
import { generateTectonics } from './tectonics'
import { hydraulicErosion, thermalErosion } from './erosion'

// Diferencia de altura por celda a partir de la cual hay derrumbe.
export const TALUS = 0.01

const NOISE_PROGRESS_END = 0.5
const HYDRAULIC_PROGRESS_END = 0.8
const THERMAL_PROGRESS_END = 0.95

export interface TerrainOptions {
  seed: number
  width: number
  height: number
  noiseType: 'value' | 'perlin'
  octaves: number
  landPercent: number 
  scale: number
  plateCount: number 
  tectonicWeight: number
  erosionIterations: number
  rainDrops: number
}

export function generateTerrain(
  options: TerrainOptions,
  onProgress?: (fraction: number) => void,
): World {
  const {
    seed,
    width,
    height,
    noiseType,
    octaves,
    landPercent,
    scale,
    plateCount,
    tectonicWeight,
    erosionIterations,
    rainDrops,
  } = options

  if (width <= 0 || height <= 0) throw new RangeError('width y height deben ser mayores que 0')
  if (scale <= 0) throw new RangeError('scale debe ser mayor que 0')
  if (!Number.isInteger(octaves) || octaves < 1) {
    throw new RangeError('octaves debe ser un entero mayor o igual que 1')
  }
  if (landPercent <= 0 || landPercent >= 100) {
    throw new RangeError('landPercent debe estar entre 0 y 100, sin incluirlos')
  }
  if (!Number.isFinite(tectonicWeight) || tectonicWeight < 0 || tectonicWeight > 1) {
    throw new RangeError('tectonicWeight debe estar entre 0 y 1')
  }
  if (!Number.isInteger(erosionIterations) || erosionIterations < 0 || erosionIterations > 200) {
    throw new RangeError('erosionIterations debe ser un entero entre 0 y 200')
  }
  if (!Number.isInteger(rainDrops) || rainDrops < 0 || rainDrops > 1000000) {
    throw new RangeError('rainDrops debe ser un entero entre 0 y 1000000')
  }

  const base = noiseType === 'perlin' ? createPerlinNoise(seed) : createValueNoise(seed)
  const fbm = createFbm(base, { octaves, lacunarity: 2, persistence: 0.5 })
  const noise = new Grid(width, height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      noise.set(x, y, fbm(x / scale, y / scale))
    }
    if (onProgress && y % 16 === 0) onProgress((y / height) * NOISE_PROGRESS_END)
  }
  noise.normalize()

  const world = new World(width, height, seed)
  world.plates = generatePlates({ seed, width, height, count: plateCount })
  world.boundaries = generateBoundaries(world.plates)
  world.tectonics = generateTectonics(world.plates, world.boundaries)
  world.tectonicSeaLevel = world.tectonics.quantile(1 - landPercent / 100)

  for (let i = 0; i < world.elevation.data.length; i++) {
    world.elevation.data[i] =
      tectonicWeight * world.tectonics.data[i] + (1 - tectonicWeight) * noise.data[i]
  }
  world.elevation.normalize()
  hydraulicErosion(world.elevation, rainDrops, seed, (fraction) => {
    if (onProgress) {
      onProgress(
        NOISE_PROGRESS_END + fraction * (HYDRAULIC_PROGRESS_END - NOISE_PROGRESS_END),
      )
    }
  })
  thermalErosion(world.elevation, erosionIterations, TALUS, 0.5, (fraction) => {
    if (onProgress) {
      onProgress(
        HYDRAULIC_PROGRESS_END + fraction * (THERMAL_PROGRESS_END - HYDRAULIC_PROGRESS_END),
      )
    }
  })
  if (rainDrops > 0 || erosionIterations > 0) world.elevation.normalize()
  world.seaLevel = world.elevation.quantile(1 - landPercent / 100)

  return world
}