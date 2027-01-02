import { extraction } from './rural'
import { necropolis } from './monuments'
import { elevationScale } from './scale'
import { gate, bridge, monuments } from './monuments'
import { production } from './production'
import { civicBuilding, residence, baths, warehouse, roof, room, door } from './architecture'
import { type Building, steps, size, specs, linear } from '../data/game'
import { bounds, footprint, rules, coping } from '../simulation/construction'
import { hash, waterLevel, height } from '../world/terrain'
import { joins } from '../simulation/roads'
import { Kit, pavingDisc } from './shapes'
const timber = '#81502c',
  dark = '#4f3424',
  stone = '#c7b397'
function hut(k: Kit, x: number, z: number, color: string) {
  room(k, x, z, 1.26, 0.756, 1, '#e7cda5', '#985633')
  door(k, x, z + 0.5)
  roof(k, x, 0.756, z, 1.43, 1.19, color)
  for (const s of [-1, 1]) {
    k.box(dark, x + s * 0.398, 0.418, z + 0.5, 0.19, 0.219, 0.026)
    k.timber(timber, x + s * 0.398, 0.292, z + 0.5, 0.242, 0.046, 0.095)
    k.box(dark, x + s * 0.63, 0.433, z, 0.03, 0.206, 0.223)
  }
}
function logs(k: Kit, x: number, z: number) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3 - i; j++) {
      const px = x + (j - 1 + i * 0.5) * 0.19
      k.log(timber, px, 0.11 + i * 0.16, z, 0.19, 1.14, 0.19, 0, Math.PI / 2)
      k.log('#ecc080', px, 0.11 + i * 0.16, z + 0.57, 0.15, 0.018, 0.15, 0, Math.PI / 2)
    }
}
// Set the stage below the crest. Upper tiers absorb the rise of the hillside.
export function platform(b: Building, hi = bounds(b).hi) {
  if (b.kind === 'terrace' && b.deck !== undefined) return b.deck - coping
  if (b.kind !== 'theater') return b.deck ?? hi
  const { x, z, c, s } = footprint(b)
  let base = hi - 0.8
  for (let u = -2; u <= 2; u += 0.5)
    for (let v = -2; v <= 2; v += 0.5) {
      const tier = Math.min(0.8, Math.max(0, (Math.hypot(u, v + 0.49) - 0.58) * 0.66))
      base = Math.max(base, height(x + c * u + s * v, z - s * u + c * v) - (v > 0 ? tier : 0))
    }
  return base
}
function furrows(k: Kit, b: Building) {
  const { x, z, c, s } = footprint(b)
  const ground = (u: number, v: number) => height(x + c * u + s * v, z - s * u + c * v)
  for (let i = -7; i <= 7; i++) {
    const u = i * 0.193
    for (const v of [-0.48, 0.48]) {
      const a = ground(u, v - 0.48),
        h = ground(u, v + 0.48)
      const pitch = Math.atan2(a - h, 0.96)
      const length = 0.96 / Math.cos(pitch)
      const y = (a + h) / 2
      k.soil('#996849', u, y - 0.11, v, 0.196, 0.35, length + 0.03, 0, pitch)
      const variation = hash(x + i, z + v)
      const color = ['#f1c96b', '#ffd77b', '#eec369'][Math.abs(i) % 3]
      k.wheat('#b19140', u, y + 0.09, v, 0.144, 0.082, length * 0.94, 0, pitch)
      k.ears(color, u, y + 0.161, v, 0.192, 0.192 + variation * 0.08, length * 0.96, 0, pitch)
    }
  }
}

