import { balance, center, key, specs, linear, type Building } from '../data/game'
import { footprint } from './construction'
import { joins, occupancy } from './roads'
export function distance(a: Building, b: Building) {
  const u = center(a),
    v = center(b)
  return Math.hypot(u.x - v.x, u.z - v.z)
}
function entrances(b: Building, grid: Map<number, Building>) {
  const { x, z, rx, rz, w, d, c, s } = footprint(b)
  const result: Building[] = []
  for (let i = Math.floor(x - rx - 1); i <= x + rx + 1; i++)
    for (let j = Math.floor(z - rz - 1); j <= z + rz + 1; j++) {
      const road = grid.get(key(i, j))
      if (road?.kind !== 'road') continue
      const dx = i + 0.5 - x,
        dz = j + 0.5 - z
      const a = Math.abs(dx * c - dz * s) - w / 2,
        f = Math.abs(dx * s + dz * c) - d / 2
      if (Math.min(a, f) < -1e-6 && Math.max(a, f) <= (b.turn % 2 ? 1.41 : 0.51)) result.push(road)
    }
  return result
}
function flood(starts: Building[], edges: Map<Building, Building[]>, range = Infinity) {
  const queue = [...new Set(starts)]
  const paths = new Map(queue.map((r) => [r, { depth: 0, previous: null as Building | null }]))
  for (let i = 0; i < queue.length; i++) {
    const r = queue[i],
      depth = paths.get(r)!.depth + 1
    if (depth > range) continue
    for (const next of edges.get(r) ?? [])
      if (!paths.has(next)) {
        paths.set(next, { depth, previous: r })
        queue.push(next)
      }
  }
  return paths
}
export function district(list: Building[], people: number, grain = Infinity) {
  const grid = occupancy(list),
    edges = joins(list, grid)
  const houses = list.filter((b) => b.kind === 'house'),
    wells = list.filter((b) => b.kind === 'well')
  const doors = new Map(list.filter((b) => !linear(b.kind)).map((b) => [b, entrances(b, grid)]))
  const access = (b: Building) => doors.get(b) ?? []
  const network = flood(houses.flatMap(access), edges)
  const linked = new Set(
    list.filter((b) =>
      b.kind === 'road'
        ? network.has(b)
        : b.kind !== 'field' && access(b).some((r) => network.has(r)),
    ),
  )
  let free = Math.floor(people * 0.6)
  const active = new Set<Building>()
  function staff(b: Building) {
    const jobs = specs[b.kind].jobs
    if (free >= jobs) {
      free -= jobs
      active.add(b)
    }
  }
  for (const b of linked) if (b.kind === 'farm') staff(b)
  const farms = [...active].filter((b) => b.kind === 'farm')
  const productive = new Set<Building>()
  for (const b of list)
    if (b.kind === 'field') {
      const nearby = farms.filter((f) => distance(f, b) <= 6)
      if (nearby.length) {
        linked.add(b)
        staff(b)
        if (active.has(b)) nearby.forEach((f) => productive.add(f))
      }
    }
  for (const b of linked) if (b.kind !== 'farm' && b.kind !== 'field') staff(b)
  const served = new Set(
    houses.filter((h) => wells.some((w) => distance(h, w) <= specs.well.capacity)),
  )
  const harvest = flood([...productive].flatMap(access), edges)
  const full = new Set(
    [...active].filter(
      (b) => b.kind === 'granary' && grain > 0 && access(b).some((r) => harvest.has(r)),
    ),
  )
  const supplies = flood([...full].flatMap(access), edges)
  const routes = new Map<Building, Building[]>()
  const food = new Set<Building>()
  const customers = new Map<Building, Building[]>()
  for (const b of active)
    if (b.kind === 'market') {
      const start = access(b)
        .filter((r) => supplies.has(r))
        .sort((a, b) => supplies.get(a)!.depth - supplies.get(b)!.depth)[0]
      if (!start) continue
      const route: Building[] = []
      for (let r: Building | null = start; r; r = supplies.get(r)!.previous) route.push(r)
      routes.set(b, route.reverse())
      const delivery = flood(access(b), edges, specs.market.capacity)
      const nearest = houses
        .filter((h) => !food.has(h))
        .map((h) => ({
          home: h,
          steps: Math.min(...access(h).map((r) => delivery.get(r)?.depth ?? Infinity)),
        }))
        .filter((h) => Number.isFinite(h.steps))
        .sort((a, b) => a.steps - b.steps)
      const servedHomes = nearest.slice(0, balance.marketHomes).map((h) => h.home)
      customers.set(b, servedHomes)
      servedHomes.forEach((h) => food.add(h))
    }
  const levels = new Map<Building, number>()
  for (const h of houses)
    levels.set(h, !linked.has(h) ? 0 : !served.has(h) ? 1 : food.has(h) ? 3 : 2)
  const beds = houses.reduce((sum, h) => sum + 4 * levels.get(h)!, 0)
  const happiness = houses.length
    ? Math.round(
        (100 *
          (0.25 * houses.filter((h) => linked.has(h)).length +
            0.3 * served.size +
            0.25 * food.size)) /
          houses.length +
          Math.min(20, (grain * 4) / Math.max(1, people)),
      )
    : 0
  return { linked, active, free, served, beds, levels, food, routes, customers, full, happiness }
}
export function grow(people: number, beds: number, fed: boolean, day: number, happiness = 60) {
  if (!fed || people > beds || happiness < 35) return Math.max(0, people - 1)
  return Math.min(beds, people + (happiness >= 90 ? 1 : Number(day % 2 === 0)))
}
