import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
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
  expect(compatible({ ...w, format: 3 })).toBe(false)
  w.policy.orders.wood.limit = -1
  expect(compatible(w)).toBe(false)
})
