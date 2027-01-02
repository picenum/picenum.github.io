import * as T from 'three'
import { hash, noise } from '../world/terrain'

// One shared relief map per finish. Shading at the eaves and along the
// plinth remains visible on phones with dynamic shadows disabled.
function surface(
  finish: 'earth' | 'vein' | 'leaves' | 'tiles' | 'lime' | 'wheat' | 'wood' | 'stone' | 'linen',
) {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size
      const grain = hash(i, j) - 0.5
      let light: number
      if (finish === 'earth') {
        const gravel = noise(u * 63, v * 68)
        const clod = noise(u * 17, v * 19)
        light = 0.42 + 0.39 * clod + 0.24 * gravel + 0.22 * grain + (gravel > 0.81 ? 0.21 : 0)
      } else if (finish === 'vein') {
        const stratum = v + 0.08 * noise(u * 3, v * 5) + 0.011 * noise(u * 17, v * 16)
        const seam = Math.abs(Math.sin(stratum * 27))
        light =
          0.59 + 0.21 * noise(u * 4, v * 32) + 0.16 * seam + 0.2 * grain - (seam < 0.08 ? 0.19 : 0)
      } else if (finish === 'leaves') {
        const tuft = noise(u * 14, v * 8)
        const leaf = noise(u * 57 + v * 16, v * 31)
        light = (0.3 + 0.38 * tuft + 0.53 * leaf + 0.23 * grain) * (0.62 + 0.52 * v)
      } else if (finish === 'wood') {
        // Warp long fibres around knots, with recessed board seams.
        const knot = Math.hypot((u - 0.35) * 1.6, v - 0.63)
        const warp =
          noise(u * 7, v * 3) * 0.016 + 0.018 * Math.exp(-knot * 12) * Math.sin(156 * knot)
        const board = u * 7
        const fibre = noise((u + warp) * 99, v * 6)
        light =
          (0.69 + 0.22 * fibre + 0.12 * grain + 0.12 * hash(Math.floor(board), 23)) *
          (board % 1 < 0.05 ? 0.53 : 1)
      } else if (finish === 'stone') {
        const row = v * 6
        const col = u * 5 + 0.5 * (Math.floor(row) % 2) + 0.052 * (noise(u * 12, v * 15) - 0.5)
        const edge = Math.min(col % 1, 1 - (col % 1), row % 1, 1 - (row % 1))
        const pores = noise(u * 38, v * 66)
        const block = hash(Math.floor(col), Math.floor(row))
        light =
          (0.73 + 0.16 * block + 0.15 * pores + 0.13 * grain) *
          (0.58 + 0.42 * Math.min(1, edge * 13))
      } else if (finish === 'linen') {
        light =
          0.84 +
          0.08 * Math.sin(u * 166) +
          0.04 * Math.sin(v * 245) +
          0.12 * grain -
          0.16 * Math.cos(u * 6.28)
      } else if (finish === 'wheat') {
        const stalk = hash(Math.floor(u * 64), Math.floor(v * 18))
        light = (0.54 + 0.32 * stalk + 0.3 * grain) * (0.57 + 0.43 * Math.min(v * 3, 1))
      } else if (finish === 'tiles') {
        const col = u * 22,
          row = v * 9
        const ridge = Math.cos((col % 1) * 2 * Math.PI)
        const edge = row % 1
        const clay = hash(Math.floor(col), Math.floor(row))
        light = 0.67 + clay * 0.24 + grain * 0.17 + 0.24 * ridge + 0.08 * noise(u * 8, v * 6)
        if (edge < 0.08) light *= 0.49
        if (edge > 0.9) light += 0.1
        if (col % 1 < 0.12) light *= 0.69
      } else {
        const patch = noise(u * 11, v * 8) * 0.65 + noise(u * 36, v * 27) * 0.35
        const row = v * 10,
          col = u * 8 + (Math.floor(row) % 2) / 2
        const joint = row % 1 < 0.07 || col % 1 < 0.035
        const exposed = v < patch * 0.34 || patch < 0.22
        const stain = Math.min(1, v * 4, (1 - v) * 6)
        light = 0.43 + 0.23 * patch + 0.34 * stain + 0.12 * grain
        if (exposed) light *= joint ? 0.58 : 0.78 + hash(Math.floor(col), Math.floor(row)) * 0.19
      }
      const value = Math.min(255, Math.round(255 * light))
      const pos = (j * size + i) * 4
      pixels[pos] = pixels[pos + 1] = pixels[pos + 2] = value
      pixels[pos + 3] = 255
    }
  const map = new T.DataTexture(pixels, size, size)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: finish !== 'lime' ? 0.038 : 0.012,
    roughness: 0.92,
  })
}
export const stoneBlocks = new T.BoxGeometry()
export const boards = new T.BoxGeometry()
export const cloth = new T.BoxGeometry()
export const stoneFinish = surface('stone')
export const timberFinish = surface('wood')
export const fabricFinish = surface('linen')
export const plaster = new T.BoxGeometry()
export const wheat = new T.BoxGeometry()
export const straw = surface('wheat')
export const stucco = surface('lime')
export const terracotta = surface('tiles')

