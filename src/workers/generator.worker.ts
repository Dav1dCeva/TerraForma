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

  const elevation = world.elevation.data
  const plateIds = world.plates.ids.data
  const boundaryTypes = world.boundaries.types.data
  const boundaryStrength = world.boundaries.strength.data
  const tectonics = world.tectonics.data
  send(
    {
      type: 'done',
      elevation,
      seaLevel: world.seaLevel,
      plateIds,
      plateCount: world.plates.count,
      plateSites: world.plates.sites,
      plateKinds: world.plates.kinds,
      plateVelocities: world.plates.velocities,
      boundaryTypes,
      boundaryStrength,
      tectonics,
      tectonicSeaLevel: world.tectonicSeaLevel,
      genMs: performance.now() - start,
    },
    [
      elevation.buffer as ArrayBuffer,
      plateIds.buffer as ArrayBuffer,
      boundaryTypes.buffer as ArrayBuffer,
      boundaryStrength.buffer as ArrayBuffer,
      tectonics.buffer as ArrayBuffer,
    ],
  )
}