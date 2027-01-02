import * as T from 'three'
import { clamp, height, limit, backdrop } from '../world/terrain'
export class View {
  camera = new T.PerspectiveCamera(36, 1, 0.15, 300)
  angle = -0.5
  radius = 24
  target = new T.Vector3(0, 1, 0)
  dirty = true
  keys = new Set<string>()
  reset() {
    this.angle = -0.5
    this.radius = innerWidth / innerHeight < 0.7 ? 51 : 40
    this.target.set(0, 1, Math.min(innerWidth, innerHeight) < 700 ? 0 : -6)
    this.dirty = true
  }
  zoom(scale: number) {
    this.radius = clamp(
      this.radius * scale,
      3.6,
      Math.max(limit * 5, backdrop / this.camera.aspect),
    )
    this.dirty = true
  }
  rotate(delta: number) {
    this.angle += delta
    this.dirty = true
  }
  pan(dx: number, dy: number) {
    const s = Math.sin(this.angle),
      c = Math.cos(this.angle),
      k = (this.radius * 0.65) / innerHeight
    this.target.x = clamp(this.target.x + (dx * c + dy * s * 1.52) * k, -limit, limit)
    this.target.z = clamp(this.target.z + (dy * c * 1.52 - dx * s) * k, -limit, limit)
    this.dirty = true
  }
  move(dt: number) {
    const key = (a: string, b?: string) => Number(this.keys.has(a) || (!!b && this.keys.has(b)))
    const x = key('d', 'arrowright') - key('a', 'arrowleft'),
      y = key('s', 'arrowdown') - key('w', 'arrowup'),
      r = key('e') - key('q')
    if (r) this.rotate(r * dt * 1.65)
    if (x || y) this.pan(x * innerHeight * dt * 0.52, y * innerHeight * dt * 0.52)
  }
  update() {
    const pitch = 0.705 + 0.34 * clamp((this.radius - 25) / 90)
    const r = this.radius * Math.cos(pitch)
    this.target.y = height(this.target.x, this.target.z)
    const far = Math.max(backdrop * 2, this.radius * 2.5)
    if (this.camera.far !== far) {
      this.camera.far = far
      this.camera.updateProjectionMatrix()
    }
    this.camera.position
      .set(r * Math.sin(this.angle), this.radius * Math.sin(pitch), r * Math.cos(this.angle))
      .add(this.target)
    const eye = this.camera.position
    eye.y = Math.max(eye.y, height(eye.x, eye.z) + 1.4)
    this.camera.lookAt(this.target)
    this.camera.updateMatrixWorld()
    this.dirty = false
  }
}
export const view = new View()
