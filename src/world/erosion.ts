import { Grid } from '../core/grid'
import { createRng } from '../core/rng'

export const INERTIA = 0.05
export const CAPACITY_FACTOR = 1
export const MIN_SLOPE = 0.01
export const ERODE_RATE = 0.3
export const DEPOSIT_RATE = 0.3
export const EVAPORATION = 0.01
export const GRAVITY = 4
export const MAX_LIFETIME = 30
export const BRUSH_RADIUS = 3

const BRUSH_DX: number[] = []
const BRUSH_DY: number[] = []
const BRUSH_WEIGHT: number[] = []
let brushWeightSum = 0

for (let dy = -BRUSH_RADIUS; dy <= BRUSH_RADIUS; dy++) {
  for (let dx = -BRUSH_RADIUS; dx <= BRUSH_RADIUS; dx++) {
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist >= BRUSH_RADIUS) continue
    const weight = 1 - dist / BRUSH_RADIUS
    if (weight <= 0) continue
    BRUSH_DX.push(dx)
    BRUSH_DY.push(dy)
    BRUSH_WEIGHT.push(weight)
    brushWeightSum += weight
  }
}
for (let i = 0; i < BRUSH_WEIGHT.length; i++) {
  BRUSH_WEIGHT[i] /= brushWeightSum
}
const BRUSH_COUNT = BRUSH_WEIGHT.length

// Erosión térmica: si una celda está más alta que una vecina más de `talus`,
// el material se derrumba hacia las vecinas más bajas.
// Ejemplo numérico: [9, 1] con talus = 2 y strength = 0.5.
// diff = 8 > 2 -> exceso = 6 -> total = 0.5 * (8 - 2) = 3 -> [6, 4].
export function thermalErosion(
  grid: Grid,
  iterations: number,
  talus: number,
  strength = 0.5,
  onProgress?: (fraction: number) => void,
): void {
  if (!Number.isInteger(iterations) || iterations < 0) {
    throw new RangeError('iterations debe ser un entero mayor o igual que 0')
  }
  if (!Number.isFinite(talus) || talus <= 0) {
    throw new RangeError('talus debe ser mayor que 0')
  }
  if (!Number.isFinite(strength) || strength < 0 || strength > 1) {
    throw new RangeError('strength debe estar entre 0 y 1')
  }
  if (iterations === 0) return

  const { width, height, data: heights } = grid
  const size = width * height
  const delta = new Float32Array(size)
  const receiverIndex = new Int32Array(8)
  const receiverExcess = new Float64Array(8)

  for (let iteration = 0; iteration < iterations; iteration++) {
    delta.fill(0)

    for (let y = 0; y < height; y++) {
      const yStart = y > 0 ? y - 1 : 0
      const yEnd = y + 1 < height ? y + 1 : height - 1
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        const h = heights[i]
        const xStart = x > 0 ? x - 1 : 0
        const xEnd = x + 1 < width ? x + 1 : width - 1

        let count = 0
        let dmax = 0
        let sumExcess = 0

        for (let yy = yStart; yy <= yEnd; yy++) {
          const row = yy * width
          for (let xx = xStart; xx <= xEnd; xx++) {
            if (xx === x && yy === y) continue
            const j = row + xx
            const diff = h - heights[j]
            if (diff > talus) {
              const excess = diff - talus
              receiverIndex[count] = j
              receiverExcess[count] = excess
              count++
              if (diff > dmax) dmax = diff
              sumExcess += excess
            }
          }
        }

        if (count === 0 || sumExcess === 0) continue

        const total = strength * (dmax - talus)
        if (total <= 0) continue

        delta[i] -= total
        for (let k = 0; k < count; k++) {
          delta[receiverIndex[k]] += total * (receiverExcess[k] / sumExcess)
        }
      }
    }

    for (let i = 0; i < size; i++) {
      const change = delta[i]
      if (change !== 0) heights[i] += change
    }

    if (onProgress) onProgress((iteration + 1) / iterations)
  }
}

