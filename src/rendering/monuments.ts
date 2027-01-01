import { type Kind } from '../data/game'
import { roof, door, room } from './architecture'
import type { Kit } from './shapes'

const pale = '#f4ddba',
  stone = '#c6ad90',
  shade = '#977e64',
  wood = '#784627',
  brick = '#ae4930'
function statue(k: Kit, x: number, z: number) {
  k.box(shade, x, 0.15, z, 0.43, 0.28, 0.43)
  k.box(pale, x, 0.32, z, 0.51, 0.07, 0.51)
  k.log(stone, x, 0.53, z, 0.23, 0.38, 0.2)
  k.rock(pale, x, 0.79, z, 0.34, 0.45, 0.26)
  k.rock(pale, x, 1.04, z, 0.2, 0.24, 0.21)
  k.log(pale, x - 0.16, 0.88, z, 0.09, 0.38, 0.1, 0, 0.7, 0.35)
  k.log(stone, x + 0.07, 0.66, z + 0.06, 0.14, 0.56, 0.14, 0, 0, 0.32)
}
export function bridge(k: Kit, length: number, clearance: number) {
  const spans = 1,
    span = length / spans
  const rise = Math.max(0.35, Math.min(span * 0.46, clearance - 0.25))
  k.box(stone, 0, -0.12, 0, 0.95, 0.23, length + 0.58)
  for (let i = 0; i < spans; i++) {
    const center = (i + 0.5) * span - length / 2
    // Vertical courses fill the spandrels above an elliptical intrados.
    for (let j = 0; j < 20; j++) {
      const u = (j + 0.5) / 10 - 1
      const h = 0.24 + rise * (1 - Math.sqrt(1 - u * u))
      k.box(shade, 0, -h / 2 - 0.04, center + u * span * 0.45, 0.85, h, span * 0.045 + 0.002)
    }
    for (let j = -9; j <= 9; j++) {
      const a = (j * Math.PI) / 19,
        r = 0.45 * span
      const tangent = Math.hypot(r * Math.cos(a), rise * Math.sin(a))
      k.box(
        j % 2 ? pale : stone,
        0,
        -0.23 - rise * (1 - Math.cos(a)),
        center + r * Math.sin(a),
        0.97,
        0.23,
        (tangent * Math.PI) / 18,
        0,
        Math.atan2(rise * Math.sin(a), r * Math.cos(a)),
      )
    }
  }
  for (let j = 0; j <= spans; j++) {
    const z = j * span - length / 2
    k.box(shade, 0, -(clearance + 1) / 2, z, 1.01, clearance + 1, span * 0.13 + 0.11)
    k.box(stone, 0, -rise - 0.19, z, 1.12, 0.14, span * 0.13 + 0.21)
  }
  const blocks = Math.ceil(length * 2.5)
  for (let j = 0; j < blocks; j++) {
    const z = ((j + 0.5) / blocks - 0.5) * length
    k.box(j % 2 ? '#dbc4a4' : '#d5bb99', 0, 0, z, 0.8, 0.036, length / blocks - 0.009)
    for (const s of [-1, 1])
      k.box(j % 2 ? stone : pale, s * 0.43, 0.08, z, 0.1, 0.19, length / blocks - 0.011)
  }
}
export function gate(k: Kit) {
  k.box(stone, 0, -0.11, 0, 0.99, 0.24, 0.74)
  for (const s of [-1, 1]) {
    k.box(shade, s * 0.46, 0.46, 0, 0.27, 1.14, 0.55)
    for (let i = 0; i < 6; i++)
      k.box(i % 2 ? stone : pale, s * 0.466, i * 0.16 + 0.08, 0, 0.29, 0.151, 0.6)
    k.box(pale, s * 0.46, 0.6, 0, 0.34, 0.07, 0.66)
  }
  for (let j = -6; j <= 6; j++) {
    const a = (j * Math.PI) / 13
    k.box(
      j % 2 ? stone : pale,
      0.4 * Math.sin(a),
      0.62 + 0.4 * Math.cos(a),
      0,
      0.113,
      j === 0 ? 0.23 : 0.17,
      0.64,
      0,
      0,
      -a,
    )
  }
  k.box(stone, 0, 1.17, 0, 1.22, 0.21, 0.56)
  k.box(pale, 0, 1.3, 0, 1.32, 0.08, 0.67)
  for (let i = -2; i <= 2; i++) k.box(stone, i * 0.26, 1.41, 0, 0.15, 0.17, 0.55)
  for (const s of [-1, 1]) k.box('#933f2b', 0, 1.18, s * 0.286, 0.43, 0.092, 0.02)
}
export function monuments(k: Kit, kind: Kind, level: number, legacy = false) {
  if (kind === 'forum' || kind === 'curia' || kind === 'plaza') {
    const forum = kind === 'forum',
      w = forum ? 4 : legacy ? 2 : 3,
      d = forum || (kind === 'plaza' && !legacy) ? 3 : 2
    k.box(shade, 0, 0.026, 0, w, 0.04, d)
    for (let i = 0; i < w * 2; i++)
      for (let j = 0; j < d * 2; j++)
        k.box(
          (i + j) % 3 ? stone : '#decdb0',
          (i + 0.5) * 0.5 - w / 2,
          0.05,
          (j + 0.5) * 0.5 - d / 2,
          0.488,
          0.041,
          0.488,
        )
    if (kind === 'plaza') {
      for (const side of [-1, 1]) {
        for (const cross of [-1, 1]) {
          k.box(brick, side * w * 0.34, 0.075, cross * d * 0.34, 0.48, 0.02, 0.48, Math.PI / 4)
          k.box(pale, side * w * 0.34, 0.09, cross * d * 0.34, 0.32, 0.018, 0.32, Math.PI / 4)
        }
        k.box('#805a46', side * w * 0.31, 0.076, 0, 0.048, 0.02, d * 0.5)
        k.box('#805a46', 0, 0.076, side * d * 0.31, w * 0.5, 0.02, 0.048)
      }
      if (level) statue(k, w * 0.39, -d * 0.39)
      return true
    }
    const z = forum ? -0.89 : -0.32
    room(k, 0, z, 2.38, 1.15, 0.88, pale, brick)
    door(k, 0, z + 0.45)
    for (let i = 0; i < 3; i++)
      k.box(stone, 0, 0.08 + i * 0.05, z + 0.98 - 0.08 * i, 2.64, 0.09, 0.37)
    for (let i = -2; i <= 2; i++) {
      if (!i) continue
      const x = (i - Math.sign(i) * 0.27) * 0.62
      k.log(pale, x, 0.65, z + 0.78, 0.146, 1.05, 0.146)
      for (const y of [0.23, 1.12]) k.box(pale, x, y, z + 0.78, 0.22, 0.11, 0.22)
    }
    k.box('#ad3d25', 0, 1.22, z + 0.79, 2.62, 0.12, 0.23)
    roof(k, 0, 1.27, z + 0.21, 2.83, 1.61, brick)
    if (forum) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) k.log(pale, s * 1.6, 0.47, i * 0.49 - 1.23, 0.145, 0.84, 0.145)
        roof(k, 1.6 * s, 0.9, 0, 0.75, 2.92, brick)
      }
      statue(k, 0, 0.69)
    }
    return true
  }
  if (kind === 'vineyard') {
    k.box('#98734b', 0, 0.03, 0, 2.97, 0.035, 1.96)
    for (let i = -2; i <= 2; i++) {
      for (const s of [-1, 1]) k.log(wood, i * 0.56, 0.33, s * 0.79, 0.058, 0.61, 0.058)
      k.box(wood, i * 0.56, 0.46, 0, 0.07, 0.07, 1.72)
      for (let j = -2; j <= 2; j++) {
        k.rock((i + j) % 2 ? '#73752d' : '#586326', i * 0.56, 0.44, j * 0.34, 0.38, 0.39, 0.52)
        k.rock('#532d48', i * 0.56 - 0.13, 0.33, j * 0.34, 0.126, 0.22, 0.13)
      }
    }
    return true
  }
  if (
    ![
      'weaver',
      'carpenter',
      'potter',
      'smith',
      'goldsmith',
      'bakery',
      'press',
      'winery',
      'sculptor',
      'butcher',
      'tavern',
    ].includes(kind)
  )
    return false
  room(k, 0, -0.4, 1.67, 0.82, 0.87, pale, brick)
  roof(k, 0, 0.82, -0.4, 1.89, 1.08, kind === 'winery' ? '#854036' : brick)
  door(k, -0.4, 0.05)
  for (const x of [-0.83, 0.83]) {
    k.box(wood, x, 0.53, 0.34, 0.063, 1.06, 0.063)
    k.box(stone, x, 0.12, 0.34, 0.13, 0.24, 0.13)
  }
  k.box(wood, 0, 1.012, 0.34, 1.8, 0.07, 0.07)
  for (let i = 0; i < 9; i++)
    k.box(
      i % 2
        ? pale
        : kind === 'tavern'
          ? brick
          : kind === 'sculptor'
            ? '#4b6986'
            : kind === 'potter'
              ? '#995334'
              : kind === 'goldsmith'
                ? '#ad7e22'
                : kind === 'smith'
                  ? '#675365'
                  : '#56756c',
      (i - 4) * 0.2,
      1.066,
      0.142,
      0.2,
      0.04,
      0.483,
      0,
      0.18,
    )
  k.box('#553729', 0.31, 0.53, 0.047, 0.53, 0.3, 0.04)
  for (const x of [0.15, 0.3, 0.45]) k.box(wood, x, 0.53, 0.078, 0.04, 0.32, 0.04)
  if (kind === 'weaver') {
    for (const s of [-1, 1]) k.box(wood, s * 0.49, 0.395, 0.5, 0.067, 0.79, 0.06)
    for (const y of [0.14, 0.73]) k.box(wood, 0, y, 0.5, 1.09, 0.075, 0.09)
    for (let i = 0; i < 15; i++) {
      k.log(pale, i * 0.061 - 0.43, 0.49, 0.5, 0.014, 0.48, 0.014)
      k.box(i % 3 ? '#8f3641' : pale, i * 0.061 - 0.43, 0.241, 0.52, 0.06, 0.22, 0.045)
    }
    for (const x of [-0.68, 0.7]) k.rock(pale, x, 0.172, 0.51, 0.282, 0.346, 0.43)
  } else if (kind === 'tavern' || kind === 'butcher') {
    k.box(kind === 'tavern' ? brick : wood, 0, 0.155, 0.48, 1.41, 0.29, 0.41)
    k.box(pale, 0, 0.312, 0.48, 1.48, 0.065, 0.5)
    for (const x of [-0.5, 0, 0.5]) {
      if (kind === 'tavern') {
        k.log('#b95832', x, 0.36, 0.48, 0.292, 0.064, 0.292)
        k.log(x === 0 ? '#802d24' : '#b78837', x, 0.394, 0.48, 0.24, 0.011, 0.24)
      } else {
        k.log(wood, x, 0.83, 0.3, 0.017, 0.32, 0.017)
        k.rock('#89392c', x, 0.61, 0.3, 0.18, 0.33, 0.15)
        k.rock('#bc6548', x, 0.392, 0.55, 0.31, 0.12, 0.22)
      }
    }
    if (kind === 'tavern')
      for (const s of [-1, 1]) k.box(wood, s * 0.49, 0.14, 0.87, 0.46, 0.115, 0.15)
  } else if (['smith', 'potter', 'goldsmith', 'carpenter'].includes(kind)) {
    if (kind === 'smith' || kind === 'potter') {
      k.plaster('#854630', 0.58, 0.99, -0.48, 0.235, 1.19, 0.25)
      k.log(stone, 0.55, 0.23, 0.39, 0.45, 0.43, 0.45)
      k.log('#e36527', 0.55, 0.46, 0.39, 0.38, 0.04, 0.38)
    }
    if (kind === 'potter') {
      k.log(wood, 0, 0.14, 0.49, 0.09, 0.26, 0.09)
      k.log('#ac774d', 0, 0.22, 0.49, 0.37, 0.056, 0.37)
      for (const x of [-0.62, -0.37]) {
        k.rock(brick, x, 0.21, 0.49, 0.29, 0.38, 0.29)
        k.log(wood, x, 0.395, 0.49, 0.13, 0.082, 0.13)
      }
    } else {
      k.box(wood, -0.14, 0.167, 0.46, 1.035, 0.304, 0.4)
      k.box(stone, -0.14, 0.32, 0.46, 1.106, 0.054, 0.45)
      if (kind === 'carpenter') {
        for (let i = 0; i < 3; i++) k.box('#bc884b', 0, 0.37, 0.35 + i * 0.114, 1.38, 0.053, 0.092)
        for (let i = 0; i < 3; i++)
          k.log(wood, 0.63, 0.1 + i * 0.167, 0.49, 0.17, 0.59, 0.17, 0, Math.PI / 2)
      } else if (kind === 'goldsmith') {
        for (let i = 0; i < 4; i++)
          k.rock('#ffd861', -0.53 + i * 0.124, 0.4, 0.45, 0.113, 0.108, 0.16)
        k.box('#702e25', 0.27, 0.36, 0.5, 0.24, 0.036, 0.24)
      } else k.box('#494d4f', -0.12, 0.389, 0.47, 0.44, 0.096, 0.2)
    }
  } else if (kind === 'bakery') {
    k.log(stone, 0.41, 0.26, 0.41, 0.85, 0.46, 0.85)
    k.rock(brick, 0.41, 0.52, 0.41, 0.94, 0.8, 0.94)
    k.log(brick, 0.41, 0.89, 0.34, 0.24, 0.41, 0.24)
    k.box('#422620', 0.41, 0.46, 0.817, 0.44, 0.28, 0.075)
    k.box('#ff9d26', 0.41, 0.38, 0.86, 0.28, 0.08, 0.03)
    k.box(wood, -0.51, 0.19, 0.61, 0.66, 0.3, 0.38)
    for (let i = -1; i <= 1; i++) k.rock('#ebac4f', -0.51 + i * 0.19, 0.39, 0.61, 0.19, 0.16, 0.28)
  } else if (kind === 'sculptor') {
    statue(k, 0.33, 0.59)
    for (let i = 0; i < 3; i++)
      k.box(
        i % 2 ? pale : stone,
        -0.58 + i * 0.09,
        0.16 + i * 0.23,
        0.47,
        0.47,
        0.23,
        0.54,
        i * 0.23,
      )
  } else if (kind === 'press') {
    k.log(stone, 0, 0.16, 0.52, 0.91, 0.26, 0.91)
    for (const s of [-1, 1]) k.box(wood, s * 0.49, 0.56, 0.52, 0.135, 1.08, 0.14)
    k.box(wood, 0, 0.95, 0.52, 1.39, 0.14, 0.15)
    k.log(wood, 0, 0.68, 0.52, 0.17, 0.89, 0.17)
    k.log(shade, 0, 0.4, 0.52, 0.65, 0.18, 0.65)
  } else {
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.56
      k.rock('#b7603b', x, 0.37, 0.56, 0.57, 0.72, 0.57)
      k.log(brick, x, 0.68, 0.56, 0.31, 0.18, 0.31)
      k.log('#582932', x, 0.779, 0.56, 0.24, 0.03, 0.24)
    }
  }
  return true
}
