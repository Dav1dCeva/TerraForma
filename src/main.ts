import './style.css'
import { hashString } from './core/hash'
import { createValueNoise, createPerlinNoise } from './core/noise'
import { createFbm } from './core/fbm'
import { measure } from './core/bench'
import { World } from './world/world'
import { drawTerrain } from './render/map2d'
import { buildPalette, WATER_STOPS, LAND_STOPS } from './render/palette'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
const input = document.querySelector<HTMLInputElement>('#seed')
const select = document.querySelector<HTMLSelectElement>('#noise')
const octavesInput = document.querySelector<HTMLInputElement>('#octaves')
const landInput = document.querySelector<HTMLInputElement>('#land')
const button = document.querySelector<HTMLButtonElement>('#generate')
const stats = document.querySelector<HTMLParagraphElement>('#stats')
if (!canvas || !input || !select || !octavesInput || !landInput || !button || !stats) {
  throw new Error('Falta un elemento en el HTML')
}

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas

const SCALE = 128

const waterPalette = buildPalette(WATER_STOPS)
const landPalette = buildPalette(LAND_STOPS)

function generate(): void {
  const seed = hashString(input!.value)
  const base = select!.value === 'perlin' ? createPerlinNoise(seed) : createValueNoise(seed)
  const octaves = Math.max(1, Math.min(8, Number(octavesInput!.value) || 1))
  const landPercent = Math.max(1, Math.min(99, Number(landInput!.value) || 35))
  const noise = createFbm(base, { octaves, lacunarity: 2, persistence: 0.5 })
  const world = new World(width, height, seed)

  const gen = measure(() => {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        world.elevation.set(x, y, noise(x / SCALE, y / SCALE))
      }
    }
    world.elevation.normalize()
    world.seaLevel = world.elevation.quantile(1 - landPercent / 100)
  })
  const paint = measure(() =>
    drawTerrain(ctx!, world.elevation, world.seaLevel, waterPalette, landPalette),
  )

  const data = world.elevation.data
  let land = 0
  for (let i = 0; i < data.length; i++) if (data[i] >= world.seaLevel) land++
  const realLand = (land / data.length) * 100

  stats!.textContent =
    `${select!.value === 'perlin' ? 'Perlin' : 'Valor'} · ${octaves} octavas · ` +
    `Tierra: ${realLand.toFixed(1)} % · ` +
    `Generar: ${gen.ms.toFixed(1)} ms · Dibujar: ${paint.ms.toFixed(1)} ms`
}

button.addEventListener('click', generate)
select.addEventListener('change', generate)
octavesInput.addEventListener('change', generate)
landInput.addEventListener('change', generate)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
generate()
