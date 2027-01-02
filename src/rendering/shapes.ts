import { hip, plaster, stucco, terracotta, wheat, straw } from './masonry'
import type { Building } from '../data/game'
import * as T from 'three'
const cube = new T.BoxGeometry()
// Each of the four slopes can taper into open ground. Neighbouring lots
// and roads keep a tight edge. At most sixteen shared geometries.
const banks = new Map<number, T.BufferGeometry>()
const dirt = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
function earthBank(mask: number) {
  const existing = banks.get(mask)
  if (existing) return existing
  const bank = new T.BoxGeometry(1, 1, 1, 6, 4, 6)
  const vertices = bank.attributes.position
  const earthColors = []
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i) + 0.5,
      x = vertices.getX(i),
      z = vertices.getZ(i)
    const grain = Math.sin(x * 53 + y * 27 + z * 81)
    const slope = (side: number) =>
      0.96 + 0.04 * (1 - y) + (mask & side ? 0.48 : 0) * Math.pow(1 - y, 1.3) * (1 + grain * 0.08)
    vertices.setXYZ(
      i,
      x * slope(x < 0 ? 8 : 2),
      y - 0.5 + 0.021 * grain * Math.sin(y * Math.PI),
      z * slope(z < 0 ? 4 : 1),
    )
    const shade = new T.Color(
      ['#82765b', '#8b8355', '#8c7557', '#978559', '#99985c'][Math.round(y * 4)],
    )
    shade.multiplyScalar(0.94 + grain * 0.21)
    earthColors.push(shade.r, shade.g, shade.b)
  }
  bank.setAttribute('color', new T.Float32BufferAttribute(earthColors, 3))
  bank.computeVertexNormals()
  surfaces.set(bank, dirt)
  banks.set(mask, bank)
  return bank
}
const ball = new T.IcosahedronGeometry(0.5)
const cone = new T.ConeGeometry(0.5, 1, 7)
const round = new T.CylinderGeometry(0.5, 0.5, 1, 10)
const mat = new T.MeshStandardMaterial({ roughness: 1, flatShading: true })
const surfaces = new Map<T.BufferGeometry, T.Material>([
  [plaster, stucco],
  [hip, terracotta],
  [wheat, straw],
])
type Args = [
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  ry?: number,
  rx?: number,
  rz?: number,
]
type Part = { owner?: Building; m: T.Matrix4; c: T.Color }
export class Kit {
  owner?: Building
  parts = new Map<T.BufferGeometry, Part[]>()
  origin = new T.Matrix4()
  at(x: number, y: number, z: number, turn = 0, scale = 1) {
    this.origin
      .makeRotationY(turn)
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z)
  }
  resize(x: number, y: number, z: number) {
    this.origin.scale(new T.Vector3(x, y, z))
  }
  shape(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z)
      .premultiply(this.origin)
    if (!this.parts.has(g)) this.parts.set(g, [])
    this.parts.get(g)!.push({ owner: this.owner, m, c: new T.Color(c) })
  }
  box(...args: Args) {
    this.shape(cube, ...args)
  }
  embankment(w: number, depth: number, d: number, mask: number) {
    this.shape(earthBank(mask), '#ffffff', 0, -depth / 2, 0, w, depth, d)
  }
  plaster(...args: Args) {
    this.shape(plaster, ...args)
  }
  wheat(...args: Args) {
    this.shape(wheat, ...args)
  }
  hip(...args: Args) {
    this.shape(hip, ...args)
  }
  rock(...args: Args) {
    this.shape(ball, ...args)
  }
  cone(...args: Args) {
    this.shape(cone, ...args)
  }
  log(...args: Args) {
    this.shape(round, ...args)
  }
  build() {
    const group = new T.Group()
    this.parts.forEach((parts, g) => {
      const mesh = new T.InstancedMesh(g, surfaces.get(g) ?? mat, parts.length)
      mesh.userData.owners = parts.map((p) => p.owner)
      parts.forEach(({ m, c }, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    })
    return group
  }
}
export function dispose(group: T.Group) {
  group.removeFromParent()
  group.traverse((m) => {
    if (m instanceof T.InstancedMesh) m.dispose()
  })
}
