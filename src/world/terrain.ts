export type Point = { x: number; z: number }
export const cell = (x: number, z: number): Point => ({ x: Math.floor(x), z: Math.floor(z) })
// Source surveys and channel coordinates use ten-metre units.
export const cellMeters = 15
export const surveyScale = cellMeters / 10
export const limit = 1500 / cellMeters
export const backdrop = 6500 / cellMeters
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
type Path = { name: string; coordinates: number[][] }
const rivers = import.meta.glob<{ version: string; paths: Path[] }>('./channels.json', {
  eager: true,
  import: 'default',
})['./channels.json']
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
  version: dem
    ? 'grid-15m-1' + dem.version + (rivers?.version ?? '') + (farDem?.version ?? '')
    : 'dev-1',
  provisional: !dem || !rivers,
}
// Low-pass each survey at the same physical scale before carving the rivers.
// A separable Gaussian removes small surface features without averaging every query.
function smooth(g: Dem) {
  const sigma = (4 * (g.samples - 1)) / (2 * g.extent),
    radius = Math.ceil(sigma * 3)
  const weights = Array.from({ length: radius * 2 + 1 }, (_, i) =>
    Math.exp(-0.5 * ((i - radius) / sigma) ** 2),
  )
  const total = weights.reduce((sum, n) => sum + n)
  function pass(src: number[][], horizontal: boolean) {
    return src.map((row, z) =>
      row.map((_, x) => {
        let value = 0
        for (let i = -radius; i <= radius; i++) {
          const j = clamp((horizontal ? x : z) + i, 0, g.samples - 1)
          value += weights[i + radius] * (horizontal ? row[j] : src[j][x])
        }
        return value / total
      }),
    )
  }
  return pass(pass(g.heights, true), false)
}
const nearSurface = dem && smooth(dem),
  farSurface = farDem && smooth(farDem)
function surveyBase(x: number, z: number) {
  if (dem) {
    const near = gridSample(dem, nearSurface, x, z)
    const far = farDem ? gridSample(farDem, farSurface, x, z) : near
    const edge = Math.max(Math.abs(x), Math.abs(z))
    const blend = clamp((edge - 40) / (dem.extent - 40))
    return ((mix(near, far, blend * blend * (3 - 2 * blend)) - dem.datum) * dem.vertical) / dem.tile
  }
  const r = Math.hypot(x * 0.8, z)
  const hills =
    Math.max(0, r - 7) * 0.32 * (0.24 + noise(x * 0.13, z * 0.13)) + Math.max(0, r - 26) * 0.23
  return 1.12 + hills + 0.085 * noise(x * 0.45, z * 0.45) + 0.06 * Math.sin(x * 0.71 + z * 0.39)
}
// Index short segments once. Both the renderer and site checks project onto the same axes.
type Segment = {
  x: number
  z: number
  dx: number
  dz: number
  y: number
  dy: number
  width: number
}
const channels = new Map<number, Segment[]>()
const bucket = (x: number, z: number) => Math.floor(x / 4) * 1000 + Math.floor(z / 4)
const paths = (name: string) =>
  rivers.paths.filter((p) => p.name === name).flatMap((p) => p.coordinates)
