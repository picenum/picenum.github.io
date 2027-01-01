import 'fake-indexeddb/auto'
import { it, expect } from 'vitest'
import { slot, compatible, upgrade } from './save'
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

it('converte i quarti di giro dei vecchi lotti e conserva le diagonali stradali', () => {
  const old = {
    ...start(),
    format: 1,
    buildings: [
      { kind: 'road' as const, x: 0, z: 0, turn: 3 },
      { kind: 'farm' as const, x: 1, z: 0, turn: 3 },
    ],
  }
  const restored = upgrade(old)
  expect(compatible(restored)).toBe(true)
  expect(restored.buildings.map((b) => b.turn)).toEqual([3, 6])
  expect(upgrade(restored)).toEqual(restored)
})
