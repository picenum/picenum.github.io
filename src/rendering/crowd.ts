import * as T from 'three'
import { residents } from '../simulation/citizens'
import type { World } from '../simulation/world'
import { lineLevel } from './buildings'
import { balance } from '../data/game'

const cloth = ['#9d3625', '#3c7976', '#e8c680', '#794467', '#faf0d0', '#57723d', '#36547b']
const skin = ['#ca8959', '#e9b18a', '#996140']
const geometry = new T.BoxGeometry()
const material = new T.MeshStandardMaterial({ roughness: 1 })
const parts = 8
export function crowd(w: World) {
  const people = residents(w).map(({ id, route }) => ({
    id,
    position: new T.Vector3(),
    path: route.map((b) => new T.Vector3(b.x + 0.5, lineLevel(b) + 0.03, b.z + 0.5)),
  }))
  const mesh = new T.InstancedMesh(geometry, material, people.length * parts)
  mesh.frustumCulled = false
  const color = new T.Color(),
    body = new T.Matrix4(),
    local = new T.Matrix4()
  for (const { id } of people) {
    const shirt = cloth[id % cloth.length],
      face = skin[id % skin.length]
    ;[
      shirt,
      face,
      id % 3 ? '#3e2b23' : '#a47845',
      '#5d3828',
      '#5d3828',
      face,
      face,
      '#794629',
    ].forEach((c, i) => mesh.setColorAt(id * parts + i, color.set(c)))
  }
  function move(time: number) {
    for (const { id, path, position } of people) {
      const last = path.length - 1,
        progress = last ? (time * (0.45 + 0.06 * (id % 4)) + id * 1.713) % (last * 2) : 0
      const u = last - Math.abs(last - progress),
        a = path[Math.floor(u)],
        b = path[Math.min(Math.floor(u) + 1, last)]
      position.lerpVectors(a, b, u % 1)
      const yaw = Math.atan2(b.x - a.x, b.z - a.z) + (progress > last ? Math.PI : 0)
      const lane = ((id % 3) - 1) * 0.177
      position.x += Math.cos(yaw) * lane
      position.z -= Math.sin(yaw) * lane
      const stride = last ? Math.sin(time * 8 + id) * 0.057 : 0
      body.makeRotationY(yaw).setPosition(position)
      let n = id * parts
      function box(
        x: number,
        y: number,
        z: number,
        width: number,
        h: number,
        d: number,
        pitch = 0,
      ) {
        local
          .makeRotationX(pitch)
          .scale(scale.set(width, h, d))
          .setPosition(x, y, z)
          .premultiply(body)
        mesh.setMatrixAt(n++, local)
      }
      box(0, 0.202, 0, 0.136, 0.17, 0.096)
      box(0, 0.329, 0.004, 0.094, 0.1, 0.09)
      box(0, 0.381, -0.008, 0.105, 0.043, 0.1)
      for (const sign of [-1, 1])
        box(sign * 0.036, 0.069, sign * stride * 0.52, 0.043, 0.14, 0.057, -sign * stride * 8)
      for (const sign of [-1, 1])
        box(sign * 0.083, 0.206, -sign * stride * 0.59, 0.033, 0.136, 0.04, sign * stride * 9)
      box(0, 0.18, 0, 0.142, 0.023, 0.102)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  const scale = new T.Vector3()
  move((w.cycle * balance.stepMs + w.elapsed) / 1000)
  function pick(ray: T.Ray, limit: number) {
    let best = Infinity,
      found: number | undefined
    const point = new T.Vector3()
    for (const p of people) {
      point.copy(p.position)
      point.y += 0.21
      const depth = point.distanceTo(ray.origin)
      const delta = ray.distanceToPoint(point)
      if (depth < limit + 0.14 && delta < Math.min(0.33, 0.145 + depth * 0.006) && delta < best) {
        best = delta
        found = p.id
      }
    }
    return found
  }
  return { mesh, move, pick }
}
