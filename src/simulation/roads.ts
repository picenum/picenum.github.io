import { type Building, type Stock, steps, key, specs, resources, linear } from '../data/game'
import { validate, footprint, overlaps } from './construction'
import { type Point } from '../world/terrain'

type Line = 'road' | 'wall'
const maxLength = 80
const unlimited = { gold: Infinity, wood: Infinity, stone: Infinity, grain: Infinity }
const cellAt = (x: number, z: number, kind: Line): Building => ({ x, z, turn: 0, kind })
export function occupancy(list: Building[]) {
  const map = new Map<number, Building>()
  for (const b of list) {
    const { x, z, rx, rz } = footprint(b)
    for (let i = Math.floor(x - rx); i < Math.ceil(x + rx); i++)
      for (let j = Math.floor(z - rz); j < Math.ceil(z + rz); j++)
        if (overlaps(b, cellAt(i, j, 'road'))) map.set(key(i, j), b)
  }
  return map
}
export function joins(list: Building[], occupied = occupancy(list)) {
  const edges = new Map<Building, Building[]>()
  for (const a of list) {
    if (!linear(a.kind)) continue
    const next: Building[] = []
    for (const [dx, dz] of steps) {
      const b = occupied.get(key(a.x + dx, a.z + dz))
      if (!b || a.kind !== b.kind) continue
      if (dx && dz && (occupied.has(key(a.x + dx, a.z)) || occupied.has(key(a.x, a.z + dz))))
        continue
      next.push(b)
    }
    edges.set(a, next)
  }
  return edges
}
type Node = Point & { cost: number; length: number; score: number; parent?: Node; dir: number }
// A* with an octile heuristic. Disallow corner cutting even beside existing segments.
export function roadPlan(
  start: Point,
  end: Point,
  turn = 0,
  list: Building[] = [],
  kind: Line = 'road',
): Building[] {
  const single = { kind, ...start, turn }
  if (start.x === end.x && start.z === end.z) return [single]
  const occupied = occupancy(list)
  const distance = (x: number, z: number) => {
    const a = Math.abs(x - end.x),
      b = Math.abs(z - end.z)
    return Math.max(a, b) * 10 + Math.min(a, b) * 4
  }
  const pass = new Map<number, boolean>()
  function open(x: number, z: number) {
    const id = key(x, z),
      existing = occupied.get(id)
    if (existing) return existing.kind === kind
    if (!pass.has(id)) pass.set(id, !validate([], unlimited, cellAt(x, z, kind)))
    return pass.get(id)!
  }
  if (
    !open(start.x, start.z) ||
    !open(end.x, end.z) ||
    distance(start.x, start.z) > 14 * (maxLength - 1)
  )
    return []
  const queue: Node[] = [{ ...start, cost: 0, length: 1, score: 0, dir: -1 }]
  const best = new Map([[key(start.x, start.z), 0]])
  while (queue.length) {
    let index = 0
    for (let i = 1; i < queue.length; i++) if (queue[i].score < queue[index].score) index = i
    const n = queue[index]
    queue[index] = queue[queue.length - 1]
    queue.pop()
    if (n.cost !== best.get(key(n.x, n.z))) continue
    if (n.x === end.x && n.z === end.z) {
      const result: Building[] = []
      for (let cur: Node | undefined = n; cur; cur = cur.parent) {
        const { x, z } = cur
        const dir = result.length
          ? steps.findIndex(
              ([dx, dz]) => dx === result.at(-1)!.x - x && dz === result.at(-1)!.z - z,
            )
          : n.dir
        result.push(occupied.get(key(x, z)) ?? { kind, x, z, turn: dir })
      }
      return result.reverse()
    }
    for (const [dir, [dx, dz]] of steps.entries()) {
      const x = n.x + dx,
        z = n.z + dz,
        id = key(x, z)
      if (n.length + Math.max(Math.abs(x - end.x), Math.abs(z - end.z)) >= maxLength) continue
      const cost = n.cost + (dx && dz ? 14 : 10) + (n.dir >= 0 && n.dir !== dir ? 2 : 0)
      if (cost >= (best.get(id) ?? Infinity) || !open(x, z)) continue
      if (
        dx &&
        dz &&
        (occupied.has(key(x, n.z)) || occupied.has(key(n.x, z)) || !open(x, n.z) || !open(n.x, z))
      )
        continue
      best.set(id, cost)
      queue.push({ x, z, cost, length: n.length + 1, score: cost + distance(x, z), parent: n, dir })
    }
  }
  return []
}
export function roadIssue(
  list: Building[],
  stock: Stock,
  route: Building[],
): ReturnType<typeof validate> | 'noPath' {
  if (!route.length || route.length > maxLength) return 'noPath'
  const fresh = route.filter((b) => !list.includes(b))
  if (!fresh.length) return 'occupied'
  const staged = [...list]
  for (const b of fresh) {
    const issue = validate(staged, unlimited, b)
    if (issue) return issue
    staged.push(b)
  }
  const edges = joins(staged)
  if (route.some((b, i) => i && !edges.get(route[i - 1])?.includes(b))) return 'noPath'
  if (resources.some((k) => stock[k] < fresh.length * specs[route[0].kind].cost[k])) return 'poor'
  return null
}
export function placeRoads(list: Building[], stock: Stock, route: Building[]) {
  if (roadIssue(list, stock, route)) return false
  for (const b of route)
    if (!list.includes(b)) {
      list.push(b)
      for (const k of resources) stock[k] -= specs[b.kind].cost[k]
    }
  return true
}
