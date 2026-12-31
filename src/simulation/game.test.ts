import { expect, it } from 'vitest'
import { advance, start } from './world'
import { balance, size, specs, type Building } from '../data/game'
import { place, validate } from './construction'
import { district, grow } from './population'
import { economy, transact } from './economy'
import { useGame, choose, pick, confirmBuild, shortcut } from '../ui/store'
const house: Building = { kind: 'house', x: 0, z: 0, turn: 0 }
const farm: Building = { ...house, kind: 'farm', turn: 1 }
it('ruota la superficie e rileva collisioni anche parziali', () => {
  expect(size(farm)).toEqual({ w: 2, d: 3 })
  expect(validate([farm], balance.stock, { ...house, x: 1, z: 2 })).toBe('occupied')
  expect(validate([farm], balance.stock, { ...house, x: 2 })).toBeNull()
})
it('costruisce con una sola transazione', () => {
  const stock = { ...balance.stock },
    buildings: Building[] = []
  expect(place(buildings, stock, house)).toBe(true)
  expect(stock.gold).toBe(balance.stock.gold - specs.house.cost.gold)
  const after = { ...stock }
  expect(place(buildings, stock, house)).toBe(false)
  expect(stock).toEqual(after)
  expect(buildings).toHaveLength(1)
})
it('non paga parzialmente', () => {
  const stock = { ...balance.stock, stone: 0 }
  expect(place([], stock, house)).toBe(false)
  expect(stock.gold).toBe(balance.stock.gold)
})
it('collega i produttori con strade continue e richiede addetti', () => {
  const road: Building = { ...house, kind: 'road', x: 2 }
  const f = { ...farm, x: 4 }
  const list = [house, road, { ...road, x: 3 }, f]
  expect(district(list, 10).active.has(f)).toBe(true)
  expect(district(list, 1).active.has(f)).toBe(false)
  expect(district(list.slice(1), 10).active.has(f)).toBe(false)
  expect(district([house, road, f], 10).active.has(f)).toBe(false)
  expect(district(list, 10).beds).toBe(4)
  expect(district([...list, { ...road, kind: 'well', z: 1 }], 10).beds).toBe(8)
})
it('produce, consuma e rispetta la capacità', () => {
  const stock = { ...balance.stock, wood: 199 }
  transact(
    stock,
    economy(
      new Set([
        farm,
        { ...house, kind: 'field' },
        { ...house, kind: 'forest' },
        { ...house, kind: 'quarry' },
      ]),
      12,
    ),
  )
  expect(stock).toMatchObject({ wood: 200, stone: 104, grain: 247 })
  transact(stock, economy(new Set(), 12))
  expect(stock.grain).toBe(244)
})
it('lavoratori e scorte nel villaggio iniziale', () => {
  const w = start()
  advance(w, balance.dayMs)
  expect(w.people).toBe(17)
  expect(w.stock.grain).toBe(246)
  expect(w.day).toBe(2)
  expect(grow(17, 17, true, 4)).toBe(17)
  expect(grow(17, 22, false, 4)).toBe(16)
})
it('stesso stato per intervalli frammentati e accumulati', () => {
  const a = start(),
    b = start()
  advance(a, 64003)
  for (let i = 0; i < 640; i++) advance(b, 100)
  advance(b, 3)
  expect(a).toEqual(b)
  expect(a.day).toBe(9)
})
it('non costruisce con il solo passaggio del puntatore', () => {
  choose('farm')
  pick({ x: 4, z: 0 }, false)
  shortcut('r')
  expect(useGame.getState().turn).toBe(1)
  const before = useGame.getState().world.stock.gold
  confirmBuild()
  expect(useGame.getState().world.stock.gold).toBe(before)
  shortcut('escape')
  expect(useGame.getState().tool).toBeNull()
})
it('servizi di quartiere dipendono da strade, acqua e granaio', async () => {
  const { services } = await import('./services')
  const home = { ...house }
  const road = { ...house, kind: 'road' as const, x: 2 }
  const well = { ...house, kind: 'well' as const, x: 3 }
  const store = { ...house, kind: 'granary' as const, x: 2, z: 1 }
  expect(services([home], 8, 10).homes[0].level).toBe(0)
  const linked = services([home, road, well, store], 8, 10)
  expect(linked.coverage).toEqual({ road: 1, water: 1, food: 1 })
  expect(linked.homes[0].level).toBe(2)
})
it('collega le strade diagonali lungo l’orientamento', async () => {
  const { roadsTouch } = await import('./population')
  const a = { kind: 'road' as const, x: 0, z: 0, turn: 1 }
  expect(roadsTouch(a, { ...a, x: 1, z: 1 })).toBe(true)
  expect(roadsTouch(a, { ...a, x: 1, z: -1 })).toBe(false)
  expect(roadsTouch(a, { ...a, x: 1, z: 1, turn: 3 })).toBe(false)
})
it('le case crescono quando ricevono acqua e distribuzione alimentare', () => {
  const home = { ...house }
  const road = { ...house, kind: 'road' as const, x: 2 }
  const well = { ...house, kind: 'well' as const, x: 3 }
  const granary = { ...house, kind: 'granary' as const, x: 2, z: 1 }
  const neighbors = [
    { ...house, x: -3 },
    { ...house, x: 0, z: -3 },
  ]
  const list = [home, road, well, granary, ...neighbors]
  const before = district(list, 20, 20)
  expect(before.levels.get(home)).toBe(3)
  expect(before.beds).toBeGreaterThan(8)
  expect(district(list, 20, 0).levels.get(home)).toBe(2)
})
it('traccia una strada continua con posa atomica', async () => {
  const { roadPlan, roadIssue, placeRoads } = await import('./roads')
  const route = roadPlan({ x: 4, z: 4 }, { x: 7, z: 7 })
  expect(route.map((b) => [b.x, b.z, b.turn])).toEqual([
    [4, 4, 1],
    [5, 5, 1],
    [6, 6, 1],
    [7, 7, 1],
  ])
  const list: Building[] = [],
    stock = { ...balance.stock }
  expect(placeRoads(list, stock, route)).toBe(true)
  expect(stock.gold).toBe(balance.stock.gold - 8)
  const copy = { ...stock }
  expect(roadIssue(list, stock, route)).toBe('occupied')
  expect(placeRoads(list, stock, route)).toBe(false)
  expect(stock).toEqual(copy)
})
