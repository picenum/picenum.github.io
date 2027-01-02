import { balance, danger, key, type Building } from '../data/game'
import { type Point, clamp, bank } from '../world/terrain'
import type { district } from './population'
import type { World } from './world'
import { entry } from './entry'
import { roadPlan } from './roads'
import { formation } from './march'

export type Incursion = {
  path: Point[]
  target: number
  start: number
  retreat?: number
  stopped?: boolean
}
type Network = ReturnType<typeof district>
const marchTicks = 5
const withdrawal = 3
const tick = balance.stepMs / 1000
const address = (p: Point) => key(p.x, p.z)
export function front(raid: Incursion, seconds: number) {
  const elapsed = seconds / tick
  const end = raid.retreat ?? raid.start + marchTicks
  const approach = clamp((Math.min(elapsed, end) - raid.start) / marchTicks)
  return (raid.path.length - 1) * approach * clamp(1 - (elapsed - end) / withdrawal)
}
export function raider(raid: Incursion, seconds: number, index = 0) {
  const path = raid.path,
    returning = raid.retreat !== undefined
  const distance = clamp(front(raid, seconds) - Math.floor(index / 3) * 0.22, 0, path.length - 1)
  const i = Math.min(Math.floor(distance), path.length - 2),
    a = path[i],
    b = path[i + 1]
  const angle = Math.atan2(b.x - a.x, b.z - a.z)
  const offset = ((index % 3) - 1) * 0.16
  return {
    a,
    b,
    t: distance - i,
    x: a.x + (b.x - a.x) * (distance - i) + offset * Math.cos(angle),
    z: a.z + (b.z - a.z) * (distance - i) - offset * Math.sin(angle),
    angle: angle + (returning ? Math.PI : 0),
  }
}
function approach(w: World, net: Network, next: number): Incursion | null {
  const homes = net.houses.filter((h) => net.linked.has(h))
  for (let i = 0; i < homes.length; i++) {
    const h = homes[(i + Math.floor(next / danger.raidPeriod)) % homes.length]
    const route = entry(net, h)
    if (!route.length || route.length > 42) continue
    const edge = route[0]
    const dx = edge.x - h.x - 0.5,
      dz = edge.z - h.z - 0.5
    // Look for dry approaches outside the settlement. A walled-in street
    // without a gate is not a valid place to spawn a raiding party.
    for (const turn of [0, 1, -1, 2, -2]) {
      const angle = Math.atan2(dx, dz) + (turn * Math.PI) / 4
      const from = {
        x: edge.x + Math.round(14 * Math.sin(angle)),
        z: edge.z + Math.round(14 * Math.cos(angle)),
      }
      if (net.grid.has(address(from))) continue
      const approach = roadPlan(from, edge, 0, w.buildings)
      if (!approach.length || approach.length + route.length > 55) continue
      const path = [...approach.slice(0, -1), ...route].map(({ x, z }) => ({ x, z }))
      return { path, start: next, target: address(h) }
    }
  }
  return null
}
// Advance once at settlement. Check every crossed tile against patrols, so
// a slow device or fast-forward cannot skip a defending company.
export function invasion(w: World, net: Network, regiments: Set<Building>, guarded: Set<Building>) {
  const next = w.cycle + 1,
    r = w.incursion
  const result = (incursion: Incursion | null, loss = 0) => ({ incursion, loss })
  if (!r)
    return result((next + marchTicks) % danger.raidPeriod === 0 ? approach(w, net, next) : null)
  if (r.retreat !== undefined) return result(next >= r.retreat + withdrawal ? null : r)
  const towers = [...net.active].filter((b) => b.kind === 'tower')
  const target = net.houses.find((h) => address(h) === r.target)
  const drivenOff = () => result({ ...r, retreat: next, stopped: true })
  if (!target || !net.linked.has(target)) return drivenOff()
  const lo = Math.floor(front(r, w.cycle * tick)),
    hi = Math.floor(front(r, next * tick))
  for (let i = lo; i <= hi; i++) {
    const p = r.path[i],
      tile = net.grid.get(address(p))
    if (tile ? tile.kind !== 'road' : bank(p.x + 0.5, p.z + 0.5) <= 0) return drivenOff()
    if (towers.some((b) => Math.hypot(b.x - p.x, b.z - p.z) <= 4)) return drivenOff()
    const time = tick * (r.start + (marchTicks * i) / (r.path.length - 1))
    for (const fort of regiments) {
      const f = formation(w, fort, net.access(fort)[0], time)
      if (Math.hypot(f.x - p.x, f.z - p.z) <= 2 + Math.sqrt(w.garrisons[address(fort)] ?? 0))
        return drivenOff()
    }
  }
  if (next < r.start + marchTicks) return result(r)
  if (guarded.has(target)) return drivenOff()
  return result({ ...r, retreat: next }, Math.min(18, 3 * (net.houses.length - guarded.size)))
}
