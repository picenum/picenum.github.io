import { founders } from './life'
import { arrivals } from './arrivals'
import { place, validate } from './construction'
import { dismantle } from './crossings'
import { district } from './population'
import { formation, marchPath } from './march'
import { expect, it } from 'vitest'
import { balance, danger, empty, healthy, key, type Building, type Kind } from '../data/game'
import { start, advance } from './world'
import { economy, address } from './economy'
import { activity, residents, thought } from './citizens'
import { compatible } from '../persistence/save'

function town(...kinds: Kind[]) {
  const w = start()
  w.census = founders(w.buildings, 60)
  const add = (kind: Kind, x: number, z: number) => {
    const b: Building = { kind, x, z, turn: 0 }
    w.buildings.push(b)
    return b
  }
  for (let x = 6; x < 6 + kinds.length * 3; x++) add('road', x, 0)
  const sites = kinds.map((kind, i) => add(kind, 6 + i * 3, 1))
  add('store', 1, -4)
  const stock = (w.inventory[key(1, -4)] = { ...empty() })
  return { w, stock, sites }
}
it('trasforma materie prime locali, preleva mangime e distribuisce una dieta varia', () => {
  const { w } = town('orchard', 'pigsty', 'butcher', 'mine', 'smith', 'pit', 'potter')
  const r = economy(w)
  expect(r.next.weapons).toBe(2)
  expect(r.next.metal).toBe(2)
  expect(r.next.pottery).toBe(4)
  expect(r.next.clay).toBe(2)
  expect(r.varied.size).toBe(4)
  expect(r.next.grain + r.next.olives + r.next.pork).toBe(36 + 10 + 7 + 6 - 2 - 16)
})
it('importa metallo e vende solo i gioielli oltre la riserva', () => {
  const { w } = town('depot', 'goldsmith')
  w.policy.orders.metal = { mode: 'buy', limit: 3 }
  w.policy.orders.jewels = { mode: 'sell', limit: 1 }
  const r = economy(w)
  expect(r.trade.metal).toBe(3)
  expect(r.trade.jewels).toBe(-1)
  expect(r.next.jewels).toBe(1)
})
it('il forte parte vuoto e riceve una recluta per arma, senza spese doppie alle incursioni', () => {
  const {
    w,
    stock,
    sites: [f, b],
  } = town('fort', 'barracks')
  stock.weapons = 2
  const before = economy(w)
  expect(before.training.get(b)?.fort).toBe(f)
  expect(before.regiments.size).toBe(0)
  expect(arrivals(w).some((a) => a.journey === 'recruit')).toBe(true)
  expect(before.next.weapons).toBe(1)
  advance(w, balance.stepMs * 3)
  expect(w.garrisons[address(f)]).toBe(2)
  expect(economy(w).blocked.get(b)).toBe('needsWeapons')
  w.cycle = danger.raidPeriod - 1
  expect(economy(w).next.weapons).toBe(0)
  expect(economy(w).regiments.has(f)).toBe(true)
})
it('si inserisce una torre sul muro e la ronda non supera un varco', () => {
  const { w } = town('watch')
  const tower: Building = { kind: 'tower', turn: 0, x: 5, z: 1 }
  expect(validate(w.buildings, w.stock, tower)).toBe('needsWall')
  for (const z of [1, 2, 3, 5]) w.buildings.push({ ...tower, kind: 'wall', z })
  expect(place(w.buildings, w.stock, tower)).toBe(true)
  const built = w.buildings.at(-1)!
  expect(economy(w).guarded.size).toBeGreaterThan(0)
  const guard = residents(w).find((p) => p.job === built)
  expect(guard?.legs[0].route.map((t) => t.z)).toEqual([1, 2, 3, 2, 1])
  expect(dismantle(w.buildings, built).at(-1)?.kind).toBe('wall')
})
it('la piazza pavimenta nove celle stradali all’incrocio e ripristina le due strade', () => {
  const w = start()
  const b: Building = { kind: 'plaza', x: -1, z: -1, turn: 0 }
  const roads = w.buildings.filter((b) => b.kind === 'road')
  const list = roads.filter((r) => !r.z)
  expect(validate(list, w.stock, b)).toBe('needsJunction')
  const a = roads.find((r) => r.x === -4)!,
    c = roads.find((r) => r.z === 4)!
  expect(place(roads, w.stock, b)).toBe(true)
  const square = roads.at(-1)!
  expect(square.paving).toHaveLength(9)
  const net = district(roads, 0)
  expect(net.path(a, c, true).route.some((r) => square.paving!.includes(r))).toBe(true)
  expect(dismantle(roads, square)).toHaveLength(20)
})
it('il macello e l’osteria richiedono rifornimenti reali', () => {
  const { w, stock, sites } = town('tavern', 'pigsty', 'butcher')
  stock.wine = 1
  const r = economy(w)
  expect(r.diners.size).toBeGreaterThan(0)
  expect(r.next.pigs + r.next.wine).toBe(0)
  sites[2].paused = true
  expect(economy(w).next.pigs).toBe(2)
  expect(economy(w).blocked.get(sites[0])).toBe('needsMeal')
})
it('i nuovi arrivati e i mercanti entrano lungo la rete prima del saldo', () => {
  const { w, stock, sites } = town('depot')
  w.census = founders(w.buildings, 16)
  stock.stone = 10
  w.policy.orders.stone = { mode: 'sell', limit: 5 }
  const group = arrivals(w)
  const traders = group.filter((a) => a.journey === 'merchant')
  expect(traders[0].job).toBe(sites[0])
  expect(traders[0].legs[0].route.length).toBeGreaterThan(1)
  const count = group.filter((a) => a.journey === 'settler').length
  expect(count).toBeGreaterThan(0)
  advance(w, balance.stepMs)
  expect(w.census.people.length).toBe(16 + count)
  const people = residents({ ...w })
  expect(people.some((p) => p.age === 'child')).toBe(true)
  expect(people.some((p) => p.age === 'elder')).toBe(true)
  expect(people.every((p) => p.age === 'adult' || !p.job)).toBe(true)
})
it('un incendio si propaga e i vigili lo spengono, il cittadino segnala il pericolo', () => {
  const { w, sites } = town('watch')
  const person = residents({ ...w })[0]
  const id = address(person.home)
  w.conditions[id] = { ...healthy(), fire: 100 }
  expect(thought(w, 0, person.home)).toBe('fire')
  expect(economy(w).levels.get(person.home)).toBe(3)
  sites[0].paused = true
  expect(Object.values(economy(w).conditions).some((c) => c.fire === 15)).toBe(true)
  sites[0].paused = false
  advance(w, balance.stepMs * 3)
  expect(w.conditions[id].fire).toBe(0)
  expect(compatible(structuredClone(w))).toBe(true)
})
it('ingegneri e ambulatorio ripristinano l’abitabilità', () => {
  const { w } = town('clinic', 'engineers')
  const h = economy(w).houses[0]
  w.conditions[address(h)] = { fire: 0, wear: 100, illness: 100 }
  expect(economy(w).emergencies.get(h)).toBe('wear')
  advance(w, balance.stepMs * 4)
  expect(w.conditions[address(h)]).toEqual(healthy())
  expect(economy(w).levels.get(h)).toBe(3)
})

