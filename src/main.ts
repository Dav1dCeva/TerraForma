import './style.css'
import { hashString } from './core/hash'
import { createValueNoise, createPerlinNoise } from './core/noise'
import { createFbm } from './core/fbm'
import { measure } from './core/bench'
import { World } from './world/world'
import { drawTerrain } from './render/map2d'
import { buildPalette, TERRAIN_STOPS } from './render/palette'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
const input = document.querySelector<HTMLInputElement>('#seed')
const select = document.querySelector<HTMLSelectElement>('#noise')
const octavesInput = document.querySelector<HTMLInputElement>('#octaves')
const button = document.querySelector<HTMLButtonElement>('#generate')
const stats = document.querySelector<HTMLParagraphElement>('#stats')
if (!canvas || !input || !select || !octavesInput || !button || !stats) {
  throw new Error('Falta un elemento en el HTML')
}

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas

const SCALE = 128

const palette = buildPalette(TERRAIN_STOPS)

function generate(): void {
  const seed = hashString(input!.value)
  const base = select!.value === 'perlin' ? createPerlinNoise(seed) : createValueNoise(seed)
  const octaves = Math.max(1, Math.min(8, Number(octavesInput!.value) || 1))
  const noise = createFbm(base, { octaves, lacunarity: 2, persistence: 0.5 })
  const world = new World(width, height, seed)

  const gen = measure(() => {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        world.elevation.set(x, y, noise(x / SCALE, y / SCALE))
      }
    }
    world.elevation.normalize()
  })
  const paint = measure(() => drawTerrain(ctx!, world.elevation, palette))

  stats!.textContent =
    `${select!.value === 'perlin' ? 'Perlin' : 'Valor'} · ${octaves} octavas · ` +
    `Generar: ${gen.ms.toFixed(1)} ms · Dibujar: ${paint.ms.toFixed(1)} ms`
}

button.addEventListener('click', generate)
select.addEventListener('change', generate)
octavesInput.addEventListener('change', generate)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
generate()