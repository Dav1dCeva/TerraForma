import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'

const pkgDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../wasm/pkg')
const jsPath = resolve(pkgDir, 'terraforma_wasm.js')
const wasmPath = resolve(pkgDir, 'terraforma_wasm_bg.wasm')
const hasWasm = existsSync(jsPath) && existsSync(wasmPath)

type WasmModule = {
  initSync: (module: { module: Buffer }) => unknown
  add: (a: number, b: number) => number
  sum_f32: (data: Float32Array) => number
  scale_in_place: (data: Float32Array, factor: number) => void
}

let wasm: WasmModule

describe.skipIf(!hasWasm)('wasm', () => {
  beforeAll(async () => {
    const moduleUrl = pathToFileURL(jsPath).href
    wasm = (await import(/* @vite-ignore */ moduleUrl)) as WasmModule
    wasm.initSync({ module: readFileSync(wasmPath) })
  })

  it('add suma enteros, incluidos negativos', () => {
    expect(wasm.add(2, 3)).toBe(5)
    expect(wasm.add(-4, 10)).toBe(6)
  })

  it('sum_f32 suma los valores y devuelve 0 para un arreglo vacío', () => {
    expect(wasm.sum_f32(new Float32Array([1, 2, 3, 4]))).toBe(10)
    expect(wasm.sum_f32(new Float32Array([]))).toBe(0)
  })

  it('scale_in_place multiplica el mismo arreglo', () => {
    const data = new Float32Array([1, 2, 3])
    wasm.scale_in_place(data, 2)
    expect(Array.from(data)).toEqual([2, 4, 6])
  })
})
