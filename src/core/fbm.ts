export interface FbmOptions {
  octaves: number     
  lacunarity: number  
  persistence: number 
}

export function createFbm(
  baseNoise: (x: number, y: number) => number,
  options: FbmOptions,
): (x: number, y: number) => number {
  const { octaves, lacunarity, persistence } = options

  let totalAmplitude = 0
  let a = 1
  for (let i = 0; i < octaves; i++) {
    totalAmplitude += a
    a *= persistence
  }

  return function fbm(x: number, y: number): number {
    let sum = 0
    let amplitude = 1
    let frequency = 1

    for (let i = 0; i < octaves; i++) {
      sum += baseNoise(x * frequency, y * frequency) * amplitude
      amplitude *= persistence
      frequency *= lacunarity
    }
    return sum / totalAmplitude
  }
}