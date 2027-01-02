import * as T from 'three'
import { sample, river, limit, bank, clamp, hash, height, noise, rocky } from '../world/terrain'
import { treeBatch, type Crown } from './trees'
import { type Building } from '../data/game'

import { sites, type Clearing } from '../world/forest'
import { platformGrid } from '../simulation/construction'
import { occupancy } from '../simulation/roads'
import { steepCells } from '../world/slopes'
import { Kit } from './shapes'

// Split only near waterways and the city. Identical edge samples stitch adjacent tiles.
function split(x: number, z: number, step: number) {
  return (
    step > 0.375 &&
    ((step > 1.5 && Math.max(Math.abs(x), Math.abs(z)) < limit + 6) ||
      bank(x, z) < 0.71 * step + (step > 0.75 ? 1.8 : 1.55))
  )
}
// One periodic height texture supplies both the albedo grain and the bump map.
function groundTexture(width: number) {
  const n = 256,
    bytes = new Uint8Array(n * n)
  function layer(x: number, z: number, period: number) {
    return sample((u, v) => hash(u % period, v % period), (x * period) / n, (z * period) / n)
  }
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const coarse = layer(x, z, 4) * 0.26 + layer(x, z, 16) * 0.24
      const grit = layer(x, z, 64) * 0.23 + hash(x, z) * 0.27
      bytes[z * n + x] = Math.round(255 * (coarse + grit))
    }
  const texture = new T.DataTexture(bytes, n, n, T.RedFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.setScalar(width / 8)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function landscape() {
  const group = new T.Group()
  const steep = steepCells(),
    width = limit * 2 + 2
  // Red encodes bare rock. Green is contact shade, refreshed after tree removal.
  const scale = 4,
    n = width * scale
  const pixels = new Uint8Array(n * n * 2)
  for (let i = 0; i < steep.length; i++)
    if (steep[i]) {
      const x = i % (2 * limit),
        z = Math.floor(i / (2 * limit))
      const rock = Math.round(255 * clamp((bank(x - limit + 0.5, z - limit + 0.5) - 0.65) / 0.9))
      for (let dz = 0; dz < scale; dz++)
        for (let dx = 0; dx < scale; dx++)
          pixels[2 * (((z + 1) * scale + dz) * n + (x + 1) * scale + dx)] = rock
    }
  const map = new T.DataTexture(pixels, n, n, T.RGFormat)
  function shade(trees: Crown[]) {
    for (let i = 1; i < pixels.length; i += 2) pixels[i] = 0
    for (const tree of trees) {
      const x = (tree.x + 0.23 * tree.scale) * scale + n / 2 - 0.5
      const z = (tree.z - 0.16 * tree.scale) * scale + n / 2 - 0.5
      const r = (tree.species === 2 ? 0.66 : 1.04) * tree.scale * scale
      for (let j = Math.max(scale, Math.ceil(z - r)); j <= Math.min(n - scale - 1, z + r); j++)
        for (let i = Math.max(scale, Math.ceil(x - r)); i <= Math.min(n - scale - 1, x + r); i++) {
          const falloff = clamp(1 - ((x - i) ** 2 + (z - j) ** 2) / (r * r))
          const at = 2 * (j * n + i) + 1
          pixels[at] = Math.max(pixels[at], Math.round(255 * falloff * falloff))
        }
    }
    map.needsUpdate = true
  }
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const soil = new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: groundTexture(width),
    bumpScale: 0.044,
    roughness: 1,
  })
  const stream = new T.MeshBasicMaterial({ vertexColors: true })
  const color = new T.Color(),
    straw = new T.Color('#b6a771'),
    rock = new T.Color('#967f64'),
    shore = new T.Color('#dfc391'),
    shallow = new T.Color('#70c4b8'),
    foam = new T.Color('#d6ead6')
  // A standard diffuse map would multiply the grass colour instead of replacing it with rock.
  soil.onBeforeCompile = (shader) => {
    shader.uniforms.cliffColor = { value: rock }
    shader.vertexShader =
      'varying float elevation;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n elevation = position.y;',
      )
    shader.fragmentShader =
      'varying float elevation; uniform vec3 cliffColor;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec2 terrainMask=texture2D(map,vMapUv).rg;
         float grains=texture2D(bumpMap,vBumpMapUv).r;
         float meadow=texture2D(bumpMap,vBumpMapUv*.317).r;
         float ledges=texture2D(bumpMap, vec2(vBumpMapUv.x+.7*vBumpMapUv.y, elevation*.46+.06*meadow)).r;
         vec3 stone=cliffColor*(.41+1.12*ledges);
         diffuseColor.rgb = mix(diffuseColor.rgb,stone,terrainMask.r);
         diffuseColor.rgb *= (.31 + .92*grains + .46*meadow)*(1.-.73*terrainMask.g);`,
      )
  }
  // Cull the expensive river strips separately from the surrounding plain.
  function chunk(tx: number, tz: number, span: number) {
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
        .set('#456b40')
        .lerp(
          straw,
          clamp(
            noise(x * 0.19, z * 0.19) * 0.38 +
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
      if (x > tx && x < tx + span && z > tz && z < tz + span) leaves.push(x, z, h)
    }
    for (let i = -3; i < span + 6; i += 6)
      for (let j = -3; j < span + 6; j += 6) tile(tx + i, tz + j, 6)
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
  for (let x = -480; x < 480; x += 96)
    for (let z = -480; z < 480; z += 96) {
      const span = Math.max(Math.abs(x + 48), Math.abs(z + 48)) < 144 ? 24 : 96
      for (let i = 0; i < 96; i += span)
        for (let j = 0; j < 96; j += span) chunk(x + i, z + j, span)
    }
  return { group, shade }
}
export function vegetation(
  buildings: Building[],
  density: number,
  cleared: Clearing,
  material: T.Material,
  shade: (trees: Crown[]) => void,
) {
  const crowns = new Map<number, Crown[]>()
  const interactive: Crown[] = []
  const groups = new Map<number, Kit>()
  const occupied = occupancy(buildings),
    decks = platformGrid(buildings)
  for (const { i, x, z, v, id, playable, tree, rock, h } of sites) {
    if ((!playable || rock || !tree) && hash(i, 42) > density) continue
    if (playable && (occupied.has(id) || decks.has(id) || (tree && !rock && id in cleared)))
      continue
    // Smaller batches around the village let the camera cull trees behind it.
    const central = Math.max(Math.abs(x), Math.abs(z)) < 65
    const span = central ? 22 : 65
    const key = (central ? 10000 : 0) + Math.floor(x / span) * 64 + Math.floor(z / span)
    if (tree && !rock) {
      const crown = {
        x,
        z,
        y: h,
        scale: 0.61 + hash(i, 3) * 0.65,
        species: i % 4,
        id: playable ? id : undefined,
      }
      if (!crowns.has(key)) crowns.set(key, [])
      crowns.get(key)!.push(crown)
      if (playable) interactive.push(crown)
      continue
    }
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
  }
  shade(interactive)
  const group = new T.Group()
  for (const k of groups.values()) group.add(k.build())
  for (const batch of crowns.values()) group.add(treeBatch(batch, material))
  return group
}
