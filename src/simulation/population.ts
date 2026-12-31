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
// Flood road segments from occupied districts.
export function district(list: Building[], people: number) {
  const roads = list.filter((b) => b.kind === 'road'),
    houses = list.filter((b) => b.kind === 'house'),
    wells = list.filter((b) => b.kind === 'well')
  const network = new Set(roads.filter((r) => houses.some((h) => adjacent(h, r))))
  for (const r of network)
    for (const other of roads) if (!network.has(other) && adjacent(r, other)) network.add(other)
  const linked = new Set(
    list.filter((b) =>
      b.kind === 'road' ? network.has(b) : [...network].some((r) => adjacent(b, r)),
    ),
  )
  for (const field of list.filter((b) => b.kind === 'field'))
    if (list.some((farm) => farm.kind === 'farm' && linked.has(farm) && distance(field, farm) <= 6))
      linked.add(field)
  const served = new Set(
    houses.filter((h) => wells.some((w) => distance(h, w) <= specs.well.capacity)),
  )
  const beds = houses.reduce(
    (n, h) => n + (linked.has(h) ? specs.house.capacity * (served.has(h) ? 1 : 0.5) : 0),
    0,
  )
  let free = Math.floor(people * 0.6)
  const active = new Set<Building>()
  for (const b of linked) {
    const jobs = specs[b.kind].jobs
    if (free >= jobs) {
      free -= jobs
      active.add(b)
    }
  }
  return { linked, active, free, served, beds }
}
export function grow(people: number, beds: number, fed: boolean, day: number) {
  if (!fed) return Math.max(0, people - 1)
  return people > beds ? people - 1 : Math.min(beds, people + Number(day % 2 === 0))
}
