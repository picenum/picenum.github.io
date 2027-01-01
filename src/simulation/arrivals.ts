import { balance, key, steps, type Building } from '../data/game'
import { services } from './services'
import { validate } from './construction'
import type { World } from './world'
import { residents, type Resident } from './citizens'

// A gate is the city threshold. In an unwalled settlement continue a peripheral road
// onto a short walkable approach, without building any permanent extra roads.
export function arrivals(w: World) {
  const r = services(w)
  const visitors: Resident[] = []
  const duration = balance.stepMs / 1000
  const roads = [...r.grid.values()].filter(
    (b) => b.kind === 'road' && !b.span && b.pavement === undefined,
  )
  function approach(dest: Building) {
    const sorted = roads
      .map((b) => ({ b, d: r.path(dest, b).steps }))
      .filter((a) => Number.isFinite(a.d))
      .sort((a, b) => Number(!!b.b.gate) - Number(!!a.b.gate) || b.d - a.d)
    const start = sorted[0]?.b ?? r.access(dest)[0]
    if (!start) return []
    const path = r.path(dest, start, true).route
    if (!path.length || start.gate) return path
    const dir = path[1] ? [start.x - path[1].x, start.z - path[1].z] : steps[start.turn]
    if (dir[0] && dir[1]) return path
    for (let i = 1; i <= 5; i++) {
      const next: Building = {
        kind: 'road',
        x: start.x + dir[0] * i,
        z: start.z + dir[1] * i,
        turn: start.turn,
      }
      if (r.grid.has(key(next.x, next.z)) || validate([], { gold: Infinity }, next)) break
      path.unshift(next)
    }
    return path
  }
  function add(
    target: Building,
    journey: NonNullable<Resident['journey']>,
    route = approach(target),
  ) {
    if (!route.length) return
    const start = (visitors.length % 3) * 0.35
    const walk = duration - start - (journey === 'merchant' ? 2 : 1.2)
    visitors.push({
      id: w.people + visitors.length,
      age: 'adult',
      journey,
      home: target,
      job: target,
      duration,
      legs: [{ route, target, start, walk, purpose: journey === 'settler' ? 'home' : 'work' }],
    })
  }
  const houses = r.houses.filter((h) => r.linked.has(h))
  for (let i = w.people; i < r.nextPeople && houses.length; i++)
    add(houses[i % houses.length], 'settler')
  for (const depot of r.visitors) add(depot, 'merchant')
  for (const { fort, route } of r.training.values()) add(fort, 'recruit', route)
  const assigned = new Set(
    residents(w)
      .filter((p) => p.haul)
      .map((p) => p.job),
  )
  for (const [job, haul] of r.routes) {
    if (haul.length < 2 || assigned.has(job)) continue
    visitors.push({
      id: w.people + visitors.length,
      age: 'adult',
      journey: 'carrier',
      job,
      home: job,
      haul,
      legs: [],
      duration: 0,
    })
  }
  return visitors
}
