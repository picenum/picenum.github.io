import { size, type Building } from '../data/game'
import { district } from './population'

// Readable city-builder service model. This is a PICENUM rule set.
export function services(buildings: Building[], people: number, grain: number) {
  const network = district(buildings, people, grain)

  const houses = buildings.filter((b) => b.kind === 'house')
  const homes = houses.map((b) => {
    const road = network.linked.has(b)
    const water = network.served.has(b)
    const food = network.food.has(b)
    const level = network.levels.get(b) ?? 0
    const { w, d } = size(b)
    return { building: b, x: b.x + w / 2, z: b.z + d / 2, road, water, food, level }
  })
  return {
    ...network,
    homes,
    coverage: {
      road: homes.filter((h) => h.road).length,
      water: homes.filter((h) => h.water).length,
      food: homes.filter((h) => h.food).length,
    },
    total: homes.length,
  }
}
