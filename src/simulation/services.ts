import { size, type Building } from '../data/game'
import { district, distance } from './population'

// Readable city-builder service model. This is a PICENUM rule set.
export function services(buildings: Building[], people: number, grain: number) {
  const network = district(buildings, people)
  const granaries = buildings.filter((b) => b.kind === 'granary' && network.linked.has(b))
  const houses = buildings.filter((b) => b.kind === 'house')
  const homes = houses.map((b) => {
    const road = network.linked.has(b)
    const water = network.served.has(b)
    const food = grain > 0 && granaries.some((g) => distance(g, b) <= 8)
    const neighbors = houses.filter((h) => h !== b && distance(h, b) <= 5).length
    const level = !road ? 0 : water && food && neighbors >= 2 ? 3 : water && grain > 0 ? 2 : 1
    const { w, d } = size(b)
    return { building: b, x: b.x + w / 2, z: b.z + d / 2, road, water, food, level }
  })
  return {
    homes,
    coverage: {
      road: homes.filter((h) => h.road).length,
      water: homes.filter((h) => h.water).length,
      food: homes.filter((h) => h.food).length,
    },
    total: homes.length,
  }
}
