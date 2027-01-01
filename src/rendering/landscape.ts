import * as T from 'three'
import {
  river,
  limit,
  backdrop,
  bank,
  clamp,
  hash,
  height,
  noise,
  rocky,
  cell,
} from '../world/terrain'
import { key as cellKey, type Building } from '../data/game'

import { occupancy } from '../simulation/roads'
import { Kit } from './shapes'

// Split only near waterways and the city. Identical edge samples stitch adjacent tiles.
function split(x: number, z: number, step: number) {
  return (
    step > 0.375 &&
    ((step > 1.5 && Math.max(Math.abs(x), Math.abs(z)) < 156) ||
      bank(x, z) < 0.71 * step + (step > 0.75 ? 1.8 : 0.52))
  )
}
export function landscape() {
  const group = new T.Group()
  const soil = new T.MeshStandardMaterial({ vertexColors: true })
  const stream = new T.MeshBasicMaterial({ vertexColors: true })
  const color = new T.Color(),
    straw = new T.Color('#cabd68'),
    rock = new T.Color('#967f64'),
    shore = new T.Color('#dfc391'),
    shallow = new T.Color('#70c4b8'),
    foam = new T.Color('#d6ead6')
  for (let tx = -672; tx < 672; tx += 96)
    for (let tz = -672; tz < 672; tz += 96) {
      const xyz: number[] = [],
        colors: number[] = [],
        wet: number[] = [],
        triangles: number[] = []
      const water: number[] = [],
        blues: number[] = [],
        banks: number[] = []
      const ids = new Map<number, number>()
      function vertex(x: number, z: number) {
        const key = x * 100000 + z
        const old = ids.get(key)
        if (old !== undefined) return old
        const id = ids.size
        ids.set(key, id)
        const r = river(x, z),
          b = r.bank,
          h = height(x, z, r),
          v = hash(x, z)
        xyz.push(x, h, z)
        banks.push(b)
        color
          .set('#639349')
          .lerp(
            straw,
            clamp(
              noise(x * 0.19, z * 0.19) * 0.55 +
                noise(x * 0.026, z * 0.026) * 0.55 +
                (v - 0.5) * 0.24,
            ),
          )
        color.lerp(rock, rocky(x, z) ? 0.75 : clamp((h - 9) / 22))
        if (b < 1.6) {
          color
            .lerp(rock, clamp((1.6 - b) * 2))
            .lerp(shore, clamp((0.9 - b) * 1.6))
            .multiplyScalar(0.77 + 0.3 * v)
        }
        colors.push(color.r, color.g, color.b)
        water.push(x, b < 1.5 ? r.water : h - 1, z)
        color
          .set('#126575')
          .lerp(shallow, clamp(1 + b))
          .lerp(foam, clamp(1 + b * 4) * 0.83)
          .multiplyScalar(0.87 + 0.22 * v)
        blues.push(color.r, color.g, color.b)
        return id
      }
      function face(a: number, b: number, c: number) {
        triangles.push(a, b, c)
        if (Math.min(banks[a], banks[b], banks[c]) < 0.08) wet.push(a, b, c)
      }
      // Include a ring of neighbours so both sides of each chunk boundary agree
      // on every subdivision, including changes by more than one level.
      const corners = new Set<number>(),
        leaves: number[] = []
      function tile(x: number, z: number, s: number) {
        const h = s / 2
        if (split(x, z, s)) {
          for (const i of [-h, h]) for (const j of [-h, h]) tile(x + i / 2, z + j / 2, h)
          return
        }

        for (const i of [-h, h]) for (const j of [-h, h]) corners.add((x + i) * 100000 + z + j)
        if (x > tx && x < tx + 96 && z > tz && z < tz + 96) leaves.push(x, z, h)
      }
      for (let i = -3; i < 102; i += 6) for (let j = -3; j < 102; j += 6) tile(tx + i, tz + j, 6)
      const rim: number[] = []
      function edge(x: number, z: number, dx: number, dz: number) {
        const mx = x + dx / 2,
          mz = z + dz / 2
        if (corners.has(mx * 100000 + mz)) {
          edge(x, z, dx / 2, dz / 2)
          edge(mx, mz, dx / 2, dz / 2)
        } else rim.push(vertex(x, z))
      }
      for (let i = 0; i < leaves.length; i += 3) {
        const x = leaves[i],
          z = leaves[i + 1],
          h = leaves[i + 2]
        rim.length = 0
        edge(x - h, z - h, 0, h * 2)
        edge(x - h, z + h, h * 2, 0)
        edge(x + h, z + h, 0, -h * 2)
        edge(x + h, z - h, -h * 2, 0)
        if (rim.length === 4) {
          face(rim[0], rim[1], rim[3])
          face(rim[1], rim[2], rim[3])
        } else {
          const center = vertex(x, z)
          rim.forEach((v, i) => face(center, v, rim[(i + 1) % rim.length]))
        }
      }
      function add(pos: number[], rgb: number[], indices: number[], material: T.Material) {
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
        g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
        g.setIndex(indices)
        if (material === soil) g.computeVertexNormals()
        const mesh = new T.Mesh(g, material)
        mesh.receiveShadow = material === soil
        group.add(mesh)
      }
      add(xyz, colors, triangles, soil)
      if (wet.length) add(water, blues, wet, stream)
    }
  return group
}
export function vegetation(buildings: Building[], density: number) {
  const groups = new Map<number, Kit>()
  const occupied = occupancy(buildings)
  for (let i = 0; i < 68000 * density; i++) {
    const core = i < 12000 * density
    const outer = i >= 53000 * density
    const reach = core ? 60 : outer ? backdrop : limit + 100
    const x = hash(i, 90) * reach * 2 - reach,
      z = hash(i, 67) * reach * 2 - reach
    if (!outer && hash(i, 4) < clamp((Math.max(Math.abs(x), Math.abs(z)) - limit) / 100)) continue
    if (outer && Math.max(Math.abs(x), Math.abs(z)) < limit * 0.85) continue
    const far = Math.hypot(x, z) > 45

    const key = Math.floor((x + backdrop) / 65) * 20 + Math.floor((z + backdrop) / 65)
    if (!groups.has(key)) groups.set(key, new Kit())
    const k = groups.get(key)!
    const b = bank(x, z),
      v = hash(i, 2),
      s = 0.6 + hash(i, 3) * 0.84
    if (b < 0.16) continue
    const tile = cell(x, z)
    if (occupied.has(cellKey(tile.x, tile.z))) continue
    const h = height(x, z)
    k.at(x, h, z, hash(i, 0) * 6, s)
    if (rocky(x, z) || b < 0.86) {
      if (v < 0.72)
        k.rock(
          ['#958675', '#b6ab98', '#d6c6a9', '#827e70'][i % 4],
          0,
          0,
          0,
          0.16 + v * 0.78,
          0.1 + v * 0.72,
          0.19 + v * 0.58,
          v * 4,
          v,
        )
      continue
    }
    const cluster = noise(x * 0.24 + 9, z * 0.24) + noise(x * 0.54, z * 0.54) * 0.35
    const edge = Math.max(Math.abs(x) * 0.84, Math.abs(z))
    if (
      (edge > 4.7 || b < 2.6) &&
      v < (cluster - 0.39) * 0.58 + (b < 2.5 ? 0.22 : 0) + (far ? 0.22 : 0)
    ) {
      const green = ['#496c28', '#65832b', '#315c33', '#7d922e', '#456423', '#89983c'][i % 6]
      k.log('#66402b', 0, 0.39, 0, 0.13, 1.25, 0.13)
      if (i % 5 === 0) {
        k.rock('#24482a', 0, 0.85, 0, 0.39, 1.56, 0.39)
        k.cone('#325932', 0, 1.36, 0, 0.33, 1, 0.33)
      } else {
        const pine = i % 4 === 0
        const y = pine ? 1.32 : 0.84
        k.rock(green, 0, y, 0, pine ? 1.44 : 1.04, pine ? 0.72 : 1.02, 1.06, i)
        if (density > 0.4 && (!far || i % 2)) {
          k.rock(green, 0.27, y - 0.02, 0.21, 0.76, 0.72, 0.84, i)
          k.rock(green, -0.24, y + 0.19, -0.12, 0.86, 0.75, 0.73, i)
        }
      }
    } else if (!far) {
      if (v > 0.88) k.rock('#849237', 0, 0.072, 0, 0.36, 0.25, 0.32)
      else if (v > 0.72) k.rock('#c3b586', 0, 0.03, 0, 0.16, 0.12, 0.19)
      else if (density > 0.4)
        for (let j = 0; j < 3; j++)
          k.cone(
            i % 4 ? '#859433' : '#ecd059',
            j * 0.045,
            0.064,
            0,
            0.053,
            0.16 * hash(i, j) + 0.07,
            0.05,
            0,
            0,
            0.4 - j * 0.42,
          )
    }
  }
  const group = new T.Group()
  for (const k of groups.values()) group.add(k.build())
  return group
}
