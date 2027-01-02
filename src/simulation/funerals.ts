import { balance, key, specs, type Building } from '../data/game'
import { years, type Citizen } from './life'
import type { district } from './population'
import type { World } from './world'

export type Memorial = Pick<Citizen, 'id' | 'home' | 'spouse'> & { age: number }
export type Pending = Memorial & { procession?: { route: string; start: number } }
export type Rite = {
  dead: Memorial
  home: Building
  route: Building[]
  start: number
  signature: string
  walk: number
  duration: number
}
const address = (b: Building) => key(b.x, b.z)
const tick = balance.stepMs / 1000
const capacity = specs.necropolis.capacity

// Reserve one grave per procession. A changed road must be traversed anew.
export function funerals(w: World, net: ReturnType<typeof district>) {
  const result = new Map<Building, Rite>()
  if (!w.waiting.length) return result
  const sites = [...net.active].filter(
    (b) => b.kind === 'necropolis' && (w.burials[address(b)]?.length ?? 0) < capacity,
  )
  if (!sites.length) return result
  const homes = new Map(net.houses.map((h) => [address(h), h]))
  const fallback = net.houses.find((h) => net.linked.has(h))
  // Keep a procession on its reserved route if another site becomes free.
  const queue = w.waiting.filter((m) => m.procession).concat(w.waiting.filter((m) => !m.procession))
  for (const dead of queue) {
    if (result.size === sites.length) break
    const relative = () =>
      w.census.people.find((p) => p.id === dead.spouse || p.parents?.includes(dead.id))
    const home = homes.get(dead.home) ?? homes.get(relative()?.home ?? NaN) ?? fallback
    if (!home || !net.linked.has(home)) continue
    let nearest: Building | undefined
    let distance = Infinity
    for (const site of sites) {
      if (result.has(site)) continue
      const steps = net.path(site, home).steps
      if (Number.isFinite(steps) && dead.procession?.route.startsWith(address(site) + '/')) {
        nearest = site
        break
      }
      if (steps < distance) {
        nearest = site
        distance = steps
      }
    }
    if (!nearest) continue
    const { route } = net.path(nearest, home, true)
    const signature = [address(nearest), address(home), ...route.map(address)].join('/')
    const start = dead.procession?.route === signature ? dead.procession.start : w.cycle * tick
    const walk = (route.length - 1) / 0.48
    const duration = Math.ceil((20 + walk * 2) / tick) * tick
    result.set(nearest, { dead, home, route, signature, start, walk, duration })
  }
  return result
}

export function settleFunerals(w: World, rites: Map<Building, Rite>, deaths: Citizen[]) {
  if (!rites.size && !deaths.length && !w.waiting.some((m) => m.procession)) return
  const active = new Map([...rites].map(([site, r]) => [r.dead.id, { site, ...r }]))
  const waiting: Pending[] = []
  for (const pending of w.waiting) {
    const { id, age, home, spouse } = pending
    const dead = { id, age, home, spouse }
    const rite = active.get(id)
    if (!rite) waiting.push(dead)
    else if (w.cycle * tick < rite.start + rite.duration)
      waiting.push({ ...dead, procession: { start: rite.start, route: rite.signature } })
    else {
      const site = address(rite.site)
      w.burials = { ...w.burials, [site]: [...(w.burials[site] ?? []), dead] }
    }
  }
  for (const p of deaths)
    waiting.push({ id: p.id, home: p.home, age: years(p, w.cycle), spouse: p.spouse })
  w.waiting = waiting
}

export function validMemorials(w: World) {
  if (
    !Array.isArray(w.waiting) ||
    !w.burials ||
    typeof w.burials !== 'object' ||
    Array.isArray(w.burials)
  )
    return false
  const ids = new Set([...w.census.people, ...w.census.incoming].map((p) => p.id))
  const valid = (m: Memorial) => {
    if (
      !Number.isSafeInteger(m?.id) ||
      m.id < 0 ||
      m.id >= w.census.nextId ||
      ids.has(m.id) ||
      !Number.isSafeInteger(m.home) ||
      !Number.isSafeInteger(m.age) ||
      m.age < 72 ||
      (m.spouse !== undefined &&
        (!Number.isSafeInteger(m.spouse) ||
          m.spouse < 0 ||
          m.spouse >= w.census.nextId ||
          m.spouse === m.id))
    )
      return false
    ids.add(m.id)
    return true
  }
  if (
    !w.waiting.every(
      (m) =>
        valid(m) &&
        (m.procession === undefined ||
          (typeof m.procession?.route === 'string' &&
            Number.isFinite(m.procession.start) &&
            m.procession.start >= 0 &&
            m.procession.start <= w.cycle * tick)),
    )
  )
    return false
  const sites = new Set(
    w.buildings.filter((b) => b.kind === 'necropolis').map((b) => String(address(b))),
  )
  for (const [id, graves] of Object.entries(w.burials)) {
    if (
      !sites.has(id) ||
      !Array.isArray(graves) ||
      graves.length > capacity ||
      !graves.every(valid)
    )
      return false
  }
  return ids.size === w.census.deaths + w.census.people.length + w.census.incoming.length
}
