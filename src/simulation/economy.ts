import { funerals } from './funerals'
import { rank, neighborhood } from './neighborhood'
import { invasion } from './raid'
import { entry } from './entry'
import { dispatch } from './brigade'
import { formation, seconds } from './march'
import {
  regimentSize,
  balance,
  foods,
  storageFor,
  resources,
  recipes,
  danger,
  healthy,
  type Condition,
  amenities,
  civic,
  citywide,
  cultureServices,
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
import { stage, nextCensus } from './life'
import { district, distance } from './population'
import type { World } from './world'

export const address = (b: Building) => key(b.x, b.z)
export const space = (b: Building, items: Inventory) =>
  specs[b.kind].capacity - goods.reduce((sum, g) => sum + items[g], 0)
type Problem =
  | 'needsFort'
  | 'needsBarracks'
  | 'fullFort'
  | 'noRecruits'
  | 'needsMeal'
  | 'needsWeapons'
  | 'needsActors'
  | 'needsFuel'
  | 'noStorage'
  | 'storageFull'
  | 'noTrees'
  | 'needsWood'
  | 'noSupply'
  | 'noHomes'

// Project one complete settlement without mutating the city. The same projection
// drives the advisor, route animations and the next committed simulation step.
export function economy(w: World, now = seconds(w)) {
  const operating = w.buildings
  const forts = operating.filter((b) => b.kind === 'fort')
  const garrisons: Record<number, number> = {}
  const people = w.census.people.length
  const adults = w.census.people.filter((p) => stage(p, w.cycle) === 'adult').length
  let soldiers = 0
  for (const f of forts) {
    const id = address(f)
    const n = Math.min(w.garrisons[id] ?? 0, adults - soldiers)
    soldiers += n
    garrisons[id] = n
  }
  const nextGarrisons = { ...garrisons }
  const net = district(operating, adults, soldiers)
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
      .filter((d) => d.kind === storageFor(g) && Number.isFinite(path(b, d).steps))
      .sort((a, c) => path(b, a).steps - path(b, c).steps)
  const monuments = { ...w.monuments }
  const civicGroups = {
    forum: new Set<Building>(),
    plaza: new Set<Building>(),
    statues: new Set<Building>(),
  }
  for (const b of active) {
    const kind = b.kind
    if (kind !== 'forum' && kind !== 'plaza') continue
    const homes = citywide(kind)
      ? houses
      : houses.filter((h) => path(b, h).steps <= specs[kind].capacity)
    customers.set(b, homes)
    for (const h of homes) civicGroups[kind].add(h)
  }
  const bonus = civicGroups.forum.size ? Math.floor(people / 10) : 0
  const rents = houses.reduce(
    (sum, h) => sum + (linked.has(h) ? rank(w.districts[address(h)]) : 0),
    0,
  )
  const taxes = rents + bonus + Math.floor(people * [0.15, 0.25, 0.38][w.policy.tax])
  const jobs = soldiers + [...active].reduce((n, b) => n + specs[b.kind].jobs, 0)
  const wages = Math.ceil(jobs * [0.35, 0.55, 0.8][w.policy.wage])
  const paid = Math.min(wages, stock.gold + taxes)
  stock.gold += taxes - paid
  const exchanges = [...active].filter((b) => b.kind === 'depot')
  const visitors = new Set<Building>()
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
        const register = () =>
          visitors.add(exchanges.find((e) => Number.isFinite(path(e, d).steps))!)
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
          if (units) register()
          purchases += units * quote.buy
          stock.gold -= units * quote.buy
          remaining -= units
          amount += units
          trade[g] += units
        } else {
          const units = Math.min(remaining, Math.max(0, amount - order.limit), contents(d)[g])
          contents(d)[g] -= units
          if (units) register()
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
    const resource = resources[b.kind]
    if (resource) output(b, ...resource)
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
  for (const b of active) {
    const recipe = recipes[b.kind]
    if (!recipe) continue
    const [input, amount, product, count] = recipe
    const stores = accessible(b, input)
    const source = stores.find((d) => contents(d)[input] >= amount)
    if (!source) {
      blocked.set(b, stores.length ? 'noSupply' : 'noStorage')
      continue
    }
    contents(source)[input] -= amount
    if (!output(b, product, count)) contents(source)[input] += amount
  }
  for (const [b, homes] of customers) {
    if (b.kind !== 'plaza') continue
    if (!monuments[address(b)]) {
      const source = accessible(b, 'statues').find((d) => contents(d).statues > 0)
      if (source) {
        contents(source).statues--
        monuments[address(b)] = true
        routes.set(b, path(b, source, true).route)
      }
    }
    if (monuments[address(b)]) for (const h of homes) civicGroups.statues.add(h)
  }
  // Cook before markets distribute the remaining bread and wine.
  const diners = new Set<Building>()
  for (const b of active) {
    if (b.kind !== 'tavern') continue
    const homes = closestHomes(b, diners, 4)
    if (!homes.length) {
      blocked.set(b, 'noHomes')
      continue
    }
    const kitchen = accessible(b, 'bread').find((d) => contents(d).bread || contents(d).pork)
    const wine = accessible(b, 'wine').find((d) => contents(d).wine)
    if (!kitchen || !wine) {
      blocked.set(b, 'needsMeal')
      continue
    }
    contents(kitchen)[contents(kitchen).bread ? 'bread' : 'pork']--
    contents(wine).wine--
    routes.set(b, path(b, kitchen, true).route)
    customers.set(b, homes)
    homes.forEach((h) => diners.add(h))
  }
  const clothed = new Set<Building>()
  const clothSales = new Map<Building, Building[]>()
  const cellar = new Set<Building>()
  const varied = new Set<Building>(),
    luxury = new Set<Building>()
  const food = new Set<Building>(),
    furnished = new Set<Building>()
  const rations = Math.max(
    1,
    Math.ceil((people * balance.foodPerPerson) / Math.max(1, houses.length)),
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
        const cellarStores = kind === 'market' ? accessible(b, 'oil') : []
        const homes = closestHomes(b, provided, balance.marketHomes)
        if (kind === 'shop') {
          const recipients: Building[] = []
          clothSales.set(b, recipients)
          const dressed = closestHomes(b, clothed, balance.marketHomes)
          for (const h of dressed) {
            const d = stores.find((s) => contents(s).cloth > 0)
            if (!d) break
            contents(d).cloth--
            clothed.add(h)
            recipients.push(h)
            if (!routes.has(b)) routes.set(b, path(b, d, true).route)
          }
        }
        const servedHomes: Building[] = []
        for (const h of homes) {
          const options: Good[] = kind === 'market' ? foods : ['furniture']
          const stock = options
            .flatMap((item) => stores.map((d) => ({ d, item })))
            .filter(({ d, item }) => contents(d)[item] > 0)
          if (stock.reduce((sum, { d, item }) => sum + contents(d)[item], 0) < need) break
          const source = stock[0].d
          const diet = new Set<Good>()
          for (let i = 0; i < need; i++) {
            const pick =
              stock.find(({ d, item }) => contents(d)[item] > 0 && !diet.has(item)) ??
              stock.find(({ d, item }) => contents(d)[item] > 0)!
            contents(pick.d)[pick.item]--
            diet.add(pick.item)
          }
          for (const item of ['oil', 'wine'] as const) {
            const d = cellarStores.find((d) => contents(d)[item] > 0)
            if (d) {
              contents(d)[item]--
              cellar.add(h)
            }
          }
          if (diet.size > 1) varied.add(h)
          if (kind === 'shop')
            for (const item of ['pottery', 'jewels'] as const) {
              const d = stores.find((d) => contents(d)[item] > 0)
              if (d) {
                contents(d)[item]--
                luxury.add(h)
                break
              }
            }
          if (!routes.has(b)) routes.set(b, path(b, source, true).route)
          servedHomes.push(h)
          provided.add(h)
        }
        customers.set(b, servedHomes)
        if (!servedHomes.length && !routes.has(b))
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
    if (!homes.length) blocked.set(b, 'noHomes')
    else if (!source) blocked.set(b, stores.length ? 'needsFuel' : 'noStorage')
    else {
      contents(source).wood -= balance.bathFuel
      routes.set(b, path(b, source, true).route)
      customers.set(b, homes)
      for (const h of homes) bathed.add(h)
    }
  }
  const raid = (w.cycle + 1) % danger.raidPeriod === 0
  const guarded = new Set<Building>(),
    safe = new Set<Building>(),
    maintained = new Set<Building>()
  const restored = new Set<Building>()
  const regiments = new Set<Building>()
  const training = new Map<Building, { fort: Building; route: Building[] }>()
  const instructors = [...active].filter((b) => b.kind === 'barracks')
  for (const b of instructors) {
    const reachable = forts
      .filter((f) => Number.isFinite(path(b, f).steps))
      .sort((a, c) => path(b, a).steps - path(b, c).steps)
    const fort = reachable.find(
      (f) => !w.orders[address(f)] && nextGarrisons[address(f)] < regimentSize,
    )
    if (!fort) {
      blocked.set(b, reachable.length ? 'fullFort' : 'needsFort')
      continue
    }
    if (net.free <= training.size) {
      blocked.set(b, 'noRecruits')
      continue
    }
    const supply = accessible(b, 'weapons').find((d) => contents(d).weapons > 0)
    if (!supply) {
      blocked.set(b, 'needsWeapons')
      continue
    }
    contents(supply).weapons--
    nextGarrisons[address(fort)]++
    training.set(b, { fort, route: path(fort, b, true).route })
    routes.set(b, path(b, supply, true).route)
  }
  for (const b of new Set([...active, ...forts])) {
    if (!['tower', 'watch', 'engineers', 'fort'].includes(b.kind)) continue
    if (b.kind === 'fort') {
      if (!instructors.some((i) => Number.isFinite(path(i, b).steps)))
        blocked.set(b, 'needsBarracks')
      if (!garrisons[address(b)]) continue
      regiments.add(b)
    }
    const radius =
      b.kind === 'fort'
        ? Math.ceil(specs.fort.capacity * Math.sqrt(garrisons[address(b)] / regimentSize))
        : specs[b.kind].capacity
    const unit = b.kind === 'fort' ? formation(w, b, net.access(b)[0], now) : null
    const homes = houses.filter((h) =>
      unit
        ? Math.hypot(center(h).x - unit.x - 0.5, center(h).z - unit.z - 0.5) <= radius
        : b.kind === 'tower'
          ? distance(b, h) <= radius
          : path(b, h).steps <= radius,
    )
    if (!homes.length && !unit) {
      blocked.set(b, 'noHomes')
      continue
    }
    if (b.kind === 'engineers') {
      const damaged = homes.filter((h) => w.conditions[address(h)]?.wear >= 70 && !restored.has(h))
      if (damaged.length) {
        const source = accessible(b, 'stone').find((d) => contents(d).stone > 0)
        if (source) {
          routes.set(b, path(b, source, true).route)
          for (const h of damaged) {
            if (!contents(source).stone) break
            contents(source).stone--
            restored.add(h)
          }
        }
      }
    }
    const group = b.kind === 'watch' ? safe : b.kind === 'engineers' ? maintained : guarded
    customers.set(b, homes)
    for (const h of homes) group.add(h)
  }
  const battle = invasion(w, net, regiments, guarded)
  const loss = Math.min(stock.gold, battle.loss)
  stock.gold -= loss
  exchange('sell')
  for (const g of goods) next[g] = depots.reduce((sum, b) => sum + contents(b)[g], 0)
  const culture = {
    library: new Set<Building>(),
    clinic: new Set<Building>(),
    shrine: new Set<Building>(),
    theater: new Set<Building>(),
  }
  const troupes = [...active].filter((b) => b.kind === 'actors')
  const performances = new Map<Building, Building[]>()
  const companies = new Map<Building, Building>()
  for (const b of active) {
    if (!(b.kind in civic)) continue
    if (b.kind === 'theater') {
      const troupe = troupes
        .filter((t) => path(t, b).steps <= specs.actors.capacity)
        .sort((a, c) => path(a, b).steps - path(c, b).steps)[0]
      if (!troupe) {
        blocked.set(b, 'needsActors')
        continue
      }
      companies.set(b, troupe)
      performances.set(b, path(troupe, b, true).route)
    }
    const group = culture[civic[b.kind as keyof typeof civic]]
    const nearby = citywide(b.kind)
      ? houses
      : houses.filter((h) => path(b, h).steps <= specs[b.kind].capacity)
    customers.set(b, nearby)
    if (!nearby.length) blocked.set(b, 'noHomes')
    for (const h of nearby) group.add(h)
  }
  const cultureScore = houses.length
    ? Math.floor((100 * Math.min(...cultureServices.map((k) => culture[k].size))) / houses.length)
    : 0
  const conditions: Record<number, Condition> = {}
  const emergencies = new Map<Building, keyof Condition>()
  const fires = houses.filter((h) => w.conditions[address(h)]?.fire === 100)
  const brigade = dispatch(net, fires, w.dispatch, w.cycle)
  let sick = 0
  for (const h of houses) {
    const id = address(h),
      old = w.conditions[id] ?? healthy()
    const change = (v: number, delta: number) => Math.max(0, Math.min(danger.limit, v + delta))
    const offset = Math.abs(id * 13) % 31
    const burning = fires.some((other) => other !== h && distance(h, other) < 3.2)
    const fire = change(
      old.fire,
      old.fire === 100
        ? brigade.rescued.has(h)
          ? -100
          : 0
        : safe.has(h)
          ? -35
          : burning
            ? 15
            : w.cycle < offset
              ? 0
              : served.has(h)
                ? 2
                : 4,
    )
    const wear = change(
      old.wear,
      restored.has(h) ? -100 : maintained.has(h) ? -30 : w.cycle < 30 - offset ? 0 : 1,
    )
    const illness = change(
      old.illness,
      culture.clinic.has(h)
        ? -35
        : (served.has(h) ? 0 : 6) +
            (food.has(h) ? 0 : 6) +
            (bathed.has(h) ? -4 : 1) -
            (varied.has(h) ? 3 : 0),
    )
    conditions[id] = { fire, wear, illness }
    if (illness >= 70) sick++
    if (old.wear === 100) emergencies.set(h, 'wear')
    else if (old.fire === 100) emergencies.set(h, 'fire')
    else if (old.illness === 100) emergencies.set(h, 'illness')
  }
  const levels = new Map<Building, number>()
  const providers = { road: linked, well: served, market: food, shop: furnished, baths: bathed }
  for (const h of houses) {
    const missing = amenities.findIndex((kind) => !providers[kind].has(h))
    const complete = cultureServices.every((k) => culture[k].has(h))
    const supplied = missing < 0 ? amenities.length + Number(complete) : missing
    const prior = w.districts[address(h)]?.level
    levels.set(h, emergencies.has(h) && prior !== undefined ? prior : supplied)
  }
  const society = neighborhood(w, {
    levels,
    luxury,
    bathed,
    furnished,
    educated: culture.library,
    squares: civicGroups.plaza,
    safe,
    guarded,
    food,
    unpaid: paid < wages,
    emergency: (h) => emergencies.has(h),
  })
  const theft = Math.min(
    stock.gold,
    12,
    society.burglaries.reduce((sum, h) => sum + 2 + rank(w.districts[address(h)]), 0),
  )
  stock.gold -= theft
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
      balance.bathMood * coverage.baths +
      balance.showMood * culture.theater.size +
      6 * luxury.size +
      5 * clothed.size +
      5 * cellar.size +
      5 * civicGroups.forum.size +
      2 * civicGroups.plaza.size +
      6 * diners.size +
      4 * civicGroups.statues.size +
      4 * varied.size -
      18 * sick) /
    Math.max(1, houses.length)
  const happiness = houses.length
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            mood -
              Math.floor(society.crime / 10) -
              Math.min(12, emergencies.size * 3) +
              (1 - w.policy.tax) * 14 +
              (w.policy.wage - 1) * 12 -
              (paid < wages ? 25 : 0),
          ),
        ),
      )
    : 0
  return {
    ...net,
    funerals: funerals(w, net),
    rents,
    society,
    theft,
    incursion: battle.incursion,
    population: nextCensus(w.census, w.cycle, levels, food, happiness, (h) => entry(net, h)),
    regiments,
    training,
    garrisons,
    nextGarrisons,
    visitors,
    diners,
    monuments,
    civicGroups,
    bonus,
    cellar,
    clothed,
    clothSales,
    conditions,
    emergencies,
    brigade,
    guarded,
    maintained,
    safe,
    raid,
    loss,
    varied,
    luxury,
    sick,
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
    culture,
    cultureScore,
    performances,
    companies,
    levels,
    beds,
    happiness,
    coverage,
    exchanges,
  }
}
