import { expect, it } from 'vitest'
import { balance, danger, empty, healthy, key, type Building, type Kind } from '../data/game'
import { start, advance } from './world'
import { economy, address } from './economy'
import { residents, thought } from './citizens'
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
