import * as T from 'three'
import type { Kit } from './shapes'

// Horizontal sections of one carved figure. Unequal hips, shoulders and
// knees give the weight to the planted leg. Fold depth fades at the belt.
type Section = [height: number, x: number, z: number, rx: number, rz: number, fold?: number]
function carving() {
  const vertices: number[] = [],
    indices: number[] = []
  function sections(profile: Section[], n = 10) {
    const first = vertices.length / 3
    for (const [row, [y, x, z, w, d, fold = 0]] of profile.entries()) {
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n
        const drape = 1 + fold * Math.cos(7 * a - 2 * y)
        vertices.push(x + Math.sin(a) * w * drape, y, z + Math.cos(a) * d * drape)
        if (!row) continue
        const i = first + row * n + j,
          next = first + row * n + ((j + 1) % n)
        indices.push(i - n, next - n, i, i, next - n, next)
      }
    }
  }
  // Ankle-length garment and a mantle gathered across one shoulder.
  sections(
    [
      [0.398, 0, 0, 0.131, 0.086, 0.07],
      [0.42, 0, 0, 0.151, 0.093, 0.13],
      [0.54, 0.006, 0.008, 0.137, 0.086, 0.13],
      [0.649, 0.014, 0, 0.12, 0.08, 0.105],
      [0.775, 0.019, 0, 0.105, 0.079, 0.077],
      [0.825, 0.008, 0, 0.096, 0.073, 0.018],
      [0.841, 0.008, 0, 0.1, 0.074, 0.02],
      [0.916, 0, 0.004, 0.123, 0.082, 0.045],
      [0.971, -0.006, -0.003, 0.144, 0.069, 0.04],
      [1.01, -0.007, 0, 0.069, 0.055],
      [1.035, -0.009, 0, 0.037, 0.04],
    ],
    24,
  )
  // Two feet, a small forward step and bent arms.
  for (const s of [-1, 1]) {
    const x = s * 0.066,
      z = s * 0.032
    sections(
      [
        [0.361, x, z + 0.019, 0.038, 0.071],
        [0.379, x, z + 0.028, 0.04, 0.071],
        [0.395, x, z, 0.03, 0.044],
        [0.454, x, z, 0.031, 0.034],
      ],
      8,
    )
  }
  sections([
    [0.725, 0.147, 0.079, 0.019, 0.016],
    [0.75, 0.155, 0.06, 0.042, 0.044],
    [0.8, 0.159, 0.038, 0.04, 0.042],
    [0.95, 0.126, 0, 0.048, 0.062],
    [0.977, 0.112, 0, 0.035, 0.042],
    [1.002, 0.08, 0, 0.018, 0.024],
  ])
  sections([
    [0.798, -0.152, 0.037, 0.025, 0.02],
    [0.82, -0.15, 0.048, 0.05, 0.046],
    [0.94, -0.125, 0.011, 0.049, 0.054],
    [0.974, -0.115, 0.005, 0.038, 0.044],
    [1, -0.078, 0, 0.02, 0.026],
  ])
  sections([
    [0.799, -0.16, 0.058, 0.031, 0.033],
    [0.829, -0.145, 0.082, 0.044, 0.042],
    [0.899, -0.037, 0.116, 0.032, 0.031],
    [0.934, 0.021, 0.103, 0.044, 0.027],
    [0.96, 0.041, 0.092, 0.012, 0.013],
  ])
  // Jaw, cheekbones, brow and nose.
  sections(
    [
      [1.011, -0.01, 0, 0.036, 0.035],
      [1.03, -0.01, 0.021, 0.035, 0.048],
      [1.047, -0.012, 0.013, 0.049, 0.058],
      [1.087, -0.014, 0.005, 0.061, 0.071],
      [1.099, -0.014, 0.005, 0.062, 0.066],
      [1.109, -0.014, 0.006, 0.063, 0.071],
      [1.149, -0.014, 0, 0.056, 0.055],
      [1.17, -0.014, 0, 0.002, 0.002],
    ],
    14,
  )
  sections(
    [
      [1.066, -0.013, 0.067, 0.012, 0.009],
      [1.077, -0.013, 0.074, 0.012, 0.019],
      [1.106, -0.013, 0.066, 0.007, 0.008],
    ],
    7,
  )
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const figure = carving()
const hair = new T.SphereGeometry(0.5, 12, 7)
export function statue(k: Kit, x: number, z: number) {
  const pale = '#f6e5c7',
    shadow = '#d2bc9e'
  k.masonry('#ad8e70', x, 0.105, z, 0.49, 0.09, 0.49)
  k.plaster('#d1b28e', x, 0.224, z, 0.38, 0.178, 0.38)
  k.box('#a18054', x, 0.224, z + 0.192, 0.205, 0.088, 0.012)
  k.masonry(pale, x, 0.332, z, 0.464, 0.067, 0.464)
  k.shape(figure, pale, x, 0, z, 1, 1, 1)
  // Brow, eyelids and lips recessed under the fringe.
  for (const s of [-1, 1]) {
    k.rock('#ab9274', x - 0.014 + s * 0.025, 1.091, z + 0.069, 0.03, 0.008, 0.01)
    k.rock(pale, x - 0.014 + s * 0.026, 1.098, z + 0.07, 0.04, 0.011, 0.014, 0, 0, -s * 0.13)
    k.rock(shadow, x - 0.014 + s * 0.062, 1.08, z + 0.002, 0.017, 0.041, 0.021)
  }
  k.rock('#bfaa8f', x - 0.012, 1.053, z + 0.071, 0.032, 0.006, 0.007)
  // Three folds wrap around the torso, gathered by a brooch.
  for (let i = 0; i < 3; i++) {
    const color = i === 1 ? shadow : pale
    k.log(color, x - 0.024, 0.893 + i * 0.019, z + 0.077, 0.021, 0.205, 0.029, 0, 0, -0.96)
    k.rock(color, x + 0.067, 0.953 + i * 0.016, z + 0.065, 0.043, 0.039, 0.043)
  }
  k.rock(shadow, x + 0.078, 0.966, z + 0.083, 0.048, 0.045, 0.02)
  k.rock(pale, x + 0.153, 0.727, z + 0.094, 0.069, 0.1, 0.071)
  k.log(shadow, x + 0.149, 0.708, z + 0.106, 0.05, 0.163, 0.051, 0, 0.61)
  k.shape(hair, '#e4cfaf', x - 0.014, 1.135, z - 0.011, 0.15, 0.104, 0.163)
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.49
    k.rock(
      '#ecd7b9',
      x - 0.014 + 0.055 * Math.sin(a),
      1.121 + 0.014 * Math.cos(a * 2),
      z + 0.061 * Math.cos(a),
      0.04,
      0.046,
      0.039,
    )
  }
}
