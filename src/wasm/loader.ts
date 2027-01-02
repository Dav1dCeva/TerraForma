import init, { add, sum_f32, scale_in_place } from '../../wasm/pkg/terraforma_wasm.js'

const api = {
  add,
  sumF32: sum_f32,
  scaleInPlace: scale_in_place,
}

let wasmPromise: Promise<typeof api> | null = null

export function loadWasm(): Promise<typeof api> {
  if (!wasmPromise) {
    wasmPromise = init().then(() => api)
  }
  return wasmPromise
}