it('gli ingegneri usano il travertino per consolidare subito i lotti più danneggiati', () => {
  const { w, stock } = town('engineers')
  const id = address(economy(w).houses[0])
  w.conditions[id] = { ...healthy(), wear: 84 }
  stock.stone = 1
  advance(w, balance.stepMs)
  expect(w.conditions[id].wear).toBe(0)
  expect(w.inventory[key(1, -4)].stone).toBe(0)
})

it('il forno, il frantoio e la cantina trasformano le scorte prima della distribuzione', () => {
  const { w } = town('bakery', 'orchard', 'press', 'vineyard', 'winery')
  const market = w.buildings.find((b) => b.kind === 'market')!
  market.paused = true
  const r = economy(w)
  expect(r.next).toMatchObject({ bread: 7, oil: 3, wine: 3, grapes: 3, olives: 4 })
  market.paused = false
  const served = economy(w)
  expect(served.cellar.size).toBe(3)
  expect(served.next.oil + served.next.wine).toBe(0)
  expect(served.next.bread).toBeLessThan(7)
})
it('lo scultore rifornisce la piazza una volta, il centro città raggiunge tutte le abitazioni', () => {
  const { w, stock, sites } = town('plaza', 'forum', 'sculptor')
  stock.stone = 8
  const id = address(sites[0])
  const r = economy(w)
  expect(r.civicGroups.forum.size).toBe(r.houses.length)
  expect(r.bonus).toBeGreaterThan(0)
  expect(w.monuments[id]).toBeUndefined()
  expect(r.monuments[id]).toBe(true)
  expect(r.next.statues).toBe(0)
  advance(w, balance.stepMs)
  expect(w.monuments[id]).toBe(true)
  expect(economy(w).next.statues).toBe(1)
})
it('la caserma schiera sedici persone e la protezione segue la marcia', () => {
  const {
    w,
    stock,
    sites: [b],
  } = town('fort', 'barracks')
  stock.weapons = 17
  advance(w, 16 * balance.stepMs)
  expect(w.garrisons[address(b)]).toBe(16)
  expect(economy(w).next.weapons).toBe(1)
  const r = economy(w)
  const troops = residents(w).filter((p) => p.rank !== undefined)
  expect(troops.map((p) => p.rank)).toEqual(Array.from({ length: 16 }, (_, i) => i))
  const from = r.access(b)[0]
  const path = marchPath(w, b, from, { x: 21, z: 0 })
  expect(path.at(-1)).toEqual({ x: 21, z: 0 })
  w.orders[address(b)] = { path, start: 0 }
  expect(formation(w, b, from, 2).moving).toBe(true)
  expect(economy(w, 0).guarded.size).toBe(4)
  expect(economy(w, 30).guarded.size).toBe(0)
  expect(compatible(structuredClone(w))).toBe(true)
  expect(economy(w).training.size).toBe(0)
  w.cycle = danger.raidPeriod - 1
  expect(economy(w, 30).loss).toBe(0) // No raid without an approaching party.
})
it('le ronde, il lavoro e le visite usano itinerari continui e tornano al punto di partenza', () => {
  const { w } = town('watch', 'temple', 'actors', 'theater')
  const people = residents(w)
  const stops = people.flatMap((p) => p.legs.map((l) => l.purpose))
  expect(new Set(stops)).toEqual(
    new Set([
      'talk',
      'offering',
      'patrol',
      'work',
      'prayer',
      'perform',
      'show',
      'water',
      'shopping',
      'home',
    ]),
  )
  for (const p of people) {
    if (p.haul) {
      expect(p.haul.length).toBeGreaterThan(1)
      continue
    }
    let last = p.legs.at(-1)!.route.at(-1)
    for (const leg of p.legs) {
      expect(leg.route[0]).toBe(last)
      last = leg.route.at(-1)
    }
    expect(activity(p, 0)?.a).toBe(activity(p, p.duration)?.a)
  }
})

