import { terrain } from '../world/terrain'
import { balance, type Building, type Kind } from '../data/game'
import { validate } from './construction'
import { district, grow } from './population'
import { economy, transact } from './economy'
export function start() {
  const buildings: Building[] = []
  function add(kind: Kind, x: number, z: number, turn = 0) {
    const b = { kind, x, z, turn }
    if (!validate(buildings, balance.stock, b)) buildings.push(b)
  }
  for (let x = -6; x <= 5; x++) add('road', x, 0)
  for (let z = -4; z <= 4; z++) if (z) add('road', 0, z)
  add('house', -2, -2)
  add('house', 1, -2)
  add('house', -2, 1, 2)
  add('house', 2, 1, 2)
  add('well', 1, 1)
  add('farm', -5, -2)
  add('field', -5, 1, 2)
  return {
    format: 1,
    terrain,
    buildings,
    stock: { ...balance.stock },
    people: 16,
    day: 1,
    elapsed: 0,
  }
}
export type World = ReturnType<typeof start>
export function advance(world: World, ms: number) {
  world.elapsed += ms
  while (world.elapsed >= balance.dayMs) {
    world.elapsed -= balance.dayMs
    const { active, beds } = district(world.buildings, world.people, world.stock.grain)
    const fed = transact(world.stock, economy(active, world.people))
    world.people = grow(world.people, beds, fed, ++world.day)
  }
}
