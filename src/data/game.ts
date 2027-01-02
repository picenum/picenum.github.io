export type Treasury = { gold: number }
export const goods = [
  'grain',
  'wood',
  'stone',
  'olives',
  'wool',
  'cloth',
  'pigs',
  'pork',
  'clay',
  'metal',
  'weapons',
  'jewels',
  'pottery',
  'bread',
  'grapes',
  'oil',
  'wine',
  'statues',
  'furniture',
] as const
export type Good = (typeof goods)[number]
export type Inventory = Record<Good, number>
export const empty = (): Inventory => ({
  grain: 0,
  wood: 0,
  stone: 0,
  olives: 0,
  wool: 0,
  cloth: 0,
  pigs: 0,
  pork: 0,
  clay: 0,
  metal: 0,
  weapons: 0,
  jewels: 0,
  pottery: 0,
  bread: 0,
  grapes: 0,
  oil: 0,
  wine: 0,
  statues: 0,
  furniture: 0,
})
export const foods: Good[] = ['bread', 'grain', 'olives', 'pork']
export const storageFor = (g: Good) => (foods.includes(g) || g === 'grapes' ? 'granary' : 'store')
export const prices = {
  grain: { buy: 3, sell: 1, quota: 12 },
  wood: { buy: 4, sell: 2, quota: 6 },
  stone: { buy: 5, sell: 3, quota: 4 },
  olives: { buy: 4, sell: 2, quota: 10 },
  wool: { buy: 4, sell: 2, quota: 8 },
  cloth: { buy: 10, sell: 6, quota: 5 },
  pigs: { buy: 6, sell: 3, quota: 6 },
  pork: { buy: 5, sell: 3, quota: 8 },
  clay: { buy: 3, sell: 1, quota: 8 },
  metal: { buy: 7, sell: 4, quota: 6 },
  weapons: { buy: 16, sell: 10, quota: 4 },
  jewels: { buy: 22, sell: 14, quota: 3 },
  pottery: { buy: 8, sell: 5, quota: 6 },
  bread: { buy: 5, sell: 2, quota: 12 },
  grapes: { buy: 4, sell: 2, quota: 8 },
  oil: { buy: 9, sell: 5, quota: 6 },
  wine: { buy: 11, sell: 7, quota: 5 },
  statues: { buy: 30, sell: 18, quota: 2 },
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
      olives: { mode: 'keep', limit: 6 },
      wool: { mode: 'keep', limit: 6 },
      cloth: { mode: 'keep', limit: 6 },
      pigs: { mode: 'keep', limit: 4 },
      pork: { mode: 'keep', limit: 6 },
      clay: { mode: 'keep', limit: 6 },
      metal: { mode: 'keep', limit: 6 },
      weapons: { mode: 'keep', limit: 6 },
      jewels: { mode: 'keep', limit: 6 },
      pottery: { mode: 'keep', limit: 6 },
      bread: { mode: 'keep', limit: 4 },
      grapes: { mode: 'keep', limit: 4 },
      oil: { mode: 'keep', limit: 4 },
      wine: { mode: 'keep', limit: 4 },
      statues: { mode: 'keep', limit: 4 },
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
  'school',
  'library',
  'clinic',
  'shrine',
  'temple',
  'actors',
  'theater',
  'odeon',
  'orchard',
  'pigsty',
  'pit',
  'mine',
  'smith',
  'goldsmith',
  'potter',
  'watch',
  'engineers',
  'tower',
  'barracks',
  'bakery',
  'press',
  'vineyard',
  'winery',
  'sculptor',
  'forum',
  'plaza',
  'gate',
  'bridge',
  'fort',
  'butcher',
  'tavern',
  'sheepfold',
  'weaver',
  'terrace',
] as const
export type Kind = (typeof types)[number]
export const categories = {
  settlement: ['house', 'road', 'wall', 'gate', 'bridge', 'terrace'],
  foodcraft: ['bakery', 'press', 'winery', 'butcher'],
  farming: ['farm', 'field', 'orchard', 'vineyard', 'pigsty', 'sheepfold'],
  industry: ['forest', 'quarry', 'pit', 'mine'],
  craft: ['carpenter', 'smith', 'goldsmith', 'potter', 'sculptor', 'weaver'],
  safety: ['watch', 'engineers', 'tower', 'barracks', 'fort'],
  trading: ['market', 'shop', 'store', 'depot', 'granary', 'tavern'],
  services: ['well', 'baths', 'clinic', 'school', 'library', 'plaza'],
  culture: ['forum', 'shrine', 'temple', 'actors', 'theater', 'odeon'],
} satisfies Record<string, Kind[]>
export type Category = keyof typeof categories
export const categoryNames = Object.keys(categories) as Category[]
export const categoryFor = (kind: Kind) =>
  categoryNames.find((c) => categories[c].some((k) => k === kind))!
