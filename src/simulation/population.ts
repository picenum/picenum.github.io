import {
  center,
  key,
  specs,
  linear,
  workerTier,
  residence,
  household,
  type Households,
  type Tier,
  type Building,
} from '../data/game'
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
export function district(list: Building[], households: Households) {
  const grid = occupancy(list)
  const edges = joins(list, grid)
  const houses = list.filter((b) => b.kind === 'house')
  const roadGroups = new Map<Building, Building>()
  for (const [road] of edges) {
    if (road.kind !== 'road' || roadGroups.has(road)) continue
    for (const member of flood([road], edges).keys()) roadGroups.set(member, road)
  }
  const doors = new Map(
    list
      .filter((b) => !linear(b.kind))
      .map((b) => {
        const roads = entrances(b, grid)
        const group = roadGroups.get(roads[0])
        // A house or workshop abutting two roads does not connect those roads.
        return [b, roads.filter((road) => roadGroups.get(road) === group)] as const
      }),
  )
  const area = (b: Building) => roadGroups.get(b.kind === 'road' ? b : (doors.get(b) ?? [])[0])
  const counts = { settlers: 0, artisans: 0 }
  const headcounts = new Map<Building, Record<Tier, number>>()
  for (const house of houses) {
    const home = household(households, house)
    counts[home.tier] += home.people
    const group = area(house)
    if (!group) continue
    const local = headcounts.get(group) ?? { settlers: 0, artisans: 0 }
    local[home.tier] += home.people
    headcounts.set(group, local)
  }
  const workers = new Map(
    [...headcounts].map(([group, local]) => [
      group,
      {
        settlers: Math.floor(local.settlers * residence.workforce),
        artisans: Math.floor(local.artisans * residence.workforce),
      },
    ]),
  )
  const linked = new Set(
    list.filter((b) => {
      const group = area(b)
      return group && headcounts.has(group)
    }),
  )
  const active = new Set<Building>()
  const jobsByTier = { settlers: 0, artisans: 0 }
  function staff(b: Building, group: Building) {
    const pool = workers.get(group)!
    const tier = workerTier(b.kind)
    const jobs = specs[b.kind].jobs
    if (pool[tier] < jobs) return false
    pool[tier] -= jobs
    jobsByTier[tier] += jobs
    active.add(b)
    return true
  }
  // Serve essentials before assigning industrial jobs.
  for (const kind of ['market', 'bakery', 'farm'] as const)
    for (const b of linked) if (b.kind === kind) staff(b, area(b)!)
  const farms = [...active].filter((b) => b.kind === 'farm')
  const growers = new Map<Building, Building>()
  for (const b of list) {
    if (b.kind !== 'field') continue
    const farm = farms
      .filter((f) => distance(f, b) <= 6)
      .sort((a, c) => distance(a, b) - distance(c, b))[0]
    if (!farm) continue
    linked.add(b)
    if (staff(b, area(farm)!)) growers.set(b, farm)
  }
  for (const b of linked)
    if (b.kind !== 'farm' && b.kind !== 'market' && b.kind !== 'bakery' && b.kind !== 'field')
      staff(b, area(b)!)

  const wells = list.filter((b) => b.kind === 'well')
  const served = new Set(
    houses.filter((h) => wells.some((w) => distance(h, w) <= specs.well.capacity)),
  )
  const searches = new Map<Building, ReturnType<typeof flood>>()
  function path(a: Building, b: Building, trace = false) {
    const group = area(a)
    if (!group || group !== area(b)) return { steps: Infinity, route: [] }
    let paths = searches.get(a)
    if (!paths) {
      paths = flood(doors.get(a) ?? [], edges)
      searches.set(a, paths)
    }
    const closest = (doors.get(b) ?? [])
      .filter((r) => paths.has(r))
      .sort((u, v) => paths.get(u)!.depth - paths.get(v)!.depth)[0]
    const route: Building[] = []
    if (trace && closest)
      for (let road: Building | null = closest; road; road = paths.get(road)!.previous)
        route.push(road)
    return { steps: closest ? paths.get(closest)!.depth : Infinity, route }
  }
  const free = { settlers: 0, artisans: 0 }
  for (const pool of workers.values()) {
    free.settlers += pool.settlers
    free.artisans += pool.artisans
  }
  return {
    linked,
    active,
    free,
    counts,
    jobsByTier,
    served,
    houses,
    growers,
    path,
    grid,
    area,
    settlements: headcounts.size,
  }
}
