import { altarZ, templeSteps, altarHeight } from './scale'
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
  k.timber(wood, x, y - 0.017, z, w, 0.043, d, turn)
  // Recessed eaves and a narrow course of ridge tiles.
  k.box('#593a2c', x, y - 0.048, z, w * 0.954, 0.025, d * 0.95, turn)
  k.hip(color, x, y, z, w, h, d, turn)
  k.log(color, x, y + h, z, 0.059, w * 0.61, 0.059, turn, 0, Math.PI / 2)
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
  k.masonry(stone, x, 0.075, z, w + 0.048, 0.13, d + 0.048)
  k.plaster(paint, x, (h + 0.12) / 2, z, w, h - 0.12, d)
  k.box(band, x, 0.185, z, w + 0.008, 0.125, d + 0.008)
  k.box(lime, x, h - 0.055, z, w + 0.043, 0.045, d + 0.043)
}
function column(k: Kit, x: number, z: number, h: number) {
  k.masonry(stone, x, 0.09, z, 0.116, 0.18, 0.116)
  k.log(lime, x, h / 2 + 0.06, z, 0.079, h - 0.14, 0.079)
  k.box(lime, x, h - 0.04, z, 0.125, 0.078, 0.125)
}
export function door(k: Kit, x: number, z: number, w = 0.25) {
  k.box(dark, x, 0.312, z, w + 0.05, 0.455, 0.035)
  for (const s of [-1, 1]) {
    k.timber(wood, x + s * w * 0.52, 0.304, z + 0.056, 0.043, 0.447, 0.108)
    k.timber('#885534', x + s * w * 0.455, 0.305, z + 0.084, w * 0.43, 0.42, 0.024, s * 1.17)
    for (const y of [0.174, 0.44])
      k.box('#493628', x + s * w * 0.455, y, z + 0.102, w * 0.45, 0.021, 0.017, s * 1.17)
  }
  k.timber('#493320', x, 0.535, z + 0.026, w + 0.077, 0.059, 0.089)
  k.masonry(stone, x, 0.54, z, w + 0.104, 0.048, 0.072)
  k.masonry(stone, x, 0.063, z + 0.072, w + 0.092, 0.106, 0.15)
}
function basin(k: Kit, x: number, z: number, w: number, d: number, full: boolean) {
  k.box('#a3896b', x, 0.053, z, w + 0.108, 0.074, d + 0.108)
  k.box(lime, x, 0.097, z, w + 0.076, 0.056, d + 0.076)
  k.box(full ? '#287679' : '#83654d', x, 0.126, z, w, 0.009, d)
  if (full) k.plaster('#5dc8c2', x, 0.132, z, w - 0.065, 0.006, d - 0.065)
}
export function residence(k: Kit, x: number, z: number, level: number, rank = 0) {
  const variation = Math.floor(hash(x + 12, z + 11) * 3)
  if (level < 2) return cottage(k, variation)
  const paint =
    rank === 2 ? '#fff5dc' : rank === 1 ? '#e7c89d' : ['#fae3ba', '#e3c18d', '#ffefcc'][variation]
  const tile = ['#ce6741', '#ac4932', '#d2764c'][variation]
  const band =
    rank === 2 ? '#782037' : rank === 1 ? '#325f61' : ['#a34830', '#854330', '#a95f35'][variation]
  const upper = level === 4,
    atrium = level >= 5
  const w = level === 2 ? 1.35 : 1.68
  const h = upper ? 1.16 : 0.69,
    d = atrium ? 0.6 : 1.02
  const back = atrium ? -0.54 : -0.245,
    front = back + d / 2
  k.plaster(stone, 0, 0.028, 0, 1.94, 0.023, 1.94)
  room(k, 0, back, w, h, d, paint, band)
  if (level !== 6) roof(k, 0, h, back, w + 0.16, d + 0.16, tile)
  door(k, 0, front)
  if (rank > 0) {
    for (const s of [-1, 1]) {
      k.box(band, s * w * 0.42, 0.438, front + 0.009, 0.064, 0.375, 0.022)
      k.box(rank === 2 ? '#dca351' : stone, s * w * 0.42, 0.607, front + 0.03, 0.099, 0.046, 0.048)
    }
    if (rank === 2) {
      k.box('#e2aa52', 0, h - 0.097, front + 0.011, w, 0.024, 0.022)
      k.box(band, 0, 0.068, 0.88, 0.353, 0.016, 0.228)
    }
  }
  for (const s of [-1, 1]) {
    const u = s * w * 0.31
    k.box(dark, u, 0.418, front, 0.15, 0.185, 0.036)
    for (const edge of [-1, 1])
      k.timber('#704b30', u + edge * 0.11, 0.418, front + 0.022, 0.074, 0.19, 0.018, edge * 0.22)
    k.timber(wood, u, 0.321, front + 0.023, 0.198, 0.029, 0.058)
    k.box(dark, (s * w) / 2, 0.431, back, 0.028, 0.17, 0.23)
    {
      k.box(dark, u, 0.462, back - d / 2, 0.206, 0.143, 0.032)
      k.timber(wood, u, 0.462, back - d / 2 - 0.017, 0.018, 0.15, 0.022)
      k.masonry(stone, u, 0.369, back - d / 2 - 0.019, 0.25, 0.034, 0.063)
    }
    if (upper) {
      k.timber(wood, (s * w) / 2, 0.881, back, 0.032, 0.23, 0.22)
      k.box(lime, (s * w) / 2, 0.75, back, 0.083, 0.045, 0.3)
    }
  }
  if (upper) {
    for (let i = 0; i < 8; i++) {
      const h = 0.103 + 0.071 * i
      k.timber(wood, -0.533, h / 2, 0.895 - i * 0.079, 0.277, h, 0.082)
    }
    k.timber(wood, -0.553, 0.673, 0.334, 0.35, 0.052, 0.153)
    k.box(dark, -0.55, 0.88, front + 0.01, 0.238, 0.41, 0.046)
    k.box(band, 0, 0.674, back, w + 0.035, 0.059, d + 0.035)
    for (const u of [0, 0.56]) {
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
    if (level === 6) {
      k.plaster(paint, 0, 0.95, back, 1.68, 0.61, d)
      for (const u of [-0.55, 0, 0.55]) k.box(dark, u, 1.01, front, 0.171, 0.215, 0.036)
      roof(k, 0, 1.266, back, 1.86, d + 0.2, tile)
      for (const u of [-0.34, 0, 0.34]) column(k, u, -0.109, 0.63)
    }
    basin(k, 0, 0.207, 0.47, 0.54, true)
    for (const u of [-0.45, -0.2, 0.2, 0.45]) column(k, u, 0.75, 0.48)
    roof(k, 0, 0.48, 0.746, 1.13, 0.36, tile)
  } else if (level >= 3) {
    for (const u of upper ? [0.255, 0.72] : [-0.72, -0.255, 0.255, 0.72]) column(k, u, 0.696, 0.553)
    k.box(band, upper ? 0.34 : 0, 0.562, 0.7, upper ? 0.98 : 1.64, 0.067, 0.104)
    roof(k, upper ? 0.34 : 0, 0.603, 0.517, upper ? 1.1 : 1.78, 0.6, tile)
    k.plaster('#bca889', 0, 0.064, 0.535, 1.66, 0.081, 0.692)
  } else {
    k.box('#c3aa86', 0, 0.052, 0.64, 0.4, 0.03, 0.66)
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
      k.masonry(stone, s * x, 0.47, -0.22, 0.193, 0.044, 0.068)
    }
    for (const x of [0.34, 0.72, 1.1]) column(k, s * x, 1.12, 0.62)
    k.box(red, s * 0.75, 0.637, 1.12, 1.08, 0.08, 0.123)
    roof(k, s * 0.765, 0.685, 1.129, 1.17, 0.436, clay)
    k.plaster('#b76944', s * 0.951, 1.115, -0.97, 0.197, 0.57, 0.205)
    k.masonry(stone, s * 0.951, 1.405, -0.97, 0.233, 0.089, 0.237)
    k.box(dark, s * 0.951, 1.454, -0.97, 0.143, 0.021, 0.143)
  }
  basin(k, 0, 0.476, 0.93, 0.813, heated)
  k.masonry(stone, 0, 0.098, 1.225, 0.671, 0.077, 0.28)
  k.box(lime, 0, 0.062, 1.38, 0.781, 0.053, 0.166)
}

