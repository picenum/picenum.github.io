import { terrain } from '../world/terrain'
import {
  address,
  balance,
  empty,
  policy,
  key,
  type Inventory,
  type Building,
  type Kind,
  type Households,
  type TradeRoute,
} from '../data/game'
import { validate } from './construction'
import { woods, type Clearing } from '../world/forest'
import { occupancy } from './roads'
import { economy } from './economy'
export function start() {
  const buildings: Building[] = []
  function add(kind: Kind, x: number, z: number, turn = 0) {
    const b = { kind, x, z, turn }
    if (!validate(buildings, balance.stock, b)) buildings.push(b)
  }
  for (let x = -6; x <= 5; x++) add('road', x, 0, 2)
  for (let z = -4; z <= 4; z++) if (z) add('road', 0, z)
  add('house', -2, -2)
  add('house', 1, -2)
  add('house', -2, 1, 4)
  add('house', 2, 1, 4)
  add('well', 1, 1)
  add('farm', -5, -2)
  add('field', -5, 1, 4)
  add('granary', 3, -2)
  add('market', -2, -4)
  add('bakery', -2, 3)
  const inventory: Record<number, Inventory> = { [key(3, -2)]: { ...empty(), grain: 16, bread: 4 } }
  const households: Households = {}
  for (const house of buildings.filter((b) => b.kind === 'house'))
    households[address(house)] = { tier: 'settlers', people: 4 }
  return {
    format: 4,
    terrain,
    buildings,
    stock: { ...balance.stock },
    households,
    caravans: [] as TradeRoute[],
    elapsed: 0,
    inventory,
    policy: policy(),
    cleared: clearLots({}, buildings),
  }
}
export function clearLots(cleared: Clearing, buildings: Building[]) {
  const result = { ...cleared }
  for (const id of occupancy(buildings).keys()) if (woods.has(id)) result[id] = 0
  return result
}
export type World = ReturnType<typeof start>
export function advance(world: World, ms: number) {
  world.elapsed += ms
  let changed = false
  while (world.elapsed >= balance.stepMs) {
    changed = true
    world.elapsed -= balance.stepMs
    const report = economy(world)
    const { inventory, stock, nextHouseholds, cuts } = report
    const cleared = { ...world.cleared }
    let replant = cuts.size > 0
    for (const id of Object.keys(cleared).map(Number)) {
      if (cleared[id] > 0 && --cleared[id] === 0) {
        delete cleared[id]
        replant = true
      }
    }
    for (const id of cuts) cleared[id] = balance.regrow
    if (replant || Object.values(cleared).some((t) => t > 0)) world.cleared = cleared
    world.inventory = inventory
    world.stock = stock

    world.households = nextHouseholds
  }
  return changed
}
