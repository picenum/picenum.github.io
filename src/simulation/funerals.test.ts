import { expect, it } from 'vitest'
import { balance, key, specs, type Building } from '../data/game'
import { compatible } from '../persistence/save'
import { advance, start } from './world'
import { year } from './life'
import { services } from './services'
import { activity, residents, thought } from './citizens'
import { place } from './construction'
import { demolish, useGame } from '../ui/store'

const site: Building = { kind: 'necropolis', x: 1, z: 3, turn: 6 }
const id = key(site.x, site.z)
const tick = balance.stepMs
function town() {
  const w = start()
  expect(place(w.buildings, w.stock, { ...site })).toBe(true)
  w.census.people[0].born = 1 - 72 * year
  w.census.people[0].spouse = 1
  w.census.people[1].spouse = 0
  w.census.people[3].parents = [0, 1]
  advance(w, tick)
  return w
}
it('porta la famiglia dalla casa alla necropoli e salva il corteo senza duplicare la sepoltura', () => {
  const w = town()
  expect(w.waiting[0]).toMatchObject({ id: 0, age: 72, spouse: 1 })
  const net = services(w)
  const [b, r] = [...net.funerals][0]
  expect(net.access(r.home)).toContain(r.route[0])
  expect(net.access(b)).toContain(r.route.at(-1))
  const mourners = residents(w)
    .filter((p) => p.mourning === 0)
    .sort((a, b) => a.seat! - b.seat!)
  expect(mourners.map((p) => p.id).slice(0, 2)).toEqual([1, 3])
  for (const p of mourners) {
    expect(activity(p, r.start + r.walk + 9)).toMatchObject({
      purpose: 'funeral',
      target: b,
      approach: 1,
    })
    expect(thought(w, p.id, p.home)).toBe('mourning')
  }
  advance(w, tick)
  const saved = structuredClone(w)
  expect(compatible(saved)).toBe(true)
  expect([...services(saved).funerals.values()][0].start).toBe(r.start)
  advance(saved, r.duration * 1000)
  expect(saved.waiting).toHaveLength(0)
  expect(saved.burials[id]).toHaveLength(1)
  expect(saved.burials[id][0]).toMatchObject({ id: 0, age: 72 })
  expect(compatible(saved)).toBe(true)
  saved.waiting.push(saved.burials[id][0])
  expect(compatible(saved)).toBe(false)
})
it('sospende il corteo quando perde la strada e recupera le salme alla demolizione', () => {
  const w = town()
  advance(w, tick)
  const roads = w.buildings
  w.buildings = roads.filter((b) => b.kind !== 'road' || b.z < 3)
  advance(w, 10 * tick)
  expect(w.waiting[0].procession).toBeUndefined()
  expect(services(w).funerals.size).toBe(0)
  w.buildings = roads
  advance(w, 8 * tick)
  expect(w.burials[id]?.[0].id).toBe(0)
  useGame.setState({ world: w, selected: roads.at(-1), removing: true, tree: null })
  demolish()
  const next = useGame.getState().world
  expect(next.burials[id]).toBeUndefined()
  expect(next.waiting[0].id).toBe(0)
  expect(compatible(next)).toBe(true)
})
it('una necropoli piena non accetta un altro corteo e gli emigrati non entrano nel registro', () => {
  const w = town()
  const n = specs.necropolis.capacity
  w.burials[id] = Array.from({ length: n }, () => ({ id: w.census.nextId++, age: 77, home: 0 }))
  w.census.deaths += n
  advance(w, 6 * tick)
  expect(w.waiting[0].id).toBe(0)
  expect(compatible(w)).toBe(true)
  expect(services(w).funerals.size).toBe(0)
  const empty = start()
  empty.buildings = []
  advance(empty, tick)
  expect(empty.census.people.length).toBeLessThan(16)
  expect(empty.waiting).toHaveLength(0)
})
it('conserva il posto prenotato anche quando termina un altro corteo', () => {
  const w = town()
  const other: Building = { kind: 'necropolis', x: -3, z: 3, turn: 2 }
  w.buildings.push(other)
  w.census.people.find((p) => p.id === 1)!.born = 2 - 85 * year
  advance(w, tick)
  const rites = [...services(w).funerals]
  expect(rites).toHaveLength(2)
  const [secondSite, second] = rites.find(([, rite]) => rite.dead.id === 1)!
  const [firstSite, first] = rites.find(([, rite]) => rite.dead.id === 0)!
  expect(firstSite).not.toBe(secondSite)
  expect(residents(w).filter((p) => p.mourning !== undefined)).toHaveLength(8)
  advance(w, first.duration * 1000 - tick)
  expect(w.burials[key(firstSite.x, firstSite.z)]?.[0].id).toBe(0)
  expect(services(w).funerals.get(secondSite)?.start).toBe(second.start)
})
