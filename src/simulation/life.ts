import { balance, bedsPerLevel, key, type Building } from '../data/game'
import { grow } from './population'

export const year = 6
// Identity survives changes of address, profession and generation.
export const sexOf = (id: number) => (id % 2 ? 'male' : 'female')
type Incoming = { id: number; home: number; start: number; route: string }
export type Citizen = {
  id: number
  born: number
  home: number
  spouse?: number
  parents?: [number, number]
  lastBirth?: number
  arrived?: number
}
export const years = (p: Citizen, cycle: number) => Math.floor((cycle - p.born) / year)
export function stage(p: Citizen, cycle: number) {
  const age = years(p, cycle)
  return age < 18 ? 'child' : age < 60 ? 'adult' : 'elder'
}
const address = (b: Building) => key(b.x, b.z)
export function founders(buildings: Building[], count = 16) {
  const homes = buildings.filter((b) => b.kind === 'house')
  const people = Array.from({ length: count }, (_, id): Citizen => {
    const age = [23, 26, 38, 7, 60][id % 5] + ((Math.floor(id / 5) * 7) % 10)
    return {
      id,
      home: address(homes[Math.floor(id / 4) % homes.length]),
      born: -age * year - (id % year),
    }
  })
  return { people, incoming: [] as Incoming[], nextId: count, births: 0, deaths: 0, weddings: 0 }
}
type Census = ReturnType<typeof founders>
export function validCensus(c: Census, cycle: number) {
  if (
    !Array.isArray(c?.people) ||
    ![c.nextId, c.births, c.deaths, c.weddings].every((n) => Number.isSafeInteger(n) && n >= 0)
  )
    return false
  if (
    !Array.isArray(c.incoming) ||
    !c.incoming.every(
      (p) =>
        Number.isInteger(p?.id) &&
        p.id >= 0 &&
        p.id < c.nextId &&
        Number.isInteger(p.home) &&
        Number.isSafeInteger(p.start) &&
        p.start >= 0 &&
        p.start <= cycle &&
        typeof p.route === 'string',
    )
  )
    return false
  if (
    new Set([...c.people, ...c.incoming].map((p) => p?.id)).size !==
    c.people.length + c.incoming.length
  )
    return false
  const byId = new Map(c.people.map((p) => [p?.id, p]))
  return (
    byId.size === c.people.length &&
    c.people.every(
      (p) =>
        p &&
        Number.isSafeInteger(p.id) &&
        p.id >= 0 &&
        p.id < c.nextId &&
        Number.isSafeInteger(p.born) &&
        p.born <= cycle &&
        Number.isSafeInteger(p.home) &&
        (p.spouse === undefined || (p.spouse !== p.id && byId.get(p.spouse)?.spouse === p.id)) &&
        (p.arrived === undefined ||
          (Number.isInteger(p.arrived) && p.arrived <= cycle && p.arrived >= 0)) &&
        (p.lastBirth === undefined ||
          (Number.isSafeInteger(p.lastBirth) && p.lastBirth <= cycle)) &&
        (p.parents === undefined ||
          (Array.isArray(p.parents) &&
            p.parents.length === 2 &&
            p.parents[0] !== p.parents[1] &&
            p.parents.every((n) => Number.isSafeInteger(n) && n >= 0 && n < p.id))),
    )
  )
}

