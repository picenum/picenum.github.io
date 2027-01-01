import { type Building, size, specs, linear } from '../data/game'
import { bounds, rules } from '../simulation/construction'
import { hash, height } from '../world/terrain'
import { joins } from '../simulation/roads'
import { Kit } from './shapes'
const timber = '#81502c',
  dark = '#4f3424',
  reed = '#d8a044',
  stone = '#c7b397'
function roof(k: Kit, x: number, y: number, z: number, w: number, d: number, color: string) {
  for (const side of [-1, 1]) {
    k.box(color, x, y, z + side * d * 0.24, w, 0.09, d * 0.59, 0, side * 0.54)
    for (let i = -1; i <= 1; i += 0.2)
      k.box(
        color,
        x + i * w * 0.48,
        y + 0.05,
        z + side * d * 0.24,
        0.026,
        0.032,
        d * 0.59,
        0,
        side * 0.54,
      )
    k.box(dark, x, y - 0.18 * d, z + side * d * 0.48, w, 0.06, 0.065)
  }
  k.log(color, x, y + d * 0.15 + 0.034, z, 0.105, w + 0.04, 0.105, 0, 0, Math.PI / 2)
}
function hut(k: Kit, x: number, z: number, color: string, large = false) {
  const w = large ? 1.67 : 1.26,
    h = large ? 0.95 : 0.76
  k.box(stone, x, 0.12, z, w + 0.08, 0.23, 1.08)
  k.box('#ffedbd', x, h / 2 + 0.07, z, w, h, 1)
  for (const s of [-1, 1]) {
    for (const f of [-1, 1])
      k.box(timber, x + s * w * 0.49, h * 0.5 + 0.1, z + f * 0.49, 0.065, h, 0.075)
    k.box(dark, x + s * w * 0.5, h * 0.62, z, 0.04, 0.24, 0.26)
    k.box(timber, x + s * w * 0.5, h * 0.48, z, 0.09, 0.04, 0.32)
    k.box(dark, x + s * w * 0.31, h * 0.61, z + 0.5, 0.18, 0.22, 0.04)
    k.box(timber, x + s * w * 0.31, h * 0.47, z + 0.51, 0.22, 0.045, 0.075)
    for (let j = 0; j < 5; j++)
      k.box(timber, x + s * w * 0.5, h + 0.084 + j * 0.062, z, 0.06, 0.066, 1 - j * 0.2)
  }
  k.box(dark, x, 0.35, z + 0.52, 0.294, 0.55, 0.05)
  k.box(timber, x, 0.64, z + 0.54, 0.38, 0.07, 0.07)
  k.box(stone, x, 0.059, z + 0.61, 0.48, 0.12, 0.19)
  roof(k, x, h + 0.23, z, w + 0.28, 1.35, color)
  k.box('#dec295', x + w * 0.27, h + 0.32, z - 0.18, 0.16, 0.55, 0.16)
  k.box('#965338', x + w * 0.27, h + 0.6, z - 0.18, 0.21, 0.08, 0.2)
}
function logs(k: Kit, x: number, z: number) {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3 - i; j++) {
      const px = x + (j - 1 + i * 0.5) * 0.19
      k.log(timber, px, 0.11 + i * 0.16, z, 0.19, 1.14, 0.19, 0, Math.PI / 2)
      k.log('#ecc080', px, 0.11 + i * 0.16, z + 0.57, 0.15, 0.018, 0.15, 0, Math.PI / 2)
    }
}
export function model(k: Kit, b: Building, icon = false, level = 1) {
  const { x, z, turn, kind } = b,
    { w, d } = size(b)
  const { hi, lo } = icon ? { hi: 0, lo: 0 } : bounds(b)
  const road = kind === 'road'
  k.at(icon ? 0 : x + w / 2, icon ? 0 : hi + 0.02, icon ? 0 : z + d / 2, (turn * Math.PI) / 4)
  const { w: a, d: l } = specs[kind]
  const depth = hi - lo + 0.09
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
  if (b.support) {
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
    if (b.support === 'base') return
  }
  if (!b.support) k.box('#b59a68', 0, -depth / 2, 0, a, depth, l)
  k.box('#cfb37a', 0, 0.006, 0, a - 0.05, 0.022, l - 0.05)
  if (kind === 'house' || kind === 'farm' || kind === 'store') {
    hut(
      k,
      kind === 'farm' ? -0.45 : 0,
      -0.16,
      kind === 'farm'
        ? reed
        : kind === 'store'
          ? '#935331'
          : ['#ce5932', '#b44928', '#d96b3a'][Math.abs(x + z) % 3],
      kind === 'store' || (kind === 'house' && level >= 3),
    )
    if (kind === 'farm') {
      for (let i = 0; i < 3; i++) {
        k.log(reed, 0.85, 0.25, i * 0.51 - 0.61, 0.5, 0.5, 0.5)
        k.cone('#ffcc50', 0.85, 0.64, i * 0.51 - 0.61, 0.55, 0.4, 0.55)
      }
    }
    for (const s of [-1, 1]) {
      k.log('#ab532a', s * 0.54, 0.15, 0.63, 0.17, 0.27, 0.17)
      k.rock('#617839', s * 0.54, 0.33, 0.63, 0.35, 0.4, 0.34)
    }
  }
  if (kind === 'house' && level === 4) {
    for (const side of [-1, 1]) k.log('#fff3cd', side * 0.43, 0.48, 0.64, 0.105, 0.95, 0.105)
    roof(k, 0, 1.02, 0.66, 1.03, 0.47, '#923d27')
    k.box('#b24e2d', 0, 0.06, 0.81, 0.95, 0.08, 0.23)
  }
  if (kind === 'carpenter') {
    logs(k, -0.55, -0.16)
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        k.box(timber, 0.31 + side * 0.4, 0.26, end * 0.22, 0.08, 0.49, 0.08)
    k.box('#b46638', 0.31, 0.53, 0, 1.04, 0.09, 0.63)
    for (let i = 0; i < 4; i++) k.box('#e2ba80', 0.32, 0.59, -0.18 + i * 0.105, 0.87, 0.05, 0.077)
    for (const side of [-1, 1]) k.box(timber, side * 0.77, 0.66, -0.61, 0.12, 1.3, 0.12)
    roof(k, 0, 1.31, -0.42, 1.9, 0.95, reed)
    k.box('#c98e52', 0.04, 0.39, 0.69, 1.53, 0.1, 0.32)
    for (const x of [-0.6, 0.6]) k.box(dark, x, 0.2, 0.69, 0.14, 0.4, 0.24)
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
    k.box('#8f542b', 0, 0.03, 0, 2.95, 0.05, 1.96)
    for (let i = -5; i <= 5; i++) {
      k.box('#be8124', i * 0.26, 0.13, 0, 0.2, 0.17, 1.85)
      for (let j = -5; j <= 5; j++)
        k.rock(
          (i + j) % 3 ? '#ffc333' : '#ffe076',
          i * 0.26,
          0.22,
          j * 0.166,
          0.24,
          0.22 + 0.22 * hash(i, j),
          0.28,
          j,
        )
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
  if (kind === 'granary') {
    for (const x of [-0.42, 0.42]) {
      k.log('#e2bd82', x, 0.62, 0, 0.84, 1.2, 0.84)
      for (const y of [0.23, 0.96]) k.log(timber, x, y, 0, 0.87, 0.08, 0.87)
      k.cone(reed, x, 1.46, 0, 1.12, 0.61, 1.12)
    }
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
    if (!neighbors.length) {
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
    const width = wall ? 0.47 : 0.71
    k.at(b.x + 0.5, y, b.z + 0.5)
    k.log(wall ? '#a4937d' : '#c6ad89', 0, wall ? 0.18 : -0.25, 0, width, wall ? 1.26 : 0.5, width)
    if (wall) k.box(stone, 0, 0.87, 0, 0.43, 0.19, 0.43, (b.turn * Math.PI) / 4)
  }
  for (const [a, neighbors] of edges)
    for (const b of neighbors) {
      if (a.x > b.x || (a.x === b.x && a.z > b.z)) continue
      if (fresh && !fresh.has(a) && !fresh.has(b)) continue
      const dx = b.x - a.x,
        dz = b.z - a.z
      const distance = Math.hypot(dx, dz)
      const start = levels.get(a)!,
        rise = levels.get(b)! - start
      const wall = a.kind === 'wall'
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
          k.box(stone, 0, 0.806, 0, 0.46, 0.085, length + 0.014)
          k.box('#d2c0a2', 0, 0.93, 0, 0.4, 0.18, length * 0.57)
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
