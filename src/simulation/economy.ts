import {
  balance,
  amenities,
  bedsPerLevel,
  center,
  empty,
  goods,
  key,
  prices,
  specs,
  type Building,
  type Good,
  type Inventory,
} from '../data/game'
import { woods } from '../world/forest'
import { district } from './population'
import type { World } from './world'

export const address = (b: Building) => key(b.x, b.z)
export const space = (b: Building, items: Inventory) =>
  specs[b.kind].capacity - goods.reduce((sum, g) => sum + items[g], 0)
type Problem =
  | 'needsWell'
  | 'needsFuel'
  | 'noStorage'
  | 'storageFull'
  | 'noTrees'
  | 'needsWood'
  | 'noSupply'
  | 'noHomes'
const kindFor = (g: Good) => (g === 'grain' ? 'granary' : 'store')

// Project one complete settlement without mutating the city. The same projection
// drives the advisor, route animations and the next committed simulation step.
export function economy(w: World) {
  const operating = w.buildings.filter((b) => b.support !== 'base')
  const net = district(operating, w.people)
  const { active, houses, path, linked, served } = net
  const inventory: Record<number, Inventory> = {}

  const stock = { ...w.stock }
  const depots = operating.filter((b) => b.kind === 'granary' || b.kind === 'store')
  const open = depots.filter((b) => active.has(b))
  const total = empty(),
    next = empty(),
    trade = empty()
  const blocked = new Map<Building, Problem>()
  const routes = new Map<Building, Building[]>()
  const customers = new Map<Building, Building[]>()
  const cuts = new Set<number>()
  const contents = (b: Building) => inventory[address(b)]
  for (const b of depots) {
    inventory[address(b)] = { ...(w.inventory[address(b)] ?? empty()) }
    for (const g of goods) total[g] += contents(b)[g]
  }

  function add(b: Building, g: Good, n: number) {
    const quantity = Math.min(n, Math.max(0, space(b, contents(b))))
    contents(b)[g] += quantity
    return quantity
  }

  const accessible = (b: Building, g: Good) =>
    open
      .filter((d) => d.kind === kindFor(g) && Number.isFinite(path(b, d).steps))
      .sort((a, c) => path(b, a).steps - path(b, c).steps)
  const taxes = Math.floor(w.people * [0.15, 0.25, 0.38][w.policy.tax])
  const jobs = [...active].reduce((n, b) => n + specs[b.kind].jobs, 0)
  const wages = Math.ceil(jobs * [0.35, 0.55, 0.8][w.policy.wage])
  const paid = Math.min(wages, stock.gold + taxes)
  stock.gold += taxes - paid
  const exchanges = [...active].filter((b) => b.kind === 'depot')
  const available = new Set<Good>()
  let purchases = 0,
    sales = 0
  function exchange(mode: 'buy' | 'sell') {
    for (const g of goods) {
      const order = w.policy.orders[g],
        quote = prices[g]
      const stores = [...new Set(exchanges.flatMap((b) => accessible(b, g)))]
      if (stores.length) available.add(g)
      if (order.mode !== mode) continue
      let amount = stores.reduce((n, b) => n + contents(b)[g], 0)
      let remaining = quote.quota
      for (const d of stores) {
        if (mode === 'buy') {
          const units = add(
            d,
            g,
            Math.min(
              remaining,
              Math.max(0, order.limit - amount),
              Math.floor(stock.gold / quote.buy),
            ),
          )
          purchases += units * quote.buy
          stock.gold -= units * quote.buy
          remaining -= units
          amount += units
          trade[g] += units
        } else {
          const units = Math.min(remaining, Math.max(0, amount - order.limit), contents(d)[g])
          contents(d)[g] -= units
          sales += units * quote.sell
          stock.gold += units * quote.sell
          remaining -= units
          amount -= units
          trade[g] -= units
        }
      }
    }
  }
  exchange('buy')
  function output(source: Building, g: Good, n: number) {
    const stores = accessible(source, g)
    for (const d of stores) {
      const sent = add(d, g, n)
      if (sent) {
        routes.set(source, path(source, d, true).route.reverse())
        return true
      }
    }
    blocked.set(source, stores.length ? 'storageFull' : 'noStorage')
    return false
  }
  for (const farm of net.growers.values()) output(farm, 'grain', balance.yield.field)
  for (const b of active) {
    if (b.kind === 'quarry') output(b, 'stone', balance.yield.quarry)
    if (b.kind !== 'forest') continue
    const c = center(b),
      r = specs.forest.capacity
    let id: number | undefined,
      best = r
    for (let x = c.x - r; x <= c.x + r; x++)
      for (let z = c.z - r; z <= c.z + r; z++) {
        const k = key(x, z),
          tree = woods.get(k)
        if (!tree || net.grid.has(k) || k in w.cleared || cuts.has(k)) continue
        const dist = Math.hypot(tree.x - c.x, tree.z - c.z)
        if (dist <= best) {
          id = k
          best = dist
        }
      }
    if (id === undefined) blocked.set(b, 'noTrees')
    else if (output(b, 'wood', balance.yield.forest)) cuts.add(id)
  }
  for (const b of active)
    if (b.kind === 'carpenter') {
      const stores = accessible(b, 'wood')
      const source = stores.find((d) => contents(d).wood >= balance.woodPerBatch)
      if (!source) {
        blocked.set(b, stores.length ? 'needsWood' : 'noStorage')
        continue
      }
      contents(source).wood -= balance.woodPerBatch
      if (!output(b, 'furniture', balance.yield.carpenter))
        contents(source).wood += balance.woodPerBatch
    }
  const food = new Set<Building>(),
    furnished = new Set<Building>()
  const rations = Math.max(
    1,
    Math.ceil((w.people * balance.foodPerPerson) / Math.max(1, houses.length)),
  )
  function closestHomes(b: Building, provided: Set<Building>, count: number) {
    return houses
      .filter((h) => !provided.has(h) && (b.kind !== 'shop' || food.has(h)))
      .map((h) => ({ h, steps: path(b, h).steps }))
      .filter((p) => p.steps <= specs[b.kind].capacity)
      .sort((a, c) => a.steps - c.steps)
      .slice(0, count)
      .map(({ h }) => h)
  }
  for (const kind of ['market', 'shop'] as const) {
    const g = kind === 'market' ? 'grain' : 'furniture',
      provided = kind === 'market' ? food : furnished
    const need = kind === 'market' ? rations : 1
    for (const b of active)
      if (b.kind === kind) {
        const stores = accessible(b, g)
        const homes = closestHomes(b, provided, balance.marketHomes)
        const servedHomes: Building[] = []
        for (const h of homes) {
          const source = stores.find((d) => contents(d)[g] >= need)
          if (!source) break
          contents(source)[g] -= need
          if (!routes.has(b)) routes.set(b, path(b, source, true).route)
          servedHomes.push(h)
          provided.add(h)
        }
        customers.set(b, servedHomes)
        if (!servedHomes.length)
          blocked.set(b, !stores.length ? 'noStorage' : !homes.length ? 'noHomes' : 'noSupply')
      }
  }
  // A single firing serves a neighborhood. Furniture makers have first use of timber.
  const bathed = new Set<Building>()
  for (const b of active) {
    if (b.kind !== 'baths') continue
    const homes = closestHomes(b, bathed, balance.bathHomes)
    const stores = accessible(b, 'wood')
    const source = stores.find((d) => contents(d).wood >= balance.bathFuel)
    if (!net.hasWater(b)) blocked.set(b, 'needsWell')
    else if (!homes.length) blocked.set(b, 'noHomes')
    else if (!source) blocked.set(b, stores.length ? 'needsFuel' : 'noStorage')
    else {
      contents(source).wood -= balance.bathFuel
      routes.set(b, path(b, source, true).route)
      customers.set(b, homes)
      for (const h of homes) bathed.add(h)
    }
  }
  exchange('sell')
  for (const g of goods) next[g] = depots.reduce((sum, b) => sum + contents(b)[g], 0)
  const levels = new Map<Building, number>()
  const providers = { road: linked, well: served, market: food, shop: furnished, baths: bathed }
  for (const h of houses) {
    const missing = amenities.findIndex((kind) => !providers[kind].has(h))
    levels.set(h, missing < 0 ? amenities.length : missing)
  }
  const beds = [...levels.values()].reduce((sum, l) => sum + bedsPerLevel * l, 0)
  const coverage = {
    road: houses.filter((h) => linked.has(h)).length,
    water: served.size,
    food: food.size,
    furniture: furnished.size,
    baths: bathed.size,
  }
  const mood =
    (20 * coverage.road +
      20 * coverage.water +
      40 * coverage.food +
      20 * coverage.furniture +
      balance.bathMood * coverage.baths) /
    Math.max(1, houses.length)
  const happiness = houses.length
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            mood + (1 - w.policy.tax) * 14 + (w.policy.wage - 1) * 12 - (paid < wages ? 25 : 0),
          ),
        ),
      )
    : 0
  return {
    ...net,
    inventory,
    stock,
    total,
    next,
    trade,
    available,
    taxes,
    wages,
    paid,
    purchases,
    sales,
    jobs,
    blocked,
    cuts,
    routes,
    customers,
    food,
    furnished,
    bathed,
    providers,
    levels,
    beds,
    happiness,
    coverage,
    exchanges,
  }
}
