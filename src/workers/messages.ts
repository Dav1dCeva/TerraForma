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
  genMs: number
}

export type WorkerMessage = ProgressMessage | DoneMessage