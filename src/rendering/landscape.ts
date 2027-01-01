import * as T from 'three'
import { river, limit, bank, clamp, hash, height, noise, rocky } from '../world/terrain'
import { type Building } from '../data/game'

import { sites, type Clearing } from '../world/forest'
import { occupancy } from '../simulation/roads'
import { steepCells } from '../world/slopes'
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
  const steep = steepCells(),
    width = limit * 2 + 2
  // The unmarked border keeps the backdrop neutral when UVs clamp outside the city.
  const pixels = new Uint8Array(width * width)
  for (let i = 0; i < steep.length; i++)
    if (steep[i]) {
      const x = i % (2 * limit),
        z = Math.floor(i / (2 * limit))
      // Preserve the detailed shading already painted along both riverbanks.
      const distance = bank(x - limit + 0.5, z - limit + 0.5)
      pixels[(z + 1) * width + x + 1] = Math.round(255 * clamp((distance - 0.9) / 0.7))
    }
  const map = new T.DataTexture(pixels, width, width, T.RedFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const soil = new T.MeshStandardMaterial({ vertexColors: true, map })
  const stream = new T.MeshBasicMaterial({ vertexColors: true })
  const color = new T.Color(),
    straw = new T.Color('#cabd68'),
    rock = new T.Color('#967f64'),
    shore = new T.Color('#dfc391'),
    shallow = new T.Color('#70c4b8'),
    foam = new T.Color('#d6ead6')
  // A standard diffuse map would multiply the grass colour instead of replacing it with rock.
  soil.onBeforeCompile = (shader) => {
    shader.uniforms.cliffColor = { value: rock }
    shader.fragmentShader =
      'uniform vec3 cliffColor;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.rgb = mix(diffuseColor.rgb, cliffColor, texture2D(map, vMapUv).r);`,
      )
  }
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
        color.lerp(rock, rocky(x, z) ? 0.55 : clamp((h - 9) / 22) * 0.45)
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
        if (material === soil) {
          const uv = new Float32Array((pos.length / 3) * 2)
          for (let i = 0, j = 0; i < pos.length; i += 3) {
            uv[j++] = pos[i] / width + 0.5
            uv[j++] = pos[i + 2] / width + 0.5
          }
          g.setAttribute('uv', new T.BufferAttribute(uv, 2))
          g.computeVertexNormals()
        }
        const mesh = new T.Mesh(g, material)
        mesh.receiveShadow = material === soil
        group.add(mesh)
      }
      add(xyz, colors, triangles, soil)
      if (wet.length) add(water, blues, wet, stream)
    }
  return group
}
export function vegetation(buildings: Building[], density: number, cleared: Clearing) {
  const groups = new Map<number, Kit>()
  const occupied = occupancy(buildings)
  for (const { i, x, z, v, far, id, playable, tree, rock, h } of sites) {
    if ((!playable || rock || !tree) && hash(i, 42) > density) continue
    if (playable && (occupied.has(id) || (tree && !rock && id in cleared))) continue
    // Smaller batches around the village let the camera cull trees behind it.
    const central = Math.max(Math.abs(x), Math.abs(z)) < 65
    const span = central ? 22 : 65
    const key = (central ? 10000 : 0) + Math.floor(x / span) * 64 + Math.floor(z / span)
    if (!groups.has(key)) groups.set(key, new Kit())
    const k = groups.get(key)!
    const s = 0.6 + hash(i, 3) * 0.84
    k.at(x, h, z, hash(i, 0) * 6, s)
    if (rock) {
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
    if (tree) {
      k.tree = playable ? id : undefined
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
      k.tree = undefined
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
