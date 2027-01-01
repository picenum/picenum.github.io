import { elevationScale } from './scale'
import { center, specs, workshopKinds, type Building, type Kind } from '../data/game'
import { bounds } from '../simulation/construction'
import type { activity } from '../simulation/citizens'
import type * as T from 'three'

const floors = new WeakMap<Building, number>()
export function floor(b: Building) {
  if (!floors.has(b)) floors.set(b, bounds(b).hi + 0.06)
  return floors.get(b)!
}
export const workshop = (kind: Kind) => workshopKinds.includes(kind)
type Task = NonNullable<ReturnType<typeof activity>>

// Approach each building in its own coordinate system, including diagonal facades.
// Walk around a rear wall via the verge before moving up to the working surface.
export function interact(position: T.Vector3, task: Task, id: number, time: number) {
  const { target: b, approach } = task
  const angle = (b.turn * Math.PI) / 4,
    cs = Math.cos(angle),
    sn = Math.sin(angle)
  const c = center(b)
  const dx = position.x - c.x,
    dz = position.z - c.z
  const px = dx * cs - dz * sn,
    pz = dx * sn + dz * cs
  const { w, d } = specs[b.kind]
  const side = Math.sign(px) || 1,
    lane = ((id % 5) - 2) * 0.145
  let x: number,
    z: number,
    y = floor(b),
    yaw = angle + Math.PI
  let front = true
  switch (b.kind) {
    case 'field':
      x = Math.sin(time * 0.51 + id) * 1.13
      z = 0.18 * Math.sin(time * 0.31)
      yaw = angle + (Math.cos(time * 0.51 + id) > 0 ? 1 : -1) * 1.23
      y += 0.08
      break
    case 'farm':
      x = 0.08
      z = 0.65
      break
    case 'vineyard':
      x = 0.282
      z = 0.54 * Math.sin(time * 0.76 + id)
      yaw = angle - 1.57
      break
    case 'orchard':
      x = 0.35
      z = 0.54
      yaw = angle - 1.63
      break
    case 'pigsty':
    case 'sheepfold':
      x = 0.27 * Math.sin(time * 0.86)
      z = 0.756
      break
    case 'forest':
      x = -0.34
      z = 0.78
      break
    case 'pit':
    case 'mine':
    case 'quarry':
      x = -0.25
      z = 0.836
      break
    case 'well': {
      front = false
      const a = Math.atan2(px, pz) + lane
      x = 0.36 * Math.sin(a)
      z = 0.36 * Math.cos(a)
      yaw += a
      break
    }
    case 'plaza':
    case 'forum':
      front = false
      x = lane * 2
      z = 0.18 + (id % 3) * 0.14
      y += 0.06
      break
    case 'market':
    case 'shop':
      x = lane * 2
      z = 0.79
      break
    case 'temple':
      x = lane
      z = 1.1
      y += 0.26
      break
    case 'theater':
    case 'odeon': {
      if (task.purpose === 'perform') {
        x = lane * 3
        z = -0.67
        y += 0.22
        yaw = angle
        break
      }
      const scale = b.kind === 'theater' ? 1 : 0.49,
        row = (id % 3) + 1
      const a = lane * 3,
        r = (0.61 + (1.12 * row) / (scale === 1 ? 5 : 3)) * scale
      x = Math.sin(a) * r
      z = Math.cos(a) * r - 0.49 * scale
      y += (0.18 + 0.151 * row) * scale
      yaw += a
      break
    }
    case 'tavern':
      x = lane
      z = 0.83
      break
    case 'fort':
      front = false
      x = 0
      z = 0.59
      y += 0.05
      break
    case 'depot':
      x = 0.34
      z = 0.72
      break
    default:
      if (workshop(b.kind)) {
        x =
          b.kind === 'sculptor'
            ? 0.32
            : b.kind === 'bakery'
              ? -0.4
              : b.kind === 'press'
                ? -0.27
                : b.kind === 'smith'
                  ? -0.12
                  : 0
        z = b.kind === 'sculptor' ? 0.86 : b.kind === 'press' || b.kind === 'winery' ? 0.96 : 0.742
      } else {
        front = false
        const f = Math.max(0.01, Math.abs(px) / (w / 2 - 0.045), Math.abs(pz) / (d / 2 - 0.045))
        x = px / f
        z = pz / f
        yaw = task.angle
      }
  }
  y = floor(b) + (y - floor(b)) * elevationScale(b.kind)
  const points = [[px, pz, position.y]]
  if (front && pz < d / 2 - 0.1) {
    if (pz < -d / 2) points.push([side * (w / 2 - 0.05), -d / 2, y])
    points.push([side * (w / 2 - 0.05), d / 2 - 0.035, y])
  }
  if (front && z < d / 2 - 0.4) points.push([x, d / 2 - 0.06, y])
  points.push([x, z, y])
  const u = approach * (points.length - 1)
  const i = Math.min(Math.floor(u), points.length - 2)
  const from = points[i],
    to = points[i + 1]
  const local = (j: number) => from[j] + (to[j] - from[j]) * (u - i)
  position.set(c.x + cs * local(0) + sn * local(1), local(2), c.z + cs * local(1) - sn * local(0))
  return approach === 1 ? yaw : angle + Math.atan2(to[0] - from[0], to[1] - from[1])
}

