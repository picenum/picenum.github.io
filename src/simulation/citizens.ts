import type { Rite } from './funerals'
import { stage, years } from './life'
import {
  balance,
  workshopKinds,
  danger,
  center,
  key,
  specs,
  type Building,
  type Kind,
} from '../data/game'
import { services } from './services'
import type { World } from './world'

type Visit =
  | 'funeral'
  | 'perform'
  | 'offering'
  | 'extinguish'
  | 'talk'
  | 'bathe'
  | 'care'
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
  mourning?: number
  sync?: number
  seat?: number
  partner?: number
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
const schedules = new WeakMap<ReturnType<typeof services>, Resident[]>()

export const festival = 96
export function ritual(time: number) {
  const phase = time % 48
  return phase >= 12 && phase < 27
}

export function procession(site: Building, rite: Rite, seat: number) {
  const { home, route, walk, start: sync, duration, dead } = rite
  const start = 3 + seat * 0.62
  const legs: Leg[] = [
    { purpose: 'home', route: [route[0]], target: home, walk: 0, start: 0 },
    { purpose: 'funeral', route, target: site, walk, start },
    { purpose: 'home', route: [...route].reverse(), target: home, walk, start: start + walk + 12 },
  ]
  return { mourning: dead.id, seat, sync, duration, legs }
}

export function residents(w: World): Resident[] {
  const r = services(w)
  const saved = schedules.get(r)
  if (saved) return saved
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
  const homesById = new Map(homes.map((h) => [key(h.x, h.z), h]))
  let employed = 0
  const audience = new Map<Building, number>()
  const venues = new Map<Building, Building[]>()
  for (const [venue, troupe] of r.companies) {
    if (!venues.has(troupe)) venues.set(troupe, [])
    venues.get(troupe)!.push(venue)
  }
  const round = Math.floor((w.cycle * balance.stepMs) / 1000 / festival)
  const companies = new Map(
    [...venues].map(([troupe, options]) => [troupe, options[round % options.length]]),
  )
  const people = w.census.people
    .filter((p) => years(p, w.cycle) >= 4)
    .map((citizen): Resident => {
      const { id } = citizen
      const age = stage(citizen, w.cycle)
      const home = homesById.get(citizen.home) ?? homes[id % homes.length]
      const { job, rank } = age === 'adult' ? (jobs[employed++] ?? {}) : {}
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
      const mission = job && r.brigade.missions.get(job)
      if (mission) {
        const { house, well, out, back, fetch, carry, start } = mission
        return {
          id,
          home,
          job,
          age,
          sync: start,
          legs: [
            { purpose: 'water', route: out, target: well, start: 0, walk: fetch },
            { purpose: 'extinguish', route: back, target: house, start: fetch + 3, walk: carry },
          ],
          duration: fetch + carry + 12,
        }
      }
      const work =
        job?.kind === 'field' && r.access(job).length ? job : job && (r.growers.get(job) ?? job)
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
      if (job?.kind === 'temple' && rank === 0) {
        const door = r.access(job)[0]
        return {
          id,
          home,
          age,
          job,
          sync: 0,
          duration: 48,
          legs: [
            { purpose: 'offering', target: job, route: [door], start: 0, walk: 0 },
            { purpose: 'work', target: job, route: [door], start: 29, walk: 0 },
          ],
        }
      }
      // A company and its audience use one clock. Walk there, stay through the
      // same act, and retrace the same road before the next performance.
      const actor = job?.kind === 'actors'
      const venue = actor
        ? companies.get(job)
        : !job
          ? [...companies.values()].find(
              (b) => (audience.get(b) ?? 0) < 20 && r.customers.get(b)?.includes(home),
            )
          : undefined
      if (venue) {
        const origin = actor ? job : home
        const path = r.path(venue, origin, true).route
        if (path.length) {
          const seat = actor ? rank! : (audience.get(venue) ?? 0)
          if (!actor) audience.set(venue, seat + 1)
          const walk = (path.length - 1) / (age === 'elder' ? 0.55 : 0.72)
          const leave = Math.max(2, 44 - walk - 5 - (seat % 6))
          return {
            id,
            home,
            job,
            age,
            seat,
            sync: 0,
            duration: festival,
            legs: [
              {
                purpose: actor ? 'work' : 'home',
                target: origin,
                route: [path[0]],
                walk: 0,
                start: 0,
              },
              {
                purpose: actor ? 'perform' : 'show',
                target: venue,
                route: path,
                walk,
                start: leave,
              },
              {
                purpose: actor ? 'work' : 'home',
                target: origin,
                route: [...path].reverse(),
                walk,
                start: 57 + (seat % 5),
              },
            ],
          }
        }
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
      if (work) visit(work, 'work', 9)
      if (job && (job.kind === 'watch' || job.kind === 'engineers')) {
        const risk = job.kind === 'watch' ? 'fire' : 'wear'
        const score = (b: Building) =>
          Math.max(
            w.conditions[key(b.x, b.z)]?.[risk] ?? 0,
            risk === 'fire' ? (w.districts[key(b.x, b.z)]?.crime ?? 0) : 0,
          )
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
          if (options.length) visit(options[id % options.length], purpose, 2.4)
        }
        if (age === 'child') outing('study', 'library')
        if (id % 2) outing('water', 'well')
        outing('shopping', 'market')
        if (age === 'adult') outing('supplies', 'shop')
        if (!(id % 2)) outing('water', 'well')
        if (age !== 'child') outing('meal', 'tavern')
        if (r.bathed.has(home)) outing('bathe', 'baths')
        if ((w.conditions[key(home.x, home.z)]?.illness ?? 0) > 30) outing('care', 'clinic')
        outing('prayer', 'temple', 'shrine')
        outing('meeting', 'plaza', 'forum')
      }
      visit(start, 'home', 1.7)
      if (legs.length) legs.at(-1)!.target = home
      const sync =
        citizen.arrived === undefined ? undefined : (citizen.arrived * balance.stepMs) / 1000 + 0.85
      return { age, id, home, job, legs, duration, sync }
    })
  if (r.funerals.size) {
    const family = new Map(w.census.people.map((p) => [p.id, p]))
    for (const [site, rite] of r.funerals) {
      const priority = (p: Resident) =>
        p.id === rite.dead.spouse
          ? 0
          : family.get(p.id)?.parents?.includes(rite.dead.id)
            ? 1
            : p.home === rite.home
              ? 2
              : 3
      const mourners = people
        .filter(
          (p) =>
            p.seat === undefined &&
            p.rank === undefined &&
            !p.haul &&
            p.job?.kind !== 'tower' &&
            (!p.job || !r.brigade.missions.has(p.job)) &&
            p.legs[0]?.purpose !== 'offering' &&
            (p.home === rite.home || Number.isFinite(r.path(rite.home, p.home).steps)),
        )
        .sort((a, b) => priority(a) - priority(b) || a.id - b.id)
        .slice(0, 4)
      mourners.forEach((p, i) => Object.assign(p, procession(site, rite, i + 1)))
    }
  }
  // Neighbours share a stop and wait for each other. Keep both return
  // routes intact and stagger meetings between pairs.
  const waiting = new Map<Building, Resident>()
  for (const p of people) {
    if (p.journey || p.seat !== undefined || p.haul || p.rank !== undefined || p.job) continue
    const leg =
      p.legs.find((l) => l.purpose === 'meeting') ?? p.legs.find((l) => l.purpose === 'shopping')
    if (!leg) continue
    const other = waiting.get(leg.target)
    if (!other) {
      waiting.set(leg.target, p)
      continue
    }
    waiting.delete(leg.target)
    const shared = other.legs.find((l) => l.target === leg.target)!
    const meet = Math.max(leg.start + leg.walk, shared.start + shared.walk)
    const period =
      meet +
      Math.max(p.duration - leg.start - leg.walk, other.duration - shared.start - shared.walk) +
      6
    for (const [person, stop, partner] of [
      [p, leg, other],
      [other, shared, p],
    ] as const) {
      const delay = meet - stop.start - stop.walk
      for (const l of person.legs) if (l.start > stop.start) l.start += 5
      stop.purpose = 'talk'
      person.partner = partner.id
      person.sync = delay - ((other.id * 7.147) % period)
      person.duration = period
    }
  }
  schedules.set(r, people)
  return people
}

