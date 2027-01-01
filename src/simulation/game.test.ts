import { expect, it } from 'vitest'
import { advance, start, clearLots } from './world'
import {
  address,
  balance,
  empty,
  key,
  size,
  specs,
  residence,
  type Building,
  type Households,
} from '../data/game'
import { place, validate } from './construction'
import { district } from './population'
import { economy } from './economy'
import { useGame, choose, pick, confirmBuild, shortcut, promote, cancel } from '../ui/store'
const house: Building = { kind: 'house', x: 0, z: 0, turn: 0 }
const farm: Building = { ...house, kind: 'farm', turn: 2 }
it('ruota la superficie e rileva collisioni anche parziali', () => {
  expect(size(farm)).toEqual({ w: 2, d: 3 })
  expect(validate([farm], balance.stock, { ...house, x: 1, z: 2 })).toBe('occupied')
  expect(validate([farm], balance.stock, { ...house, x: 2 })).toBeNull()
})
it('costruisce con una sola transazione', () => {
  const stock = { ...balance.stock },
    buildings: Building[] = []
  expect(place(buildings, stock, house)).toBe(true)
  expect(stock.gold).toBe(balance.stock.gold - specs.house.cost)
  const after = { ...stock }
  expect(place(buildings, stock, house)).toBe(false)
  expect(stock).toEqual(after)
  expect(buildings).toHaveLength(1)
})
it('rifiuta un acquisto senza denari sufficienti', () => {
  const stock = { gold: specs.house.cost - 1 }
  expect(place([], stock, house)).toBe(false)
  expect(stock.gold).toBe(specs.house.cost - 1)
})
it('collega i produttori con strade continue e richiede addetti', () => {
  const road: Building = { ...house, kind: 'road', x: 2 }
  const f = { ...farm, x: 4 }
  const list = [house, road, { ...road, x: 3 }, f]
  const homes: Households = { [address(house)]: { tier: 'settlers', people: 6 } }
  expect(district(list, homes).active.has(f)).toBe(true)
  expect(district(list, {}).active.has(f)).toBe(false)
  expect(district(list.slice(1), homes).active.has(f)).toBe(false)
  expect(district([house, road, f], homes).active.has(f)).toBe(false)
  expect(economy({ ...start(), buildings: list, households: homes }).beds).toBe(3)
})
it('preleva solo denari e conserva le merci nei depositi', () => {
  const w = start(),
    before = structuredClone(w.inventory)
  expect(place(w.buildings, w.stock, { ...house, x: 1, z: -4 })).toBe(true)
  expect(w.stock.gold).toBe(1170)
  expect(w.inventory).toEqual(before)
})
it('produce e distribuisce pane con una filiera completa', () => {
  const w = start()
  const report = economy(w)
  expect(report.total.grain).toBe(16)
  expect(report.production.grain).toBe(10)
  expect(report.production.bread).toBe(8)
  expect(report.consumption.bread).toBe(4)
  expect(report.next.grain).toBe(18)
  expect(report.next.bread).toBe(8)
  expect(report.food.size).toBe(4)
  expect(report.beds).toBe(24)
  advance(w, balance.stepMs * 2)
  expect(economy(w).population).toBe(24)
  expect(economy(w).promotable.size).toBe(4)
})
it('richiede la promozione esplicita, cambia la forza lavoro e addebita una sola volta', () => {
  const w = start()
  const selected = w.buildings.find((b) => b.kind === 'house')!
  useGame.setState({ world: w, selected })
  promote()
  expect(useGame.getState().world).toBe(w)
  advance(w, balance.stepMs * 2)
  useGame.setState({ world: { ...w }, selected })
  promote()
  const upgraded = useGame.getState().world
  expect(economy(upgraded).counts).toEqual({ settlers: 18, artisans: 6 })
  expect(economy(upgraded).free.artisans).toBe(3)
  expect(upgraded.stock.gold).toBe(w.stock.gold - residence.promotion)
  promote()
  expect(useGame.getState().world).toBe(upgraded)
  cancel()
})
it('stesso stato per intervalli frammentati e accumulati', () => {
  const a = start(),
    b = start()
  advance(a, 64003)
  for (let i = 0; i < 640; i++) advance(b, 100)
  advance(b, 3)
  expect(a).toEqual(b)
  expect(a.elapsed).toBe(3)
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
it('blocca i raccordi che tagliano lo spigolo di un muro', async () => {
  const { joins } = await import('./roads')
  const a = { kind: 'road' as const, x: 0, z: 0, turn: 1 },
    b = { ...a, x: 1, z: 1 }
  expect(joins([a, b]).get(a)).toContain(b)
  expect(joins([a, b, { ...a, x: 1, kind: 'wall' }]).get(a)).not.toContain(b)
})

it('interrompe le consegne quando si spezza la strada', () => {
  const w = start(),
    market = w.buildings.find((b) => b.kind === 'market')!
  expect(economy(w).routes.get(market)?.length).toBeGreaterThan(1)
  w.buildings = w.buildings.filter((b) => !(b.kind === 'road' && b.x === 0 && b.z === 0))
  expect(economy(w).food.size).toBe(0)
})
function commercialTown() {
  const w = start()
  for (const b of [
    { ...house, kind: 'store' as const, x: 1, z: -4 },
    { ...house, kind: 'depot' as const, x: 4, z: 1 },
    { ...house, kind: 'road' as const, x: 6, z: 0 },
    { ...house, kind: 'road' as const, x: 7, z: 0 },
    { ...house, kind: 'carpenter' as const, x: 5, z: -2 },
    { ...house, kind: 'shop' as const, x: 7, z: -2 },
    { ...house, x: 7, z: 1 },
    { ...house, x: -8, z: -2 },
    { ...house, kind: 'road' as const, x: -7, z: 0 },
  ])
    expect(place(w.buildings, w.stock, b)).toBe(true)
  const homes = w.buildings.filter((b) => b.kind === 'house')
  for (const [i, h] of homes.entries())
    w.households[address(h)] = { people: 6, tier: i === 1 || i === 3 ? 'artisans' : 'settlers' }
  return w
}
it('trasforma il legno importato, arreda le case e rispetta la riserva di pietra', () => {
  const w = commercialTown()
  w.inventory[key(1, -4)] = { ...empty(), stone: 10 }
  w.policy.orders.wood = { mode: 'buy', limit: 3 }
  w.policy.orders.stone = { mode: 'sell', limit: 8 }
  const r = economy(w)
  expect(r.purchases).toBe(12)
  expect(r.sales).toBe(6)
  expect(r.next.stone).toBe(8)
  expect(r.next.wood).toBe(0)
  expect(r.furnished.size).toBe(2)
  expect(r.beds).toBe(44)
  expect(r.stock.gold).toBe(w.stock.gold + r.taxes - r.paid - 6)
})
it('limita gli scambi a capienza, denari e presenza dell’emporio', () => {
  const w = commercialTown()
  w.policy.orders.stone = { mode: 'buy', limit: 120 }
  w.inventory[key(1, -4)] = { ...empty(), stone: 119 }
  expect(economy(w).trade.stone).toBe(1)
  w.inventory[key(1, -4)].stone = 0
  expect(economy(w).trade.stone).toBe(4)
  w.stock.gold = 0
  w.policy.tax = 0
  w.policy.wage = 2
  expect(economy(w).trade.stone).toBe(0)
  w.stock.gold = 500
  w.buildings = w.buildings.filter((b) => b.kind !== 'depot')
  expect(economy(w).trade.stone).toBe(0)
})
it('il taglialegna consuma un albero che ricresce, una costruzione lo elimina stabilmente', () => {
  const w = commercialTown()
  w.buildings.push({ ...house, kind: 'forest', x: 9, z: 1 })
  w.buildings.push({ ...house, kind: 'road', x: 8, z: 0 }, { ...house, kind: 'road', x: 9, z: 0 })
  const [tree] = economy(w).cuts
  expect(tree).toBeDefined()
  advance(w, balance.stepMs)
  expect(w.cleared[tree]).toBe(balance.regrow)
  w.buildings = w.buildings.filter((b) => b.kind !== 'forest')
  advance(w, balance.stepMs * balance.regrow)
  expect(w.cleared[tree]).toBeUndefined()
  const x = Math.round(tree / 1024)
  expect(clearLots({}, [{ kind: 'road', x, z: tree - x * 1024, turn: 0 }])[tree]).toBe(0)
})
it('aggira un lotto con strade e mura e riusa i capi già pagati', async () => {
  const { roadPlan, placeRoads, joins } = await import('./roads')
  for (const kind of ['road', 'wall'] as const) {
    const start = { x: -3, z: 0 },
      end = { x: 4, z: 0 }
    const list: Building[] = [house, { kind, ...start, turn: 2 }]
    const route = roadPlan(start, end, 0, list, kind)
    const stock = { ...balance.stock }
    expect(route.length).toBeGreaterThan(1)
    expect(placeRoads(list, stock, route)).toBe(true)
    expect(stock.gold).toBe(balance.stock.gold - (route.length - 1) * specs[kind].cost)
    const connected = joins(list)
    for (let i = 1; i < route.length; i++) expect(connected.get(route[i - 1])).toContain(route[i])
    expect(roadPlan(start, { x: 1, z: 1 }, 0, list, kind)).toEqual([])
  }
})
it('blocca le collisioni sulle punte dei lotti obliqui', () => {
  const rotated = { ...house, turn: 1 }
  expect(validate([rotated], balance.stock, { ...house, kind: 'road', x: 2, z: 0 })).toBe(
    'occupied',
  )
  expect(validate([rotated], balance.stock, { ...house, kind: 'road', x: 2, z: 2 })).toBeNull()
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

it('offre otto orientamenti prima della conferma per tutti i tipi di posa', () => {
  for (const kind of ['house', 'farm', 'road', 'wall'] as const) {
    choose(kind)
    for (let turn = 0; turn < 8; turn++) {
      expect(useGame.getState().turn).toBe(turn)
      shortcut('r')
    }
    expect(useGame.getState().turn).toBe(0)
    shortcut('escape')
  }
})

it('la pala libera un albero solo dopo la conferma, senza produrre merci', async () => {
  const { toggleRemoval } = await import('../ui/store')
  const { woods } = await import('../world/forest')
  const w = start()
  const [id, tree] = [...woods].find(([id]) => !(id in w.cleared))!
  const p = { x: Math.floor(tree.x), z: Math.floor(tree.z) }
  useGame.setState({ world: w })
  toggleRemoval()
  pick(p, true, undefined, id)
  expect(useGame.getState().tree).toBe(id)
  expect(useGame.getState().world.cleared[id]).toBeUndefined()
  confirmBuild()
  const after = useGame.getState().world
  expect(after.cleared[id]).toBe(0)
  expect(after.inventory).toEqual(w.inventory)
  expect(after.stock).toEqual(w.stock)
  cancel()
})

it('fonda un villaggio indipendente e spedisce soltanto le eccedenze dopo il consumo locale', () => {
  const w = start()
  const depot = (x: number, z: number): Building => ({ kind: 'depot', x, z, turn: 0 })
  const from = depot(4, 1),
    to = depot(31, 1)
  const remoteHouse = { ...house, x: 30, z: -2 }
  const remoteGranary = { ...house, kind: 'granary' as const, x: 32, z: -2 }
  w.buildings.push(
    from,
    to,
    remoteHouse,
    remoteGranary,
    ...[30, 31, 32, 33].map((x) => ({ ...house, kind: 'road' as const, x })),
  )
  expect(economy(w).active.has(to)).toBe(false)
  advance(w, balance.stepMs * 2)
  expect(w.households[address(remoteHouse)].people).toBe(2)
  expect(economy(w).active.has(to)).toBe(true)
  const route = {
    from: address(from),
    to: address(to),
    good: 'bread' as const,
    amount: 6,
    reserve: 13,
  }
  w.caravans.push(route)
  const r = economy(w)
  const sent = r.shipments.get(route)!
  expect(sent).toBe(3)
  expect(r.consumption.bread).toBe(4)
  expect(r.inventory[address(remoteGranary)].bread).toBe(sent)
  expect(r.inventory[key(3, -2)].bread).toBe(route.reserve)
  expect(r.next.bread).toBe(r.total.bread + r.production.bread - r.consumption.bread)
  w.buildings = w.buildings.filter((b) => b.kind !== 'road' || b.x < 30)
  expect(economy(w).shipments.get(route)).toBe(0)
})
