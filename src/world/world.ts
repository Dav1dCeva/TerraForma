import { Grid } from '../core/grid'

export class World {
  readonly width: number
  readonly height: number
  readonly seed: number
  readonly elevation: Grid

  constructor(width: number, height: number, seed: number) {
    this.width = width
    this.height = height
    this.seed = seed
    this.elevation = new Grid(width, height)
  }
}