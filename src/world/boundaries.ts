import { Grid } from '../core/grid'
import type { PlateMap } from './plates'

export type BoundaryType = 0 | 1 | 2 | 3
export const NONE: BoundaryType = 0
export const CONVERGENT: BoundaryType = 1
export const DIVERGENT: BoundaryType = 2
export const TRANSFORM: BoundaryType = 3

export interface BoundaryMap {
  types: Grid
  strength: Grid
}

// Producto punto: mide "cuánto de una flecha apunta en una dirección".
// Ejemplo: n = (1, 0) (de A hacia B) y rel = (0.8, -0.2) (A se acerca y además
// resbala hacia arriba). c = rel·n = 0.8*1 + (-0.2)*0 = 0.8 (se acerca).
// t = (-n.y, n.x) = (0, 1) (perpendicular); s = rel·t = 0.8*0 + (-0.2)*1 = -0.2
// (resbala poco). Como |c| >= |s| y c > 0, el borde es convergente.
function classifyPair(
  plates: PlateMap,
  a: number,
  b: number,
): { type: BoundaryType; strength: number } {
  const siteA = plates.sites[a]
  const siteB = plates.sites[b]
  const dx = siteB.x - siteA.x
  const dy = siteB.y - siteA.y
  const dist = Math.hypot(dx, dy)

  if (dist === 0) return { type: TRANSFORM, strength: 0 }

  const nx = dx / dist
  const ny = dy / dist
  const tx = -ny
  const ty = nx

  const velA = plates.velocities[a]
  const velB = plates.velocities[b]
  const relX = velA.vx - velB.vx
  const relY = velA.vy - velB.vy

  const c = relX * nx + relY * ny
  const s = relX * tx + relY * ty

  let type: BoundaryType
  if (c > 0 && Math.abs(c) >= Math.abs(s)) {
    type = CONVERGENT
  } else if (c < 0 && Math.abs(c) >= Math.abs(s)) {
    type = DIVERGENT
  } else {
    type = TRANSFORM
  }

  return { type, strength: Math.abs(c) }
}

export function generateBoundaries(plates: PlateMap): BoundaryMap {
  const { ids, count } = plates
  const types = new Grid(ids.width, ids.height)
  const strength = new Grid(ids.width, ids.height)

  const mark = (x: number, y: number, type: BoundaryType, value: number): void => {
    const prevType = types.get(x, y)
    const prevStrength = strength.get(x, y)
    if (prevType === NONE || value > prevStrength) {
      types.set(x, y, type)
      strength.set(x, y, value)
    }
  }

  const applyPair = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    idA: number,
    idB: number,
  ): void => {
    if (idA === idB) return
    if (idA < 0 || idA >= count || idB < 0 || idB >= count) return
    const { type, strength: value } = classifyPair(plates, idA, idB)
    mark(ax, ay, type, value)
    mark(bx, by, type, value)
  }

  for (let y = 0; y < ids.height; y++) {
    for (let x = 0; x < ids.width; x++) {
      const id = ids.get(x, y)
      if (x + 1 < ids.width) {
        applyPair(x, y, x + 1, y, id, ids.get(x + 1, y))
      }
      if (y + 1 < ids.height) {
        applyPair(x, y, x, y + 1, id, ids.get(x, y + 1))
      }
    }
  }

  return { types, strength }
}
