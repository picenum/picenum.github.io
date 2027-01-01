import { formation, marchPath } from './march'
import { expect, it } from 'vitest'
import { balance, danger, empty, healthy, key, type Building, type Kind } from '../data/game'
import { start, advance } from './world'
import { economy, address } from './economy'
import { activity, residents, thought } from './citizens'
import { compatible } from '../persistence/save'

function town(...kinds: Kind[]) {
  const w = start()
  w.people = 60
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
  const { w } = town('orchard', 'pigsty', 'mine', 'smith', 'pit', 'potter')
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
it('le incursioni consumano armi solo al momento della difesa', () => {
  const { w, stock } = town('barracks')
  stock.weapons = 2
  expect(economy(w).next.weapons).toBe(2)
  w.cycle = danger.raidPeriod - 1
  const r = economy(w)
  expect(r.guarded.size).toBe(4)
  expect(r.next.weapons).toBe(0)
  expect(r.loss).toBe(0)
  stock.weapons = 0
  expect(economy(w).loss).toBe(48)
})
it('la torre ha bisogno del muro vicino', () => {
  const { w } = town('tower')
  expect(economy(w).guarded.size).toBe(0)
  w.buildings.push({ kind: 'wall', turn: 0, x: 6, z: 2 })
  expect(economy(w).guarded.size).toBeGreaterThan(0)
})
it('un incendio si propaga e i vigili lo spengono, il cittadino segnala il pericolo', () => {
  const { w, sites } = town('watch')
  const person = residents({ ...w })[0]
  const id = address(person.home)
  w.conditions[id] = { ...healthy(), fire: 100 }
  expect(thought(w, 0, person.home)).toBe('fire')
  expect(economy(w).levels.get(person.home)).toBe(0)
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
it('lo scultore rifornisce la piazza una volta, foro e curia raggiungono le abitazioni', () => {
  const { w, stock, sites } = town('plaza', 'curia', 'forum', 'sculptor')
  stock.stone = 8
  const id = address(sites[0])
  const r = economy(w)
  expect(r.civicGroups.forum.size).toBeGreaterThan(0)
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
  } = town('barracks')
  stock.weapons = 2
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
  stock.weapons = 0
  expect(residents({ ...w }).some((p) => p.rank !== undefined)).toBe(false)
})
it('le ronde, il lavoro e le visite usano itinerari continui e tornano al punto di partenza', () => {
  const { w } = town('odeon', 'watch', 'temple')
  const people = residents(w)
  const stops = people.flatMap((p) => p.legs.map((l) => l.purpose))
  expect(new Set(stops)).toEqual(
    new Set(['patrol', 'work', 'prayer', 'show', 'water', 'shopping', 'home']),
  )
  for (const p of people) {
    let last = p.legs.at(-1)!.route.at(-1)
    for (const leg of p.legs) {
      expect(leg.route[0]).toBe(last)
      last = leg.route.at(-1)
    }
    expect(activity(p, 0)?.a).toBe(activity(p, p.duration)?.a)
  }
})
