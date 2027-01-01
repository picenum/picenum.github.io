import { balance, key, type Building } from '../data/game'
import type { World } from './world'
import type { Point } from '../world/terrain'
import { occupancy, roadPlan } from './roads'

export type March = { path: Point[]; start: number; returning?: boolean }
export const seconds = (w: World) => (w.cycle * balance.stepMs + w.elapsed) / 1000
export function formation(w: World, b: Building, entrance: Point, now = seconds(w)) {
  const order = w.orders[key(b.x, b.z)]
  const path = order?.path ?? [b.kind === 'fort' ? yard(b) : entrance]
  const u = order ? Math.min(path.length - 1, Math.max(0, (now - order.start) * 0.9)) : 0
  const a = path[Math.floor(u)],
    end = path[Math.min(Math.floor(u) + 1, path.length - 1)]
  const before = u < path.length - 1 ? a : path[Math.max(0, path.length - 2)]
  return {
    x: a.x + (end.x - a.x) * (u % 1),
    z: a.z + (end.z - a.z) * (u % 1),
    angle: Math.atan2(end.x - before.x, end.z - before.z),
    moving: u < path.length - 1,
  }
}
export const yard = (b: Building) => ({ x: b.x + 1, z: b.z + 1 })
export function marchPath(w: World, b: Building, entrance: Point, to: Point) {
  const deployed = w.orders[key(b.x, b.z)]
  const pos = deployed ? formation(w, b, entrance) : entrance
  const start = { x: Math.round(pos.x), z: Math.round(pos.z) }
  if (deployed && Math.abs(start.x - b.x - 1) <= 1 && Math.abs(start.z - b.z - 1) <= 1) return []
  const route = roadPlan(start, to, 0, w.buildings).map(({ x, z }) => ({ x, z }))
  if (!deployed && route.length && b.kind === 'fort') route.unshift(yard(b))
  return route.length <= 80 ? route : []
}

// A demolished crossing or a new obstacle recalls a unit if it still lies ahead.
export function retainOrders(w: World, buildings: Building[]) {
  const orders = { ...w.orders }
  if (!Object.keys(orders).length) return orders
  const grid = occupancy(buildings)
  const old = occupancy(w.buildings)
  for (const [id, order] of Object.entries(orders)) {
    const index = Math.min(
      order.path.length - 1,
      Math.max(0, Math.floor((seconds(w) - order.start) * 0.9)),
    )
    const invalid = order.path.slice(index).some(({ x, z }, i) => {
      const tile = key(x, z),
        next = grid.get(tile)
      if (old.get(tile)?.span && !next) return true
      if (
        next &&
        next.kind !== 'road' &&
        !(next.kind === 'fort' && Number(id) === key(next.x, next.z))
      )
        return true
      if (next?.gate && !old.get(tile)?.gate) return true
      if (!i) return false
      const prev = order.path[index + i - 1]
      return (
        x !== prev.x &&
        z !== prev.z &&
        [key(x, prev.z), key(prev.x, z)].some((k) => !old.has(k) && grid.has(k))
      )
    })
    if (invalid) delete orders[Number(id)]
  }
  return orders
}