// Resolve family changes before allocating the remaining beds to immigrants.
export function nextCensus(
  current: Census,
  cycle: number,
  levels: Map<Building, number>,
  food: Set<Building>,
  happiness: number,
  approach: (home: Building) => Building[],
) {
  const deceased: Citizen[] = []
  const now = cycle + 1
  const rooms = new Map(
    [...levels].filter(([, n]) => n > 0).map(([b, n]) => [address(b), bedsPerLevel * n]),
  )
  const beds = [...rooms.values()].reduce((a, b) => a + b, 0)
  const fed = food.size > 0 && food.size * 2 >= levels.size
  const next = {
    ...current,
    incoming: [] as Incoming[],
    people: current.people
      .filter((p) => {
        if (years(p, now) < 72 + ((p.id * 13) % 17)) return true
        deceased.push(p)
        return false
      })
      .map((p) => ({ ...p })),
  }
  const people = next.people
  next.deaths += current.people.length - people.length
  const target = grow(people.length, beds, fed, happiness)
  if (people.length > target) {
    const index = people.findIndex(
      (p) =>
        !rooms.has(p.home) || (!p.parents && p.spouse === undefined && stage(p, now) !== 'adult'),
    )
    people.splice(index < 0 ? people.length - 1 : index, 1)
  }
  const living = new Map(people.map((p) => [p.id, p]))
  function vacant() {
    let available: number | undefined
    let best = 0
    for (const [id, n] of rooms)
      if (n > best) {
        available = id
        best = n
      }
    return available
  }
  const space = (id: number) => rooms.get(id) ?? 0
  for (const p of people) {
    if (p.spouse !== undefined && !living.has(p.spouse)) delete p.spouse
    if (space(p.home) <= 0) p.home = vacant() ?? p.home
    rooms.set(p.home, space(p.home) - 1)
  }
  // Never match parents, siblings or existing partners.
  if (now % 3 === 0) {
    const singles = people.filter(
      (p) => p.spouse === undefined && stage(p, now) === 'adult' && rooms.has(p.home),
    )
    for (const a of singles) {
      const b = singles.find(
        (b) =>
          sexOf(a.id) !== sexOf(b.id) &&
          Math.abs(years(a, now) - years(b, now)) <= 14 &&
          !a.parents?.includes(b.id) &&
          !b.parents?.includes(a.id) &&
          !a.parents?.some((id) => b.parents?.includes(id)) &&
          (a.home === b.home || space(a.home) > 0 || space(b.home) > 0),
      )
      if (!b) continue
      if (a.home !== b.home) {
        const [move, stay] = space(a.home) > 0 ? [b, a] : [a, b]
        rooms.set(move.home, space(move.home) + 1)
        move.home = stay.home
        rooms.set(move.home, space(move.home) - 1)
      }
      a.spouse = b.id
      b.spouse = a.id
      next.weddings++
      break
    }
  }
  const homes = new Map([...levels.keys()].map((h) => [address(h), h]))
  const settlers: {
    id: number
    home: Building
    route: Building[]
    elapsed: number
    duration: number
  }[] = []
  const tick = balance.stepMs / 1000
  function travel(dest: number, prior?: Incoming) {
    const home = homes.get(dest)
    if (!home || space(dest) <= 0) return false
    const route = approach(home)
    if (!route.length) return false
    const signature = route.map(address).join('/')
    const start = prior?.route === signature ? prior.start : cycle
    const elapsed = (cycle - start) * tick
    const duration = Math.max(1, Math.ceil(((route.length - 1) / 1.06 + 1.6) / tick)) * tick
    const id = prior?.id ?? next.nextId++
    rooms.set(dest, space(dest) - 1)
    settlers.push({ id, home, route, elapsed, duration })
    if (elapsed + tick >= duration)
      people.push({ id, arrived: now, born: now - (19 + ((id * 7) % 29)) * year, home: dest })
    else next.incoming.push({ id, home: dest, start, route: signature })
    return true
  }
  for (const p of current.incoming) travel(p.home, p)
  const count = () => people.length + next.incoming.length
  // A death can open a bed on any tick. Do not let new arrivals take
  // every vacancy between annual birth checks. Honour trips already begun.
  const children = people.filter((p) => stage(p, now) === 'child').length
  if (fed && happiness >= 60 && now >= year && count() < target && children * 3 < target) {
    const supplied = new Set([...food].map(address))
    for (const a of people) {
      const b = a.spouse === undefined ? undefined : living.get(a.spouse)
      if (
        !b ||
        a.id > b.id ||
        a.home !== b.home ||
        !supplied.has(a.home) ||
        Math.max(years(a, now), years(b, now)) > 49 ||
        now - Math.max(a.lastBirth ?? -Infinity, b.lastBirth ?? -Infinity) < 3 * year
      )
        continue
      if (space(a.home) <= 0) {
        // A single adult can move into another vacant home in town,
        // keeping a newborn together with both parents.
        const dest = vacant()
        const lodger = people.find(
          (p) => p.home === a.home && p.spouse === undefined && stage(p, now) !== 'child',
        )
        if (dest === undefined || !lodger) continue
        lodger.home = dest
        rooms.set(dest, space(dest) - 1)
        rooms.set(a.home, space(a.home) + 1)
      }
      rooms.set(a.home, space(a.home) - 1)
      people.push({ id: next.nextId++, born: now, home: a.home, parents: [a.id, b.id] })
      a.lastBirth = b.lastBirth = now
      next.births++
      break
    }
  }
  while (count() < target) {
    const home = vacant()
    if (home === undefined || !travel(home)) break
  }
  return { next, settlers, deceased }
}
