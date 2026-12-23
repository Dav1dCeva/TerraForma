import './style.css'
import { hashString } from './core/hash'
import { createRng } from './core/rng'
import { measure } from './core/bench'
import { World } from './world/world'
import { drawGrayscale } from './render/map2d'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
const input = document.querySelector<HTMLInputElement>('#seed')
const button = document.querySelector<HTMLButtonElement>('#generate')
const stats = document.querySelector<HTMLParagraphElement>('#stats')
if (!canvas || !input || !button || !stats) throw new Error('Falta un elemento en el HTML')

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas

function generate(): void {
  const seed = hashString(input!.value)
  const rng = createRng(seed)
  const world = new World(width, height, seed)

  const gen = measure(() => {
    const heights = world.elevation.data
    for (let i = 0; i < heights.length; i++) {
      heights[i] = rng()
    }
  })
  const paint = measure(() => drawGrayscale(ctx!, world.elevation))

  stats!.textContent = `Generar: ${gen.ms.toFixed(1)} ms · Dibujar: ${paint.ms.toFixed(1)} ms`
}

button.addEventListener('click', generate)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
generate()