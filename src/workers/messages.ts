import type { PlateKind, PlateSite, PlateVelocity } from '../world/plates'

export interface ProgressMessage {
  type: 'progress'
  fraction: number 
}

export interface DoneMessage {
  type: 'done'
  elevation: Float32Array
  seaLevel: number
  plateIds: Float32Array
  plateCount: number
  plateSites: PlateSite[] 
  plateKinds: PlateKind[]
  plateVelocities: PlateVelocity[]
  boundaryTypes: Float32Array
  boundaryStrength: Float32Array
  tectonics: Float32Array
  tectonicSeaLevel: number
  genMs: number
}

export type WorkerMessage = ProgressMessage | DoneMessage