import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { generateTerrain } from './terrain'
import { hashString } from '../core/hash'

function checksum(data: Float32Array): string {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  let h = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i]
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16)
}

it('huella 2.5', () => {
  const base = {
    seed: hashString('David'),
    width: 1024,
    height: 512,
    noiseType: 'value' as const,
    octaves: 5,
    landPercent: 35,
    scale: 128,
    plateCount: 10,
  }
  const lines: string[] = []
  for (const w of [0, 0.7]) {
    const world = generateTerrain({ ...base, tectonicWeight: w })
    lines.push(
      `w=${w} elev=${checksum(world.elevation.data)} sea=${world.seaLevel} ` +
        `ids=${checksum(world.plates.ids.data)} btypes=${checksum(world.boundaries.types.data)} ` +
        `bstr=${checksum(world.boundaries.strength.data)} tect=${checksum(world.tectonics.data)}`,
    )
  }
  writeFileSync('/tmp/huella-25.txt', lines.join('\n') + '\n')
})
