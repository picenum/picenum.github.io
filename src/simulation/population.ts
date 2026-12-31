import { size, specs, type Building } from '../data/game'
export function distance(a: Building, b: Building) {
  const u = size(a),
    v = size(b)
  return Math.hypot(a.x + u.w / 2 - b.x - v.w / 2, a.z + u.d / 2 - b.z - v.d / 2)
}
function adjacent(a: Building, b: Building) {
  const u = size(a),
    v = size(b)
  const dx = Math.max(a.x - b.x - v.w, b.x - a.x - u.w),
    dz = Math.max(a.z - b.z - v.d, b.z - a.z - u.d)
  return dx + dz < 0 && (dx === 0 || dz === 0)
}
export function roadsTouch(a: Building, b: Building) {
  if (adjacent(a, b)) return true
  if (a.kind !== 'road' || b.kind !== 'road' || a.turn % 2 === 0 || b.turn % 2 === 0) return false
  const dx = b.x - a.x,
    dz = b.z - a.z
  return (
    Math.abs(dx) === 1 &&
    Math.abs(dz) === 1 &&
    a.turn % 4 === b.turn % 4 &&
    (a.turn % 4 === 1 ? dx === dz : dx === -dz)
  )
}
// Flood road segments from occupied districts.
export function district(list: Building[], people: number, grain = Infinity) {
  const roads = list.filter((b) => b.kind === 'road'),
    houses = list.filter((b) => b.kind === 'house'),
    wells = list.filter((b) => b.kind === 'well')
  const key = (x: number, z: number) => `${x},${z}`
  const roadsByCell = new Map(roads.map((r) => [key(r.x, r.z), r]))
  function access(b: Building, allowed?: Set<Building>) {
    const { w, d } = size(b)
    for (let x = b.x; x < b.x + w; x++)
      for (const z of [b.z - 1, b.z + d]) {
        const road = roadsByCell.get(key(x, z))
        if (road && (!allowed || allowed.has(road))) return true
      }
    for (let z = b.z; z < b.z + d; z++)
      for (const x of [b.x - 1, b.x + w]) {
        const road = roadsByCell.get(key(x, z))
        if (road && (!allowed || allowed.has(road))) return true
      }
    return false
  }
  const network = new Set<Building>()
  const queue: Building[] = []
  for (const h of houses) {
    const { w, d } = size(h)
    for (let x = h.x; x < h.x + w; x++)
      for (const z of [h.z - 1, h.z + d]) {
        const road = roadsByCell.get(key(x, z))
        if (road && !network.has(road)) {
          network.add(road)
          queue.push(road)
        }
      }
    for (let z = h.z; z < h.z + d; z++)
      for (const x of [h.x - 1, h.x + w]) {
        const road = roadsByCell.get(key(x, z))
        if (road && !network.has(road)) {
          network.add(road)
          queue.push(road)
        }
      }
  }
  for (let i = 0; i < queue.length; i++) {
    const road = queue[i]
    for (const [dx, dz] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ]) {
      const other = roadsByCell.get(key(road.x + dx, road.z + dz))
      if (other && !network.has(other) && roadsTouch(road, other)) {
        network.add(other)
        queue.push(other)
      }
    }
  }
  const linked = new Set(
    list.filter((b) => (b.kind === 'road' ? network.has(b) : access(b, network))),
  )
  for (const field of list.filter((b) => b.kind === 'field'))
    if (list.some((farm) => farm.kind === 'farm' && linked.has(farm) && distance(field, farm) <= 6))
      linked.add(field)
  const served = new Set(
    houses.filter((h) => wells.some((w) => distance(h, w) <= specs.well.capacity)),
  )
  const granaries = list.filter((b) => b.kind === 'granary' && linked.has(b))
  const levels = new Map<Building, number>()
  for (const h of houses) {
    const water = served.has(h),
      road = linked.has(h)
    const food = grain > 0 && granaries.some((g) => distance(g, h) <= 8)
    const neighbors = houses.filter((other) => other !== h && distance(other, h) <= 5).length
    levels.set(h, !road ? 0 : water && food && neighbors >= 2 ? 3 : water ? 2 : 1)
  }
  const beds = houses.reduce((n, h) => n + [0, 4, 8, 12][levels.get(h) ?? 0], 0)
  let free = Math.floor(people * 0.6)
  const active = new Set<Building>()
  for (const b of linked) {
    const jobs = specs[b.kind].jobs
    if (free >= jobs) {
      free -= jobs
      active.add(b)
    }
  }
  return { linked, active, free, served, beds, levels }
}
export function grow(people: number, beds: number, fed: boolean, day: number) {
  if (!fed) return Math.max(0, people - 1)
  return people > beds ? people - 1 : Math.min(beds, people + Number(day % 2 === 0))
}
