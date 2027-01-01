import { expect, it } from 'vitest'
import { key, type Building } from '../data/game'
import { crossing, crossingPrice, dismantle, replaceRoads } from './crossings'
import { retainOrders } from './march'
import { joins, roadPlan } from './roads'
import { district } from './population'
import { start } from './world'

const river: Building = { kind: 'bridge', turn: 0, x: 24, z: 24 }
const road = (x: number, z: number): Building => ({ x, z, turn: 2, kind: 'road' })
it('costruisce un impalcato orizzontale e smonta anche le arcate lontane dalla selezione', () => {
  const w = start()
  const row = crossing([], river)
  const a = row[0],
    b = row.at(-1)!
  expect(row.length).toBeGreaterThan(2)
  expect(new Set(row.map((r) => r.span!.deck)).size).toBe(1)
  expect(crossingPrice(row)).toBe(14 * row.length)
  expect(roadPlan(a, b, 0, row)).toEqual(row)
  expect(district(row, 0).path(a, b).steps).toBe(row.length - 1)
  const heads = [road(a.x, a.z), road(b.x, b.z)]
  const span = crossing(heads, river)
  w.buildings = replaceRoads(heads, span)
  w.orders[key(0, 0)] = { path: row, start: 0 }
  const after = dismantle(w.buildings, span[2])
  expect(after).toHaveLength(2)
  expect(after.every((r) => !r.span)).toBe(true)
  expect(retainOrders(w, after)).toEqual({})
  expect(district(after, 0).path(after[0], after[1]).steps).toBe(Infinity)
  expect(crossing([], { ...river, x: 0, z: 0 })).toHaveLength(0)
})
it('la porta consente solo il transito lungo l’asse della strada', () => {
  const list = [road(-1, 0), road(0, 0), road(1, 0)]
  const proposal: Building = { x: 0, z: 0, turn: 0, kind: 'gate' }
  const [gate] = crossing(list, proposal)
  expect(gate.turn).toBe(2)
  expect(crossing(list, proposal, true)).toHaveLength(0)
  const town = replaceRoads(list, [gate])
  const side = road(0, 1)
  expect(joins([...town, side]).get(gate)).toHaveLength(2)
  expect(district([...town, side], 0).path(gate, side).steps).toBe(Infinity)
  expect(dismantle(town, gate).some((b) => b.gate)).toBe(false)
})
