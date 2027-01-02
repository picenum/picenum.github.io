import { altarZ, templeSteps, elevationScale } from './scale'
import { center, specs, workshopKinds, type Building, type Kind } from '../data/game'
import { platform } from './buildings'
import { height } from '../world/terrain'
import type { activity } from '../simulation/citizens'
import type * as T from 'three'

const floors = new WeakMap<Building, number>()
export function floor(b: Building) {
  if (!floors.has(b)) floors.set(b, platform(b) + 0.06)
  return floors.get(b)!
}
export const workshop = (kind: Kind) => workshopKinds.includes(kind)
type Task = NonNullable<ReturnType<typeof activity>>

// Approach each building in its own coordinate system, including diagonal facades.
// Walk around a rear wall via the verge before moving up to the working surface.
export function interact(position: T.Vector3, task: Task, id: number, time: number, level = 1) {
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
  const path: number[][] = []
  const step = (u: number, v: number, h = 0) =>
    path.push([u, v, floor(b) + h * elevationScale(b.kind)])
  const talk = task.purpose === 'talk' && task.partner !== undefined
  const sign = talk && id < task.partner! ? -1 : 1
  switch (b.kind) {
    case 'house': {
      x = 0
      z = level >= 5 ? -0.32 : 0.16
      y += 0.08
      if (task.purpose === 'extinguish' || task.purpose === 'patrol') {
        x = lane
        z = 0.76
        y = floor(b)
        break
      }
      if (level < 4) {
        step(0, 0.84, 0.025)
        step(0, 0.53, 0.065)
        step(0, 0.345, 0.078)
      }
      if (level === 4 && id % 2) {
        x = -0.533
        step(x, 0.96)
        for (let i = 0; i < 8; i++) step(x, 0.895 - i * 0.079, 0.103 + 0.071 * i - 0.045)
        z = 0.175
        y = floor(b) + 0.655
      } else if (level >= 5) {
        step(0, 0.72)
        step(0.337, 0.57)
        step(0.337, -0.096)
      }
      break
    }
    case 'baths':
      step(0, 1.38, 0.06)
      step(0, 1.21, 0.09)
      x = lane
      z = 0.961
      y += 0.086
      break
    case 'school':
    case 'library':
    case 'clinic':
    case 'actors':
      x = 0
      z = 0.21
      y += 0.06
      if (b.kind === 'school' && task.purpose === 'study') {
        z = 0.1753 + 0.242 * (id % 3)
        x = id % 2 ? 0.41 : -0.41
        step(0, z)
        y += 0.1
      }
      break
    case 'store':
    case 'granary':
      x = 0
      z = 0.562
      y += 0.06
      break
    case 'shrine':
      x = 0
      z = 0.35
      y += 0.13
      break
    case 'watch':
    case 'engineers':
    case 'barracks':
      x = 0
      z = 0.264
      y += 0.06
      if (b.kind === 'watch') {
        step(0.312, 0.8)
        step(0.312, 0.298)
      } else {
        step(-0.74, 0.81)
        step(-0.74, 0.265)
      }
      break
    case 'field':
      x = Math.sin(time * 0.51 + id) * 1.13
      z = 0.18 * Math.sin(time * 0.31)
      yaw = angle + (Math.cos(time * 0.51 + id) > 0 ? 1 : -1) * 1.23
      y += 0.08
      break
    case 'farm':
      x = -0.45
      z = 0.457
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
      x = 0.438 * Math.sin(a)
      z = 0.438 * Math.cos(a)
      yaw += a
      break
    }
    case 'plaza':
    case 'forum':
      front = b.kind === 'forum'
      x = talk ? sign * 0.157 : lane * 2
      z = b.kind === 'forum' ? 1.16 : 0.18 + (Math.min(id, task.partner ?? id) % 3) * 0.27
      if (talk) yaw = angle - (sign * Math.PI) / 2
      y += 0.06
      break
    case 'market':
    case 'shop':
      if (task.purpose === 'work') {
        // Walk round the counter and face the customer from the stall.
        const aisle = id % 2 ? -0.89 : 0.89
        step(aisle, 0.83)
        step(aisle, 0.036)
        x = id % 2 ? -0.265 : 0.265
        z = 0.067
        yaw = angle
        break
      }
      x = talk ? sign * 0.139 + ((Math.min(id, task.partner!) % 3) - 1) * 0.414 : lane * 2
      z = talk ? 0.883 : 0.733
      if (talk) yaw = angle - (sign * Math.PI) / 2
      break
    case 'temple': {
      const offering = task.purpose === 'offering'
      const aisle = offering ? -0.22 : (id % 2 ? -1 : 1) * 0.4
      step(aisle, 1.48)
      for (const { front, top } of templeSteps) {
        if (offering && front <= altarZ) break
        step(aisle, front - 0.03, top - 0.03)
      }
      x = offering ? aisle : task.purpose === 'work' ? 0 : aisle + lane * 0.4
      z = offering ? altarZ : task.purpose === 'work' ? 0.269 : 0.94
      if (offering) yaw = angle + Math.PI / 2
      if (task.purpose === 'work') step(aisle, 0.58, 0.325)
      y += offering ? 0.2 : 0.325
      break
    }
    case 'theater':
    case 'odeon': {
      const scale = b.kind === 'theater' ? 1 : 0.49
      if (task.purpose === 'work') {
        x = id % 2 ? 1.872 * scale : -1.872 * scale
        z = (0.24 + (id % 3) * 0.412) * scale
        yaw += id % 2 ? Math.PI / 2 : -Math.PI / 2
        break
      }
      const seat = task.seat ?? id
      const aisle = seat % 2 ? 1 : -1
      // The entrances flank the stage. Climb the aisle and follow a row
      // along its arc instead of walking through the tiers.
      step(aisle * 1.918 * scale, 1.39 * scale)
      step(aisle * 1.918 * scale, -0.457 * scale)
      if (task.purpose === 'perform') {
        step(aisle * 1.79 * scale, -0.69 * scale, 0.115 * scale)
        step(aisle * 1.55 * scale, -0.69 * scale, 0.21 * scale)
        x = aisle * (0.47 + 0.19 * Math.sin(time * 1.18)) * scale
        z = -0.67 * scale
        y += 0.21 * scale
        yaw = angle - aisle * 0.48
        break
      }
      const row = b.kind === 'theater' ? 1 + (Math.floor(seat / 5) % 4) : 1 + (seat % 3)
      const at = (i: number, j: number) => {
        const a = (i * Math.PI) / 13,
          r = (0.61 + (1.12 * j) / (scale === 1 ? 5 : 3)) * scale
        return {
          u: Math.sin(a) * r,
          v: Math.cos(a) * r - 0.49 * scale,
          h: (0.15 + 0.151 * j) * scale,
        }
      }
      step(aisle * 0.41 * scale, -0.445 * scale)
      for (let j = 0; j <= row; j++) {
        const { u, v, h } = at(aisle * 5, j)
        step(u, v, h)
      }
      const col = ((seat % 5) - 2) * 2
      for (let i = aisle * 5; i !== col; i -= aisle) {
        const { u, v, h } = at(i, row)
        step(u, v, h)
      }
      const spot = at(col, row)
      x = spot.u
      z = spot.v
      y += spot.h
      yaw += (col * Math.PI) / 13
      break
    }
    case 'tavern':
      x = lane
      z = 0.83
      break
    case 'fort':
      x = 0
      z = 0.59
      y += 0.05
      break
    case 'depot':
      x = -0.52
      z = 0.476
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
    if (pz < -d / 2) points.push([side * (w / 2 - 0.05), -d / 2, floor(b)])
    points.push([side * (w / 2 - 0.05), d / 2 - 0.035, floor(b)])
  }
  if (front) {
    points.push([path[0]?.[0] ?? x, d / 2 - 0.045, floor(b)])
    points.push(...path)
  }
  points.push([x, z, y])
  const lengths = points
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]))
  let remaining = approach * lengths.reduce((sum, n) => sum + n, 0),
    i = 0
  while (i < lengths.length - 1 && remaining > lengths[i]) remaining -= lengths[i++]
  const from = points[i],
    to = points[i + 1]
  const fraction = lengths[i] ? remaining / lengths[i] : 1
  const local = (j: number) => from[j] + (to[j] - from[j]) * fraction
  position.set(c.x + cs * local(0) + sn * local(1), local(2), c.z + cs * local(1) - sn * local(0))
  if ((b.kind === 'field' && b.deck === undefined) || b.kind === 'theater')
    position.y = Math.max(
      b.kind === 'field' ? -Infinity : position.y,
      height(position.x, position.z) + (b.kind === 'field' ? 0.085 : 0.03),
    )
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