type Part = (
  x: number,
  y: number,
  z: number,
  width: number,
  h: number,
  d: number,
  pitch?: number,
) => void
// Two instanced parts per tool, using the same body transform as the worker.
export function craft(part: Part, k: Kind, t: number) {
  const swing = Math.sin(t * 5)
  switch (k) {
    case 'weaver':
      part(0.24 * swing, 0.366, 0.21, 0.115, 0.045, 0.041)
      part(0.24 * swing, 0.369, 0.211, 0.056, 0.031, 0.072)
      break
    case 'orchard':
    case 'vineyard':
      part(0.072, 0.35 + 0.132 * swing, 0.123, 0.052, 0.214, 0.052, -0.65)
      part(-0.087, 0.207, 0.142, 0.144, 0.139, 0.148)
      break
    case 'field':
    case 'farm':
      part(0.07, 0.184, 0.174, 0.022, 0.456, 0.025, -0.67 + swing * 0.32)
      part(0.061, 0.116 - 0.035 * swing, 0.335, 0.16, 0.052, 0.047)
      break
    case 'sheepfold':
    case 'pigsty':
      part(0.081, 0.279, 0.113, 0.025, 0.52, 0.023, swing * 0.17)
      part(-0.08, 0.214 + 0.07 * swing, 0.13, 0.136, 0.126, 0.14)
      break
    case 'quarry':
    case 'mine':
    case 'pit':
    case 'forest': {
      const swingAngle = 0.81 + 0.91 * swing
      part(0.073, 0.29, 0.135, 0.026, 0.376, 0.026, swingAngle)
      part(
        0.073,
        0.29 + 0.17 * Math.cos(swingAngle),
        0.135 + 0.17 * Math.sin(swingAngle),
        k === 'forest' ? 0.047 : 0.237,
        0.065,
        k === 'forest' ? 0.144 : 0.06,
        swingAngle,
      )
      break
    }
    case 'carpenter':
      part(0.08, 0.31, 0.16 + 0.082 * swing, 0.032, 0.15, 0.043)
      part(0.08, 0.284, 0.26 + 0.082 * swing, 0.018, 0.056, 0.34)
      break
    case 'potter':
      part(0, 0.202, 0.29, 0.233, 0.038, 0.233)
      part(0, 0.281, 0.29, 0.123 + 0.024 * swing, 0.13 + 0.02 * swing, 0.123)
      break
    case 'goldsmith':
      part(0.043, 0.332, 0.24, 0.024, 0.13, 0.024, -0.9)
      part(0.043, 0.335 + 0.016 * Math.sin(t * 12), 0.256, 0.089, 0.045, 0.045)
      break
    case 'butcher':
      part(0.08, 0.34 + 0.06 * swing, 0.122, 0.035, 0.15, 0.035, -1)
      part(0.08, 0.36 + 0.084 * swing, 0.21, 0.019, 0.123, 0.156, swing * 0.42)
      break
    case 'bakery':
      part(0, 0.35, 0.245 + swing * 0.074, 0.29, 0.035, 0.038)
      part(0, 0.341, 0.245 + swing * 0.074, 0.166, 0.035, 0.118)
      break
    case 'winery':
      part(0.07, 0.362, 0.158, 0.057, 0.183, 0.068, -0.57 + swing * 0.7)
      part(0.07, 0.426, 0.206, 0.11, 0.125, 0.11)
      break
    case 'press':
      part(0.09, 0.29, 0.195, 0.041, 0.44, 0.03, swing * 0.61)
      part(0.09, 0.45, 0.2 + swing * 0.112, 0.077, 0.064, 0.067)
      break
    case 'sculptor':
      part(-0.05, 0.34, 0.175, 0.026, 0.186, 0.025, -0.91)
      part(0.084, 0.447 + 0.085 * swing, 0.163, 0.088, 0.079, 0.084)
      break
    default:
      part(0.068, 0.38 + 0.05 * swing, 0.135, 0.026, 0.212, 0.026, -0.66 + swing * 0.8)
      part(0.068, 0.43 + 0.103 * swing, 0.206, 0.105, 0.067, 0.067, swing)
  }
}
