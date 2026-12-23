import './style.css'
import { hashString } from './core/hash'
import { createRng } from './core/rng'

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
  const image = ctx!.createImageData(width, height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const gray = rng() * 255
      image.data[i] = gray
      image.data[i + 1] = gray
      image.data[i + 2] = gray
      image.data[i + 3] = 255
    }
  }
  ctx!.putImageData(image, 0, 0)
}

button.addEventListener('click', generate)
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
generate()
