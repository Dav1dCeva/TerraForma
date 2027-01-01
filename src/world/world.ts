import { Grid } from '../core/grid'
import type { PlateMap } from './plates'
import type { BoundaryMap } from './boundaries'

export class World {
  readonly width: number
  readonly height: number
  readonly seed: number
  readonly elevation: Grid
  seaLevel = 0 
  plates: PlateMap 
  boundaries: BoundaryMap
  tectonics: Grid
  tectonicSeaLevel = 0

  constructor(width: number, height: number, seed: number) {
    this.width = width
    this.height = height
    this.seed = seed
    this.elevation = new Grid(width, height)
    this.plates = {
      count: 0,
      ids: new Grid(width, height),
      sites: [],
      kinds: [],
      velocities: [],
    }
    this.boundaries = {
      types: new Grid(width, height),
      strength: new Grid(width, height),
    }
    this.tectonics = new Grid(width, height)
  }
}