// Erosión hidráulica: una gota rueda cuesta abajo, arranca sedimento y lo
// deposita cuando pierde capacidad o sube. Ejemplo numérico con
// CAPACITY_FACTOR = 1: si la altura baja de 0.50 a 0.48 (ΔH = -0.02), la
// capacidad es 0.02 * 1 * 1 * 1 = 0.02 y, sin sedimento, erosiona
// min((0.02 - 0) * 0.3, 0.02) = 0.006; si lleva sedimento 0.05 y la capacidad
// es 0.03, deposita (0.05 - 0.03) * 0.3 = 0.006.
export function hydraulicErosion(
  grid: Grid,
  drops: number,
  seed: number,
  onProgress?: (fraction: number) => void,
): void {
  if (!Number.isInteger(drops) || drops < 0) {
    throw new RangeError('drops debe ser un entero mayor o igual que 0')
  }
  if (!Number.isFinite(seed)) {
    throw new RangeError('seed debe ser un número finito')
  }
  if (drops === 0) return

  const rng = createRng(seed ^ 0x3a9d5c27)
  const { width, height, data } = grid
  const lastX = width - 1
  const lastY = height - 1

  for (let drop = 0; drop < drops; drop++) {
    let x = rng() * lastX
    let y = rng() * lastY
    let dirX = 0
    let dirY = 0
    let speed = 1
    let water = 1
    let sediment = 0
    let exited = false

    for (let step = 0; step < MAX_LIFETIME; step++) {
      const x0 = Math.floor(x)
      const y0 = Math.floor(y)
      const x1 = x0 + 1 < width ? x0 + 1 : x0
      const y1 = y0 + 1 < height ? y0 + 1 : y0
      const fx = x - x0
      const fy = y - y0
      const fx1 = 1 - fx
      const fy1 = 1 - fy
      const row0 = y0 * width
      const row1 = y1 * width

      const h00 = data[row0 + x0]
      const h10 = data[row0 + x1]
      const h01 = data[row1 + x0]
      const h11 = data[row1 + x1]

      const h = (h00 * fx1 + h10 * fx) * fy1 + (h01 * fx1 + h11 * fx) * fy
      const gx = (h10 - h00) * fy1 + (h11 - h01) * fy
      const gy = (h01 - h00) * fx1 + (h11 - h10) * fx

      dirX = dirX * INERTIA - gx * (1 - INERTIA)
      dirY = dirY * INERTIA - gy * (1 - INERTIA)
      const len = Math.sqrt(dirX * dirX + dirY * dirY)
      if (len < 1e-12) {
        const angle = rng() * Math.PI * 2
        dirX = Math.cos(angle)
        dirY = Math.sin(angle)
      } else {
        dirX /= len
        dirY /= len
      }

      const newX = x + dirX
      const newY = y + dirY
      if (newX < 0 || newX > lastX || newY < 0 || newY > lastY) {
        exited = true
        break
      }

      const nx0 = Math.floor(newX)
      const ny0 = Math.floor(newY)
      const nx1 = nx0 + 1 < width ? nx0 + 1 : nx0
      const ny1 = ny0 + 1 < height ? ny0 + 1 : ny0
      const nfx = newX - nx0
      const nfy = newY - ny0
      const nrow0 = ny0 * width
      const nrow1 = ny1 * width
      const nh00 = data[nrow0 + nx0]
      const nh10 = data[nrow0 + nx1]
      const nh01 = data[nrow1 + nx0]
      const nh11 = data[nrow1 + nx1]
      const newH =
        (nh00 * (1 - nfx) + nh10 * nfx) * (1 - nfy) +
        (nh01 * (1 - nfx) + nh11 * nfx) * nfy

      const deltaH = newH - h
      const capacity = Math.max(-deltaH, MIN_SLOPE) * speed * water * CAPACITY_FACTOR

      if (sediment > capacity || deltaH > 0) {
        const amount =
          deltaH > 0
            ? Math.min(deltaH, sediment)
            : (sediment - capacity) * DEPOSIT_RATE
        if (amount > 0) {
          const w00 = fx1 * fy1
          const w10 = fx * fy1
          const w01 = fx1 * fy
          const w11 = fx * fy
          data[row0 + x0] += amount * w00
          data[row0 + x1] += amount * w10
          data[row1 + x0] += amount * w01
          data[row1 + x1] += amount * w11
          sediment -= amount
        }
      } else {
        const erodeAmount = Math.min((capacity - sediment) * ERODE_RATE, -deltaH)
        if (erodeAmount > 0) {
          const inside =
            x0 >= BRUSH_RADIUS &&
            x0 < width - BRUSH_RADIUS &&
            y0 >= BRUSH_RADIUS &&
            y0 < height - BRUSH_RADIUS
          if (inside) {
            for (let k = 0; k < BRUSH_COUNT; k++) {
              const bx = x0 + BRUSH_DX[k]
              const by = y0 + BRUSH_DY[k]
              data[by * width + bx] -= erodeAmount * BRUSH_WEIGHT[k]
            }
            sediment += erodeAmount
          } else {
            let validSum = 0
            for (let k = 0; k < BRUSH_COUNT; k++) {
              const bx = x0 + BRUSH_DX[k]
              const by = y0 + BRUSH_DY[k]
              if (bx >= 0 && bx < width && by >= 0 && by < height) {
                validSum += BRUSH_WEIGHT[k]
              }
            }
            if (validSum > 0) {
              let applied = 0
              for (let k = 0; k < BRUSH_COUNT; k++) {
                const bx = x0 + BRUSH_DX[k]
                const by = y0 + BRUSH_DY[k]
                if (bx >= 0 && bx < width && by >= 0 && by < height) {
                  const take = erodeAmount * (BRUSH_WEIGHT[k] / validSum)
                  data[by * width + bx] -= take
                  applied += take
                }
              }
              sediment += applied
            }
          }
        }
      }

      speed = Math.sqrt(Math.max(0, speed * speed + deltaH * GRAVITY))
      water *= 1 - EVAPORATION
      x = newX
      y = newY

      if (speed <= 1e-9) break
    }

    if (!exited && sediment > 0) {
      const x0 = Math.floor(x)
      const y0 = Math.floor(y)
      const x1 = x0 + 1 < width ? x0 + 1 : x0
      const y1 = y0 + 1 < height ? y0 + 1 : y0
      const fx = x - x0
      const fy = y - y0
      const w00 = (1 - fx) * (1 - fy)
      const w10 = fx * (1 - fy)
      const w01 = (1 - fx) * fy
      const w11 = fx * fy
      const row0 = y0 * width
      const row1 = y1 * width
      data[row0 + x0] += sediment * w00
      data[row0 + x1] += sediment * w10
      data[row1 + x0] += sediment * w01
      data[row1 + x1] += sediment * w11
    }

    if (onProgress && ((drop + 1) % 1000 === 0 || drop === drops - 1)) {
      onProgress((drop + 1) / drops)
    }
  }
}