export function activity(person: Resident, time: number) {
  const { id, duration, legs } = person
  if (!legs.length) return null
  const local = time - (person.sync ?? -id * 7.147)
  const t =
    person.mourning !== undefined || person.journey || legs[1]?.purpose === 'extinguish'
      ? Math.max(0, Math.min(local, duration))
      : ((local % duration) + duration) % duration
  let i = legs.length - 1
  while (i > 0 && legs[i].start > t) i--
  const { route, walk, start, purpose, target } = legs[i]
  const moving = t - start < walk
  const u = moving ? (Math.max(0, t - start) / walk) * (route.length - 1) : route.length - 1
  const a = route[Math.floor(u)],
    b = route[Math.min(Math.floor(u) + 1, route.length - 1)]
  const end = legs[i + 1]?.start ?? duration
  const rest = t - start - walk
  const accessTime =
    purpose === 'extinguish'
      ? 1.3
      : person.journey
        ? 1
        : Math.min(
            (end - start - walk) * 0.4,
            target.kind === 'theater' ? 3.5 : target.kind === 'well' ? 0.85 : 2.2,
          )
  const returning = !person.journey && end - t < accessTime
  const approach =
    legs.length === 1 && purpose === 'work'
      ? 1
      : Math.max(0, Math.min(1, rest / accessTime, person.journey ? 1 : (end - t) / accessTime))
  const c = center(target)
  const angle = moving
    ? Math.atan2(b.x - a.x, b.z - a.z)
    : Math.atan2(c.x - a.x - 0.5, c.z - a.z - 0.5)
  return {
    target,
    approach,
    returning,
    seat: person.seat,
    partner: person.partner,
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
  if (r.funerals.size && residents(w).find((p) => p.id === id)?.mourning !== undefined)
    return 'mourning'
  const crisis = r.emergencies.get(h)
  if (crisis) return crisis
  if ((w.districts[key(h.x, h.z)]?.crime ?? 0) >= 70) return 'crime'
  if (!r.served.has(h)) return 'water'
  if (!r.food.has(h)) return 'food'
  if (r.paid < r.wages && residents(w).find((p) => p.id === id)?.job) return 'pay'
  if (c && c.fire > 65) return 'risk'
  if (c && c.wear > 65) return 'cracks'
  if (c && c.illness > 55) return 'sick'
  if (w.policy.tax === 2) return 'tax'
  if (!r.guarded.has(h) && w.cycle % danger.raidPeriod >= danger.raidPeriod - 7) return 'defense'
  const choices = ['market', 'happy'] as const
  const topics: Array<'market' | 'happy' | 'bath' | 'variety' | 'library' | 'show'> = [...choices]
  if (r.culture.theater.has(h)) topics.push('show')
  if (r.culture.library.has(h)) topics.push('library')
  if (r.bathed.has(h)) topics.push('bath')
  if (r.varied.has(h)) topics.push('variety')
  return topics[(id + Math.floor(w.cycle / 4)) % topics.length]
}
