export interface ColorStop {
  at: number
  r: number
  g: number
  b: number
}

export const WATER_STOPS: ColorStop[] = [
  { at: 0.0, r: 8, g: 24, b: 80 },     
  { at: 0.65, r: 28, g: 82, b: 160 },  
  { at: 1.0, r: 64, g: 140, b: 200 },  
]

export const LAND_STOPS: ColorStop[] = [
  { at: 0.0, r: 230, g: 215, b: 160 },  
  { at: 0.04, r: 230, g: 215, b: 160 }, 
  { at: 0.12, r: 96, g: 160, b: 80 },   
  { at: 0.4, r: 46, g: 110, b: 56 },    
  { at: 0.68, r: 120, g: 105, b: 90 },  
  { at: 0.88, r: 170, g: 165, b: 160 }, 
  { at: 1.0, r: 255, g: 255, b: 255 },  
]

export function buildPalette(stops: ColorStop[]): Uint8Array {
  const table = new Uint8Array(256 * 3)

  for (let i = 0; i < 256; i++) {
    const h = i / 255

    let k = 0
    while (k < stops.length - 2 && h > stops[k + 1].at) k++
    const a = stops[k]
    const b = stops[k + 1]

    const t = Math.min(1, Math.max(0, (h - a.at) / (b.at - a.at)))
    table[i * 3] = Math.round(a.r + (b.r - a.r) * t)
    table[i * 3 + 1] = Math.round(a.g + (b.g - a.g) * t)
    table[i * 3 + 2] = Math.round(a.b + (b.b - a.b) * t)
  }
  return table
}