function arcades(k: Kit, b: Building, base: number) {
  const { x, z, c, s, w, d } = footprint(b)
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2,
      cs = Math.cos(a),
      sn = Math.sin(a)
    const n = side % 2 ? d : w,
      edge = (side % 2 ? w : d) / 2
    for (let i = 0; i < n; i++) {
      const u = i + 0.5 - n / 2,
        px = u * cs + edge * sn,
        pz = edge * cs - u * sn
      const rise = base - height(x + px * c + pz * s, z + pz * c - px * s)
      if (rise < 0.58) continue
      const part = (
        color: string,
        offset: number,
        y: number,
        width: number,
        h: number,
        depth: number,
        tilt = 0,
      ) =>
        k.box(
          color,
          px + offset * cs + sn * 0.04,
          y,
          pz - offset * sn + cs * 0.04,
          width,
          h,
          depth,
          a,
          0,
          tilt,
        )
      part('#42392d', 0, -0.43 - rise / 2, 0.67, rise, 0.036)
      for (let j = -5; j <= 5; j++) {
        const angle = (j * Math.PI) / 11
        part(
          '#41382b',
          0.32 * Math.sin(angle),
          -0.43 + 0.16 * Math.cos(angle),
          0.099,
          0.32 * Math.cos(angle) + 0.04,
          0.04,
        )
        part(
          j % 2 ? '#b8a48d' : '#cebea6',
          0.39 * Math.sin(angle),
          -0.43 + 0.32 * Math.cos(angle),
          0.12,
          0.15,
          0.105,
          -angle,
        )
      }
      for (const sign of [-1, 1]) part('#b29e88', sign * 0.395, -0.43 - rise / 2, 0.135, rise, 0.1)
    }
  }
}
export function model(k: Kit, b: Building, icon = false, level = 1, rank = 0) {
  const { x, z, turn, kind } = b,
    { w, d } = size(b)
  const site = icon ? { hi: 0, lo: 0, grade: 0, shore: Infinity } : bounds(b)
  const { hi: top, lo } = site
  const hi = icon ? 0 : platform(b, top)
  if (kind === 'field' && !icon && b.deck === undefined) {
    k.at(x + w / 2, 0, z + d / 2, (turn * Math.PI) / 4)
    return furrows(k, b)
  }
  const road = kind === 'road'
  k.at(icon ? 0 : x + w / 2, icon ? 0 : hi + 0.02, icon ? 0 : z + d / 2, (turn * Math.PI) / 4)
  const { w: a, d: l } = kind === 'terrace' ? size(b) : specs[kind]
  const depth =
    b.deck !== undefined && kind !== 'terrace'
      ? 0.092
      : icon && kind === 'terrace'
        ? 0.94
        : hi - lo + 0.09
  if (kind === 'gate') return gate(k)
  if (kind === 'bridge') return bridge(k, 3, 1)
  if (linear(kind)) {
    if (road) {
      k.box('#d9b786', 0, -depth / 2, 0, 0.68, depth, 1)
      for (const i of [-1, 1])
        for (let j = 0; j < 4; j++)
          k.masonry(stone, i * 0.318, 0.014, j * 0.25 - 0.375, 0.064, 0.035, 0.23)
      for (let j = 0; j < 5; j++)
        k.box(j % 2 ? '#dec49c' : '#d2b185', 0, 0.007, j * 0.19 - 0.38, 0.55, 0.014, 0.174)
    } else {
      k.masonry('#93816b', 0, (0.82 - depth) / 2, 0, 0.39, 0.82 + depth, 1)
      for (let j = 0; j < 4; j++)
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++)
            k.box(
              (i + j) % 2 ? '#bfa687' : '#cfbda3',
              side * 0.196,
              j * 0.19 + 0.105,
              i * 0.333 - 0.333,
              0.026,
              0.172,
              0.315,
            )
      k.masonry(stone, 0, 0.84, 0, 0.46, 0.09, 1)
      for (const i of [-1, 1]) k.box('#decbb0', 0, 0.965, i * 0.25, 0.41, 0.19, 0.26)
    }
    return
  }
  if (kind === 'terrace') {
    k.masonry('#cbbca4', 0, -depth / 2, 0, a, depth, l)
    k.box('#947f65', 0, -0.045, 0, a + 0.026, 0.06, l + 0.026)
    k.masonry('#e3d1ad', 0, 0.026, 0, a, 0.088, l)
    arcades(k, b, icon ? bounds(b).hi + 1 : hi)
    return
  }
  k.box('#b59a68', 0, -depth / 2, 0, a, depth, l)
  if (kind === 'temple' || kind === 'theater') {
    for (let i = 0; i < a * 2; i++)
      for (let j = 0; j < l * 2; j++)
        k.plaster(
          (i + j) % 3 ? '#d7c29e' : '#d0b894',
          (i + 0.5 - a) * 0.5,
          0.006,
          (j + 0.5 - l) * 0.5,
          0.492,
          0.024,
          0.492,
        )
  } else k.plaster('#cfb37a', 0, 0.006, 0, a - 0.05, 0.022, l - 0.05)
  const width = kind === 'house' && level < 3 ? 0.87 : 1
  k.resize(width, elevationScale(kind), width)
  if (kind === 'necropolis') return necropolis(k, icon ? 10 : level)
  if (monuments(k, kind, level) || production(k, kind, icon) || civicBuilding(k, kind)) return
  if (kind === 'house') {
    residence(k, x, z, level, rank)
    return
  }
  if (kind === 'baths') {
    baths(k, level > 0)
    return
  }
  if (kind === 'store' || kind === 'granary') {
    warehouse(k, kind === 'granary')
    return
  }
  if (kind === 'farm') {
    hut(k, -0.45, -0.16, '#a75232')
    for (const s of [-1, 1]) {
      k.wheat('#d5ae61', 0.827, 0.22, 0.348 * s, 0.665, 0.42, 0.624)
      for (const x of [0.65, 0.995]) k.timber(timber, x, 0.223, 0.348 * s, 0.022, 0.435, 0.63)
    }
    for (const s of [-1, 1])
      for (const v of [-1, 1])
        k.timber(timber, 0.823 + s * 0.47, 0.468, v * 0.71, 0.066, 0.926, 0.066)
    roof(k, 0.823, 0.921, 0, 1.215, 1.69, '#ac603b')
    for (let i = 0; i < 3; i++) {
      k.log('#b98a53', -0.99 + 0.208 * i, 0.174, 0.655, 0.19, 0.298, 0.19)
      k.log('#714b2d', -0.99 + 0.208 * i, 0.304, 0.655, 0.194, 0.033, 0.194)
      k.log('#f0c77b', -0.99 + 0.208 * i, 0.323, 0.655, 0.166, 0.015, 0.166)
    }
    k.wheat('#e3b956', 0.827, 0.587, 0, 0.59, 0.307, 0.71)
  }
  if (kind === 'depot') {
    hut(k, -0.52, -0.17, '#95442e')
    for (let i = 0; i < 3; i++) {
      const x = 0.53 + (i % 2) * 0.49,
        z = -0.45 + Math.floor(i / 2) * 0.48
      k.box('#bf8046', x, 0.26, z, 0.45, 0.52, 0.45)
      for (const s of [-1, 1]) k.box(dark, x + s * 0.16, 0.265, z, 0.043, 0.55, 0.47)
    }
    k.log(dark, 1.22, 0.91, 0.59, 0.07, 1.82, 0.07)
    k.box('#953329', 0.97, 1.56, 0.59, 0.48, 0.46, 0.05)
    k.box('#efb745', 0.97, 1.37, 0.59, 0.5, 0.055, 0.06)
  }
  if (kind === 'field') {
    k.soil('#a77748', 0, 0.03, 0, 2.95, 0.05, 1.96)
    for (let i = -7; i <= 7; i++) {
      const h = 0.106 + 0.065 * hash(i + x, z)
      const length = 1.69 + hash(i + z, x) * 0.17
      const color = ['#cd9c42', '#e7ba58', '#d7ad47'][Math.abs(i) % 3]
      k.wheat(color, i * 0.19, h / 2 + 0.05, 0, 0.166, h, length)
      k.ears('#ffd577', i * 0.19, h + 0.068, 0, 0.19, h + 0.086, length)
    }
  }
  if (kind === 'forest') {
    k.soil('#bc9357', 0, 0.03, 0, 1.97, 0.046, 1.97)
    logs(k, 0.48, -0.245)
    for (const x of [-0.81, -0.07])
      for (const z of [-0.823, -0.115]) k.timber(timber, x, 0.435, z, 0.081, 0.86, 0.077)
    k.timber(dark, -0.44, 0.41, -0.829, 0.78, 0.745, 0.059)
    roof(k, -0.44, 0.86, -0.472, 1.042, 0.955, '#965335')
    k.log(dark, -0.34, 0.194, 0.462, 0.418, 0.334, 0.423)
    k.log('#dfb472', -0.34, 0.369, 0.462, 0.387, 0.019, 0.386)
    k.box('#655e50', -0.362, 0.419, 0.46, 0.165, 0.106, 0.066)
    k.timber(timber, -0.192, 0.539, 0.46, 0.038, 0.397, 0.036, 0, 0, -0.96)
    for (let i = 0; i < 7; i++)
      k.timber('#d4a467', 0.17 + i * 0.106, 0.091, 0.66, 0.095, 0.07, 0.421, 0.08 * i)
  }
  if (kind === 'quarry') extraction(k, kind)
  if (kind === 'market' || kind === 'shop') {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) k.timber(timber, i * 0.73, 0.57, j * 0.52, 0.08, 1.12, 0.08)
    for (let i = -4; i <= 4; i++)
      for (const side of [-1, 1]) {
        const cloth = i % 2 ? (kind === 'shop' ? '#21675f' : '#ac3927') : '#fff0c4'
        k.linen(cloth, i * 0.203, 1.18, side * 0.34, 0.207, 0.045, 0.76, 0, side * 0.38)
        k.linen(cloth, i * 0.203, 0.97, side * 0.69, 0.207, 0.17, 0.04)
      }
    k.timber(timber, 0, 0.165, 0.42, 1.58, 0.31, 0.49)
    k.timber('#b68151', 0, 0.324, 0.42, 1.63, 0.036, 0.52)
    for (let i = -2; i <= 2; i++) {
      k.timber('#c98e4c', i * 0.3, 0.374, 0.42, 0.28, 0.13, 0.43)
      if (kind === 'shop') {
        k.box('#8d5527', i * 0.3, 0.54, 0.42, 0.26, 0.4, 0.34)
        continue
      }
      for (let j = 0; j < 6; j++)
        k.rock(
          ['#9b4122', '#f4bd45', '#6f963a'][Math.abs(i)],
          i * 0.3 + 0.118 * (j % 2) - 0.06,
          0.464,
          0.295 + Math.floor(j / 2) * 0.12,
          0.14,
          0.15,
          0.13,
        )
    }
  }
  if (kind === 'well') {
    // Twins fed through bronze spouts. Keep a clear aisle in front.
    k.masonry('#c8b59b', 0, 0.355, -0.397, 1.81, 0.66, 0.12)
    k.timber(timber, 0, 0.774, -0.382, 1.86, 0.21, 0.096)
    for (const side of [-1, 1]) {
      const x = side * 0.415
      k.masonry('#b19a79', x, 0.093, -0.087, 0.8, 0.125, 0.488)
      k.box('#4c9691', x, 0.209, -0.09, 0.731, 0.033, 0.377)
      for (const end of [-1, 1]) {
        k.masonry('#e4d2b1', x + end * 0.379, 0.195, -0.085, 0.067, 0.179, 0.487)
        k.masonry('#e0cba6', x, 0.19, end * 0.205 - 0.09, 0.711, 0.18, 0.076)
        k.box('#acd6c2', x + end * 0.16, 0.227, -0.11, 0.12, 0.003, 0.014)
      }
      k.log('#9f7b49', x, 0.525, -0.326, 0.15, 0.043, 0.151, 0, Math.PI / 2)
      k.log('#536657', x, 0.507, -0.257, 0.06, 0.183, 0.059, 0, Math.PI / 2)
      k.log('#b5e3d6', x, 0.355, -0.171, 0.022, 0.277, 0.025)
      k.timber('#a88057', x + side * 0.17, 0.3, 0.127, 0.178, 0.025, 0.218, 0, -0.22)
    }
    for (const x of [-0.88, 0, 0.88]) {
      k.masonry(stone, x, 0.106, 0.269, 0.134, 0.151, 0.14)
      k.log('#e9d8b8', x, 0.5, 0.269, 0.099, 0.698, 0.099)
      k.masonry('#e7cda5', x, 0.838, 0.269, 0.14, 0.074, 0.141)
    }
    k.timber(timber, 0, 0.912, 0.269, 1.916, 0.103, 0.134)
    roof(k, 0, 0.973, -0.062, 1.965, 0.82, '#b85536')
    return
  }
  for (let i = 0; i <= a * 2; i++)
    k.timber(timber, -a * 0.5 + 0.05 + (i * (a - 0.1)) / (a * 2), 0.2, -0.92, 0.055, 0.4, 0.055)
  for (const y of [0.14, 0.31]) k.box('#986336', 0, y, -0.92, a, 0.045, 0.043)
}

