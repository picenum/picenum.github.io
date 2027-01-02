import { elevationScale } from './scale'
import { gate, bridge, monuments } from './monuments'
import { production } from './production'
import { civicBuilding, residence, baths, warehouse, roof, room, door } from './architecture'
import { type Building, steps, size, specs, linear, key } from '../data/game'
import { bounds, footprint, foundation, rules } from '../simulation/construction'
import { hash, waterLevel, height, bank } from '../world/terrain'
import { joins } from '../simulation/roads'
import { Kit } from './shapes'
const timber = '#81502c',
  dark = '#4f3424',
  stone = '#c7b397'
function hut(k: Kit, x: number, z: number, color: string) {
  room(k, x, z, 1.26, 0.756, 1, '#e7cda5', '#985633')
  door(k, x, z + 0.5)
  roof(k, x, 0.756, z, 1.43, 1.19, color)
  for (const s of [-1, 1]) {
    k.box(dark, x + s * 0.398, 0.418, z + 0.5, 0.19, 0.219, 0.026)
    k.box(timber, x + s * 0.398, 0.292, z + 0.5, 0.242, 0.046, 0.095)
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
  if (b.kind !== 'theater') return hi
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
      k.box('#805637', u, y - 0.11, v, 0.196, 0.35, length + 0.03, 0, pitch)
      k.wheat(
        ['#c79b45', '#dcb15a', '#b48a3b'][Math.abs(i) % 3],
        u,
        y + 0.099,
        v,
        0.163,
        0.11 + hash(x + i, z + v) * 0.079,
        length * 0.98,
        0,
        pitch,
      )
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
// Detect free verges in the lot's local frame, including diagonal sites.
function verges(b: Building, grid: Map<number, Building>) {
  const { x, z, c, s, w, d } = footprint(b)
  let mask = 0
  for (let side = 0; side < 4; side++) {
    const sign = side < 2 ? 1 : -1
    const half = (side % 2 ? d : w) * 0.75
    let clear = true
    for (let i = -half; i <= half; i += 0.25) {
      const u = side % 2 ? sign * w * 0.74 : i,
        v = side % 2 ? i : sign * d * 0.74
      const px = x + c * u + s * v,
        pz = z - s * u + c * v
      const neighbor = grid.get(key(Math.floor(px), Math.floor(pz)))
      if ((neighbor && neighbor !== b) || bank(px, pz) < rules.shore) {
        clear = false
        break
      }
    }
    if (clear) mask |= 1 << side
  }
  return mask
}
export function model(k: Kit, b: Building, icon = false, level = 1, grid?: Map<number, Building>) {
  const { x, z, turn, kind } = b,
    { w, d } = size(b)
  const site = icon ? { hi: 0, lo: 0, grade: 0, shore: Infinity } : bounds(b)
  const { hi: top, lo } = site
  const hi = icon ? 0 : platform(b, top)
  if (kind === 'field' && !icon) {
    k.at(x + w / 2, 0, z + d / 2, (turn * Math.PI) / 4)
    return furrows(k, b)
  }
  const road = kind === 'road'
  k.at(icon ? 0 : x + w / 2, icon ? 0 : hi + 0.02, icon ? 0 : z + d / 2, (turn * Math.PI) / 4)
  const { w: a, d: l } = specs[kind]
  const depth = hi - lo + 0.09
  if (kind === 'gate') return gate(k)
  if (kind === 'bridge') return bridge(k, 3, 1)
  if (linear(kind)) {
    if (road) {
      k.box('#d9b786', 0, -depth / 2, 0, 0.68, depth, 1)
      for (const i of [-1, 1])
        for (let j = 0; j < 4; j++)
          k.box(stone, i * 0.318, 0.014, j * 0.25 - 0.375, 0.064, 0.035, 0.23)
      for (let j = 0; j < 5; j++)
        k.box(j % 2 ? '#dec49c' : '#d2b185', 0, 0.007, j * 0.19 - 0.38, 0.55, 0.014, 0.174)
    } else {
      k.box('#93816b', 0, (0.82 - depth) / 2, 0, 0.39, 0.82 + depth, 1)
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
      k.box(stone, 0, 0.84, 0, 0.46, 0.09, 1)
      for (const i of [-1, 1]) k.box('#decbb0', 0, 0.965, i * 0.25, 0.41, 0.19, 0.26)
    }
    return
  }
  const base = foundation(b, site)
  if (base === 'arcades') {
    k.box('#867766', 0, -depth / 2, 0, a, depth, l)
    // Stagger the facing stones on all four exposed sides.
    const rows = Math.ceil(depth / 0.18)
    for (let side = 0; side < 4; side++) {
      const width = side % 2 ? l : a
      const angle = (Math.PI * side) / 2
      const offset = (side % 2 ? a : l) / 2
      for (let row = 0; row < rows; row++) {
        const count = width * 2 + (row % 2)
        for (let i = 0; i < count; i++) {
          const u = width * ((i + 0.5) / count - 0.5)
          k.box(
            ['#baa992', '#a9957f', '#d3c4a9'][(i + side + row) % 3],
            u * Math.cos(angle) + offset * Math.sin(angle),
            (-(row + 0.5) * depth) / rows,
            offset * Math.cos(angle) - u * Math.sin(angle),
            width / count - 0.016,
            depth / rows - 0.012,
            0.045,
            angle,
          )
        }
      }
    }
    k.box('#d2c2a6', 0, -0.013, 0, a + 0.055, 0.072, l + 0.055)
    arcades(k, b, hi)
  } else if (base === 'earthwork') {
    k.embankment(a, depth, l, grid ? verges(b, grid) : 0)
    k.box('#a99965', 0, -0.021, 0, a, 0.052, l)
  } else k.box('#b59a68', 0, -depth / 2, 0, a, depth, l)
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
  const width = kind === 'house' && level < 3 ? 0.87 : kind === 'well' ? 0.81 : 1
  k.resize(width, elevationScale(kind), width)
  if (monuments(k, kind, level) || production(k, kind, icon) || civicBuilding(k, kind)) return
  if (kind === 'house') {
    residence(k, x, z, level)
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
      for (const x of [0.65, 0.995]) k.box(timber, x, 0.223, 0.348 * s, 0.022, 0.435, 0.63)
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
    k.box('#8f6034', 0, 0.03, 0, 2.95, 0.05, 1.96)
    for (let i = -7; i <= 7; i++) {
      const h = 0.106 + 0.065 * hash(i + x, z)
      const length = 1.69 + hash(i + z, x) * 0.17
      const color = ['#cd9c42', '#e7ba58', '#d7ad47'][Math.abs(i) % 3]
      k.wheat(color, i * 0.19, h / 2 + 0.05, 0, 0.166, h, length)
    }
  }
  if (kind === 'forest') {
    logs(k, -0.38, 0.14)
    logs(k, 0.33, 0.14)
    for (let i = 0; i < 3; i++) {
      k.log(timber, i * 0.47 - 0.47, 0.38, -0.72, 0.35, 0.75, 0.35)
      k.cone('#38582e', i * 0.47 - 0.47, 1, -0.72, 0.65, 1.26, 0.65)
    }
  }
  if (kind === 'quarry') {
    for (let i = 0; i < 13; i++)
      k.rock(
        i % 2 ? '#aaa397' : '#dfd5ba',
        hash(i, 8) * 1.3 - 0.65,
        0.24,
        hash(i, 1) - 0.85,
        0.82,
        hash(i, 5) + 0.28,
        0.91,
        i,
      )
    for (let i = -1; i <= 1; i++) k.box(stone, i * 0.5, 0.17, 0.58, 0.46, 0.34, 0.52)
  }
  if (kind === 'market' || kind === 'shop') {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) k.box(timber, i * 0.73, 0.57, j * 0.52, 0.08, 1.12, 0.08)
    for (let i = -4; i <= 4; i++)
      for (const side of [-1, 1]) {
        const cloth = i % 2 ? (kind === 'shop' ? '#21675f' : '#ac3927') : '#fff0c4'
        k.box(cloth, i * 0.203, 1.18, side * 0.34, 0.207, 0.045, 0.76, 0, side * 0.38)
        k.box(cloth, i * 0.203, 0.97, side * 0.69, 0.207, 0.17, 0.04)
      }
    k.box(timber, 0, 0.23, 0.42, 1.58, 0.44, 0.49)
    for (let i = -2; i <= 2; i++) {
      k.box('#c98e4c', i * 0.3, 0.47, 0.42, 0.28, 0.13, 0.43)
      if (kind === 'shop') {
        k.box('#8d5527', i * 0.3, 0.67, 0.42, 0.26, 0.4, 0.34)
        continue
      }
      for (let j = 0; j < 6; j++)
        k.rock(
          ['#9b4122', '#f4bd45', '#6f963a'][Math.abs(i)],
          i * 0.3 + 0.118 * (j % 2) - 0.06,
          0.56,
          0.295 + Math.floor(j / 2) * 0.12,
          0.14,
          0.15,
          0.13,
        )
    }
  }
  if (kind === 'well') {
    k.log(dark, 0, 0.895, 0, 0.065, 0.756, 0.065, 0, 0, Math.PI / 2)
    k.log('#bb9661', 0, 0.702, 0, 0.018, 0.38, 0.018)
    k.log(timber, 0, 0.592, 0, 0.156, 0.19, 0.156)
    for (const h of [0.525, 0.656]) k.log('#4e493e', 0, h, 0, 0.167, 0.023, 0.167)
    k.log(stone, 0, 0.24, 0, 0.74, 0.46, 0.74)
    k.log('#245053', 0, 0.476, 0, 0.53, 0.012, 0.53)
    for (const i of [-1, 1]) k.box(timber, i * 0.32, 0.69, 0, 0.065, 0.75, 0.08)
    roof(k, 0, 1.07, 0, 0.94, 0.85, '#b64723')
  }
  if (kind !== 'well') {
    for (let i = 0; i <= a * 2; i++)
      k.box(timber, -a * 0.5 + 0.05 + (i * (a - 0.1)) / (a * 2), 0.2, -0.92, 0.055, 0.4, 0.055)
    for (const y of [0.14, 0.31]) k.box('#986336', 0, y, -0.92, a, 0.045, 0.043)
  }
}

// Nodes use the same height for all branches, including bends and crossings.
export function lineLevel(b: Building) {
  if (b.pavement !== undefined) return b.pavement
  if (b.span) return b.span.deck
  const x = b.x + 0.5,
    z = b.z + 0.5
  return (
    Math.max(height(x - 0.31, z), height(x + 0.31, z), height(x, z - 0.31), height(x, z + 0.31)) +
    0.045
  )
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
        k.box(stone, sign * (0.5 + len / 2), 0.34, 0, len, 1, 0.43)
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
    const wall = b.kind === 'wall'
    const width = wall ? 0.47 : rules.roadRadius * 2
    k.at(b.x + 0.5, y, b.z + 0.5)
    k.log(wall ? '#a4937d' : '#c6ad89', 0, wall ? 0.18 : -0.25, 0, width, wall ? 1.26 : 0.5, width)
    if (wall) k.box(stone, 0, 0.87, 0, 0.43, 0.19, 0.43, (b.turn * Math.PI) / 4)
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
      const stairs = !wall && Math.abs(rise) > rules.stairs * distance
      const pieces = stairs ? Math.ceil(Math.abs(rise) / 0.075) : wall ? Math.ceil(distance * 3) : 2
      const pitch = stairs || wall ? 0 : -Math.atan2(rise, distance)
      const length = distance / pieces / Math.cos(pitch)
      for (let i = 0; i < pieces; i++) {
        const t = (i + 0.5) / pieces
        const x = a.x + 0.5 + t * dx,
          z = a.z + 0.5 + t * dz
        const y = start + rise * t
        k.owner = t < 0.5 ? a : b
        k.at(x, y, z, Math.atan2(dx, dz))
        const depth = Math.max(0.15, y - height(x, z) + 0.4)
        if (wall) {
          k.box(
            i % 2 ? '#a89983' : '#b8a78d',
            0,
            (0.8 - depth) / 2,
            0,
            0.405,
            0.8 + depth,
            length + 0.008,
          )
          k.box(stone, 0, 0.806, 0, 0.635, 0.085, length + 0.014)
          for (const s of [-1, 1]) {
            k.box('#d2c0a2', s * 0.272, 0.933, 0, 0.095, 0.193, length * 0.57)
            k.box('#b6a48b', s * 0.272, 0.868, 0, 0.095, 0.084, length)
          }
        } else if (stairs) {
          k.box(i % 2 ? '#cbbda3' : '#b4a38c', 0, -depth / 2, 0, 0.69, depth, length + 0.008)
          k.box('#e1d3b9', 0, 0.005, -Math.sign(rise) * length * 0.37, 0.69, 0.018, length * 0.25)
        } else {
          k.box('#bba281', 0, -depth / 2, 0, 0.67, depth, length + 0.09, 0, pitch)
          k.box('#d3bc96', 0, 0.009, 0, 0.57, 0.026, length + 0.002, 0, pitch)
          for (const side of [-1, 1])
            k.box(stone, side * 0.312, 0.02, 0, 0.068, 0.04, length - 0.01, 0, pitch)
        }
      }
    }
  k.owner = undefined
}
