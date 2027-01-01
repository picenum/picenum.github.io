import { danger, center, key, specs, type Building, type Kind } from '../data/game'
import { services } from './services'
import type { World } from './world'

type Visit = 'work' | 'patrol' | 'water' | 'shopping' | 'show' | 'prayer' | 'meeting' | 'home'
type Leg = { route: Building[]; start: number; walk: number; target: Building; purpose: Visit }
type Resident = {
  id: number
  home: Building
  job?: Building
  legs: Leg[]
  duration: number
  rank?: number
}
const schedules = new WeakMap<World, Resident[]>()

export function residents(w: World): Resident[] {
  const saved = schedules.get(w)
  if (saved) return saved
  const r = services(w)
  const jobs: { job: Building; rank: number }[] = []
  const outlets = new Map<Kind, Building[]>()
  for (const b of r.active) {
    for (let rank = 0; rank < specs[b.kind].jobs; rank++) jobs.push({ job: b, rank })
    if (!r.blocked.has(b) && b.kind !== 'road') {
      if (!outlets.has(b.kind)) outlets.set(b.kind, [])
      outlets.get(b.kind)!.push(b)
    }
  }
  const homes = r.houses.filter((h) => r.linked.has(h))
  if (!homes.length) return []
  const people = Array.from({ length: w.people }, (_, id): Resident => {
    const home = homes[id % homes.length]
    const { job, rank } = jobs[id] ?? {}
    const soldier = job && r.regiments.has(job)
    const legs: Leg[] = []
    let duration = 0
    if (soldier) return { id, home, job, legs, duration, rank }
    const work = job && (r.growers.get(job) ?? job)
    const start = (work && r.path(work, home, true).route[0]) || r.access(home)[0]
    let current = start
    function visit(target: Building, purpose: Visit, wait: number) {
      const route = r.path(target, current, true).route
      if (!route.length) return
      const walk = (route.length - 1) / (0.52 + 0.06 * (id % 4))
      legs.push({ target, route, purpose, walk, start: duration })
      duration += walk + wait
      current = route.at(-1)!
    }
    if (work) visit(work, 'work', 3.5)
    if (job && (job.kind === 'watch' || job.kind === 'engineers')) {
      const risk = job.kind === 'watch' ? 'fire' : 'wear'
      const score = (b: Building) => w.conditions[key(b.x, b.z)]?.[risk] ?? 0
      const patrol = [...(r.customers.get(job) ?? [])]
      patrol.push(...patrol.splice(0, rank))
      patrol.sort((a, b) => score(b) - score(a))
      for (const h of patrol.slice(0, 6)) visit(h, 'patrol', 1.5)
      visit(job, 'work', 1)
    } else {
      function outing(purpose: Visit, ...kinds: Kind[]) {
        const options = kinds
          .flatMap((k) => outlets.get(k) ?? [])
          .filter((b) =>
            b.kind === 'well'
              ? r.path(b, home).steps <= specs.well.capacity
              : r.customers.get(b)?.includes(home),
          )
        if (options.length)
          visit(options[id % options.length], purpose, purpose === 'show' ? 5 : 2.4)
      }
      if (id % 2) outing('water', 'well')
      outing('shopping', 'market')
      if (!(id % 2)) outing('water', 'well')
      outing('prayer', 'temple', 'shrine')
      outing('meeting', 'plaza', 'forum')
      outing('show', 'theater', 'odeon')
    }
    visit(start, 'home', 1.7)
    legs.at(-1)!.target = home
    return { id, home, job, legs, duration }
  })
  schedules.set(w, people)
  return people
}

export function activity(person: Resident, time: number) {
  const { id, duration, legs } = person
  if (!legs.length) return null
  const t = (time + id * 7.147) % duration
  let i = legs.length - 1
  while (i > 0 && legs[i].start > t) i--
  const { route, walk, start, purpose, target } = legs[i]
  const moving = t - start < walk
  const u = moving ? ((t - start) / walk) * (route.length - 1) : route.length - 1
  const a = route[Math.floor(u)],
    b = route[Math.min(Math.floor(u) + 1, route.length - 1)]
  const c = center(target)
  const angle = moving
    ? Math.atan2(b.x - a.x, b.z - a.z)
    : Math.atan2(c.x - a.x - 0.5, c.z - a.z - 0.5)
  return {
    a,
    b,
    t: u % 1,
    moving,
    purpose,
    angle,
    carrying: moving ? legs[(i + legs.length - 1) % legs.length].purpose : purpose,
  }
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
