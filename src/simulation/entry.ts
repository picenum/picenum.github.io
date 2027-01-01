import { key, steps, type Building } from '../data/game'
import { validate } from './construction'
import type { district } from './population'
type Network = ReturnType<typeof district>

// Prefer a reachable gate. In an open settlement take a road end, never
// an arbitrary interior intersection. Continue along its axis beyond town.
export function entry(net: Network, dest: Building) {
  const roads = [...net.grid.values()].filter(
    (b) => b.kind === 'road' && !b.span && b.pavement === undefined,
  )
  const candidates = roads.filter((r) => r.gate || (net.edges.get(r)?.length ?? 0) <= 1)
  const start =
    candidates
      .filter((b) => Number.isFinite(net.path(dest, b).steps))
      .sort(
        (a, b) =>
          Number(!!b.gate) - Number(!!a.gate) || net.path(dest, a).steps - net.path(dest, b).steps,
      )[0] ?? net.access(dest)[0]
  if (!start) return []
  const path = net.path(dest, start, true).route
  if (!path.length) return path
  const next = path[1] ?? net.edges.get(start)?.[0]
  const [dx, dz] = next ? [start.x - next.x, start.z - next.z] : steps[start.turn]
  for (let i = 1; i <= 3; i++) {
    const x = start.x + dx * i,
      z = start.z + dz * i
    const road: Building = { kind: 'road', turn: start.turn, x, z }
    const occupied = net.grid.get(key(x, z))
    if (occupied) {
      if (start.gate && occupied.kind === 'road' && net.edges.get(path[0])?.includes(occupied)) {
        path.unshift(occupied)
        continue
      }
      break
    }
    if (dx && dz && (net.grid.has(key(x - dx, z)) || net.grid.has(key(x, z - dz)))) break
    if (validate([], { gold: Infinity }, road)) break
    path.unshift(road)
  }
  return path
}
