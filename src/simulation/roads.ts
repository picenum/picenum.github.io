import { type Building, type Treasury, size, steps, key, specs, linear } from '../data/game'
import {
  validate,
  onPlatform,
  footprint,
  overlaps,
  rules,
  cutsTip,
  obliqueLot,
  obstructsRoad,
} from './construction'
import { type Point } from '../world/terrain'

type Line = 'road' | 'wall'
const maxLength = 80
const unlimited = { gold: Infinity }
const cellAt = (x: number, z: number, kind: Line): Building => ({ x, z, turn: 0, kind })
export const roadTiles = (list: Building[]) => list.flatMap((b) => b.paving ?? [b])
const lineKind = (b: Building) => (b.kind === 'tower' ? 'wall' : b.kind)
export function occupancy(list: Building[], probe: Line = 'road') {
  const map = new Map<number, Building>()
  for (const b of roadTiles(list)) {
    if (b.kind === 'terrace') continue
    const { x, z, rx, rz } = footprint(b)
    for (let i = Math.floor(x - rx); i < Math.ceil(x + rx); i++)
      for (let j = Math.floor(z - rz); j < Math.ceil(z + rz); j++)
        if (overlaps(b, cellAt(i, j, probe))) map.set(key(i, j), b)
  }
  // Keep the occupant selectable. Fill only otherwise empty cells so a
  // road planner and the junction graph see the same retaining walls.
  if (probe === 'road')
    for (const b of list)
      if (b.kind === 'terrace') {
        const { w, d } = size(b)
        for (let i = 0; i < w; i++)
          for (let j = 0; j < d; j++) {
            const id = key(b.x + i, b.z + j)
            if (!map.has(id)) map.set(id, b)
          }
      }
  return map
}
// A rotated facade can occupy part of a flank cell without reaching the
// diagonal connector. Test its distance from the centreline in lot space.
function blocksCorner(b: Building | undefined, x: number, z: number, dx: number, dz: number) {
  if (!b) return false
  if (b.deck !== undefined || linear(b.kind) || b.turn % 2 === 0) return true
  const lot = footprint(b)
  const nx = dz / Math.SQRT2,
    nz = -dx / Math.SQRT2
  const gap = Math.abs((lot.x - x - 0.5) * nx + (lot.z - z - 0.5) * nz)
  const radius =
    (Math.abs(lot.c * nx - lot.s * nz) * lot.w + Math.abs(lot.s * nx + lot.c * nz) * lot.d) / 2
  return gap < radius + rules.roadRadius
}
function obstructed(grid: Map<number, Building>, x: number, z: number, dx: number, dz: number) {
  return [grid.get(key(x + dx, z)), grid.get(key(x, z + dz))].some((b) =>
    blocksCorner(b, x, z, dx, dz),
  )
}
export function interior(b: Building) {
  return !!b.span && b.span.index > 0 && b.span.index < b.span.length - 1
}
function axial(b: Building | undefined, dir: number) {
  return !b || !(b.gate || interior(b)) || b.turn % 4 === dir % 4
}
export function joins(list: Building[], occupied = occupancy(list)) {
  const edges = new Map<Building, Building[]>()
  for (const a of roadTiles(list)) {
    if (!linear(lineKind(a))) continue
    const next: Building[] = []
    for (const [dir, [dx, dz]] of steps.entries()) {
      const b = occupied.get(key(a.x + dx, a.z + dz))
      if (!b || lineKind(a) !== lineKind(b) || !axial(a, dir) || !axial(b, dir)) continue
      if (
        !(a.span && b.span?.id === a.span.id) &&
        dx &&
        dz &&
        obstructed(occupied, a.x, a.z, dx, dz)
      )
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
  const single = { kind, x: start.x, z: start.z, turn }
  if (start.x === end.x && start.z === end.z) return [onPlatform(list, single)]
  const occupied = occupancy(list, kind)
  const lots = kind === 'road' ? list.filter(obliqueLot) : []
  const distance = (x: number, z: number) => {
    const a = Math.abs(x - end.x),
      b = Math.abs(z - end.z)
    return Math.max(a, b) * 10 + Math.min(a, b) * 4
  }
  const pass = new Map<number, boolean>()
  function terrainOpen(x: number, z: number) {
    const id = key(x, z)
    if (!pass.has(id)) pass.set(id, !validate([], unlimited, cellAt(x, z, kind)))
    return pass.get(id)!
  }
  function open(x: number, z: number) {
    const existing = occupied.get(key(x, z))
    return existing ? lineKind(existing) === kind : terrainOpen(x, z)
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
        result.push(occupied.get(key(x, z)) ?? onPlatform(list, { kind, x, z, turn: dir }))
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
        (!dx || !dz) &&
        lots.some((l) => Math.abs(l.x - x) < 6 && Math.abs(l.z - z) < 6 && cutsTip(l, n, { x, z }))
      )
        continue
      const from = occupied.get(key(n.x, n.z)),
        to = occupied.get(id)
      if (!axial(from, dir) || !axial(to, dir)) continue
      if (
        !(from?.span && to?.span?.id === from.span.id) &&
        dx &&
        dz &&
        (obstructed(occupied, n.x, n.z, dx, dz) || !terrainOpen(x, n.z) || !terrainOpen(n.x, z))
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
  stock: Treasury,
  route: Building[],
): ReturnType<typeof validate> | 'noPath' {
  if (!route.length || route.length > maxLength) return 'noPath'
  const used = new Set(roadTiles(list))
  const fresh = route.filter((b) => !used.has(b))
  if (!fresh.length) return 'occupied'
  const staged = [...list]
  for (const b of fresh) {
    const issue = validate(staged, unlimited, b)
    if (issue) return issue
    staged.push(b)
  }
  const edges = joins(staged)
  if (route.some((b, i) => i && !edges.get(route[i - 1])?.includes(b))) return 'noPath'
  if (stock.gold < fresh.length * specs[fresh[0].kind].cost) return 'poor'
  return null
}
export function placeRoads(list: Building[], stock: Treasury, route: Building[]) {
  if (roadIssue(list, stock, route)) return false
  const existing = new Set(roadTiles(list))
  for (const b of route)
    if (!existing.has(b)) {
      list.push(onPlatform(list, b))
      stock.gold -= specs[b.kind].cost
    }
  return true
}

// Snap only when a nearby diagonal actually runs along the frontage.
export function frontage(b: Building, list: Building[]) {
  if (linear(b.kind)) return b.turn
  const lot = footprint(b)
  const nearby = list.filter(
    (r) => r.kind === 'road' && Math.hypot(r.x + 0.5 - lot.x, r.z + 0.5 - lot.z) < 4,
  )
  let best = Infinity,
    turn = b.turn
  if (nearby.length < 2) return b.turn
  const edges = joins(list.filter((o) => Math.abs(o.x - lot.x) < 7 && Math.abs(o.z - lot.z) < 7))
  for (const a of nearby)
    for (const other of edges.get(a) ?? []) {
      const dx = other.x - a.x,
        dz = other.z - a.z
      if (Math.abs(dx) !== 1 || Math.abs(dz) !== 1) continue
      const front =
        (other.x * 0.5 + a.x * 0.5 + 0.5 - lot.x) * dz -
        (other.z * 0.5 + a.z * 0.5 + 0.5 - lot.z) * dx
      if (front <= 0) continue
      const gap = front / Math.SQRT2 - lot.d / 2
      const along = Math.abs((a.x + 0.5 - lot.x) * dx + (a.z + 0.5 - lot.z) * dz + 1) / Math.SQRT2
      if (gap < rules.roadRadius || gap > 1.41 || along > lot.w / 2 || gap + along >= best) continue
      const angle = steps.findIndex(([i, j]) => i === dz && j === -dx)
      const candidate = { ...b, turn: angle }
      if (list.some((o) => overlaps(o, candidate)) || obstructsRoad(list, candidate)) continue
      best = gap + along
      turn = angle
    }
  return turn
}
