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
}
