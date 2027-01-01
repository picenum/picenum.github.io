import { entry } from './entry'
import { balance, type Building } from '../data/game'
import { services } from './services'
import type { World } from './world'
import { residents, type Resident } from './citizens'

export function arrivals(w: World) {
  const r = services(w)
  const visitors: Resident[] = []
  const duration = balance.stepMs / 1000
  function add(
    target: Building,
    journey: NonNullable<Resident['journey']>,
    route = entry(r, target),
    trip?: (typeof r.population.settlers)[number],
  ) {
    if (!route.length) return
    const start = (visitors.length % 3) * 0.35
    const walk = (trip?.duration ?? duration) - start - (journey === 'merchant' ? 2 : 1.2)
    visitors.push({
      id: trip?.id ?? r.population.next.nextId + visitors.length,
      age: 'adult',
      journey,
      home: target,
      job: target,
      duration: trip?.duration ?? duration,
      sync: trip ? -trip.elapsed : undefined,
      legs: [{ route, target, start, walk, purpose: journey === 'settler' ? 'home' : 'work' }],
    })
  }
  for (const p of r.population.settlers) add(p.home, 'settler', p.route, p)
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
      id: r.population.next.nextId + visitors.length,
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
