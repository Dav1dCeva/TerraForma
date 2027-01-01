import type { PlateSite } from '../world/plates'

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
  genMs: number
}

export type WorkerMessage = ProgressMessage | DoneMessage