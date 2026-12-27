import './style.css'
import { hashString } from './core/hash'
import { createValueNoise, createPerlinNoise } from './core/noise'
import { measure } from './core/bench'
import { World } from './world/world'
import { drawGrayscale } from './render/map2d'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
const input = document.querySelector<HTMLInputElement>('#seed')
const select = document.querySelector<HTMLSelectElement>('#noise')
const button = document.querySelector<HTMLButtonElement>('#generate')
const stats = document.querySelector<HTMLParagraphElement>('#stats')
if (!canvas || !input || !select || !button || !stats) {
  throw new Error('Falta un elemento en el HTML')
}

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas


const SCALE = 64

function generate(): void {
  const seed = hashString(input!.value)
  const noise = select!.value === 'perlin' ? createPerlinNoise(seed) : createValueNoise(seed)
  const world = new World(width, height, seed)

  const gen = measure(() => {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        world.elevation.set(x, y, noise(x / SCALE, y / SCALE))
      }
    }
  })
  const paint = measure(() => drawGrayscale(ctx!, world.elevation))

  stats!.textContent =
    `${select!.value === 'perlin' ? 'Perlin' : 'Valor'} · ` +
    `Generar: ${gen.ms.toFixed(1)} ms · Dibujar: ${paint.ms.toFixed(1)} ms`
}

button.addEventListener('click', generate)
select.addEventListener('change', generate)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
generate()