export const cultureServices = ['school', 'clinic', 'shrine', 'odeon'] as const
export const citywide = (kind: Kind) => kind === 'forum' || kind === 'library'
export const civic = {
  school: 'school',
  library: 'school',
  clinic: 'clinic',
  shrine: 'shrine',
  temple: 'shrine',
  theater: 'odeon',
  odeon: 'odeon',
} as const
export type Building = {
  extent?: { w: number; d: number }
  deck?: number
  pavement?: number
  paving?: Building[]
  restored?: boolean
  gate?: boolean
  span?: { id: number; index: number; length: number; deck: number; restore: boolean }
  paused?: boolean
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
  terrace: def(1, 1, 7),
  bakery: def(2, 2, 48, 2),
  press: def(2, 2, 60, 2),
  vineyard: def(3, 2, 40, 2),
  winery: def(2, 2, 70, 2),
  sculptor: def(2, 2, 90, 2),
  forum: def(4, 3, 155, 3),
  plaza: def(3, 3, 25, 0, 6),
  gate: def(1, 1, 42),
  bridge: def(1, 1, 14),
  orchard: def(3, 2, 38, 2),
  sheepfold: def(3, 2, 52, 2),
  weaver: def(2, 2, 68, 2),
  pigsty: def(2, 2, 45, 2),
  pit: def(2, 2, 35, 2),
  mine: def(2, 2, 60, 3),
  smith: def(2, 2, 85, 2),
  goldsmith: def(2, 2, 110, 2),
  potter: def(2, 2, 55, 2),
  watch: def(2, 2, 55, 2, 12),
  engineers: def(2, 2, 65, 2, 14),
  tower: def(1, 1, 40, 1, 7),
  barracks: def(3, 2, 95, 2),
  fort: def(3, 3, 125, 0, 16),
  butcher: def(2, 2, 54, 2),
  tavern: def(2, 2, 65, 2, 9),
  school: def(2, 2, 60, 2, 8),
  library: def(3, 2, 125, 3),
  clinic: def(2, 2, 75, 2, 11),
  shrine: def(1, 1, 25, 0, 5),
  temple: def(3, 3, 145, 2, 16),
  actors: def(2, 2, 65, 2, 10),
  theater: def(4, 4, 180, 3, 22),
  odeon: def(2, 2, 85, 2, 7),
  wall: def(1, 1, 6),
  market: def(2, 2, 55, 2, 14),
  road: def(1, 1, 2),
  house: def(2, 2, 30, 0, bedsPerLevel * (amenities.length + 1)),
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
  showMood: 8,
  stepMs: 8000,
  regrow: 30,
}
export function size({ kind, turn, extent }: Building) {
  if (kind === 'terrace' && extent) return extent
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

export const resources: Partial<Record<Kind, [Good, number]>> = {
  vineyard: ['grapes', 6],
  sheepfold: ['wool', 6],
  orchard: ['olives', 7],
  pit: ['clay', 5],
  mine: ['metal', 4],
  quarry: ['stone', balance.yield.quarry],
}
export const recipes: Partial<Record<Kind, [Good, number, Good, number]>> = {
  weaver: ['wool', 3, 'cloth', 4],
  bakery: ['grain', 3, 'bread', 7],
  press: ['olives', 3, 'oil', 3],
  winery: ['grapes', 3, 'wine', 3],
  sculptor: ['stone', 4, 'statues', 1],
  pigsty: ['grain', 2, 'pigs', 2],
  butcher: ['pigs', 2, 'pork', 6],
  smith: ['metal', 2, 'weapons', 2],
  goldsmith: ['metal', 3, 'jewels', 2],
  potter: ['clay', 3, 'pottery', 4],
}
export const danger = { raidPeriod: 45, repair: 22, limit: 100 }
export type Condition = { fire: number; wear: number; illness: number }
export const healthy = (): Condition => ({ fire: 0, wear: 0, illness: 0 })

export const regimentSize = 16

export const workshopKinds: Kind[] = [
  ...categories.craft,
  ...categories.foodcraft,
  ...categories.farming,
  ...categories.industry,
]
