import { distance } from './population'
import { balance, resources, specs, type Stock, type Building } from '../data/game'
export function economy(active: Set<Building>, people: number) {
  const cap = { ...balance.storage }
  const delta: Stock = {
    gold: Math.floor(people / 4),
    grain: -Math.ceil(balance.foodPerPerson * people),
    wood: 0,
    stone: 0,
  }
  for (const b of active) {
    const { kind } = b
    delta.gold -= Math.ceil(specs[kind].jobs / 2)
    switch (kind) {
      case 'field':
        if ([...active].some((f) => f.kind === 'farm' && distance(f, b) <= 6))
          delta.grain += balance.yield.field + balance.yield.farm
        break
      case 'farm':
        break
      case 'forest':
        delta.wood += balance.yield.forest
        break
      case 'quarry':
        delta.stone += balance.yield.quarry
        break
      case 'granary':
        cap.grain += specs.granary.capacity
        break
      case 'store':
        cap.wood += specs.store.capacity
        cap.stone += specs.store.capacity
    }
  }
  return { cap, delta }
}
export function transact(stock: Stock, { cap, delta }: ReturnType<typeof economy>) {
  const fed = stock.grain + delta.grain > 0
  for (const k of resources)
    stock[k] = Math.max(0, Math.min(Math.max(stock[k], cap[k]), stock[k] + delta[k]))
  return fed
}