it('la lana arriva al telaio e le stoffe sono distribuite anche senza mobili', () => {
  const { w, sites } = town('shop', 'sheepfold', 'weaver')
  const report = economy(w)
  expect(report.next.wool).toBe(3)
  expect(report.clothed.size).toBeGreaterThan(0)
  expect(report.clothed.size + report.next.cloth).toBe(4)
  expect(report.furnished.size).toBe(0)
  const people = residents(w)
  const drivers = [...people, ...arrivals(w)].filter((p) => p.haul)
  for (const [b, path] of report.routes)
    if (path.length > 1) expect(drivers.filter((p) => p.job === b)).toHaveLength(1)
  for (const kind of ['sheepfold', 'weaver', 'field'])
    expect(people.some((p) => p.job?.kind === kind && p.legs[0]?.target.kind === kind)).toBe(true)
  sites[1].paused = true
  expect(economy(w).clothed.size).toBe(0)
})

it('il reparto incompleto torna al forte e riprende a reclutare', async () => {
  const {
    w,
    stock,
    sites: [fort],
  } = town('fort', 'barracks')
  stock.weapons = 10
  const id = address(fort)
  w.garrisons[id] = 4
  const { set, get, beginMarch, confirmBuild, pick, recall } = await import('../ui/store')
  const old = get()
  try {
    set({ world: w, selected: fort })
    beginMarch()
    pick({ x: 15, z: 0 }, true)
    confirmBuild()
    const away = get().world
    expect(away.orders[id]).toBeDefined()
    advance(away, balance.stepMs * 2)
    expect(away.garrisons[id]).toBe(4)
    set({ selected: fort })
    recall()
    const home = get().world
    expect(home.orders[id].returning).toBe(true)
    advance(home, balance.stepMs * 3)
    expect(home.orders[id]).toBeUndefined()
    expect(home.garrisons[id]).toBeGreaterThan(4)
  } finally {
    set(old)
  }
})

it('centro città e biblioteca servono perfino un altro quartiere, senza cumulare il gettito', () => {
  const { w, sites } = town('library', 'forum')
  const h: Building = { kind: 'house', x: 45, z: 1, turn: 0 }
  w.buildings.push(h, { kind: 'road', x: 45, z: 0, turn: 0 })
  const r = economy(w)
  expect(r.path(sites[1], h).steps).toBe(Infinity)
  expect(r.civicGroups.forum.has(h)).toBe(true)
  expect(r.culture.library.has(h)).toBe(true)
  expect(r.bonus).toBe(Math.floor(w.census.people.length / 10))
  w.buildings.push({ kind: 'forum', x: 6, z: -3, turn: 0 })
  expect(economy(w).bonus).toBe(r.bonus)
  for (const b of w.buildings) if (b.kind === 'forum' || b.kind === 'library') b.paused = true
  expect(economy(w).bonus).toBe(0)
  expect(economy(w).culture.library.has(h)).toBe(false)
})