// Nodes use the same height for all branches, including bends and crossings.
export function lineLevel(b: Building) {
  if (b.pavement !== undefined) return b.pavement
  if (b.span) return b.span.deck
  if (b.deck !== undefined) return b.deck + 0.026
  const x = b.x + 0.5,
    z = b.z + 0.5
  return (
    Math.max(height(x - 0.31, z), height(x + 0.31, z), height(x, z - 0.31), height(x, z + 0.31)) +
    0.045
  )
}

// At the edge of a raised platform the wall walk must already be level.
// The climb takes place on the exposed half of the connection.
export function landing(a: Building, b: Building, rise: number) {
  if (a.deck !== undefined && b.deck === undefined && rise < 0) return 0
  if (b.deck !== undefined && a.deck === undefined && rise > 0) return 1
  return 0.5
}
export function walkHeight(a: Building, b: Building, y: number, end: number, t: number) {
  const rise = end - y,
    edge = landing(a, b, rise)
  const u = edge === 0 ? Math.max(0, 2 * t - 1) : edge === 1 ? Math.min(1, 2 * t) : t
  if (u === 0 || u === 1) return y + rise * u
  const run = Math.hypot(b.x - a.x, b.z - a.z) * (edge === 0.5 ? 1 : 0.5)
  if (Math.abs(rise) <= rules.stairs * run) return y + rise * u
  const count = Math.ceil(Math.abs(rise) / 0.075)
  return y + (rise * (Math.floor(u * count) + 0.5)) / count
}
// Trim each kerb to the inner corner of the next branch, leaving
// uninterrupted pavement through a bend, a T or a crossroads.
export function curbInset(node: Building, dest: Building, side: number, branches: Building[]) {
  const dx = dest.x - node.x,
    dz = dest.z - node.z
  let trim = 0
  for (const other of branches) {
    if (other === dest) continue
    const x = other.x - node.x,
      z = other.z - node.z
    const cross = side * (x * dz - z * dx)
    if (cross <= 0) continue
    const dot = x * dx + z * dz
    trim = Math.max(trim, (0.31 * cross) / (Math.hypot(x, z) * Math.hypot(dx, dz) - dot))
  }
  return Math.min(trim, 0.4)
}
function junction(k: Kit, b: Building, neighbors: Building[]) {
  const radius = rules.roadRadius
  k.log('#b6a282', 0, -0.23, 0, radius * 2, 0.46, radius * 2)
  k.shape(pavingDisc, '#d3bc96', 0, 0.003, 0, 0.585, 0.034, 0.585)
  const angles = neighbors.map((n) => Math.atan2(n.x - b.x, n.z - b.z)).sort((a, b) => a - b)
  // Lay edging only on the outside of a turn and around dead ends.
  for (let i = 0; i < Math.max(1, angles.length); i++) {
    const from = (angles[i] ?? 0) + Math.PI / 2
    const gap = angles.length
      ? (angles[i + 1] ?? angles[0] + 2 * Math.PI) - angles[i] - Math.PI
      : Math.PI * 2
    if (gap <= 1e-5) continue
    const n = Math.ceil(gap / (Math.PI / 6))
    for (let j = 0; j < n; j++) {
      const angle = from + (gap * (j + 0.5)) / n
      k.masonry(
        stone,
        0.312 * Math.sin(angle),
        0.019,
        0.312 * Math.cos(angle),
        0.625 * Math.tan(gap / (2 * n)),
        0.042,
        0.07,
        angle,
      )
    }
  }
}
export function fittings(k: Kit, list: Building[], fresh?: Set<Building>) {
  const edges = joins(list)
  const levels = new Map<Building, number>()
  for (const [b, neighbors] of edges) {
    const y = lineLevel(b)
    levels.set(b, y)
    if (fresh && !fresh.has(b)) continue
    k.owner = b
    if (b.kind === 'tower' || b.pavement !== undefined) continue
    if (b.span) {
      if (!b.span.index) {
        const [dx, dz] = steps[b.turn],
          n = (b.span.length - 1) / 2
        const x = b.x + 0.5 + dx * n,
          z = b.z + 0.5 + dz * n
        k.at(x, y, z, (b.turn * Math.PI) / 4)
        bridge(k, 2 * n * Math.hypot(dx, dz), y - waterLevel(x, z))
      }
      continue
    }
    if (b.gate) {
      k.at(b.x + 0.5, y, b.z + 0.5, (b.turn * Math.PI) / 4)
      gate(k)
      const [dx, dz] = steps[(b.turn + 2) % 8]
      for (const sign of [-1, 1]) {
        if (
          !list.some((a) => a.kind === 'wall' && a.x === b.x + sign * dx && a.z === b.z + sign * dz)
        )
          continue
        const len = Math.hypot(dx, dz) - 0.5
        k.masonry(stone, sign * (0.5 + len / 2), 0.34, 0, len, 1, 0.43)
      }
      continue
    }
    if (!neighbors.length && b.kind !== 'road') {
      model(k, b)
      continue
    }
    if (
      neighbors.length === 2 &&
      neighbors[0].x + neighbors[1].x === 2 * b.x &&
      neighbors[0].z + neighbors[1].z === 2 * b.z
    )
      continue
    k.at(b.x + 0.5, y, b.z + 0.5)
    if (b.kind === 'road') junction(k, b, neighbors)
    else {
      k.log('#a4937d', 0, 0.18, 0, 0.47, 1.26, 0.47)
      k.masonry(stone, 0, 0.87, 0, 0.43, 0.19, 0.43, (b.turn * Math.PI) / 4)
    }
  }
  for (const [a, neighbors] of edges)
    for (const b of neighbors) {
      if (a.x > b.x || (a.x === b.x && a.z > b.z)) continue
      if (
        (a.span && a.span.id === b.span?.id) ||
        (a.pavement !== undefined && b.pavement !== undefined)
      )
        continue
      if (fresh && !fresh.has(a) && !fresh.has(b)) continue
      const dx = b.x - a.x,
        dz = b.z - a.z
      const distance = Math.hypot(dx, dz)
      const start = levels.get(a)!,
        rise = levels.get(b)! - start
      const wall = a.kind === 'wall' || a.kind === 'tower'
      const edge = landing(a, b, rise)
      const cuts = edge === 0.5 ? [0, 1] : [0, 0.5, 1]
      for (let j = 1; j < cuts.length; j++) {
        const from = cuts[j - 1],
          run = distance * (cuts[j] - from)
        const climb = rise * (j === 1 ? (cuts.length === 2 ? 1 : edge) : 1 - edge)
        const stairs = !wall && Math.abs(climb) > rules.stairs * run
        const pieces = stairs
          ? Math.ceil(Math.abs(climb) / 0.075)
          : wall
            ? Math.ceil(run * 3)
            : cuts.length === 2
              ? 2
              : 1
        const pitch = stairs || wall ? 0 : -Math.atan2(climb, run)
        const length = run / pieces / Math.cos(pitch)
        for (let i = 0; i < pieces; i++) {
          const u = (i + 0.5) / pieces
          const t = from + u * (cuts[j] - from)
          const x = a.x + 0.5 + t * dx,
            z = a.z + 0.5 + t * dz
          const y = start + (j === 1 ? 0 : rise * edge) + climb * u
          k.owner = t < 0.5 ? a : b
          k.at(x, y, z, Math.atan2(dx, dz))
          const depth = Math.max(0.15, y - height(x, z) + 0.4)
          if (wall) {
            k.masonry(
              i % 2 ? '#a89983' : '#b8a78d',
              0,
              (0.8 - depth) / 2,
              0,
              0.405,
              0.8 + depth,
              length + 0.008,
            )
            k.masonry(stone, 0, 0.806, 0, 0.635, 0.085, length + 0.014)
            for (const s of [-1, 1]) {
              k.box('#d2c0a2', s * 0.272, 0.933, 0, 0.095, 0.193, length * 0.57)
              k.box('#b6a48b', s * 0.272, 0.868, 0, 0.095, 0.084, length)
            }
          } else if (stairs) {
            k.box(i % 2 ? '#cbbda3' : '#b4a38c', 0, -depth / 2, 0, 0.69, depth, length + 0.008)
            k.box('#e1d3b9', 0, 0.005, -Math.sign(rise) * length * 0.37, 0.69, 0.018, length * 0.25)
          } else {
            // Pivot the foundation about its top edge so pitched runs
            // meet at the same elevation, including on steep approaches.
            const sin = Math.sin(pitch),
              cos = Math.cos(pitch)
            k.masonry(
              '#bba281',
              0,
              (-depth * cos) / 2,
              (-depth * sin) / 2,
              0.67,
              depth,
              length + 0.012,
              0,
              pitch,
            )
            k.masonry('#d3bc96', 0, 0.009, 0, 0.582, 0.026, length + 0.004, 0, pitch)
            for (const side of [-1, 1]) {
              const head = i === 0 ? curbInset(a, b, side, neighbors) / cos : 0
              const tail = i === pieces - 1 ? curbInset(b, a, -side, edges.get(b)!) / cos : 0
              const shift = (head - tail) / 2
              if (length - head - tail > 0.01)
                k.masonry(
                  stone,
                  side * 0.312,
                  0.02 - shift * sin,
                  shift * cos,
                  0.068,
                  0.04,
                  length - head - tail - 0.004,
                  0,
                  pitch,
                )
            }
          }
        }
      }
    }
  k.owner = undefined
}
