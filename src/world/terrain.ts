export type Point = { x: number; z: number }
export const cell = (x: number, z: number): Point => ({ x: Math.floor(x), z: Math.floor(z) })
export const limit = 150
export const backdrop = 650
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function hash(x: number, z: number) {
  const v = Math.sin(x * 127.1 + z * 311.7 + 725) * 43758.5453
  return v - Math.floor(v)
}
export function sample(get: (x: number, z: number) => number, x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z)
  return mix(
    mix(get(i, j), get(i + 1, j), x - i),
    mix(get(i, j + 1), get(i + 1, j + 1), x - i),
    z - j,
  )
}
export const noise = (x: number, z: number) => sample(hash, x, z)
type Dem = {
  version: string
  tile: number
  datum: number
  vertical: number
  extent: number
  samples: number
  heights: number[][]
}
const files = import.meta.glob<Dem>('./dem.json', { eager: true, import: 'default' })
const dem = files['./dem.json']
const farFiles = import.meta.glob<Dem>('./far_dem.json', { eager: true, import: 'default' })
const farDem = farFiles['./far_dem.json']
type Rivers = {
  version: string
  extent: number
  samples: number
  bank: number[][]
  water: number[][]
}
const riverFiles = import.meta.glob<Rivers>('./rivers.json', { eager: true, import: 'default' })
const rivers = riverFiles['./rivers.json']
const farRiverFiles = import.meta.glob<Rivers>('./far_rivers.json', {
  eager: true,
  import: 'default',
})
const farRivers = farRiverFiles['./far_rivers.json']
function grid(g: { extent: number; samples: number }, x: number, z: number) {
  const k = (g.samples - 1) / (2 * g.extent),
    m = (g.samples - 1) / 2
  return [m + x * k, m + z * k]
}
function gridSample(
  g: { extent: number; samples: number },
  data: number[][],
  x: number,
  z: number,
) {
  const [u, v] = grid(g, x, z),
    last = g.samples - 1
  return sample((i, j) => data[clamp(j, 0, last)][clamp(i, 0, last)], u, v)
}
export const terrain = {
  id: 'asculum',
  seed: 725,
  version: dem ? dem.version + (rivers?.version ?? '') + (farDem?.version ?? '') : 'dev-1',
  provisional: !dem || !rivers,
}
export function base(x: number, z: number) {
  if (dem) {
    const near = gridSample(dem, dem.heights, x, z)
    const far = farDem ? gridSample(farDem, farDem.heights, x, z) : near
    const edge = Math.max(Math.abs(x), Math.abs(z))
    const blend = clamp((edge - 40) / (dem.extent - 40))
    return ((mix(near, far, blend * blend * (3 - 2 * blend)) - dem.datum) * dem.vertical) / dem.tile
  }
  const r = Math.hypot(x * 0.8, z)
  const hills =
    Math.max(0, r - 7) * 0.32 * (0.24 + noise(x * 0.13, z * 0.13)) + Math.max(0, r - 26) * 0.23
  return 1.12 + hills + 0.085 * noise(x * 0.45, z * 0.45) + 0.06 * Math.sin(x * 0.71 + z * 0.39)
}
// The river field is an OSM-derived centerline distance grid. Its widths are visual estimates.
export function waterLevel(x: number, z: number) {
  const source =
    rivers && Math.max(Math.abs(x), Math.abs(z)) <= rivers.extent ? rivers : (farRivers ?? rivers)
  return source ? gridSample(source, source.water, x, z) : 0
}
// Stylised fallback while no vector river asset is present.
export function bank(x: number, z: number) {
  const source =
    rivers && Math.max(Math.abs(x), Math.abs(z)) <= rivers.extent ? rivers : (farRivers ?? rivers)
  if (source) return gridSample(source, source.bank, x, z)
  const tronto = Math.abs(z + 7.6 - 1.6 * Math.sin(x * 0.36 - 1) - 0.9 * Math.sin(x * 0.64)) - 1.32
  const cast =
    Math.abs(x - 8.5 + Math.pow(Math.max(0, z), 2) * 0.082 - 0.7 * Math.sin(z * 0.82)) /
      Math.max(1, Math.hypot(1, z * 0.14)) -
    0.92
  return Math.min(tronto, z >= -7 ? cast : 99) + 0.42 * (noise(x * 1.45, z * 1.45) - 0.5)
}
export function height(x: number, z: number) {
  const b = bank(x, z)
  const t = clamp(b / 1.65)
  const water = waterLevel(x, z)
  return rivers
    ? mix(water + Math.min(0, b) * 0.16 - 0.08, base(x, z), t * t * (3 - 2 * t))
    : mix(0.36 * b, Math.max(0.35, base(x, z)), t * t * (3 - 2 * t))
}
export function rocky(x: number, z: number) {
  return Math.hypot(x, z) > 9 && noise(x * 0.52, z * 0.52) > 0.79
}
export function slope(x: number, z: number) {
  return (
    Math.hypot(
      height(x + 0.25, z) - height(x - 0.25, z),
      height(x, z + 0.25) - height(x, z - 0.25),
    ) * 2
  )
}
