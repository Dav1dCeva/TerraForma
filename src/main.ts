import './style.css'
import { hashString } from './core/hash'
import { measure } from './core/bench'
import { Grid } from './core/grid'
import { World } from './world/world'
import type { TerrainOptions } from './world/terrain'
import type { WorkerMessage } from './workers/messages'
import { drawTerrain, drawPlates, drawBoundaries } from './render/map2d'
import { buildPalette, WATER_STOPS, LAND_STOPS } from './render/palette'
import { loadWasm } from './wasm/loader'

const canvas = document.querySelector<HTMLCanvasElement>('#map')
const input = document.querySelector<HTMLInputElement>('#seed')
const select = document.querySelector<HTMLSelectElement>('#noise')
const octavesInput = document.querySelector<HTMLInputElement>('#octaves')
const landInput = document.querySelector<HTMLInputElement>('#land')
const platesInput = document.querySelector<HTMLInputElement>('#plates')
const tectonicInput = document.querySelector<HTMLInputElement>('#tectonic')
const erosionInput = document.querySelector<HTMLInputElement>('#erosion')
const rainInput = document.querySelector<HTMLInputElement>('#rain')
const viewSelect = document.querySelector<HTMLSelectElement>('#view')
const button = document.querySelector<HTMLButtonElement>('#generate')
const stats = document.querySelector<HTMLParagraphElement>('#stats')
const wasmStatus = document.querySelector<HTMLParagraphElement>('#wasm-status')
const progress = document.querySelector<HTMLProgressElement>('#progress')
if (
  !canvas || !input || !select || !octavesInput || !landInput || !platesInput ||
  !tectonicInput || !erosionInput || !rainInput || !viewSelect || !button || !stats || !wasmStatus || !progress
) {
  throw new Error('Falta un elemento en el HTML')
}

const ctx = canvas.getContext('2d')
if (!ctx) throw new Error('Este navegador no soporta canvas 2D')

const { width, height } = canvas

const SCALE = 128

const waterPalette = buildPalette(WATER_STOPS)
const landPalette = buildPalette(LAND_STOPS)

let worker: Worker | null = null

let currentWorld: World | null = null
let genInfo = '' 

function render(): number {
  const world = currentWorld
  if (!world) return 0
  return measure(() => {
    if (viewSelect!.value === 'plates') {
      drawPlates(ctx!, world.plates, 'id')
    } else if (viewSelect!.value === 'plate-kinds') {
      drawPlates(ctx!, world.plates, 'kind')
    } else if (viewSelect!.value === 'boundaries') {
      drawBoundaries(ctx!, world.plates, world.boundaries)
    } else if (viewSelect!.value === 'tectonics') {
      drawTerrain(ctx!, world.tectonics, world.tectonicSeaLevel, waterPalette, landPalette)
    } else {
      drawTerrain(ctx!, world.elevation, world.seaLevel, waterPalette, landPalette)
    }
  }).ms
}

function updateStats(paintMs: number): void {
  stats!.textContent = `${genInfo} · Dibujar: ${paintMs.toFixed(1)} ms`
}

