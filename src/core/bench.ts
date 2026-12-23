export function measure<T>(fn: () => T): { result: T; ms: number } {
  const start = performance.now()
  const result = fn()
  return { result, ms: performance.now() - start }
}

export interface BenchResult {
  name: string
  runs: number
  minMs: number
  medianMs: number
  maxMs: number
}

export function benchmark(name: string, fn: () => void, runs = 5): BenchResult {
  fn() 

  const times: number[] = []
  for (let i = 0; i < runs; i++) {
    times.push(measure(fn).ms)
  }
  times.sort((a, b) => a - b)

  return {
    name,
    runs,
    minMs: times[0],
    medianMs: times[Math.floor(times.length / 2)],
    maxMs: times[times.length - 1],
  }
}