export function warehouse(k: Kit, granary: boolean) {
  const paint = granary ? '#e5c494' : '#d6be9e'
  room(k, 0, -0.173, 1.61, 0.94, 1.23, paint, granary ? '#b3794e' : '#8f4635')
  roof(k, 0, 0.94, -0.173, 1.817, 1.43, granary ? '#b85f39' : '#914632')
  door(k, 0, 0.442, 0.475)
  for (const s of [-1, 1]) {
    for (const z of [-0.68, -0.18, 0.32]) {
      k.masonry(stone, s * 0.82, 0.436, z, 0.106, 0.839, 0.114)
      k.box(dark, s * 0.81, 0.708, z + 0.166, 0.019, 0.104, 0.084)
    }
    for (const x of [0.485, 0.68]) k.box(dark, s * x, 0.718, 0.45, 0.083, 0.155, 0.033)
    if (granary) {
      for (const x of [0.42, 0.674]) k.rock('#d5b472', s * x, 0.182, 0.64, 0.275, 0.36, 0.29)
    } else k.timber('#946539', s * 0.586, 0.236, 0.654, 0.38, 0.431, 0.372)
  }
}

function cottage(k: Kit, variation: number) {
  const earth = ['#b5946b', '#c4a47b', '#bb986a'][variation]
  k.box('#997950', 0, 0.02, 0, 1.94, 0.018, 1.94)
  k.box('#807058', 0, 0.094, -0.16, 1.22, 0.14, 0.98)
  k.plaster(earth, 0, 0.345, -0.16, 1.16, 0.48, 0.92)
  for (const s of [-1, 1]) {
    for (const z of [-0.61, 0.294]) k.timber(wood, s * 0.564, 0.37, z, 0.062, 0.53, 0.058)
    k.timber(wood, s * 0.145, 0.292, 0.31, 0.045, 0.495, 0.055)
    k.wheat('#b3975c', 0, 0.717, -0.16 + s * 0.289, 1.46, 0.118, 0.734, 0, s * 0.607)
  }
  for (let i = 0; i < 5; i++)
    k.plaster(earth, 0, 0.61 + i * 0.065, -0.16, 1.15, 0.073, 0.865 - i * 0.161)
  k.log('#806139', 0, 0.943, -0.16, 0.095, 1.5, 0.095, 0, 0, Math.PI / 2)
  k.box(dark, 0, 0.287, 0.31, 0.25, 0.46, 0.032)
  k.timber(wood, 0, 0.537, 0.33, 0.37, 0.054, 0.069)
  k.box('#c3a576', 0, 0.038, 0.637, 0.333, 0.019, 0.642)
  for (let i = 0; i < 3; i++)
    k.log('#805536', -0.44, 0.09 + i * 0.074, 0.443, 0.085, 0.327, 0.085, 0, 0, Math.PI / 2)
}

