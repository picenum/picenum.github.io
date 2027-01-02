import type { Kind } from '../data/game'
import { room, door, roof } from './architecture'
import type { Kit } from './shapes'
const wood = '#764628',
  stone = '#c8ad87',
  red = '#a83721'
function flag(k: Kit, x: number, z: number) {
  k.log(wood, x, 0.94, z, 0.05, 1.88, 0.05)
  k.box(red, x - 0.174, 1.57, z, 0.346, 0.434, 0.02)
  k.box('#f9c95b', x - 0.172, 1.56, z, 0.14, 0.14, 0.035, 0, 0, 0.785)
}
export function production(k: Kit, kind: Kind, icon: boolean) {
  if (kind === 'sheepfold') {
    k.box('#889152', 0, 0.032, 0, 2.95, 0.053, 1.96)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++)
        if (s < 0 || j !== 3) k.timber(wood, j * 0.46 - 1.38, 0.22, s * 0.91, 0.06, 0.42, 0.058)
      for (let j = 0; j < 3; j++) k.timber(wood, s * 1.38, 0.22, j * 0.45 - 0.45, 0.06, 0.42, 0.058)
      for (const h of [0.14, 0.32]) {
        if (s < 0) k.timber(wood, 0, h, -0.91, 2.83, 0.04, 0.05)
        else for (const side of [-1, 1]) k.timber(wood, side * 0.827, h, 0.91, 1.15, 0.04, 0.05)
        k.timber(wood, s * 1.38, h, 0, 0.05, 0.04, 1.84)
      }
    }
    for (const s of [-1, 1]) k.timber(wood, s * 1.13, 0.37, -0.31, 0.072, 0.69, 0.072)
    roof(k, 0, 0.69, -0.61, 2.55, 0.78, '#b97841')
    k.timber(wood, 0.91, 0.14, 0.67, 0.67, 0.223, 0.19)
    k.box('#cabb72', 0.91, 0.261, 0.67, 0.61, 0.056, 0.17)
    if (icon)
      for (const x of [-0.88, 0, 0.78]) {
        k.rock('#ede5ce', x, 0.26, 0.23, 0.455, 0.424, 0.64)
        k.rock('#654831', x, 0.33, 0.51, 0.245, 0.224, 0.24)
        for (const side of [-1, 1]) k.log(wood, x + side * 0.099, 0.13, 0.31, 0.069, 0.235, 0.069)
      }
  } else if (kind === 'orchard') {
    k.box('#887647', 0, 0.038, 0, 2.95, 0.064, 1.98)
    for (const x of [-0.97, 0, 0.97])
      for (const z of [-0.46, 0.46]) {
        k.log(wood, x, 0.353, z, 0.183, 0.66, 0.17, 0, 0, 0.13)
        for (let i = 0; i < 5; i++)
          k.rock(
            ['#738049', '#809353', '#57693d'][i % 3],
            x + 0.214 * Math.cos(i * 1.6),
            0.744 + i * 0.037,
            z + 0.193 * Math.sin(i * 1.6),
            0.58,
            0.55,
            0.533,
          )
      }
  } else if (kind === 'pigsty') {
    k.box('#835939', 0, 0.036, 0, 1.94, 0.063, 1.93)
    for (const s of [-1, 1]) {
      for (const y of [0.155, 0.339]) k.timber(wood, s * 0.9, y, 0, 0.05, 0.059, 1.8)
      for (const z of [-0.88, 0, 0.88]) k.timber(wood, s * 0.9, 0.239, z, 0.074, 0.46, 0.076)
    }
    roof(k, 0, 0.5, -0.563, 1.87, 0.751, '#9b7846')
    if (icon)
      for (let i = 0; i < 4; i++) {
        const x = i * 0.413 - 0.61,
          z = i % 2 ? 0.46 : 0.048
        k.rock('#c78471', x, 0.221, z, 0.318, 0.288, 0.475)
        k.rock('#c67d67', x, 0.216, z + 0.208, 0.25, 0.23, 0.232)
        k.log('#f0b4a1', x, 0.183, z + 0.327, 0.12, 0.068, 0.103, 0, Math.PI / 2)
        for (const s of [-1, 1]) {
          k.cone('#844a3a', x + s * 0.077, 0.35, z + 0.227, 0.079, 0.12, 0.095)
          for (const v of [-1, 1])
            k.box('#804833', x + s * 0.083, 0.102, z + v * 0.132, 0.055, 0.118, 0.053)
        }
      }
  } else if (kind === 'mine' || kind === 'pit') {
    const iron = kind === 'mine'
    for (let i = 0; i < 4; i++)
      k.log(
        iron ? '#73665b' : '#b46339',
        0,
        0.055 + i * 0.061,
        -0.013,
        1.98 - i * 0.32,
        0.076,
        1.98 - i * 0.32,
      )
    k.log(iron ? '#312922' : '#975032', 0, 0.285, 0, 0.88, 0.036, 0.86)
    for (const s of [-1, 1]) k.timber(wood, s * 0.43, 0.574, 0, 0.089, 1.038, 0.106)
    k.log(wood, 0, 1.06, 0, 0.121, 1.226, 0.121, 0, 0, Math.PI / 2)
    k.log('#d3b479', 0, 0.812, 0, 0.022, 0.48, 0.022)
    k.log('#593a28', 0, 0.549, 0, 0.24, 0.239, 0.24)
    for (let i = 0; i < 6; i++)
      k.rock(
        iron ? '#484950' : '#ce8055',
        (i % 3) * 0.361 - 0.63,
        0.174,
        0.541 + 0.146 * Math.sin(i),
        0.371,
        0.265,
        0.359,
        i,
      )
  } else if (kind === 'fort') {
    k.box('#c3a173', 0, 0.045, 0, 2.95, 0.064, 2.95)
    for (const side of [-1, 1]) {
      room(k, side * 1.04, -0.32, 0.68, 0.67, 2.01, stone, red)
      roof(k, side * 1.04, 0.69, -0.32, 0.84, 2.16, '#a54528')
      door(k, side * 1.04, 0.697, 0.25)
      for (let j = 0; j < 4; j++)
        k.timber(wood, side * 0.692, 0.45, -1.06 + j * 0.418, 0.033, 0.25, 0.12)
      k.timber(wood, side * 1.04, 0.225, 1.35, 0.86, 0.46, 0.123)
      for (let i = 0; i < 5; i++)
        k.log('#ad8154', side * (0.66 + i * 0.19), 0.28, 1.35, 0.111, 0.56, 0.11)
      flag(k, side * 0.61, 1.26)
    }
    for (let i = 0; i < 5; i++) k.box('#deba82', 0, 0.086, i * 0.229 - 0.36, 1.18, 0.012, 0.018)
    k.masonry(stone, 0, 0.32, -1.27, 1.42, 0.64, 0.34)
    for (const i of [-1, 0, 1])
      k.log(red, i * 0.36, 0.41, -1.075, 0.282, 0.088, 0.337, 0, Math.PI / 2)
  } else if (kind === 'tower') {
    k.plaster(stone, 0, 0.44, 0, 0.82, 0.88, 0.82)
    k.masonry(stone, 0, 0.87, 0, 0.96, 0.08, 0.96)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) k.timber(wood, s * 0.39, 1.32, t * 0.39, 0.105, 0.92, 0.073)
    roof(k, 0, 1.73, 0, 0.985, 0.985, red)
    k.box('#38271c', 0, 0.51, 0.42, 0.18, 0.51, 0.03)
  } else if (['barracks', 'watch', 'engineers'].includes(kind)) {
    const width = kind === 'barracks' ? 2.51 : 1.55
    const paint = kind === 'watch' ? red : kind === 'engineers' ? '#456761' : wood
    room(k, 0, -0.344, width, 0.793, 0.99, '#e3ceac', paint)
    roof(k, 0, 0.794, -0.344, width + 0.19, 1.165, '#ad4b2f')
    door(k, 0, 0.153, 0.353)
    for (const s of [-1, 1]) k.box('#432d24', s * width * 0.33, 0.492, 0.166, 0.188, 0.18, 0.033)
    if (kind === 'watch' || kind === 'barracks') {
      flag(k, width * 0.439, 0.58)
      for (let i = 0; i < 3; i++) {
        const x = i * 0.28 - width * 0.43
        if (kind === 'watch') k.log('#664939', x, 0.199, 0.551, 0.262, 0.376, 0.262)
        else k.log(red, x, 0.33, 0.571, 0.377, 0.09, 0.377, 0, Math.PI / 2)
        k.log(
          kind === 'watch' ? '#468487' : '#eec762',
          x,
          kind === 'watch' ? 0.39 : 0.331,
          kind === 'watch' ? 0.551 : 0.633,
          0.163,
          0.029,
          0.163,
          0,
          kind === 'watch' ? 0 : Math.PI / 2,
        )
      }
    } else if (kind === 'engineers') {
      for (let i = 0; i < 3; i++)
        k.masonry(stone, i * 0.34 - 0.493, 0.185, 0.511, 0.315, 0.289, 0.461)
      for (const x of [0.525, 0.78]) k.timber(wood, x, 0.681, 0.25, 0.045, 1.437, 0.048, 0, -0.355)
      for (let i = 0; i < 6; i++)
        k.timber(wood, 0.652, i * 0.191 + 0.162, 0.45 - i * 0.07, 0.3, 0.04, 0.055)
    }
  } else return false
  return true
}
