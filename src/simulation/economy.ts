import {
  address,
  balance,
  foodGood,
  residence,
  household,
  center,
  empty,
  goods,
  key,
  prices,
  specs,
  type Building,
  type Good,
  type Inventory,
  type Households,
  type TradeRoute,
} from '../data/game'
import { woods } from '../world/forest'
import { district } from './population'
import type { World } from './world'

export const space = (b: Building, items: Inventory) =>
  specs[b.kind].capacity - goods.reduce((sum, g) => sum + items[g], 0)
type Problem =
  'noStorage' | 'storageFull' | 'noTrees' | 'needsWood' | 'needsGrain' | 'noSupply' | 'noHomes'
const kindFor = (g: Good) => (foodGood(g) ? 'granary' : 'store')

// Project one complete settlement without mutating the city. The same projection
// drives the advisor, route animations and the next committed simulation step.
export function economy(w: World) {
  const net = district(w.buildings, w.households)
  const { active, houses, path, linked, served } = net
  const inventory: Record<number, Inventory> = {}

  const stock = { ...w.stock }
  const depots = w.buildings.filter((b) => b.kind === 'granary' || b.kind === 'store')
  const open = depots.filter((b) => active.has(b))
  const total = empty(),
    next = empty(),
    trade = empty(),
    production = empty(),
    consumption = empty()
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
  const taxes = Math.floor(
    (net.counts.settlers + net.counts.artisans * 2) * [0.25, 0.4, 0.55][w.policy.tax],
  )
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
  function output(source: Building, g: Good, n: number, fullBatch = false) {
    const stores = accessible(source, g)
    for (const d of stores) {
      if (fullBatch && space(d, contents(d)) < n) continue
      const sent = add(d, g, n)
      if (sent) {
        production[g] += sent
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
  for (const b of active) {
    if (b.kind !== 'bakery' && b.kind !== 'carpenter') continue
    const bakery = b.kind === 'bakery'
    const input = bakery ? 'grain' : 'wood'
    const batch = bakery ? balance.grainPerBatch : balance.woodPerBatch
    const product = bakery ? 'bread' : 'furniture'
    const yieldSize = bakery ? balance.breadPerBatch : balance.yield.carpenter
    const stores = accessible(b, input)
    const source = stores.find((d) => contents(d)[input] >= batch)
    if (!source) {
      blocked.set(b, stores.length ? (bakery ? 'needsGrain' : 'needsWood') : 'noStorage')
      continue
    }
    contents(source)[input] -= batch
    if (output(b, product, yieldSize, true)) consumption[input] += batch
    else contents(source)[input] += batch
  }
  const food = new Set<Building>(),
    furnished = new Set<Building>()
  const artisans = houses.filter((h) => household(w.households, h).tier === 'artisans')
  const demand = {
    ...consumption,
    bread: houses.filter((h) => linked.has(h)).length,
    furniture: artisans.filter((h) => linked.has(h)).length,
  }
  for (const kind of ['market', 'shop'] as const) {
    const g = kind === 'market' ? 'bread' : 'furniture'
    const provided = kind === 'market' ? food : furnished
    const candidates = kind === 'market' ? houses : artisans
    for (const b of active)
      if (b.kind === kind) {
        const stores = accessible(b, g)
        const homes = candidates
          .filter((h) => !provided.has(h))
          .map((h) => ({ h, steps: path(b, h).steps }))
          .filter((p) => p.steps <= specs[kind].capacity)
          .sort((a, c) => a.steps - c.steps)
        const servedHomes: Building[] = []
        for (const { h } of homes.slice(0, balance.marketHomes)) {
          const source = stores.find((d) => contents(d)[g] > 0)
          if (!source) break
          contents(source)[g]--
          consumption[g]++
          if (!routes.has(b)) routes.set(b, path(b, source, true).route)
          servedHomes.push(h)
          provided.add(h)
        }
        customers.set(b, servedHomes)
        if (!servedHomes.length)
          blocked.set(b, !stores.length ? 'noStorage' : !homes.length ? 'noHomes' : 'noSupply')
      }
  }
  // Local markets are supplied first. New shipments become usable on the next cycle.
  const posts = new Map(exchanges.map((b) => [address(b), b]))
  const shipments = new Map<TradeRoute, number>()
  const outgoing = new Map(depots.map((d) => [d, { ...contents(d) }]))
  const remaining = new Map(exchanges.map((b) => [b, balance.caravanCapacity]))
  for (const route of w.caravans) {
    let moved = 0
    const from = posts.get(route.from),
      to = posts.get(route.to)
    if (from && to && net.area(from) !== net.area(to)) {
      const sources = accessible(from, route.good)
      const targets = accessible(to, route.good)
      const usable = (d: Building) =>
        Math.min(outgoing.get(d)![route.good], contents(d)[route.good])
      const surplus = sources.reduce((sum, d) => sum + usable(d), 0) - route.reserve
      let budget = Math.min(route.amount, remaining.get(from)!, Math.max(0, surplus))
      for (const source of sources) {
        for (const target of targets) {
          const sent = add(target, route.good, Math.min(usable(source), budget))
          contents(source)[route.good] -= sent
          outgoing.get(source)![route.good] -= sent
          budget -= sent
          moved += sent
          if (!budget || !usable(source)) break
        }
        if (!budget) break
      }
      remaining.set(from, remaining.get(from)! - moved)
    }
    shipments.set(route, moved)
  }
  exchange('sell')
  for (const g of goods) next[g] = depots.reduce((sum, b) => sum + contents(b)[g], 0)
  const levels = new Map<Building, number>()
  const capacity = new Map<Building, number>()
  const nextHouseholds: Households = {}
  const promotable = new Set<Building>()
  let beds = 0
  for (const h of houses) {
    const home = household(w.households, h)
    const artisan = home.tier === 'artisans'
    const ready = food.has(h)
    const water = served.has(h)
    if (!artisan && ready && water && home.people >= residence.settlers) promotable.add(h)
    // Unfed colonies can still staff the first farm, bakery and market.
    let room = 0
    if (linked.has(h)) {
      if (artisan) room = 2 + (ready ? 4 : 0) + (water ? 2 : 0) + (furnished.has(h) ? 2 : 0)
      else room = ready ? residence.settlers : 3
    }
    levels.set(h, artisan ? 4 : 1)
    capacity.set(h, room)
    beds += room
    const people =
      home.people > room
        ? home.people - 1
        : room > home.people && (paid === wages || home.people < 3)
          ? home.people + 1
          : home.people
    nextHouseholds[address(h)] = { ...home, people }
  }
  const coverage = {
    road: houses.filter((h) => linked.has(h)).length,
    water: served.size,
    food: food.size,
    furniture: furnished.size,
  }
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
    levels,
    beds,
    population: net.counts.settlers + net.counts.artisans,
    capacity,
    artisans,
    promotable,
    nextHouseholds,
    demand,
    production,
    consumption,
    shipments,
    coverage,
    exchanges,
  }
}
