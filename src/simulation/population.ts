import { center, key, specs, linear, type Building } from '../data/game'
import { footprint } from './construction'
import { interior, joins, occupancy } from './roads'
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
      if (road?.kind !== 'road' || interior(road) || road.gate) continue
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
export function district(list: Building[], adults: number, soldiers = 0) {
  const grid = occupancy(list),
    edges = joins(list, grid)
  list = list.filter((b) => b.kind !== 'terrace')
  const houses = list.filter((b) => b.kind === 'house'),
    wells = list.filter((b) => b.kind === 'well')
  const doors = new Map(list.filter((b) => !linear(b.kind)).map((b) => [b, entrances(b, grid)]))
  for (const [b, roads] of doors) {
    const f = footprint(b)
    const a = (b.turn * Math.PI) / 4
    const gap = (r: Building) =>
      Math.hypot(
        r.x + 0.5 - f.x - (f.d / 2 + 0.5) * Math.sin(a),
        r.z + 0.5 - f.z - (f.d / 2 + 0.5) * Math.cos(a),
      )
    roads.sort((u, v) => gap(u) - gap(v))
  }
  const access = (b: Building) => b.paving ?? (b.kind === 'road' ? [b] : (doors.get(b) ?? []))
  const walks = new Map<Building, Building[]>()
  for (const tower of list.filter((b) => b.kind === 'tower')) {
    const wall = flood([tower], edges, specs.tower.capacity)
    const walk: Building[] = [tower]
    function patrol(b: Building) {
      for (const next of edges.get(b) ?? [])
        if (wall.get(next)?.previous === b) {
          walk.push(next)
          patrol(next)
          walk.push(b)
        }
    }
    patrol(tower)
    walks.set(tower, walk)
    doors.set(tower, [...new Set([...wall.keys()].flatMap((b) => entrances(b, grid)))])
  }
  const network = flood(houses.flatMap(access), edges)
  const linked = new Set(
    list.filter((b) =>
      b.kind === 'road'
        ? network.has(b)
        : b.kind !== 'field' && access(b).some((r) => network.has(r)),
    ),
  )
  let free = adults - soldiers
  const active = new Set<Building>()
  function staff(b: Building) {
    const jobs = specs[b.kind].jobs
    if (!b.paused && free >= jobs) {
      free -= jobs
      active.add(b)
    }
  }
  for (const b of linked) if (b.kind === 'farm') staff(b)
  const farms = [...active].filter((b) => b.kind === 'farm')
  const growers = new Map<Building, Building>()
  for (const b of list)
    if (b.kind === 'field') {
      const nearby = farms.filter((f) => distance(f, b) <= 6)
      if (nearby.length) {
        linked.add(b)
        staff(b)
        if (active.has(b)) growers.set(b, nearby.sort((a, c) => distance(a, b) - distance(c, b))[0])
      }
    }
  for (const b of linked) if (b.kind !== 'farm' && b.kind !== 'field') staff(b)
  const hasWater = (b: Building) => wells.some((w) => distance(b, w) <= specs.well.capacity)
  const served = new Set(houses.filter(hasWater))

  // Cache reachability only for outlets, workshops and storage buildings.
  const searches = new Map<Building, ReturnType<typeof flood>>()
  function path(a: Building, b: Building, trace = false) {
    let paths = searches.get(a)
    if (!paths) {
      paths = flood(access(a), edges)
      searches.set(a, paths)
    }
    const closest = access(b)
      .filter((r) => paths.has(r))
      .sort((u, v) => paths.get(u)!.depth - paths.get(v)!.depth)[0]
    const route: Building[] = []
    if (trace && closest)
      for (let road: Building | null = closest; road; road = paths.get(road)!.previous)
        route.push(road)
    return { steps: closest ? paths.get(closest)!.depth : Infinity, route }
  }
  return {
    edges,
    walks,
    linked,
    active,
    free,
    served,
    houses,
    growers,
    path,
    grid,
    hasWater,
    access,
  }
}
export function grow(people: number, beds: number, fed: boolean, happiness: number) {
  if (people > beds) return Math.max(0, people - 1)
  // Keep enough settlers to restart the food chain after a shortage.
  if (!fed || happiness < 35) return people > 10 ? people - 1 : Math.min(beds, 10, people + 1)
  if (happiness < 60) return people
  return Math.min(beds, people + (happiness >= 90 ? 2 : 1))
}
