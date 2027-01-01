import type { Grid } from '../core/grid'
import type { PlateKind, PlateMap, PlateSite, PlateVelocity } from '../world/plates'
import {
  CONVERGENT,
  DIVERGENT,
  NONE,
  TRANSFORM,
  type BoundaryMap,
} from '../world/boundaries'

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

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number): number => {
    const k = (n + h / 30) % 12
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]
}

function plateColor(id: number): [number, number, number] {
  return hslToRgb((id * 137.508) % 360, 0.6, 0.55)
}

function kindColor(id: number, kind: PlateKind): [number, number, number] {
  const hue = kind === 'continental' ? 32 : 210
  const lightness = 0.38 + ((id * 0.37) % 1) * 0.22
  return hslToRgb(hue, 0.55, lightness)
}

function strokeArrows(
  ctx: CanvasRenderingContext2D,
  sites: PlateSite[],
  velocities: PlateVelocity[],
  color: string,
  lineWidth: number,
): void {
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i]
    const { vx, vy } = velocities[i]
    const tipX = site.x + vx * 70
    const tipY = site.y + vy * 70
    ctx.beginPath()
    ctx.moveTo(site.x, site.y)
    ctx.lineTo(tipX, tipY)
    ctx.stroke()

    const angle = Math.atan2(vy, vx)
    for (const delta of [-0.45, 0.45]) {
      const a = angle + delta
      ctx.beginPath()
      ctx.moveTo(tipX, tipY)
      ctx.lineTo(tipX - Math.cos(a) * 11, tipY - Math.sin(a) * 11)
      ctx.stroke()
    }
  }
}

export function drawPlates(
  ctx: CanvasRenderingContext2D,
  plates: PlateMap,
  mode: 'id' | 'kind',
): void {
  const { ids } = plates
  const colors = Array.from({ length: plates.count }, (_, i) =>
    mode === 'id' ? plateColor(i) : kindColor(i, plates.kinds[i]),
  )
  const image = ctx.createImageData(ids.width, ids.height)

  for (let y = 0; y < ids.height; y++) {
    for (let x = 0; x < ids.width; x++) {
      const [r, g, b] = colors[ids.get(x, y)]
      const i = ids.index(x, y) * 4
      image.data[i] = r
      image.data[i + 1] = g
      image.data[i + 2] = b
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)

  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  strokeArrows(ctx, plates.sites, plates.velocities, '#000', 5)
  strokeArrows(ctx, plates.sites, plates.velocities, '#fff', 2.5)

  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 2
  for (const site of plates.sites) {
    ctx.beginPath()
    ctx.arc(site.x, site.y, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
}

export function drawBoundaries(
  ctx: CanvasRenderingContext2D,
  plates: PlateMap,
  boundaries: BoundaryMap,
): void {
  drawPlates(ctx, plates, 'kind')
  const { types } = boundaries
  const colors: Record<number, string> = {
    [CONVERGENT]: '#ff3b30',
    [DIVERGENT]: '#00d4ff',
    [TRANSFORM]: '#ffd60a',
  }
  for (let y = 0; y < types.height; y++) {
    for (let x = 0; x < types.width; x++) {
      const type = types.get(x, y)
      if (type === NONE) continue
      ctx.fillStyle = colors[type]
      ctx.fillRect(x, y, 1, 1)
    }
  }
}