import { workshopKinds, danger, center, key, specs, type Building, type Kind } from '../data/game'
import { services } from './services'
import type { World } from './world'

type Visit =
  | 'perform'
  | 'wall'
  | 'meal'
  | 'study'
  | 'work'
  | 'patrol'
  | 'water'
  | 'supplies'
  | 'shopping'
  | 'show'
  | 'prayer'
  | 'meeting'
  | 'home'
type Leg = { route: Building[]; start: number; walk: number; target: Building; purpose: Visit }
export type Resident = {
  age: 'child' | 'elder' | 'adult'
  journey?: 'carrier' | 'recruit' | 'merchant' | 'settler'
  id: number
  home: Building
  job?: Building
  legs: Leg[]
  duration: number
  haul?: Building[]
  rank?: number
}
const schedules = new WeakMap<World, Resident[]>()

export function residents(w: World): Resident[] {
  const saved = schedules.get(w)
  if (saved) return saved
  const r = services(w)
  const jobs: { job: Building; rank: number }[] = []
  for (const job of r.regiments)
    for (let rank = 0; rank < r.garrisons[key(job.x, job.z)]; rank++) jobs.push({ job, rank })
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
  // Three working-age residents per five, matching district workforce.
  const people = Array.from({ length: w.people }, (_, id): Resident => {
    const home = homes[id % homes.length]
    const age = id % 5 === 3 ? 'child' : id % 5 === 4 ? 'elder' : 'adult'
    const { job, rank } = age === 'adult' ? (jobs[Math.floor(id / 5) * 3 + (id % 5)] ?? {}) : {}
    const soldier = job && r.regiments.has(job)
    const legs: Leg[] = []
    let duration = 0
    if (job?.kind === 'tower') {
      const route = r.walks.get(job)!
      const walk = (route.length - 1) / 0.58
      return {
        id,
        home,
        job,
        age,
        legs: [{ purpose: 'wall', route, target: job, walk, start: 0 }],
        duration: walk + 2,
      }
    }
    if (soldier) return { age, id, home, job, legs, duration, rank }
    const work = job && (r.growers.get(job) ?? job)
    const start = (work && r.path(work, home, true).route[0]) || r.access(home)[0]
    let current = start
    function visit(target: Building, purpose: Visit, wait: number) {
      const route = r.path(target, current, true).route
      if (!route.length) return
      const walk =
        (route.length - 1) /
        (age === 'elder' ? 0.38 : age === 'child' ? 0.84 : 0.52 + 0.06 * (id % 4))
      legs.push({ target, route, purpose, walk, start: duration })
      duration += walk + wait
      current = route.at(-1)!
    }
    const route = job && r.routes.get(job)
    if (job && route && route.length >= 2 && rank === specs[job.kind].jobs - 1)
      return { age, id, job, home, haul: route, legs: [], duration: 0 }
    const artisan = work && workshopKinds.includes(work.kind)
    if (work && artisan && rank === 0 && r.access(work).length) {
      // The master works on site while the second worker travels between home and workshop.
      const station = r.access(work)[0]
      return {
        id,
        home,
        job,
        age,
        legs: [{ purpose: 'work', route: [station], target: job ?? work, walk: 0, start: 0 }],
        duration: 8,
      }
    }
    if (job?.kind === 'actors') {
      const stage = [...r.performances.keys()].find(
        (b) => r.path(job, b).steps <= specs.actors.capacity,
      )
      if (stage) visit(stage, 'perform', 8)
    }
    if (work) visit(work, 'work', 6)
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
              : r.customers.get(b)?.includes(home) || r.clothSales.get(b)?.includes(home),
          )
        if (options.length)
          visit(options[id % options.length], purpose, purpose === 'show' ? 5 : 2.4)
      }
      if (age === 'child') outing('study', 'school', 'library')
      if (id % 2) outing('water', 'well')
      outing('shopping', 'market')
      if (age === 'adult') outing('supplies', 'shop')
      if (!(id % 2)) outing('water', 'well')
      if (age !== 'child') outing('meal', 'tavern')
      outing('prayer', 'temple', 'shrine')
      outing('meeting', 'plaza', 'forum')
      outing('show', 'theater', 'odeon')
    }
    visit(start, 'home', 1.7)
    legs.at(-1)!.target = home
    return { age, id, home, job, legs, duration }
  })
  schedules.set(w, people)
  return people
}

export function activity(person: Resident, time: number) {
  const { id, duration, legs } = person
  if (!legs.length) return null
  const t = person.journey ? Math.max(0, Math.min(time, duration)) : (time + id * 7.147) % duration
  let i = legs.length - 1
  while (i > 0 && legs[i].start > t) i--
  const { route, walk, start, purpose, target } = legs[i]
  const moving = t - start < walk
  const u = moving ? (Math.max(0, t - start) / walk) * (route.length - 1) : route.length - 1
  const a = route[Math.floor(u)],
    b = route[Math.min(Math.floor(u) + 1, route.length - 1)]
  const end = legs[i + 1]?.start ?? duration
  const rest = t - start - walk
  const approach =
    legs.length === 1 && purpose === 'work'
      ? 1
      : Math.max(0, Math.min(1, rest / 0.8, person.journey ? 1 : (end - t) / 0.8))
  const c = center(target)
  const angle = moving
    ? Math.atan2(b.x - a.x, b.z - a.z)
    : Math.atan2(c.x - a.x - 0.5, c.z - a.z - 0.5)
  return {
    target,
    approach,
    rest,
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
