import { settleFunerals, type Memorial, type Pending } from './funerals'
import type { Incursion } from './raid'
import type { Districts } from './neighborhood'
import { format } from '../data/version'
import type { Dispatch } from './brigade'
import { founders } from './life'
import type { March } from './march'
import { terrain } from '../world/terrain'
import {
  type Condition,
  balance,
  empty,
  policy,
  key,
  type Inventory,
  type Building,
  type Kind,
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
  add('well', 1, 1, 6)
  add('farm', -5, -2)
  add('field', -5, 1, 4)
  add('granary', 3, -2)
  add('market', -2, -4)
  const inventory: Record<number, Inventory> = { [key(3, -2)]: { ...empty(), grain: 36 } }
  return {
    format,
    dispatch: {} as Dispatch,
    garrisons: {} as Record<number, number>,
    orders: {} as Record<number, March>,
    monuments: {} as Record<number, boolean>,
    waiting: [] as Pending[],
    burials: {} as Record<number, Memorial[]>,
    cycle: 0,
    conditions: {} as Record<number, Condition>,
    districts: {} as Districts,
    incursion: null as Incursion | null,
    lastTheft: 0,
    lastLoss: 0,
    terrain,
    buildings,
    stock: { ...balance.stock },
    census: founders(buildings),
    elapsed: 0,
    inventory,
    policy: policy(),
    cleared: clearLots({}, buildings),
  }
}
export function clearLots(cleared: Clearing, buildings: Building[]) {
  const result = { ...cleared }
  for (const id of occupancy(buildings, 'wall').keys()) if (woods.has(id)) result[id] = 0
  for (const b of buildings)
    if (b.kind === 'terrace') {
      for (let x = 0; x < (b.extent?.w ?? 1); x++)
        for (let z = 0; z < (b.extent?.d ?? 1); z++) {
          const id = key(b.x + x, b.z + z)
          if (woods.has(id)) result[id] = 0
        }
    }
  return result
}
export type World = ReturnType<typeof start>
export function advance(world: World, ms: number) {
  world.elapsed += ms
  let changed = false
  while (world.elapsed >= balance.stepMs) {
    changed = true
    world.elapsed -= balance.stepMs
    const report = economy(world, ((world.cycle + 1) * balance.stepMs) / 1000)
    const { inventory, stock, cuts } = report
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
    world.cycle++
    settleFunerals(world, report.funerals, report.population.deceased)
    world.orders = { ...world.orders }
    for (const [id, o] of Object.entries(world.orders))
      if (
        o.returning &&
        ((world.cycle * balance.stepMs) / 1000 - o.start) * 0.9 >= o.path.length - 1
      )
        delete world.orders[Number(id)]
    world.garrisons = report.nextGarrisons
    world.monuments = report.monuments
    world.conditions = report.conditions
    world.districts = report.society.next
    world.incursion = report.incursion
    world.lastTheft = report.theft
    world.dispatch = report.brigade.next
    if (report.raid) world.lastLoss = report.loss
    world.inventory = inventory
    world.stock = stock

    world.census = report.population.next
  }
  return changed
}
