import {
  earth,
  vein,
  foliage,
  ears,
  grain,
  stoneBlocks,
  boards,
  cloth,
  stoneFinish,
  timberFinish,
  fabricFinish,
  hip,
  plaster,
  stucco,
  terracotta,
  wheat,
  straw,
} from './masonry'
import type { Building } from '../data/game'
import * as T from 'three'
const soil = new T.BoxGeometry()
const strata = new T.BoxGeometry()
const leaves = new T.SphereGeometry(0.5, 8, 5)
// Vary the silhouettes while keeping coincident UV seam vertices together.
const outcrop = new T.DodecahedronGeometry(0.5, 1)
for (const [g, amplitude] of [
  [leaves, 0.13],
  [outcrop, 0.125],
] as const) {
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const r = 1 + amplitude * Math.sin(x * 17 + y * 11 + z * 13)
    p.setXYZ(i, x * r, y * r, z * r)
  }
  if (g === outcrop) g.computeVertexNormals()
}
const cube = new T.BoxGeometry()
const ball = new T.IcosahedronGeometry(0.5)
const cone = new T.ConeGeometry(0.5, 1, 7)
const round = new T.CylinderGeometry(0.5, 0.5, 1, 10)
export const pavingDisc = new T.CylinderGeometry(0.5, 0.5, 1, 16)
const mat = new T.MeshStandardMaterial({ roughness: 0.91 })
const surfaces = new Map<T.BufferGeometry, T.Material>([
  [soil, earth],
  [strata, vein],
  [outcrop, vein],
  [leaves, foliage],
  [ears, grain],
  [stoneBlocks, stoneFinish],
  [pavingDisc, stoneFinish],
  [boards, timberFinish],
  [cloth, fabricFinish],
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
  soil(...args: Args) {
    this.shape(soil, ...args)
  }
  crag(...args: Args) {
    this.shape(outcrop, ...args)
  }
  strata(...args: Args) {
    this.shape(strata, ...args)
  }
  leaves(...args: Args) {
    this.shape(leaves, ...args)
  }
  ears(...args: Args) {
    this.shape(ears, ...args)
  }
  box(...args: Args) {
    this.shape(cube, ...args)
  }
  timber(...args: Args) {
    this.shape(boards, ...args)
  }
  masonry(...args: Args) {
    this.shape(stoneBlocks, ...args)
  }
  linen(...args: Args) {
    this.shape(cloth, ...args)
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
