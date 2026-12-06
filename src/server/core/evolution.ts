export function evolve(_prev: unknown, _inputs: unknown[], newGen: number): unknown {
  return { signature: { gen: newGen }, summary: {} };
}