function generate(): void {
  worker?.terminate()

  const seed = hashString(input!.value)
  const tectonicText = tectonicInput!.value.trim()
  const rawTectonic = tectonicText === '' ? Number.NaN : Number(tectonicText)
  const tectonicPercent = Number.isFinite(rawTectonic)
    ? Math.max(0, Math.min(100, Math.round(rawTectonic)))
    : 70
  const erosionText = erosionInput!.value.trim()
  const rawErosion = erosionText === '' ? Number.NaN : Number(erosionText)
  const erosionIterations = Number.isFinite(rawErosion)
    ? Math.max(0, Math.min(200, Math.round(rawErosion)))
    : 20
  const rainText = rainInput!.value.trim()
  const rawRain = rainText === '' ? Number.NaN : Number(rainText)
  const rainThousands = Number.isFinite(rawRain)
    ? Math.max(0, Math.min(500, Math.round(rawRain)))
    : 100
  const options: TerrainOptions = {
    seed,
    width,
    height,
    noiseType: select!.value === 'perlin' ? 'perlin' : 'value',
    octaves: Math.max(1, Math.min(8, Math.round(Number(octavesInput!.value)) || 1)),
    landPercent: Math.max(1, Math.min(99, Number(landInput!.value) || 35)),
    scale: SCALE,
    plateCount: Math.max(2, Math.min(40, Math.round(Number(platesInput!.value)) || 10)),
    tectonicWeight: tectonicPercent / 100,
    erosionIterations,
    rainDrops: rainThousands * 1000,
  }

  const current = new Worker(new URL('./workers/generator.worker.ts', import.meta.url), {
    type: 'module',
  })
  worker = current

  progress!.value = 0
  progress!.hidden = false
  stats!.textContent = 'Generando...'

  current.onmessage = (event: MessageEvent<WorkerMessage>) => {
    if (current !== worker) return 
    const msg = event.data

    if (msg.type === 'progress') {
      progress!.value = msg.fraction
      return
    }

    const world = new World(width, height, seed)
    world.elevation.data.set(msg.elevation)
    world.seaLevel = msg.seaLevel

    const plateIds = new Grid(width, height)
    plateIds.data.set(msg.plateIds)
    world.plates = {
      count: msg.plateCount,
      ids: plateIds,
      sites: msg.plateSites,
      kinds: msg.plateKinds,
      velocities: msg.plateVelocities,
    }

    const boundaryTypes = new Grid(width, height)
    boundaryTypes.data.set(msg.boundaryTypes)
    const boundaryStrength = new Grid(width, height)
    boundaryStrength.data.set(msg.boundaryStrength)
    world.boundaries = { types: boundaryTypes, strength: boundaryStrength }

    const tectonics = new Grid(width, height)
    tectonics.data.set(msg.tectonics)
    world.tectonics = tectonics
    world.tectonicSeaLevel = msg.tectonicSeaLevel

    currentWorld = world

    const data = world.elevation.data
    let land = 0
    for (let i = 0; i < data.length; i++) if (data[i] >= world.seaLevel) land++

    let convergent = 0
    let divergent = 0
    let transform = 0
    for (const type of world.boundaries.types.data) {
      if (type === 1) convergent++
      else if (type === 2) divergent++
      else if (type === 3) transform++
    }

    genInfo =
      `${options.noiseType === 'perlin' ? 'Perlin' : 'Valor'} · ${options.octaves} octavas · ` +
      `Tierra: ${((land / data.length) * 100).toFixed(1)} % · ${options.plateCount} placas · ` +
      `Bordes: ${convergent} conv / ${divergent} div / ${transform} transf · ` +
      `Generar (worker): ${msg.genMs.toFixed(1)} ms`

    progress!.hidden = true
    updateStats(render())

    current.terminate()
    worker = null
  }

  current.onerror = (event) => {
    progress!.hidden = true
    stats!.textContent = `Error en el worker: ${event.message}`
  }

  current.postMessage(options)
}

button.addEventListener('click', generate)
select.addEventListener('change', generate)
octavesInput.addEventListener('change', generate)
landInput.addEventListener('change', generate)
platesInput.addEventListener('change', generate)
tectonicInput.addEventListener('change', generate)
erosionInput.addEventListener('change', generate)
rainInput.addEventListener('change', generate)
viewSelect.addEventListener('change', () => {
  if (currentWorld) updateStats(render())
})
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') generate()
})
void loadWasm()
  .then((wasm) => {
    wasmStatus.textContent = `WASM listo: 2 + 3 = ${wasm.add(2, 3)}`
  })
  .catch((error: unknown) => {
    wasmStatus.textContent = `Error WASM: ${error instanceof Error ? error.message : String(error)}`
  })
generate()