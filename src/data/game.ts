export type Treasury = { gold: number }
export const goods = ['grain', 'bread', 'wood', 'stone', 'furniture'] as const
export type Good = (typeof goods)[number]
export type Inventory = Record<Good, number>
export const empty = (): Inventory => ({ grain: 0, bread: 0, wood: 0, stone: 0, furniture: 0 })
export const prices = {
  grain: { buy: 3, sell: 1, quota: 12 },
  bread: { buy: 5, sell: 2, quota: 8 },
  wood: { buy: 4, sell: 2, quota: 6 },
  stone: { buy: 5, sell: 3, quota: 4 },
  furniture: { buy: 10, sell: 7, quota: 4 },
}
export type Order = { mode: 'keep' | 'buy' | 'sell'; limit: number }
export type TradeRoute = { from: number; to: number; good: Good; amount: number; reserve: number }
export const tiers = ['settlers', 'artisans'] as const
export type Tier = (typeof tiers)[number]
export type Household = { tier: Tier; people: number }
export type Households = Record<number, Household>
export const residence = { settlers: 6, artisans: 10, promotion: 35, workforce: 0.6 }
export const foodGood = (g: Good) => g === 'grain' || g === 'bread'
export type Policy = { tax: number; wage: number; orders: Record<Good, Order> }
export function policy(): Policy {
  return {
    tax: 1,
    wage: 1,
    orders: {
      grain: { mode: 'keep', limit: 32 },
      bread: { mode: 'keep', limit: 12 },
      wood: { mode: 'keep', limit: 12 },
      stone: { mode: 'keep', limit: 8 },
      furniture: { mode: 'keep', limit: 4 },
    },
  }
}
export const types = [
  'road',
  'house',
  'farm',
  'field',
  'forest',
  'quarry',
  'granary',
  'store',
  'well',
  'wall',
  'market',
  'carpenter',
  'shop',
  'depot',
  'bakery',
] as const
export type Kind = (typeof types)[number]
export type Building = { kind: Kind; x: number; z: number; turn: number }
function def(w: number, d: number, cost: number, jobs = 0, capacity = 0) {
  return { w, d, cost, jobs, capacity }
}
export const specs = {
  wall: def(1, 1, 6),
  market: def(2, 2, 55, 1, 16),
  road: def(1, 1, 2),
  house: def(2, 2, 30),
  farm: def(3, 2, 45, 2),
  field: def(3, 2, 12, 1),
  forest: def(2, 2, 25, 2, 10),
  quarry: def(2, 2, 35, 2),
  granary: def(2, 2, 40, 0, 160),
  store: def(2, 2, 45, 0, 120),
  well: def(1, 1, 15, 0, 6),
  carpenter: def(2, 2, 65, 2),
  shop: def(2, 2, 50, 2, 14),
  depot: def(3, 2, 75, 1),
  bakery: def(2, 2, 45, 1),
}
export const balance = {
  stock: { gold: 1200 },
  yield: { field: 10, forest: 5, quarry: 4, carpenter: 4 },
  woodPerBatch: 3,
  grainPerBatch: 8,
  breadPerBatch: 8,
  marketHomes: 8,
  caravanCapacity: 8,
  stepMs: 8000,
  regrow: 30,
}
export function size({ kind, turn }: Building) {
  const { w, d } = specs[kind]
  return turn % 4 === 2 ? { w: d, d: w } : { w, d }
}

export const linear = (kind: Kind): kind is 'wall' | 'road' => kind === 'wall' || kind === 'road'
export function center(b: Building) {
  const { w, d } = size(b)
  return { x: b.x + w / 2, z: b.z + d / 2 }
}
export const steps = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
]
export const key = (x: number, z: number) => x * 1024 + z

export const address = (b: Building) => key(b.x, b.z)
export const household = (homes: Households, b: Building): Household =>
  homes[address(b)] ?? { tier: 'settlers', people: 0 }
export const workerTier = (kind: Kind): Tier =>
  kind === 'carpenter' || kind === 'shop' ? 'artisans' : 'settlers'
