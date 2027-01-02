import { Grid } from '../core/grid'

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