// A hipped roof with a shortened ridge. Each face has its own UVs so the
// imbrices run downhill on all four sides without individual tile meshes.
export const hip = new T.BufferGeometry()
const vertices: number[] = [],
  uv: number[] = []
for (const side of [-1, 1]) {
  const a = [-0.5 * side, 0, 0.5 * side],
    b = [0.5 * side, 0, 0.5 * side]
  const c = [0.29 * side, 1, 0],
    d = [-0.29 * side, 1, 0]
  vertices.push(...a, ...b, ...c, ...a, ...c, ...d, ...b, 0.5 * side, 0, -0.5 * side, ...c)
  uv.push(0, 0, 1, 0, 0.79, 1, 0, 0, 0.79, 1, 0.21, 1, 0, 0, 0.6, 0, 0.3, 1)
}
hip.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
hip.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
hip.computeVertexNormals()

export const earth = surface('earth')
export const vein = surface('vein')
export const foliage = surface('leaves')

// Offset the stems along each row and fan the heads across the furrow.
// One cutout strip describes many ears without individual meshes.
export const ears = new T.BufferGeometry()
const positions: number[] = [],
  coords: number[] = []
for (let row = 0; row < 3; row++) {
  const side = row - 1
  const a = [side * 0.24, -0.5, -0.5],
    b = [side * 0.24, -0.5, 0.5]
  const c = [side * 0.51 + 0.1, 0.44, 0.49],
    d = [side * 0.44 - 0.02, 0.5, -0.49]
  positions.push(...a, ...b, ...c, ...a, ...c, ...d)
  const u = row * 0.279
  coords.push(u, 0, u + 1, 0, u + 1, 1, u, 0, u + 1, 1, u, 1)
}
for (let i = 0; i < 5; i++) {
  const z = i * 0.192 - 0.414
  const a = [-0.39, -0.5, z],
    b = [0.39, -0.5, z + 0.04]
  const c = [0.49, 0.42, z + 0.057],
    d = [-0.44, 0.46, z + 0.047]
  positions.push(...a, ...b, ...c, ...a, ...c, ...d)
  const u = i * 0.192
  coords.push(u, 0, u + 0.25, 0, u + 0.25, 1, u, 0, u + 0.25, 1, u, 1)
}
ears.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
ears.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
ears.computeVertexNormals()
function grainMap() {
  const w = 512,
    h = 128,
    data = new Uint8Array(w * h * 4)
  for (let i = 0; i < 94; i++) {
    const root = hash(i, 8) * w,
      top = 86 + hash(i, 3) * 41,
      lean = hash(i, 37) * 24 - 12
    const tone = 0.61 + hash(i, 41) * 0.37
    for (let y = 0; y < top; y++) {
      const v = y / top,
        x = root + lean * v * v
      const ear = v > 0.71
      const radius = ear ? 1 + 2.6 * Math.sin((v - 0.71) * 10.83) : 1
      const leaf = v > 0.24 && v < 0.68
      for (const [center, r] of [
        [x, radius],
        [x + (i % 2 ? 1 : -1) * 36 * (v - 0.24), leaf ? 1.8 : 0],
      ]) {
        if (!r) continue
        for (let j = Math.floor(center - r); j <= center + r; j++) {
          const p = (y * w + ((j + w) % w)) * 4
          const value = 235 * tone * (0.46 + 0.47 * v + (ear ? 0.14 * Math.sin(y * 1.36) : 0))
          data[p] = value
          data[p + 1] = value * (ear ? 0.96 : 1.04)
          data[p + 2] = value * 0.77
          data[p + 3] = 255
        }
      }
    }
  }
  const map = new T.DataTexture(data, w, h)
  map.wrapS = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.39 })
}
export const grain = grainMap()
