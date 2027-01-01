import type { Building } from '../data/game'
import * as T from 'three'
const cube = new T.BoxGeometry()
const ball = new T.IcosahedronGeometry(0.5)
const cone = new T.ConeGeometry(0.5, 1, 7)
const round = new T.CylinderGeometry(0.5, 0.5, 1, 10)
const mat = new T.MeshStandardMaterial({ roughness: 1, flatShading: true })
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
type Part = { tree?: number; owner?: Building; m: T.Matrix4; c: T.Color }
export class Kit {
  tree?: number
  owner?: Building
  parts = new Map<T.BufferGeometry, Part[]>()
  origin = new T.Matrix4()
  at(x: number, y: number, z: number, turn = 0, scale = 1) {
    this.origin
      .makeRotationY(turn)
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z)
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
    this.parts.get(g)!.push({ tree: this.tree, owner: this.owner, m, c: new T.Color(c) })
  }
  box(...args: Args) {
    this.shape(cube, ...args)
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
      const mesh = new T.InstancedMesh(g, mat, parts.length)
      mesh.userData.trees = parts.map((p) => p.tree)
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
