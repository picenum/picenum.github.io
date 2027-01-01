import * as T from 'three'
import { hash, noise } from '../world/terrain'

// One shared relief map per finish. Shading at the eaves and along the
// plinth remains visible on phones with dynamic shadows disabled.
function surface(finish: 'tiles' | 'lime' | 'wheat') {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size
      const grain = hash(i, j) - 0.5
      let light: number
      if (finish === 'wheat') {
        const stalk = hash(Math.floor(u * 64), Math.floor(v * 18))
        light = (0.54 + 0.32 * stalk + 0.3 * grain) * (0.57 + 0.43 * Math.min(v * 3, 1))
      } else if (finish === 'tiles') {
        const col = u * 22,
          row = v * 9
        const ridge = Math.cos((col % 1) * 2 * Math.PI)
        const edge = row % 1
        const clay = hash(Math.floor(col), Math.floor(row))
        light = 0.64 + clay * 0.3 + grain * 0.12 + 0.2 * ridge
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
