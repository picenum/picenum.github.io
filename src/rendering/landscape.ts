import * as T from 'three'
import {
  waterLevel,
  mix,
  limit,
  backdrop,
  bank,
  clamp,
  hash,
  height,
  noise,
  rocky,
  slope,
  cell,
} from '../world/terrain'
import { size, type Building } from '../data/game'

import { Kit } from './shapes'

export function landscape(low: boolean, water = false) {
  const n = low ? 64 : 128,
    steps = (n + 80) * 2
  const g = new T.PlaneGeometry(1, 1, steps, steps).rotateX(-Math.PI / 2)
  const p = g.attributes.position
  const colors = [],
    shore = new Float32Array(p.count)
  const pos = (i: number) =>
    Math.sign(i) *
    ((Math.min(Math.abs(i), n) * limit) / n +
      (Math.max(0, Math.abs(i) - n) * (backdrop - limit)) / 48)
  const color = new T.Color()
  const distant = new T.Color()
  const valley = new T.Color('#8da955'),
    hill = new T.Color('#aaa573')
  for (let i = 0; i < p.count; i++) {
    const x = pos((i % (steps + 1)) - steps / 2),
      z = pos(Math.floor(i / (steps + 1)) - steps / 2)
    const h = water ? 0 : height(x, z),
      b = bank(x, z),
      v = hash(x, z)
    shore[i] = b
    p.setXYZ(i, x, water ? waterLevel(x, z) - 0.02 : h, z)
    if (water) {
      color
        .set('#178195')
        .lerp(new T.Color('#4cc6bd'), clamp(1 + b))
        .lerp(new T.Color('#bfe9cd'), clamp(1 + b * 4))
        .multiplyScalar(0.89 + 0.22 * v)
    } else {
      const fade = clamp((Math.max(Math.abs(x), Math.abs(z)) - 50) / 160)
      const nearTone =
        0.19 + noise(x * 0.22, z * 0.22) * 0.65 + noise(x * 0.93, z * 0.93) * 0.4 - 0.26
      const farTone =
        0.19 + noise(x * 0.012, z * 0.012) * 0.65 + noise(x * 0.043, z * 0.043) * 0.4 - 0.26
      const t = clamp(mix(nearTone, farTone, fade))
      color.set('#65934a').lerp(new T.Color('#c7c75d'), t)
      color.lerp(
        new T.Color('#e6bf6e'),
        clamp(
          (mix(noise(x * 0.35 + 4, z * 0.35), noise(x * 0.025 + 4, z * 0.025), fade) - 0.62) * 2.1,
        ),
      )
      color.lerp(new T.Color('#ae987a'), rocky(x, z) ? 0.85 : clamp((slope(x, z) - 0.48) * 1.62))
      color.lerp(new T.Color('#e8d099'), clamp(1.46 - b * 2.35))
      color.multiplyScalar(mix(0.92 + 0.16 * v, 0.98, fade))
      distant.copy(valley).lerp(hill, clamp((h - 8) / 18))
      color.lerp(distant, fade)
    }
    colors.push(color.r, color.g, color.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (water) {
    const wet: number[] = []
    const indices = g.index!.array
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2]
      if (
        [a, b, c].some(
          (j) => shore[j] < 0.5 && Math.abs(p.getX(j)) < limit && Math.abs(p.getZ(j)) < limit,
        )
      )
        wet.push(a, b, c)
    }
    g.setIndex(wet)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  const mesh = new T.Mesh(
    g,
    water
      ? new T.MeshBasicMaterial({ vertexColors: true })
      : new T.MeshStandardMaterial({ vertexColors: true }),
  )
  mesh.receiveShadow = true
  return mesh
}
export function vegetation(buildings: Building[], density: number) {
  const groups = new Map<number, Kit>()
  const occupied = new Set<number>()
  for (const b of buildings) {
    const { w, d } = size(b)
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) occupied.add((b.x + i) * 1000 + b.z + j)
  }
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
    if (b < -0.12) {
      if (!far && v < 0.48) {
        k.at(x, 0.014, z, v * 0.6)
        k.rock('#90dbd4', 0, 0, 0, 0.38 * s, 0.009, 0.038)
      }
      continue
    }
    const tile = cell(x, z)
    if (occupied.has(tile.x * 1000 + tile.z)) continue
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

export function distantWaterways() {
  type Path = { name: string; coordinates: number[][] }
  const files = import.meta.glob<{ paths: Path[] }>('../world/far_rivers.json', {
    eager: true,
    import: 'default',
  })
  const paths = files['../world/far_rivers.json']?.paths ?? []
  const positions: number[] = [],
    colors: number[] = []
  const blue = new T.Color('#44b8c5')
  for (const path of paths) {
    const coords = path.coordinates
    for (let i = 1; i < coords.length; i++) {
      const a = coords[i - 1],
        b = coords[i]
      if (Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(b[0]), Math.abs(b[1])) < limit - 2)
        continue
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz)
      if (length < 0.001) continue
      const width = path.name === 'Fiume Tronto' ? 0.58 : 0.34
      const sx = (-dz / length) * width,
        sz = (dx / length) * width
      const ax = a[0],
        az = a[1],
        bx = b[0],
        bz = b[1]
      const ay = height(ax, az) + 0.11,
        by = height(bx, bz) + 0.11
      positions.push(
        ax + sx,
        ay,
        az + sz,
        ax - sx,
        ay,
        az - sz,
        bx + sx,
        by,
        bz + sz,
        bx + sx,
        by,
        bz + sz,
        ax - sx,
        ay,
        az - sz,
        bx - sx,
        by,
        bz - sz,
      )
      for (let j = 0; j < 6; j++) colors.push(blue.r, blue.g, blue.b)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
}
