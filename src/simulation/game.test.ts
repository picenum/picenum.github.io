import { founders } from './life'
import { expect, it } from 'vitest'
import { advance, start, clearLots } from './world'
import { balance, empty, key, size, specs, type Building } from '../data/game'
import { place, validate } from './construction'
import { district, grow } from './population'
import { economy } from './economy'
import { useGame, choose, pick, confirmBuild, shortcut } from '../ui/store'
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
  expect(district(list, 10).active.has(f)).toBe(true)
  expect(district(list, 1).active.has(f)).toBe(false)
  expect(district(list.slice(1), 10).active.has(f)).toBe(false)
  expect(district([house, road, f], 10).active.has(f)).toBe(false)

  expect(economy({ ...start(), buildings: list }).beds).toBe(4)
  expect(economy({ ...start(), buildings: [...list, { ...road, kind: 'well', z: 1 }] }).beds).toBe(
    8,
  )
})
it('preleva solo denari e conserva le merci nei depositi', () => {
  const w = start(),
    before = structuredClone(w.inventory)
  expect(place(w.buildings, w.stock, { ...house, x: 1, z: -4 })).toBe(true)
  expect(w.stock.gold).toBe(1170)
  expect(w.inventory).toEqual(before)
})
it('distribuisce un raccolto attraverso il mercato e applica imposte e salari', () => {
  const w = start()
  const report = economy(w)
  expect(report.total.grain).toBe(36)
  expect(report.next.grain).toBe(42)
  expect(report.food.size).toBe(4)
  expect(report.beds).toBe(48)
  w.policy.tax = 2
  const taxed = economy(w)
  expect(taxed.happiness).toBeLessThan(report.happiness)
  expect(taxed.taxes).toBeGreaterThan(report.taxes)
  advance(w, balance.stepMs)
  expect(w.census.people.length).toBe(17)
  expect(w.inventory[key(3, -2)].grain).toBe(42)
  expect(grow(17, 17, true, 80)).toBe(17)
  expect(grow(17, 22, false, 80)).toBe(16)
  expect(grow(17, 22, true, 54)).toBe(17)
  expect(grow(17, 22, true, 95)).toBe(19)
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
  w.census = founders(w.buildings, 32)
  for (const b of [
    { ...house, kind: 'store' as const, x: 1, z: -4 },
    { ...house, kind: 'depot' as const, x: 4, z: 1 },
    { ...house, kind: 'road' as const, x: 6, z: 0 },
    { ...house, kind: 'road' as const, x: 7, z: 0 },
    { ...house, kind: 'carpenter' as const, x: 5, z: -2 },
    { ...house, kind: 'shop' as const, x: 7, z: -2 },
  ])
    expect(place(w.buildings, w.stock, b)).toBe(true)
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
  expect(r.furnished.size).toBe(4)
  expect(r.beds).toBe(64)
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
  expect(economy(w).trade.stone).toBe(0)
  w.stock.gold = 500
  w.buildings = w.buildings.filter((b) => b.kind !== 'depot')
  expect(economy(w).trade.stone).toBe(0)
})
it('il taglialegna consuma un albero che ricresce, una costruzione lo elimina stabilmente', () => {
  const w = commercialTown()
  w.buildings.push({ ...house, kind: 'forest', x: 7, z: 1 })
  const [tree] = economy(w).cuts
  expect(tree).toBeDefined()
  advance(w, balance.stepMs)
  expect(w.cleared[tree]).toBe(balance.regrow)
  expect(balance.regrow * balance.stepMs).toBeLessThanOrEqual(16000)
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
  expect(validate([rotated], balance.stock, { ...house, kind: 'wall', x: 2, z: 0 })).toBe(
    'occupied',
  )
  expect(validate([rotated], balance.stock, { ...house, kind: 'wall', x: 2, z: 2 })).toBeNull()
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
  const { toggleRemoval, cancel } = await import('../ui/store')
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

it('mantiene continua la diagonale accanto a una facciata obliqua in entrambi gli ordini di posa', async () => {
  const { roadPlan, joins, frontage, roadIssue } = await import('./roads')
  const a = { x: -3, z: -3 },
    end = { x: 3, z: 3 }
  const road = roadPlan(a, end)
  const lot = { ...house, x: 0, z: 3 }
  const turn = frontage(lot, road)
  expect(turn % 2).toBe(1)
  const b = { ...lot, turn }
  expect(validate(road, balance.stock, b)).toBeNull()
  const edges = joins([...road, b])
  expect(road.slice(1).every((r, i) => edges.get(road[i])?.includes(r))).toBe(true)
  expect(district([...road, b], 10).linked.has(b)).toBe(true)
  const planned = roadPlan(a, end, 0, [b])
  expect(planned).toEqual(road)
  expect(roadIssue([b], balance.stock, planned)).toBeNull()
})
it('costruisce il piano a parte, ospita un tempio obliquo e conserva le arcate dopo la demolizione', async () => {
  const { price, terracePlan } = await import('./construction')
  const { dismantle } = await import('./crossings')
  const lot = { ...house, kind: 'temple' as const, x: -41, z: -3, turn: 1 }
  const base = terracePlan({ x: -42, z: -4 }, { x: -38, z: 0 })
  const stock = { gold: 1000 },
    list: Building[] = []
  expect(validate(list, stock, lot)).toBe('needTerrace')
  expect(place(list, { gold: price(base) - 1 }, base)).toBe(false)
  expect(place(list, stock, base)).toBe(true)
  expect(validate(list, stock, { ...lot, x: -40 })).toBe('partialTerrace')
  expect(place(list, stock, lot)).toBe(true)
  expect(stock.gold).toBe(1000 - price(base) - specs.temple.cost)
  expect(dismantle(list, list[0])).toEqual(list)
  const free = dismantle(list, list[1])
  expect(free).toEqual([list[0]])
  expect(dismantle(free, free[0])).toEqual([])
})
it('prepara due angoli e devia la strada lungo il bordo del piano', async () => {
  const { roadPlan, placeRoads, joins } = await import('./roads')
  const { draft, cancel } = await import('../ui/store')
  const w = start()
  useGame.setState({ world: w })
  choose('terrace')
  pick({ x: -41, z: -3 }, true)
  pick({ x: -39, z: 0 }, true)
  expect(draft(useGame.getState())?.extent).toEqual({ w: 3, d: 4 })
  confirmBuild()
  const { buildings, stock } = useGame.getState().world
  const route = roadPlan({ x: -42, z: -2 }, { x: -38, z: -2 }, 2, buildings)
  expect(route.length).toBeGreaterThan(5)
  expect(placeRoads(buildings, stock, route)).toBe(true)
  expect(route.every((a) => a.deck === undefined)).toBe(true)
  const edges = joins(buildings)
  for (let i = 1; i < route.length; i++) expect(edges.get(route[i - 1])).toContain(route[i])
  expect(validate(buildings, stock, { kind: 'road', x: -40, z: -2, turn: 0 })).toBe('roadOnTerrace')
  cancel()
})
it('permette a strade e mura di risalire anche i versanti più ripidi', async () => {
  const { roadPlan, roadIssue } = await import('./roads')
  for (const kind of ['road', 'wall'] as const) {
    const route = roadPlan({ x: -46, z: 6 }, { x: -46, z: 19 }, 0, [], kind)
    expect(route).toHaveLength(14)
    expect(roadIssue([], balance.stock, route)).toBeNull()
    expect(validate([], balance.stock, { kind, turn: 0, x: -30, z: 25 })).toBeNull()
  }
})

function bathDistrict() {
  const town = commercialTown()
  const baths: Building = { kind: 'baths', x: -3, z: 3, turn: 2 }
  expect(place(town.buildings, town.stock, baths)).toBe(true)
  const store = (town.inventory[key(1, -4)] = { ...empty(), wood: 5 })
  return { town, baths, store }
}

it('porta le quattro case al quinto livello e carica una sola volta il focolare', () => {
  const { town, baths, store } = bathDistrict()
  const report = economy(town)
  expect(report.coverage.baths).toBe(4)
  expect(report.customers.get(baths)).toHaveLength(4)
  expect(report.routes.get(baths)?.length).toBeGreaterThan(1)
  expect(report.beds).toBe(80)
  expect(report.next.wood).toBe(0)
  expect(store.wood).toBe(5)
  advance(town, balance.stepMs)
  expect(town.inventory[key(1, -4)].wood).toBe(0)
  expect(economy(town).beds).toBe(48)
})

it('le terme rispettano la priorità del falegname e funzionano senza lavatoi', () => {
  const { town, baths, store } = bathDistrict()
  store.wood = 4
  const cold = economy(town)
  expect(cold.beds).toBe(64)
  expect(cold.blocked.get(baths)).toBe('needsFuel')
  expect(cold.next.wood).toBe(1)
  store.wood = 5
  town.buildings = town.buildings.filter((b) => b.kind !== 'well')
  const dry = economy(town)
  expect(dry.blocked.has(baths)).toBe(false)
  expect(dry.next.wood).toBe(0)
  expect(dry.bathed.size).toBe(4)
  expect(dry.served.size).toBe(0)
})

it('non alimenta un secondo impianto quando lo stesso quartiere è già coperto', () => {
  const { town, store } = bathDistrict()
  const extra: Building = { kind: 'baths', x: 1, z: 3, turn: 6 }
  expect(place(town.buildings, town.stock, extra)).toBe(true)
  town.census = founders(town.buildings, 40)
  store.wood = 7
  const report = economy(town)
  expect(report.blocked.get(extra)).toBe('noHomes')
  expect(report.next.wood).toBe(2)
})

it('sospende e riapre il servizio liberando personale e combustibile', async () => {
  const { town, baths } = bathDistrict()
  const { toggleWork, cancel } = await import('../ui/store')
  town.buildings = town.buildings.filter((b) => b.kind !== 'carpenter')
  useGame.setState({ world: town, selected: baths })
  const hot = economy(town)
  toggleWork()
  const paused = economy(useGame.getState().world)
  expect(paused.free).toBe(hot.free + specs.baths.jobs)
  expect(paused.next.wood).toBe(hot.next.wood + balance.bathFuel)
  expect(paused.happiness).toBe(hot.happiness - balance.bathMood)
  expect(paused.coverage.baths).toBe(0)
  toggleWork()
  expect(economy(useGame.getState().world).coverage.baths).toBe(4)
  cancel()
})

it('ripartisce le case fra impianti rispettando il limite e senza duplicare gli utenti', () => {
  const { town, baths, store } = bathDistrict()
  town.census = founders(town.buildings, 40)
  store.wood = 7
  for (const x of [-7, -9, -11]) {
    for (const i of [x + 1, x]) {
      if (!town.buildings.some((b) => b.x === i && b.z === 0))
        town.buildings.push({ ...house, kind: 'road', x: i, z: 0 })
    }
    town.buildings.push({ ...house, x, z: 1 })
  }
  const first = economy(town)
  expect(first.customers.get(baths)).toHaveLength(balance.bathHomes)
  expect(first.bathed.size).toBe(6)
  const other: Building = { kind: 'baths', x: -8, z: -3, turn: 0 }
  town.buildings.push(other, { ...house, kind: 'well', x: -7, z: -4 })
  const second = economy(town)
  expect(second.bathed.size).toBe(7)
  expect(second.customers.get(other)).toHaveLength(1)
  expect(second.next.wood).toBe(0)
})

it('il teatro richiede attori attivi raggiungibili', () => {
  const w = start()
  w.census = founders(w.buildings, 40)
  const theater: Building = { ...house, kind: 'theater', x: 1, z: 3 }
  const actors: Building = { ...house, kind: 'actors', x: -2, z: 3 }
  w.buildings.push(theater)
  expect(economy(w).blocked.get(theater)).toBe('needsActors')
  w.buildings.push(actors)
  const report = economy(w)
  expect(report.performances.get(theater)?.length).toBeGreaterThan(0)
  expect(report.culture.theater.size).toBe(4)
  actors.paused = true
  expect(economy(w).culture.theater.size).toBe(0)
})

it('solo le domus raggiunte da tutti i servizi culturali diventano ville', () => {
  const { town } = bathDistrict()
  town.census = founders(town.buildings, 48)
  for (let z = 5; z <= 10; z++) town.buildings.push({ ...house, kind: 'road', z })
  town.buildings.push(
    { ...house, kind: 'library', x: 1, z: 3 },
    { ...house, kind: 'clinic', x: 1, z: 5 },
    { ...house, kind: 'temple', x: -3, z: 6 },
  )
  expect(economy(town).cultureScore).toBe(0)
  expect(economy(town).beds).toBe(80)
  for (let z = 11; z <= 24; z++) town.buildings.push({ ...house, kind: 'road', z })
  town.buildings.push(
    { ...house, kind: 'actors', x: -2, z: 18 },
    { ...house, kind: 'theater', x: 1, z: 22 },
  )
  const r = economy(town)
  expect(r.culture.theater.size).toBeGreaterThan(0)
  expect(r.culture.theater.size).toBeLessThan(4)
  expect(r.beds).toBe(80 + 4 * r.culture.theater.size)
  expect(r.cultureScore).toBe(r.culture.theater.size * 25)
  town.buildings = town.buildings.filter((b) => b.kind !== 'road' || b.z !== 6)
  expect(economy(town).beds).toBe(80)
})

it('affianca una casa a 45° alla carreggiata fino al gomito, in entrambi gli ordini di posa', async () => {
  const { roadPlan, frontage, roadIssue, joins, occupancy } = await import('./roads')
  for (const sign of [-1, 1]) {
    const from = { x: -3, z: 3 * sign },
      to = { x: 1, z: -sign }
    const road = roadPlan(from, to)
    const corner = [...road, { ...to, kind: 'road' as const, x: 2, z: 0, turn: 1 }]
    const lot = { ...house, x: -2, z: sign === 1 ? -1 : 0, turn: sign === 1 ? 1 : 3 }
    expect(frontage({ ...lot, turn: 0 }, corner) % 2).toBe(1)
    expect(validate(corner, balance.stock, lot)).toBeNull()
    expect(roadPlan(from, to, 0, [lot])).toEqual(road)
    expect(roadIssue([lot], balance.stock, corner)).toBeNull()
    const town = [...corner, lot],
      grid = occupancy(town),
      edges = joins(town)
    for (const [i, r] of corner.entries()) {
      expect(grid.get(key(r.x, r.z))).toBe(r)
      if (i) expect(edges.get(corner[i - 1])).toContain(r)
    }
    expect(district(town, 10).linked.has(lot)).toBe(true)
    expect(validate(corner, balance.stock, { ...lot, x: -1 })).toBe('occupied')
  }
})
it('blocca il raccordo che attraverserebbe lo spigolo della casa fra due nodi liberi', () => {
  const lot = { ...house, turn: 1 }
  const a: Building = { kind: 'road', x: 2, z: 0, turn: 0 },
    b = { ...a, z: 1 }
  expect(validate([a], balance.stock, lot)).toBeNull()
  expect(validate([a, b], balance.stock, lot)).toBe('occupied')
  expect(validate([lot, a], balance.stock, b)).toBe('occupied')
})

it('unisce più aree anche a L, rialza il muro esistente e verifica tutti gli angoli del lotto', async () => {
  const { terracePlan, deckHeight } = await import('./construction')
  const list: Building[] = [],
    stock = { gold: 4000 }
  const parts = [
    terracePlan({ x: -42, z: 15 }, { x: -41, z: 19 }),
    terracePlan({ x: -40, z: 15 }, { x: -38, z: 19 }),
  ]
  parts.sort((a, b) => deckHeight(a) - deckHeight(b))
  expect(place(list, stock, parts[0])).toBe(true)
  expect(place(list, stock, { kind: 'wall', x: parts[0].x, z: 19, turn: 2 })).toBe(true)
  const old = list[1]
  expect(place(list, stock, parts[1])).toBe(true)
  expect(old.deck).toBeLessThan(list[1].deck!)
  expect(new Set(list.map((a) => a.deck)).size).toBe(1)
  const oblique: Building = { kind: 'house', x: -41, z: 16, turn: 1 }
  expect(place(list, stock, oblique)).toBe(true)
  expect(list.at(-1)?.deck).toBe(list[0].deck)
  expect(place(list, stock, terracePlan({ x: -37, z: 15 }, { x: -36, z: 16 }))).toBe(true)
  expect(validate(list, stock, { ...house, x: -38, z: 16 })).toBe('partialTerrace')
  expect(place(list, stock, { ...house, x: -38, z: 15 })).toBe(true)
  expect(new Set(list.map((a) => a.deck)).size).toBe(1)
})
it('il camminamento raggiunge la quota del piano al bordo, in entrambi i versi', async () => {
  const { walkHeight } = await import('../rendering/buildings')
  const a: Building = { kind: 'wall', x: 0, z: 0, turn: 2 }
  const b: Building = { ...a, x: 1, deck: 2 }
  for (const t of [0.5, 0.75, 1]) {
    expect(walkHeight(a, b, 1, 2, t)).toBe(2)
    expect(walkHeight(b, a, 2, 1, 1 - t)).toBe(2)
  }
})
it('controlla anche il lato a valle quando si alzano più moduli affiancati', async () => {
  const { terracePlan, terraceHeight, rules } = await import('./construction')
  const list: Building[] = [],
    stock = { gold: 2000 }
  const part = (z: number) => terracePlan({ x: -30, z }, { x: -28, z })
  for (const z of [7, 8, 9]) expect(terraceHeight([], part(z))).toBeLessThan(rules.terraceMeters)
  expect(place(list, stock, part(7))).toBe(true)
  expect(place(list, stock, part(8))).toBe(true)
  const before = structuredClone({ list, stock })
  expect(validate(list, stock, part(9))).toBe('tooHigh')
  expect(place(list, stock, part(9))).toBe(false)
  expect({ list, stock }).toEqual(before)
  expect(validate([], stock, terracePlan({ x: -30, z: 7 }, { x: -28, z: 9 }))).toBe('tooHigh')
})

it('protegge il bordo anche in diagonale, nelle due sequenze di posa', async () => {
  const { roadPlan, joins, roadIssue } = await import('./roads')
  const { terracePlan } = await import('./construction')
  const a: Building = { kind: 'road', x: -1, z: 0, turn: 3 },
    b = { ...a, x: 0, z: -1 }
  const deck = terracePlan({ x: 0, z: 0 }, { x: 2, z: 2 })
  expect(joins([a, b]).get(a)).toContain(b)
  expect(validate([a, b], balance.stock, deck)).toBe('occupied')
  expect(joins([a, b, deck]).get(a)).not.toContain(b)
  const route = roadPlan(a, b, 0, [deck])
  expect(route).toHaveLength(3)
  expect(roadIssue([deck], balance.stock, route)).toBeNull()
  expect(roadIssue([deck], balance.stock, [a, b])).toBe('noPath')
})

it('taglia solo il cordolo interno e lascia aperto il centro di un incrocio', async () => {
  const { curbInset } = await import('../rendering/buildings')
  const a: Building = { kind: 'road', x: 0, z: 0, turn: 0 }
  const n = { ...a, z: 1 },
    e = { ...a, x: 1 },
    w = { ...a, x: -1 },
    s = { ...a, z: -1 }
  expect(curbInset(a, n, 1, [n, e])).toBeCloseTo(0.31)
  expect(curbInset(a, n, -1, [n, e])).toBe(0)
  expect(curbInset(a, n, 1, [n, s])).toBe(0)
  for (const b of [n, e, w, s])
    for (const side of [-1, 1]) expect(curbInset(a, b, side, [n, e, w, s])).toBeCloseTo(0.31)
  expect(curbInset(a, n, 1, [n, { ...e, z: -1 }])).toBeCloseTo(0.31 * (Math.SQRT2 - 1))
})

it('rifiuta le sostruzioni sul piano senza addebitare denari', async () => {
  const { terracePlan } = await import('./construction')
  const stock = { gold: 1200 }
  for (const n of [0, 2]) {
    const deck = terracePlan({ x: 0, z: 0 }, { x: n, z: n })
    expect(validate([], stock, deck)).toBe('tooFlat')
    expect(place([], stock, deck)).toBe(false)
  }
  expect(stock.gold).toBe(1200)
})
