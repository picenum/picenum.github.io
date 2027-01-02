import { it, expect } from 'vitest'
import { balance, key, healthy, type Building } from '../data/game'
import { advance, start } from './world'
import { founders, stage, year, years } from './life'
import { economy } from './economy'
import { activity, residents, ritual } from './citizens'
import { arrivals } from './arrivals'
import { validate, foundation, rules } from './construction'
import { compatible } from '../persistence/save'

it('unisce una coppia, registra il figlio senza farlo arrivare dalla strada e conserva la genealogia', () => {
  const w = start()
  advance(w, (year - 1) * balance.stepMs)
  const a = w.census.people[0]
  expect(a.spouse).toBe(1)
  expect(w.census.people[1].spouse).toBe(a.id)
  expect(arrivals(w).some((p) => p.journey === 'settler')).toBe(false)
  advance(w, balance.stepMs)
  expect(w.census.births).toBe(1)
  const child = w.census.people.at(-1)!
  expect(child.parents).toEqual([0, 1])
  expect(child.home).toBe(a.home)
  expect(years(child, w.cycle)).toBe(0)
  expect(residents(w).some((p) => p.id === child.id)).toBe(false)
  expect(residents({ ...w, cycle: w.cycle + 4 * year }).some((p) => p.id === child.id)).toBe(true)
  expect(stage(child, w.cycle + 17 * year)).toBe('child')
  expect(stage(child, w.cycle + 18 * year)).toBe('adult')
  expect(stage(child, w.cycle + 60 * year)).toBe('elder')
  expect(compatible(structuredClone(w))).toBe(true)
})
it('rimuove i defunti senza riutilizzarne il nome, scioglie il matrimonio e ricalcola la manodopera', () => {
  const w = start()
  advance(w, 3 * balance.stepMs)
  const before = economy(w)
  w.census.people[0].born = -72 * year
  const after = economy(w)
  expect(after.free + after.jobs).toBe(before.free + before.jobs - 1)
  advance(w, balance.stepMs)
  expect(w.census.deaths).toBe(1)
  expect(w.census.people[0].id).toBe(1)
  expect(w.census.people[0].spouse).toBeUndefined()
  expect(residents(w).some((p) => p.id === 0)).toBe(false)
  expect(compatible(w)).toBe(true)
})
it('orienta le gradinate verso monte e distingue campi, case e monumenti sul pendio', () => {
  const site: Building = { kind: 'theater', x: -45, z: 12, turn: 0 }
  const check = (b: Building) => validate([], balance.stock, b)
  expect(check({ ...site, x: 0, z: 0 })).toBe('needsHill')
  expect(check(site)).toBeNull()
  expect(check({ ...site, turn: 4 })).toBe('needsHill')
  expect(check({ ...site, kind: 'field' })).toBeNull()
  expect(check({ ...site, kind: 'house' })).toBeNull()
  expect(foundation({ ...site, kind: 'house' })).toBe('earthwork')
  expect(foundation({ ...site, kind: 'temple' })).toBe('arcades')
  expect(foundation({ ...site, kind: 'forum' })).toBe('arcades')
  expect(foundation({ ...site, kind: 'field' })).toBeNull()
  expect(rules.stairs).toBeGreaterThan(rules.levelGrade)
})
function extension() {
  const w = start()
  w.census = founders(w.buildings, 42)
  for (let x = 6; x < 13; x++) w.buildings.push({ kind: 'road', turn: 2, x, z: 0 })
  return w
}
it('porta la compagnia e gli spettatori nello stesso teatro durante lo spettacolo', () => {
  const w = extension()
  const theater: Building = { kind: 'theater', x: 6, z: 1, turn: 0 }
  w.buildings.push({ kind: 'actors', x: 6, z: -2, turn: 0 }, theater, {
    kind: 'temple',
    x: 8,
    z: -3,
    turn: 0,
  })
  const people = residents(w)
  const show = people.filter(
    (p) => activity(p, 48)?.target === theater && activity(p, 48)?.approach === 1,
  )
  expect(show.filter((p) => activity(p, 48)?.purpose === 'perform')).toHaveLength(2)
  const audience = show.filter((p) => activity(p, 48)?.purpose === 'show')
  expect(audience.length).toBeGreaterThan(2)
  expect(new Set(audience.map((p) => p.seat)).size).toBe(audience.length)
  expect(people.some((p) => activity(p, 80)?.purpose === 'perform')).toBe(false)
  expect(people.some((p) => activity(p, 16)?.purpose === 'offering')).toBe(true)
  expect(ritual(16)).toBe(true)
  expect(ritual(32)).toBe(false)
})
it('sincronizza i gesti dei vicini che si fermano al mercato', () => {
  const people = residents(start())
  const a = people.find((p) => p.partner !== undefined)!
  const b = people.find((p) => p.id === a.partner)!
  expect(b.partner).toBe(a.id)
  const leg = a.legs.find((l) => l.purpose === 'talk')!
  const t = leg.start + leg.walk + a.sync! + 3
  expect(activity(a, t)?.approach).toBe(1)
  expect(activity(b, t)).toMatchObject({ purpose: 'talk', target: leg.target, approach: 1 })
})
it('i vigili devono prima raggiungere il pozzo e trasportare il secchio fino alla casa', () => {
  const w = extension()
  const watch: Building = { kind: 'watch', x: 6, z: 1, turn: 4 }
  w.buildings.push(watch)
  const h = key(-2, -2)
  w.conditions[h] = { ...healthy(), fire: 100 }
  const well = w.buildings.find((b) => b.kind === 'well')!
  w.buildings = w.buildings.filter((b) => b !== well)
  advance(w, balance.stepMs * 2)
  expect(w.conditions[h].fire).toBe(100)
  w.buildings.push(well)
  const p = residents({ ...w }).find((p) => p.job === watch)!
  expect(p.legs.map((l) => l.purpose)).toEqual(['water', 'extinguish'])
  expect(p.legs[0].route.at(-1)).toBe(p.legs[1].route[0])
  advance(w, balance.stepMs)
  expect(w.conditions[h].fire).toBe(100)
  expect(compatible(w)).toBe(true)
  const interrupted = structuredClone(w)
  interrupted.buildings = interrupted.buildings.filter((b) => b.kind !== 'well')
  advance(interrupted, balance.stepMs * 3)
  expect(interrupted.conditions[h].fire).toBe(100)
  advance(w, balance.stepMs * 2)
  expect(w.conditions[h].fire).toBe(0)
})
it('conserva identità e tragitto degli immigrati da una porta lontana anche dopo il salvataggio', () => {
  const w = start()
  for (let x = 6; x < 19; x++) w.buildings.push({ x, z: 0, kind: 'road', turn: 2, gate: x === 18 })
  const visitor = arrivals(w).find((p) => p.journey === 'settler')!
  expect(visitor.legs[0].route.some((r) => r.gate)).toBe(true)
  expect(visitor.duration).toBeGreaterThan(8)
  const position = activity(visitor, 8)
  advance(w, balance.stepMs)
  expect(w.census.people.some((p) => p.id === visitor.id)).toBe(false)
  const saved = structuredClone(w)
  expect(compatible(saved)).toBe(true)
  const next = arrivals(saved).find((p) => p.id === visitor.id)!
  expect(activity(next, 0)?.a).toEqual(position?.a)
  advance(saved, visitor.duration * 1000 - balance.stepMs)
  expect(saved.census.people.some((p) => p.id === visitor.id)).toBe(true)
})