export function civicBuilding(k: Kit, kind: import('../data/game').Kind) {
  if (kind === 'shrine') {
    k.masonry(stone, 0, 0.087, 0, 0.82, 0.15, 0.84)
    k.plaster(lime, 0, 0.443, -0.22, 0.59, 0.62, 0.14)
    for (const side of [-1, 1]) column(k, side * 0.267, 0.222, 0.731)
    k.box(red, 0, 0.266, 0, 0.32, 0.21, 0.26)
    k.log('#d79e49', 0, 0.466, 0, 0.113, 0.225, 0.113)
    k.rock('#ecc785', 0, 0.62, 0, 0.118, 0.14, 0.118)
    roof(k, 0, 0.754, 0, 0.8, 0.81, clay)
  } else if (kind === 'temple') {
    templeSteps.forEach(({ top, front }, i) =>
      k.box(
        i % 2 ? lime : stone,
        0,
        top - 0.026,
        (front - 1.405) / 2,
        2.7 - i * 0.06,
        0.052,
        front + 1.405,
      ),
    )
    // The altar straddles the two middle treads on the temple axis.
    k.masonry(stone, 0, 0.255, altarZ, 0.205, 0.157, 0.15)
    k.box(lime, 0, 0.342, altarZ, 0.255, 0.033, 0.179)
    k.log('#785333', 0, 0.371, altarZ, 0.157, 0.03, 0.157)
    k.log('#e49b45', 0, altarHeight - 0.007, altarZ, 0.137, 0.018, 0.137)
    for (const x of [-1, -0.6, -0.2, 0.2, 0.6, 1]) {
      k.masonry(stone, x, 0.407, 0.792, 0.214, 0.097, 0.214)
      k.box(lime, x, 1.339, 0.792, 0.227, 0.098, 0.217)
    }
    k.box('#cf9f50', 0, 1.462, 0.965, 2.25, 0.045, 0.038)
    k.plaster(lime, 0, 0.88, -0.515, 1.68, 1.09, 1.23)
    k.box(dark, 0, 0.78, 0.112, 0.552, 0.9, 0.049)
    for (const side of [-1, 1]) {
      k.timber(wood, side * 0.246, 0.792, 0.185, 0.204, 0.846, 0.042, side * 1.29)
      k.box(red, side * 0.363, 0.792, 0.117, 0.098, 0.88, 0.123)
    }
    k.box(red, 0, 1.252, 0.118, 0.901, 0.099, 0.176)
    for (let i = -6; i <= 6; i++)
      k.box(i % 2 ? stone : lime, i * 0.164, 1.368, 0.946, 0.088, 0.058, 0.076)
    for (let i = -2; i <= 2; i++)
      k.log('#b58648', i * 0.452, 1.444, 0.964, 0.097, 0.042, 0.097, 0, Math.PI / 2)
    for (const x of [-1, -0.6, -0.2, 0.2, 0.6, 1]) k.log(lime, x, 0.888, 0.792, 0.143, 1.121, 0.143)
    for (const x of [-1, 1])
      for (const z of [-1, -0.55, -0.1, 0.35]) k.log(lime, x, 0.888, z, 0.143, 1.121, 0.143)
    k.box(red, 0, 1.444, -0.107, 2.22, 0.139, 2.11)
    roof(k, 0, 1.539, -0.107, 2.47, 2.36, clay)
  } else if (kind === 'theater' || kind === 'odeon') {
    const scale = kind === 'theater' ? 1 : 0.49
    const rows = kind === 'theater' ? 6 : 4
    for (let r = 0; r < rows; r++) {
      const radius = (0.61 + (1.12 * r) / (rows - 1)) * scale
      const h = (0.18 + r * 0.151) * scale
      for (let i = -6; i <= 6; i++) {
        const a = (i * Math.PI) / 13
        if (r === rows - 1) {
          const outside = radius + 0.117 * scale
          for (const y of [0.137, h / scale - 0.085])
            k.box(
              '#ac9274',
              outside * Math.sin(a),
              y * scale,
              -0.49 * scale + outside * Math.cos(a),
              outside * 0.255,
              scale * 0.062,
              0.062 * scale,
              a,
            )
          k.plaster(
            '#d7ba92',
            outside * Math.sin(a),
            h / 2,
            -0.49 * scale + outside * Math.cos(a),
            0.108 * scale,
            h,
            0.099 * scale,
            a,
          )
        }
        k.plaster(
          r % 2 ? (i % 2 ? '#f2dfba' : '#ead5b0') : stone,
          radius * Math.sin(a),
          h / 2,
          -0.49 * scale + radius * Math.cos(a),
          radius * 0.255,
          h,
          scale * (rows === 6 ? 0.235 : 0.38),
          a,
        )
      }
    }
    for (const side of [-1, 1]) {
      const a = (side * 5 * Math.PI) / 13
      for (let row = 0; row < rows; row++) {
        const r = (0.61 + (1.12 * row) / (rows - 1)) * scale
        const h = (0.18 + 0.151 * row) * scale
        k.box(
          '#ad9272',
          r * Math.sin(a),
          h + 0.01 * scale,
          r * Math.cos(a) - 0.49 * scale,
          0.164 * scale,
          0.02 * scale,
          0.225 * scale,
          a,
        )
      }
      k.box(
        dark,
        side * 1.16 * scale,
        0.51 * scale,
        -1.082 * scale,
        0.41 * scale,
        0.58 * scale,
        0.054 * scale,
      )
      for (const edge of [-1, 1])
        k.box(
          '#792c2e',
          (side * 1.16 + edge * 0.179) * scale,
          0.55 * scale,
          -1.04 * scale,
          0.097 * scale,
          0.63 * scale,
          0.084 * scale,
        )
    }
    for (let i = -6; i <= 6; i++)
      k.timber(
        i % 2 ? wood : '#955c37',
        i * 0.27 * scale,
        0.228 * scale,
        -0.763 * scale,
        0.264 * scale,
        0.027 * scale,
        0.67 * scale,
      )
    k.timber(wood, 0, 0.117 * scale, -0.772 * scale, 3.55 * scale, 0.23 * scale, 0.69 * scale)
    k.plaster(red, 0, 0.621 * scale, -1.23 * scale, 3.52 * scale, 1.23 * scale, 0.277 * scale)
    for (let i = -2; i <= 2; i++)
      k.log(
        lime,
        i * 0.766 * scale,
        0.76 * scale,
        -1.016 * scale,
        0.135 * scale,
        1.11 * scale,
        0.135 * scale,
      )
    roof(k, 0, 1.31 * scale, -1.216 * scale, 3.69 * scale, 0.84 * scale, clay)
  } else if (kind === 'school' || kind === 'library' || kind === 'clinic' || kind === 'actors') {
    const w = kind === 'library' ? 2.54 : 1.59
    const trim = { school: '#916331', library: '#883b2e', clinic: '#467567', actors: '#7c3753' }[
      kind
    ]
    room(k, 0, -0.351, w, 0.841, 0.921, lime, trim)
    roof(k, 0, 0.841, -0.351, w + 0.211, 1.116, clay)
    door(k, 0, 0.11)
    for (const side of [-1, 1]) {
      k.box(dark, w * side * 0.32, 0.487, 0.123, 0.227, 0.247, 0.035)
      if (kind === 'school')
        for (let i = 0; i < 3; i++)
          k.timber(wood, side * 0.46, 0.137, 0.326 + i * 0.242, 0.53, 0.21, 0.118)
      if (kind === 'clinic') {
        k.timber(wood, side * 0.647, 0.132, 0.565, 0.365, 0.22, 0.661)
        for (let i = 0; i < 3; i++)
          k.rock('#637c45', side * 0.647, 0.266, 0.347 + i * 0.207, 0.315, 0.23, 0.26)
      }
      if (kind === 'actors') k.box(trim, side * 0.514, 0.521, 0.516, 0.371, 0.821, 0.052)
    }
    if (kind === 'library' || kind === 'actors') {
      for (const i of [-2, -1, 1, 2]) column(k, i * w * 0.224, 0.69, 0.691)
      roof(k, 0, 0.711, 0.491, w + 0.11, 0.74, kind === 'actors' ? trim : clay)
    }
  } else return false
  return true
}
