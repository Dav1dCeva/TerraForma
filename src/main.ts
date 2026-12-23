import './style.css'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
if (!canvas) throw new Error('No se encontró el canvas #map')

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas


const image = ctx.createImageData(width, height)

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    image.data[i] = (x / width) * 255
    image.data[i + 1] = (y / height) * 255
    image.data[i + 2] = 128
    image.data[i + 3] = 255
  }
}

ctx.putImageData(image, 0, 0)