function channel(points: number[][], width: number, cut: number, outlet?: number) {
  const raw = points.map(([x, z]) => surveyBase(x, z) - cut)
  const levels = raw.map((_, i) => {
    const window = raw.slice(Math.max(0, i - 12), i + 13)
    return window.reduce((a, b) => a + b) / window.length
  })
  // The DSM can include buildings and trees. Clamp the profile below the valley
  // floor before constraining the downstream grade, then tie in the tributary.
  for (let i = 0; i < levels.length; i++)
    levels[i] = Math.min(levels[i], raw[i] + cut * 0.35, i ? levels[i - 1] : Infinity)
  if (outlet !== undefined) levels[levels.length - 1] = outlet
  for (let i = levels.length - 2; i >= 0; i--)
    levels[i] = clamp(levels[i], levels[i + 1], levels[i + 1] + 0.18)
  for (let i = 1; i < levels.length; i++) {
    const [x, z] = points[i - 1],
      dx = points[i][0] - x,
      dz = points[i][1] - z
    if (!dx && !dz) continue
    const seg = { x, z, dx, dz, y: levels[i - 1], dy: levels[i] - levels[i - 1], width }
    for (let u = Math.floor((x - 9) / 4); u <= Math.floor((x + 9) / 4); u++)
      for (let v = Math.floor((z - 9) / 4); v <= Math.floor((z + 9) / 4); v++) {
        const key = u * 1000 + v
        if (!channels.has(key)) channels.set(key, [])
        channels.get(key)!.push(seg)
      }
  }
}
function surveyRiver(x: number, z: number) {
  let bank = 7,
    water = -Infinity
  const lines = channels.get(bucket(x, z))
  if (lines)
    for (const s of lines) {
      const a = x - s.x,
        b = z - s.z
      if (Math.abs(a) > bank + 3 || Math.abs(b) > bank + 3) continue
      const t = clamp((a * s.dx + b * s.dz) / (s.dx * s.dx + s.dz * s.dz))
      const dist = Math.sqrt((a - t * s.dx) ** 2 + (b - t * s.dz) ** 2) - s.width
      if (dist < bank) {
        bank = dist
        water = s.y + t * s.dy
      }
    }
  return { bank, water }
}
if (rivers) {
  channel(paths('Fiume Tronto'), 1.14, 1.52)
  const stream = paths('Torrente Castellano')
  const [x, z] = stream[stream.length - 1]
  channel(stream, 0.78, 0.86, surveyRiver(x, z).water)
}
const surveyBank = (x: number, z: number) => surveyRiver(x, z).bank

function ease(value: number) {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

// Recover the shoulder of steep valleys softened by the DSM filter. Sample the
// uphill side only, so the opposite bank cannot inherit a hill across the water.
const shoulders = new Map<number, number>()
const offsets = Array.from({ length: 12 }, (_, i) => [
  Math.cos((i * Math.PI) / 6) * 6,
  Math.sin((i * Math.PI) / 6) * 6,
])
function shoulder(x: number, z: number) {
  const id = x * 2048 + z
  const cached = shoulders.get(id)
  if (cached !== undefined) return cached
  const ground = surveyBase(x, z)
  let rise = 0
  for (const [dx, dz] of offsets) {
    const diff = surveyBase(x + dx, z + dz) - ground
    if (diff > rise && surveyBank(x + dx / 2, z + dz / 2) > 1 && surveyBank(x + dx, z + dz) > 3)
      rise = diff
  }
  const lift = rise * ease((rise - 1.25) / 1.7)
  shoulders.set(id, lift)
  return lift
}
function surveyHeight(x: number, z: number, r = surveyRiver(x, z)) {
  const d = r.bank
  if (d <= 0) return r.water + d * 0.25 - 0.045
  const ground = surveyBase(x, z)
  if (d >= 7) return ground
  const lift = sample(shoulder, x, z) * clamp((7 - d) / 7)
  const rim = mix(Math.max(ground, r.water + 0.45), ground, ease((d - 1.55) / 1.05))
  const plain = mix(r.water - 0.045, rim, ease(d / 1.55))
  // Retain a narrow toe at the waterline and concentrate the rise above it.
  return plain + lift * ease((d - 0.55) / 1.15)
}
// Transform only the simulation boundary, preserving physical grades, channels and rims.
export function base(x: number, z: number) {
  return surveyBase(x * surveyScale, z * surveyScale) / surveyScale
}
export function river(x: number, z: number) {
  const r = surveyRiver(x * surveyScale, z * surveyScale)
  return { bank: r.bank / surveyScale, water: r.water / surveyScale }
}
export const bank = (x: number, z: number) => river(x, z).bank
export const waterLevel = (x: number, z: number) => river(x, z).water
export function height(x: number, z: number, r = river(x, z)) {
  return (
    surveyHeight(x * surveyScale, z * surveyScale, {
      bank: r.bank * surveyScale,
      water: r.water * surveyScale,
    }) / surveyScale
  )
}
export function rocky(x: number, z: number) {
  return Math.hypot(x, z) > 9 && noise(x * 0.17, z * 0.17) > 0.87
}
export function slope(x: number, z: number) {
  return (
    Math.hypot(
      height(x + 0.25, z) - height(x - 0.25, z),
      height(x, z + 0.25) - height(x, z - 0.25),
    ) * 2
  )
}
