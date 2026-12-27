export interface ProgressMessage {
  type: 'progress'
  fraction: number 
}

export interface DoneMessage {
  type: 'done'
  elevation: Float32Array
  seaLevel: number
  genMs: number
}

export type WorkerMessage = ProgressMessage | DoneMessage