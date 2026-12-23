import './style.css'
import { hashString } from './core/hash'
import { createRng } from './core/rng'
import { World } from './world/world'
import { drawGrayscale } from './render/map2d'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
const input = document.querySelector<HTMLInputElement>('#seed')
const button = document.querySelector<HTMLButtonElement>('#generate')
if (!canvas || !input || !button) throw new Error('Falta un elemento en el HTML')

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas

function generate(): void {
  const seed = hashString(input!.value)
  const rng = createRng(seed)
  const world = new World(width, height, seed)

  // Por ahora llenamos las alturas con números al azar (ruido blanco).
  // En la tarea 1.1 esto se reemplaza por ruido de verdad.
  const heights = world.elevation.data
  for (let i = 0; i < heights.length; i++) {
    heights[i] = rng()
  }

  drawGrayscale(ctx!, world.elevation)
}

button.addEventListener('click', generate)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
generate()