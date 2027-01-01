export const resources = ['gold', 'wood', 'stone', 'grain'] as const
export type Stock = Record<(typeof resources)[number], number>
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
] as const
export type Kind = (typeof types)[number]
export type Building = { kind: Kind; x: number; z: number; turn: number }
function def(
  w: number,
  d: number,
  gold: number,
  wood: number,
  stone: number,
  jobs = 0,
  capacity = 0,
) {
  return { w, d, cost: { gold, wood, stone, grain: 0 }, jobs, capacity }
}
export const specs = {
  wall: def(1, 1, 6, 1, 3),
  market: def(2, 2, 55, 14, 4, 2, 14),
  road: def(1, 1, 2, 0, 1),
  house: def(2, 2, 30, 8, 2, 0, 8),
  farm: def(3, 2, 45, 12, 4, 3),
  field: def(3, 2, 12, 2, 0, 1),
  forest: def(2, 2, 25, 5, 0, 2),
  quarry: def(2, 2, 35, 8, 0, 2),
  granary: def(2, 2, 40, 10, 5, 0, 160),
  store: def(2, 2, 45, 12, 7, 0, 120),
  well: def(1, 1, 15, 2, 6, 0, 6),
}
export const balance = {
  stock: { gold: 1200, wood: 160, stone: 100, grain: 240 },
  storage: { gold: Infinity, wood: 200, stone: 150, grain: 300 },
  yield: { farm: 6, field: 4, forest: 5, quarry: 4 },
  foodPerPerson: 0.25,
  marketHomes: 4,
  target: 40,
  targetDays: 5,
  dayMs: 8000,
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
