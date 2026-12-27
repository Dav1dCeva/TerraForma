import { generateTerrain } from '../world/terrain'
import type { TerrainOptions } from '../world/terrain'
import type { WorkerMessage } from './messages'

function send(message: WorkerMessage, transfer: ArrayBuffer[] = []): void {
  self.postMessage(message, { transfer })
}

self.onmessage = (event: MessageEvent<TerrainOptions>) => {
  const start = performance.now()
  const world = generateTerrain(event.data, (fraction) => {
    send({ type: 'progress', fraction })
  })

  const data = world.elevation.data
  send(
    { type: 'done', elevation: data, seaLevel: world.seaLevel, genMs: performance.now() - start },
    [data.buffer as ArrayBuffer],
  )
}