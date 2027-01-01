import type { Kit } from './shapes'
import { hash } from '../world/terrain'

const lime = '#f2dfba',
  stone = '#c9b698',
  wood = '#6e4028',
  dark = '#342720'
const clay = '#c35937',
  red = '#9b3e2d'

export function roof(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  color: string,
  turn = 0,
) {
  const h = Math.min(d * 0.27, w * 0.23)
  k.box(wood, x, y - 0.017, z, w, 0.043, d, turn)
  k.hip(color, x, y, z, w, h, d, turn)
  k.box(color, x, y + h, z, w * 0.6, 0.038, 0.046, turn)
}

// A plastered room over a stone plinth with a painted dado and deep eaves.
export function room(
  k: Kit,
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  paint: string,
  band: string,
) {
  k.box('#948065', x, 0.044, z, w + 0.14, 0.022, d + 0.14)
  k.box(stone, x, 0.075, z, w + 0.048, 0.13, d + 0.048)
  k.plaster(paint, x, (h + 0.12) / 2, z, w, h - 0.12, d)
  k.box(band, x, 0.185, z, w + 0.008, 0.125, d + 0.008)
  k.box(lime, x, h - 0.055, z, w + 0.043, 0.045, d + 0.043)
}
function column(k: Kit, x: number, z: number, h: number) {
  k.box(stone, x, 0.09, z, 0.116, 0.18, 0.116)
  k.log(lime, x, h / 2 + 0.06, z, 0.079, h - 0.14, 0.079)
  k.box(lime, x, h - 0.04, z, 0.125, 0.078, 0.125)
}
export function door(k: Kit, x: number, z: number, w = 0.25) {
  k.box(dark, x, 0.309, z, w + 0.05, 0.432, 0.035)
  for (const s of [-1, 1]) k.box(wood, x + s * w * 0.253, 0.3, z + 0.02, w * 0.47, 0.398, 0.024)
  k.box(stone, x, 0.54, z, w + 0.104, 0.048, 0.072)
  k.box(stone, x, 0.063, z + 0.072, w + 0.092, 0.106, 0.15)
}
function basin(k: Kit, x: number, z: number, w: number, d: number, full: boolean) {
  k.box('#a3896b', x, 0.053, z, w + 0.108, 0.074, d + 0.108)
  k.box(lime, x, 0.097, z, w + 0.076, 0.056, d + 0.076)
  k.box(full ? '#287679' : '#83654d', x, 0.126, z, w, 0.009, d)
  if (full) k.plaster('#5dc8c2', x, 0.132, z, w - 0.065, 0.006, d - 0.065)
}
export function residence(k: Kit, x: number, z: number, level: number) {
  const variation = Math.floor(hash(x + 12, z + 11) * 3)
  const paint = ['#fae3ba', '#e3c18d', '#ffefcc'][variation]
  const tile = ['#ce6741', '#ac4932', '#d2764c'][variation]
  const band = ['#a34830', '#854330', '#a95f35'][variation]
  const upper = level === 4,
    atrium = level >= 5
  const w = level < 2 ? 1.12 : level === 2 ? 1.35 : 1.68
  const h = upper ? 1.16 : 0.69,
    d = atrium ? 0.6 : 1.02
  const back = atrium ? -0.54 : -0.245,
    front = back + d / 2
  k.plaster(stone, 0, 0.028, 0, 1.94, 0.023, 1.94)
  room(k, 0, back, w, h, d, level < 2 ? '#c39d71' : paint, level < 2 ? wood : band)
  roof(k, 0, h, back, w + 0.16, d + 0.16, level < 2 ? '#b68a50' : tile)
  door(k, 0, front)
  for (const s of [-1, 1]) {
    const u = s * w * 0.31
    k.box(dark, u, 0.418, front, 0.15, 0.185, 0.036)
    k.box(wood, u, 0.321, front + 0.023, 0.198, 0.029, 0.058)
    k.box(dark, (s * w) / 2, 0.431, back, 0.028, 0.17, 0.23)
    if (level >= 2) {
      k.box(dark, u, 0.462, back - d / 2, 0.206, 0.143, 0.032)
      k.box(wood, u, 0.462, back - d / 2 - 0.017, 0.018, 0.15, 0.022)
      k.box(stone, u, 0.369, back - d / 2 - 0.019, 0.25, 0.034, 0.063)
    }
    if (level < 2) {
      k.box(wood, s * (w / 2 - 0.047), 0.364, front, 0.061, 0.64, 0.066)
      k.box(wood, s * (w / 2 - 0.047), 0.364, back - d / 2, 0.061, 0.64, 0.066)
    }
    if (upper) {
      k.box(wood, (s * w) / 2, 0.881, back, 0.032, 0.23, 0.22)
      k.box(lime, (s * w) / 2, 0.75, back, 0.083, 0.045, 0.3)
    }
  }
  if (upper) {
    k.box(band, 0, 0.674, back, w + 0.035, 0.059, d + 0.035)
    for (const u of [-0.56, 0, 0.56]) {
      k.box(dark, u, 0.898, front, 0.176, 0.211, 0.026)
      for (const side of [-1, 1])
        k.box('#677360', u + side * 0.136, 0.896, front + 0.024, 0.082, 0.217, 0.035, side * 0.32)
    }
  }
  if (atrium) {
    for (const s of [-1, 1]) {
      room(k, s * 0.682, 0.253, 0.32, 0.54, 1.02, paint, band)
      roof(k, s * 0.682, 0.54, 0.235, 1.24, 0.46, tile, Math.PI / 2)
      for (const v of [-0.07, 0.29, 0.65]) column(k, s * 0.45, v, 0.53)
    }
    basin(k, 0, 0.207, 0.47, 0.54, true)
    for (const u of [-0.45, -0.2, 0.2, 0.45]) column(k, u, 0.75, 0.48)
    roof(k, 0, 0.48, 0.746, 1.13, 0.36, tile)
  } else if (level >= 3) {
    for (const u of [-0.72, -0.255, 0.255, 0.72]) column(k, u, 0.696, 0.553)
    k.box(band, 0, 0.562, 0.7, 1.64, 0.067, 0.104)
    roof(k, 0, 0.603, 0.517, 1.78, 0.6, tile)
    k.plaster('#bca889', 0, 0.064, 0.535, 1.66, 0.081, 0.692)
  } else {
    k.box('#c3aa86', 0, 0.052, 0.64, 0.4, 0.03, 0.66)
    for (const s of [-1, 1]) {
      k.box('#98794c', s * 0.56, 0.11, 0.62, 0.42, 0.14, 0.38)
      k.rock('#728040', s * 0.56, 0.22, 0.62, 0.42, 0.32, 0.39)
    }
  }
}

