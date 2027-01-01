export type Treasury = { gold: number }
export const goods = ['grain', 'wood', 'stone', 'furniture'] as const
export type Good = (typeof goods)[number]
export type Inventory = Record<Good, number>
export const empty = (): Inventory => ({ grain: 0, wood: 0, stone: 0, furniture: 0 })
export const prices = {
  grain: { buy: 3, sell: 1, quota: 12 },
  wood: { buy: 4, sell: 2, quota: 6 },
  stone: { buy: 5, sell: 3, quota: 4 },
  furniture: { buy: 10, sell: 7, quota: 4 },
}
export type Order = { mode: 'keep' | 'buy' | 'sell'; limit: number }
export type Policy = { tax: number; wage: number; orders: Record<Good, Order> }
export function policy(): Policy {
  return {
    tax: 1,
    wage: 1,
    orders: {
      grain: { mode: 'keep', limit: 32 },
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
  'baths',
] as const
export type Kind = (typeof types)[number]
export type Building = {
  paused?: boolean
  support?: 'base' | 'built'
  kind: Kind
  x: number
  z: number
  turn: number
}
function def(w: number, d: number, cost: number, jobs = 0, capacity = 0) {
  return { w, d, cost, jobs, capacity }
}
export const amenities = ['road', 'well', 'market', 'shop', 'baths'] as const
export const bedsPerLevel = 4
export const specs = {
  wall: def(1, 1, 6),
  market: def(2, 2, 55, 2, 14),
  road: def(1, 1, 2),
  house: def(2, 2, 30, 0, bedsPerLevel * amenities.length),
  farm: def(3, 2, 45, 3),
  field: def(3, 2, 12, 1),
  forest: def(2, 2, 25, 2, 10),
  quarry: def(2, 2, 35, 2),
  granary: def(2, 2, 40, 0, 160),
  store: def(2, 2, 45, 0, 120),
  well: def(1, 1, 15, 0, 6),
  carpenter: def(2, 2, 65, 2),
  shop: def(2, 2, 50, 2, 14),
  baths: def(3, 3, 140, 3, 12),
  depot: def(3, 2, 95, 2),
}
export const balance = {
  stock: { gold: 1200 },
  yield: { field: 10, forest: 5, quarry: 4, carpenter: 4 },
  woodPerBatch: 3,
  foodPerPerson: 0.25,
  marketHomes: 4,
  bathHomes: 6,
  bathFuel: 2,
  bathMood: 10,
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
