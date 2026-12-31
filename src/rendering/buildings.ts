import { type Building, size } from '../data/game'
import { bounds } from '../simulation/construction'
import { hash } from '../world/terrain'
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
  k.at(
    icon ? 0 : x + w / 2,
    icon ? 0 : hi + 0.02,
    icon ? 0 : z + d / 2,
    kind === 'road' && turn % 2 ? (turn === 1 ? Math.PI / 4 : -Math.PI / 4) : (turn * Math.PI) / 2,
  )
  const a = turn % 2 ? d : w,
    l = turn % 2 ? w : d
  const depth = hi - lo + 0.09
  k.box(
    road ? '#d9b786' : '#b59a68',
    0,
    -depth / 2,
    0,
    road && turn % 2 ? 0.28 : a,
    depth,
    road && turn % 2 ? 1.38 : l,
  )
  if (road) {
    for (let i = 0; i < 8; i++)
      k.rock(
        i % 2 ? '#e7c89b' : '#b69872',
        hash(x + i, z) * 0.89 - 0.45,
        0.004,
        hash(z - i, x) * 0.9 - 0.45,
        0.13,
        0.02,
        0.08,
        i,
      )
    if (icon)
      for (const i of [-1, 1])
        for (let j = 0; j < 4; j++) k.box(stone, i * 0.43, 0.06, j * 0.25 - 0.38, 0.14, 0.12, 0.22)
    return
  }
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