export function baths(k: Kit, heated: boolean) {
  k.plaster(stone, 0, 0.048, 0, 2.93, 0.076, 2.93)
  room(k, 0, -0.76, 2.55, 0.92, 1.03, lime, red)
  roof(k, 0, 0.92, -0.76, 2.77, 1.24, clay)
  door(k, 0, -0.245, 0.378)
  for (const s of [-1, 1]) {
    room(k, s * 1.06, 0.416, 0.52, 0.703, 1.34, '#e6bf8c', red)
    roof(k, s * 1.06, 0.703, 0.389, 1.63, 0.71, clay, Math.PI / 2)
    for (const z of [-0.05, 0.43, 0.91]) column(k, s * 0.715, z, 0.68)
    for (const x of [0.41, 0.69, 0.97]) {
      k.box(dark, s * x, 0.628, -0.229, 0.154, 0.275, 0.037)
      k.box(stone, s * x, 0.47, -0.22, 0.193, 0.044, 0.068)
    }
    for (const x of [0.34, 0.72, 1.1]) column(k, s * x, 1.12, 0.62)
    k.box(red, s * 0.75, 0.637, 1.12, 1.08, 0.08, 0.123)
    roof(k, s * 0.765, 0.685, 1.129, 1.17, 0.436, clay)
    k.plaster('#b76944', s * 0.951, 1.115, -0.97, 0.197, 0.57, 0.205)
    k.box(stone, s * 0.951, 1.405, -0.97, 0.233, 0.089, 0.237)
    k.box(dark, s * 0.951, 1.454, -0.97, 0.143, 0.021, 0.143)
  }
  basin(k, 0, 0.476, 0.93, 0.813, heated)
  k.box(stone, 0, 0.098, 1.225, 0.671, 0.077, 0.28)
  k.box(lime, 0, 0.062, 1.38, 0.781, 0.053, 0.166)
}

export function warehouse(k: Kit, granary: boolean) {
  const paint = granary ? '#e5c494' : '#d6be9e'
  room(k, 0, -0.173, 1.61, 0.94, 1.23, paint, granary ? '#b3794e' : '#8f4635')
  roof(k, 0, 0.94, -0.173, 1.817, 1.43, granary ? '#b85f39' : '#914632')
  door(k, 0, 0.442, 0.475)
  for (const s of [-1, 1]) {
    for (const z of [-0.68, -0.18, 0.32]) {
      k.box(stone, s * 0.82, 0.436, z, 0.106, 0.839, 0.114)
      k.box(dark, s * 0.81, 0.708, z + 0.166, 0.019, 0.104, 0.084)
    }
    for (const x of [0.485, 0.68]) k.box(dark, s * x, 0.718, 0.45, 0.083, 0.155, 0.033)
    if (granary) {
      for (const x of [0.42, 0.674]) k.rock('#d5b472', s * x, 0.182, 0.64, 0.275, 0.36, 0.29)
    } else k.box('#946539', s * 0.586, 0.236, 0.654, 0.38, 0.431, 0.372)
  }
}
