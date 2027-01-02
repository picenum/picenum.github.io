import { it, expect } from 'vitest'
import { balance, key, type Building } from '../data/game'
import { start, advance } from './world'
import { economy, address } from './economy'
import { neighborhood, rank } from './neighborhood'
import { compatible } from '../persistence/save'
import { front } from './raid'

it('il vicinato favorisce la promozione oltre la borghesia', () => {
  const w = start(),
    homes = w.buildings.filter((b) => b.kind === 'house')
  const isolated: Building = { ...homes[0], x: 40 }
  homes.push(isolated)
  const full = new Set(homes)
  const a = {
    levels: new Map(homes.map((h) => [h, 6])),
    luxury: full,
    bathed: full,
    furnished: full,
    educated: full,
    squares: full,
    safe: full,
    guarded: full,
    food: full,
    emergency: () => false,
    unpaid: false,
  }
  for (let i = 0; i < 30; i++) {
    w.districts = neighborhood(w, a).next
    if (i === 0) expect(rank(w.districts[address(homes[0])])).toBe(0)
    if (i === 12) expect(rank(w.districts[address(homes[0])])).toBe(1)
  }
  expect(rank(w.districts[address(homes[0])])).toBe(2)
  expect(rank(w.districts[address(isolated)])).toBe(1)
})
it.each(['fire', 'wear', 'illness'])('conserva livello e prestigio durante %s', (hazard) => {
  const w = start(),
    h = w.buildings.find((b) => b.kind === 'house')!,
    k = address(h)
  w.districts[k] = { level: 6, prestige: 90, crime: 0 }
  w.conditions[k] = { fire: 0, wear: 0, illness: 0, [hazard]: 100 }
  advance(w, balance.stepMs)
  expect(w.districts[k]).toMatchObject({ level: 6, prestige: 90 })
})
it('la ronda evita il furto e abbassa il rischio', () => {
  const w = start()
  const k = key(1, -2)
  w.districts[k] = { level: 3, prestige: 80, crime: 99 }
  expect(economy(w).theft).toBe(4)
  w.buildings.push({ kind: 'watch', x: 4, z: 1, turn: 4 })
  const r = economy(w)
  expect(r.theft).toBe(0)
  expect(r.society.next[k].crime).toBeLessThan(99)
})
it('i Senoni raggiungono il bersaglio, prelevano al massimo 18 denari e ripartono', () => {
  const w = start()
  w.cycle = 39
  const before = structuredClone(w.buildings)
  advance(w, balance.stepMs)
  const r = w.incursion!
  expect(r.path.length).toBeGreaterThan(10)
  expect(front(r, 40 * 8)).toBe(0)
  expect(front(r, 43 * 8)).toBeGreaterThan(0)
  expect(compatible(structuredClone(w))).toBe(true)
  advance(w, 5 * balance.stepMs)
  expect(w.lastLoss).toBeGreaterThan(0)
  expect(w.lastLoss).toBeLessThanOrEqual(18)
  expect(w.incursion?.retreat).toBe(45)
  advance(w, 3 * balance.stepMs)
  expect(w.incursion).toBeNull()
  expect(w.buildings).toEqual(before)
})
it('una torre attiva fa ritirare la colonna senza perdite', () => {
  const w = start()
  w.cycle = 39
  advance(w, balance.stepMs)
  w.buildings.push({ kind: 'tower', x: -3, z: 1, turn: 0 })
  let stopped = false
  for (let i = 0; i < 5; i++) {
    advance(w, balance.stepMs)
    if (w.incursion?.stopped) stopped = true
  }
  expect(stopped).toBe(true)
  expect(w.lastLoss).toBe(0)
})
