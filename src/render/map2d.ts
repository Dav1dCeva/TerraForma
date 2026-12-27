import type { Grid } from '../core/grid'

export function drawGrayscale(ctx: CanvasRenderingContext2D, grid: Grid): void {
  const image = ctx.createImageData(grid.width, grid.height)

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const gray = grid.get(x, y) * 255
      const i = grid.index(x, y) * 4 
      image.data[i] = gray
      image.data[i + 1] = gray
      image.data[i + 2] = gray
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

export function drawTerrain(
  ctx: CanvasRenderingContext2D,
  grid: Grid,
  seaLevel: number,
  waterPalette: Uint8Array,
  landPalette: Uint8Array,
): void {
  const image = ctx.createImageData(grid.width, grid.height)
  const landRange = 1 - seaLevel

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const h = grid.get(x, y)

      let palette: Uint8Array
      let t: number 
      if (h < seaLevel) {
        palette = waterPalette
        t = h / seaLevel 
      } else {
        palette = landPalette
        t = landRange > 0 ? (h - seaLevel) / landRange : 0 
      }

      const c = Math.min(255, Math.max(0, Math.round(t * 255))) * 3
      const i = grid.index(x, y) * 4
      image.data[i] = palette[c]
      image.data[i + 1] = palette[c + 1]
      image.data[i + 2] = palette[c + 2]
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}