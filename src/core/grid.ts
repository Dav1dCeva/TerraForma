export class Grid {
  readonly width: number
  readonly height: number
  readonly data: Float32Array

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.data = new Float32Array(width * height)
  }

  index(x: number, y: number): number {
    return y * this.width + x
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height
  }

  get(x: number, y: number): number {
    return this.data[this.index(x, y)]
  }

  set(x: number, y: number, value: number): void {
    this.data[this.index(x, y)] = value
  }

  fill(value: number): void {
    this.data.fill(value)
  }
  
  normalize(): void {
    let min = Infinity
    let max = -Infinity
    for (let i = 0; i < this.data.length; i++) {
      if (this.data[i] < min) min = this.data[i]
      if (this.data[i] > max) max = this.data[i]
    }

    const range = max - min
    if (range === 0) {
      this.data.fill(0) 
      return
    }
    for (let i = 0; i < this.data.length; i++) {
      this.data[i] = (this.data[i] - min) / range
    }
  }

  quantile(q: number): number {
    const sorted = this.data.slice().sort() 
    const pos = Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)))
    return sorted[pos]
  }
}
