import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { proposal, place } from '../simulation/construction'
import { specs } from '../data/game'
import { slot, compatible } from './save'
import { start, advance } from '../simulation/world'
it('conserva una copia IndexedDB versionata', async () => {
  const w = start()
  expect(await slot()).toBeUndefined()
  await slot(w)
  advance(w, 9000)
  const copy = (await slot())!
  expect(copy).toEqual(start())
  expect(compatible(copy)).toBe(true)
  expect(compatible({ ...copy, format: 99 })).toBe(false)
  expect(compatible({ ...copy, terrain: { ...copy.terrain, version: 'other' } })).toBe(false)
})

it('rifiuta salvataggi precedenti e ordini non validi', () => {
  const w = start()
  expect(compatible({ ...w, format: 2 })).toBe(false)
  w.policy.orders.wood.limit = -1
  expect(compatible(w)).toBe(false)
})

it('riprende una sostruzione a 45° dopo il caricamento senza pagarla due volte', async () => {
  const w = start()
  const lot = { kind: 'temple' as const, turn: 1, x: -45, z: 12 }
  const base = proposal(lot, w.buildings)
  expect(base.support).toBe('base')
  expect(place(w.buildings, w.stock, base)).toBe(true)
  await slot(w)
  const copy = (await slot())!
  expect(compatible(copy)).toBe(true)
  const house = proposal(lot, copy.buildings)
  expect(house.support).toBe('built')
  expect(place(copy.buildings, copy.stock, house)).toBe(true)
  expect(copy.buildings).toHaveLength(w.buildings.length)
  expect(copy.stock.gold).toBe(w.stock.gold - specs.temple.cost)
  await slot(copy)
  expect(await slot()).toEqual(copy)
})

it('conserva le attività sospese e rifiuta una sospensione sulle abitazioni', async () => {
  const w = start()
  w.buildings.push({ kind: 'baths', x: -3, z: 3, turn: 2, paused: true })
  await slot(w)
  const copy = (await slot())!
  expect(compatible(copy)).toBe(true)
  expect(copy.buildings.at(-1)?.paused).toBe(true)
  copy.buildings.find((b) => b.kind === 'house')!.paused = true
  expect(compatible(copy)).toBe(false)
})
it('lascia i vecchi formati incompatibili e rifiuta identità duplicate', async () => {
  const w = start()
  await slot({ ...w, format: 6 })
  expect(compatible((await slot())!)).toBe(false)
  w.census.people[1].id = 0
  expect(compatible(w)).toBe(false)
})
it('conserva copie indipendenti per salvataggio manuale e automatico', async () => {
  const manual = start()
  const automatic = { ...start(), cycle: 30 }
  await slot(manual)
  await slot(automatic, 'automatic')
  expect(await slot(undefined, 'automatic')).toEqual(automatic)
  expect(await slot()).toEqual(manual)
})
