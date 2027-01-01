import { danger, key, specs, type Building } from '../data/game'
import { services } from './services'
import type { World } from './world'

export function residents(w: World) {
  const r = services(w)
  const jobs: Building[] = []
  for (const b of r.active) for (let j = 0; j < specs[b.kind].jobs; j++) jobs.push(b)
  const homes = r.houses.filter((h) => r.linked.has(h))
  if (!homes.length) return []
  const markets = [...r.active].filter((b) => b.kind === 'market')
  return Array.from({ length: w.people }, (_, id) => {
    const home = homes[id % homes.length]
    const job = jobs[id]
    const target = job ?? markets[id % markets.length] ?? homes[(id + 1) % homes.length]
    const route = r.path(r.growers.get(target) ?? target, home, true).route
    if (!route.length) route.push(r.access(home)[0])
    return { id, home, job, route }
  })
}
export function thought(w: World, id: number, h: Building) {
  const r = services(w),
    c = w.conditions[key(h.x, h.z)]
  const crisis = r.emergencies.get(h)
  if (crisis) return crisis
  if (!r.served.has(h)) return 'water'
  if (!r.food.has(h)) return 'food'
  if (r.paid < r.wages && id < r.jobs) return 'pay'
  if (c && c.fire > 65) return 'risk'
  if (c && c.wear > 65) return 'cracks'
  if (c && c.illness > 55) return 'sick'
  if (w.policy.tax === 2) return 'tax'
  if (!r.guarded.has(h) && w.cycle % danger.raidPeriod >= danger.raidPeriod - 7) return 'defense'
  const choices = ['market', 'happy'] as const
  const topics: Array<'market' | 'happy' | 'bath' | 'variety' | 'school' | 'show'> = [...choices]
  if (r.culture.odeon.has(h)) topics.push('show')
  if (r.culture.school.has(h)) topics.push('school')
  if (r.bathed.has(h)) topics.push('bath')
  if (r.varied.has(h)) topics.push('variety')
  return topics[(id + Math.floor(w.cycle / 4)) % topics.length]
}
