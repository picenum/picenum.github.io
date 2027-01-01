import { embers } from './embers'
import { rules } from '../simulation/construction'
import { figureScale, driverOffset } from './scale'
import { handcarts } from './handcarts'
import { herds } from './herds'
import { arrivals } from '../simulation/arrivals'
import { craft, floor, interact, workshop } from './interaction'
import * as T from 'three'
import { residents, activity, ritual } from '../simulation/citizens'
import type { World } from '../simulation/world'
import { lineLevel } from './buildings'
import { formation, seconds } from '../simulation/march'
import { services } from '../simulation/services'
import { height } from '../world/terrain'
import { balance, key, type Building } from '../data/game'

const cloth = ['#9d3625', '#3c7976', '#e8c680', '#794467', '#faf0d0', '#57723d', '#36547b']
const skin = ['#ca8959', '#e9b18a', '#996140']
const geometry = new T.CylinderGeometry(0.415, 0.5, 1, 6)
const material = new T.MeshStandardMaterial({ roughness: 0.88, flatShading: true })
const parts = 16
export function crowd(w: World) {
  const net = services(w)
  const people = [...residents(w), ...arrivals(w)].map((person, index) => ({
    index,
    uniform:
      person.rank !== undefined || person.job?.kind === 'tower' || person.journey === 'recruit',
    person,
    position: new T.Vector3(),
    unit: person.rank !== undefined ? person.job : undefined,
  }))
  const carts = handcarts(people.map((p) => p.person))
  const effects = embers(net)
  const group = new T.Group()
  group.add(carts.group)
  if (effects) group.add(effects.mesh)
  const stock = herds(w, people.length * parts)
  const mesh = new T.InstancedMesh(geometry, material, stock.count)
  stock.paint(mesh)
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const color = new T.Color(),
    body = new T.Matrix4(),
    local = new T.Matrix4(),
    scale = new T.Vector3()
  for (const {
    person: { id, job, age, journey },
    uniform: unit,
    index,
  } of people) {
    const shirt =
      job?.kind === 'temple'
        ? '#f6ead1'
        : job?.kind === 'actors'
          ? id % 2
            ? '#8b2f3c'
            : '#254c60'
          : journey === 'merchant'
            ? '#772c70'
            : unit
              ? '#922920'
              : job?.kind === 'watch'
                ? '#d7611d'
                : job?.kind === 'engineers'
                  ? '#155869'
                  : cloth[id % cloth.length]
    const face = skin[id % skin.length]
    const bronze = '#c5924d',
      hair = age === 'elder' ? '#e1d7c8' : id % 3 ? '#3e2b23' : '#925d35'
    const colors = [
      shirt,
      unit ? '#777671' : shirt,
      face,
      unit ? bronze : hair,
      '#64351c',
      face,
      '#5d3828',
      face,
      face,
      '#5d3828',
      face,
      unit ? '#a2221e' : hair,
      unit ? bronze : face,
      unit ? '#763c1e' : '#bf7339',
      unit
        ? '#ded6bc'
        : job && workshop(job.kind)
          ? job.kind === 'goldsmith'
            ? '#ffcf47'
            : job.kind === 'potter'
              ? '#ab452a'
              : '#aaaba2'
          : '#edb75d',
      unit ? '#b83019' : shirt,
    ]
    if (job?.kind === 'actors') {
      colors[12] = '#ffe3ac'
      colors[13] = '#42251b'
      colors[14] = '#42251b'
      colors[15] = '#42251b'
    }
    if (job?.kind === 'watch') colors[15] = '#64bace'
    colors.forEach((c, i) => mesh.setColorAt(index * parts + i, color.set(c)))
  }
  const levels = new Map<Building, number>()
  function altitude(b: Building) {
    if (!levels.has(b)) levels.set(b, lineLevel(b) + 0.03)
    return levels.get(b)!
  }
  function move(time: number) {
    effects?.move(time)
    carts.move(time)
    stock.move(mesh, time)
    for (const { person, unit, position, index, uniform } of people) {
      const { id, job, age, journey } = person
      const cart = job && person.haul ? carts.poses.get(job) : undefined
      const task = activity(person, journey ? time - (w.cycle * balance.stepMs) / 1000 : time)
      let yaw = 0,
        moving = false
      if (cart) {
        yaw = cart.yaw
        moving = true
        position.copy(cart.pos)
        position.x -= driverOffset * Math.sin(yaw) * Math.cos(cart.slope)
        position.z -= driverOffset * Math.cos(yaw) * Math.cos(cart.slope)
        position.y -= driverOffset * Math.sin(cart.slope)
      } else if (unit) {
        const rank = person.rank!
        const f = formation(w, unit, net.access(unit)[0], time)
        moving = f.moving
        yaw = f.angle
        const tile = net.grid.get(key(Math.round(f.x), Math.round(f.z)))
        const spacing = tile === unit ? 0.257 : tile?.gate || tile?.span ? 0.137 : 0.201
        const dx = ((rank % 4) - 1.5) * spacing,
          dz = (Math.floor(rank / 4) - 1.5) * 0.216
        position.x = f.x + 0.5 + dx * Math.cos(yaw) + dz * Math.sin(yaw)
        position.z = f.z + 0.5 - dx * Math.sin(yaw) + dz * Math.cos(yaw)
        position.y =
          tile === unit
            ? floor(unit) + 0.064
            : tile?.kind === 'road'
              ? altitude(tile)
              : height(position.x, position.z) + 0.018
      } else if (task) {
        const { a, b, t } = task
        moving = task.moving
        yaw = task.angle
        const lane = uniform ? 0 : ((id % 5) - 2) * 0.068 * Math.sin(Math.PI * t)
        const rise = altitude(b) - altitude(a)
        const steps = Math.ceil(Math.abs(rise) / 0.075)
        const grade = Math.abs(rise) > rules.stairs * Math.hypot(b.x - a.x, b.z - a.z)
        const along = grade ? (Math.floor(t * steps) + 0.5) / steps : t
        position.set(
          a.x + 0.5 + (b.x - a.x) * t + Math.cos(yaw) * lane,
          altitude(a) + rise * along,
          a.z + 0.5 + (b.z - a.z) * t - Math.sin(yaw) * lane,
        )
        if (task.purpose === 'wall') position.y += 0.843
        else if (task.approach > 0) {
          yaw = interact(position, task, id, time, net.levels.get(task.target))
          if (task.approach < 1) {
            moving = true
            if (task.returning) yaw += Math.PI
          }
        }
      }
      const resting = task?.approach === 1
      const seated =
        resting &&
        (task.purpose === 'show' || (task.purpose === 'study' && task.target.kind === 'school'))
      const acting = resting && task.purpose === 'perform'
      const sacrifice = resting && task.purpose === 'offering' && ritual(time)
      const pouring = resting && task.purpose === 'extinguish'
      const talking = resting && task.purpose === 'talk'
      const working =
        job &&
        task?.purpose === 'work' &&
        task.approach === 1 &&
        workshop(job.kind) &&
        !net.blocked.has(job)
      const beat =
        cart && !cart.turning
          ? (cart.distance * 19) / figureScale
          : time * (unit ? 10 : 8) + (unit ? 0 : id)
      const stride = moving ? Math.sin(beat) * 0.047 : 0
      const wave = Math.sin(time * 3 + id)
      const prayer =
        task?.purpose === 'perform' || task?.purpose === 'prayer' || task?.purpose === 'show'
      const patrol = task?.purpose === 'patrol'
      const jar = task?.carrying === 'water' || task?.purpose === 'extinguish'
      const carry =
        journey === 'merchant' ||
        journey === 'settler' ||
        jar ||
        task?.carrying === 'supplies' ||
        task?.carrying === 'shopping' ||
        patrol
      const gesture = seated
        ? 0.035 + 0.023 * wave
        : pouring || sacrifice
          ? 0.176 + 0.056 * wave
          : talking
            ? 0.072 + 0.06 * wave
            : working
              ? 0.112 + 0.04 * Math.sin(time * (job.kind === 'goldsmith' ? 12 : 5))
              : moving
                ? 0
                : prayer
                  ? 0.12 + 0.06 * wave
                  : task?.purpose === 'water'
                    ? 0.173 + 0.056 * wave
                    : 0.035 + 0.028 * wave
      const bob = seated ? -0.092 : moving ? Math.abs(stride) * 0.21 : wave * 0.004
      const stature = person.toddler
        ? 0.41
        : cart
          ? 1
          : age === 'child'
            ? 0.64
            : age === 'elder'
              ? 0.91
              : uniform
                ? 1.05
                : 0.95 + (id % 4) * 0.03
      body
        .makeRotationY(yaw)
        .scale(scale.setScalar(stature * figureScale))
        .setPosition(position)
      if (cart) body.multiply(local.makeRotationX(-cart.slope))
      let n = index * parts
      function part(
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
          .setPosition(x, y + bob, z)
          .premultiply(body)
        mesh.setMatrixAt(n++, local)
      }
      const long = acting || sacrifice || (!uniform && !job && id % 2 === 0)
      part(0, long ? 0.137 : 0.177, 0, 0.165, long ? 0.172 : 0.092, 0.138)
      part(
        0,
        0.255,
        0,
        0.151,
        0.118,
        0.117,
        age === 'elder' ? 0.215 : task?.purpose === 'water' && !moving ? 0.42 : working ? 0.15 : 0,
      )
      part(0, 0.357, age === 'elder' ? 0.032 : 0.008, 0.097, 0.101, 0.1)
      part(
        0,
        0.399,
        age === 'elder' ? 0.025 : -0.002,
        journey === 'merchant' ? 0.215 : uniform ? 0.137 : 0.118,
        uniform ? 0.065 : 0.047,
        journey === 'merchant' ? 0.2 : 0.123,
      )
      part(0, 0.218, 0, 0.158, 0.024, 0.134)
      for (const sign of [-1, 1]) {
        if (seated) {
          part(sign * 0.039, 0.135, 0.052, 0.045, 0.123, 0.055, Math.PI / 2)
          part(sign * 0.039, 0.084, 0.106, 0.049, 0.121, 0.053)
        } else {
          part(sign * 0.039, 0.087, sign * stride * 0.58, 0.045, 0.147, 0.058, -sign * stride * 8)
          part(
            sign * 0.039,
            0.02 + Math.max(0, sign * stride * 0.22),
            sign * stride + 0.012,
            0.052,
            0.04,
            0.092,
          )
        }
        if (cart) {
          part(sign * 0.081, 0.25, 0.074, 0.044, 0.177, 0.043, -1.15)
          continue
        }
        const reach = acting
          ? 0.135 + sign * 0.09 * wave
          : uniform
            ? 0.048
            : !moving
              ? gesture
              : carry && sign > 0
                ? 0.05
                : 0
        part(
          sign * 0.08,
          0.232 + reach * 0.49,
          -sign * stride * 0.48 + reach * 0.61,
          0.042,
          0.14,
          0.045,
          sign * stride * 7 - reach * 10,
        )
      }
      if (uniform) {
        part(-0.077, 0.23, 0.082, 0.14, 0.216, 0.047)
        part(-0.077, 0.23, 0.111, 0.044, 0.052, 0.035)
        part(0.102, 0.336, 0.05, 0.016, 0.65, 0.016)
        part(0.102, 0.685, 0.05, 0.035, 0.086, 0.036)
        part(0, 0.43, 0, 0.041, 0.046, 0.078)
      } else {
        part(0, 0.366, -0.041, long ? 0.102 : 0.081, long ? 0.13 : 0.052, 0.048)
        if (acting) {
          part(0, 0.357, 0.063, 0.127, 0.139, 0.043)
          for (const side of [-1, 1]) part(side * 0.028, 0.378, 0.083, 0.028, 0.018, 0.014)
          part(0, 0.324, 0.083, 0.038, 0.021 + wave * 0.013, 0.014)
          continue
        }
        part(0, 0.354, 0.058, 0.022, 0.031, 0.024)
        if (cart) {
          for (const side of [-1, 1]) part(side * 0.082, 0.229, 0.127, 0.046, 0.048, 0.058)
        } else if (pouring) {
          const u = (time * 1.72 + id * 0.13) % 1
          part(0.055, 0.39, 0.146, 0.13, 0.175, 0.135, 1.52 + wave * 0.5)
          part(0.055, 0.392, 0.236, 0.145, 0.019, 0.145, 1.52)
          part(
            0.055,
            0.39 + u * (0.66 - u * 0.77),
            0.237 + u * 0.62,
            0.041,
            0.146,
            0.046,
            0.9 + u * 1.64,
          )
          continue
        } else if (sacrifice) {
          part(0, 0.395 + 0.04 * wave, 0.169, 0.216, 0.039, 0.207)
          part(0, 0.435 + 0.04 * wave, 0.169, 0.121, 0.063, 0.126)
        } else if (working) craft(part, job.kind, time)
        else if (journey === 'settler' || journey === 'merchant') {
          part(0, 0.239, -0.107, 0.194, 0.193, 0.123)
          part(0.09, 0.26, 0.085, 0.018, 0.5, 0.018, 0.06)
        } else if (!moving && task?.purpose === 'water') {
          part(0.06, 0.434 + wave * 0.059, 0.109, 0.106, 0.133, 0.105, -0.38)
          part(0.06, 0.491 + wave * 0.059, 0.088, 0.062, 0.047, 0.061)
        } else if (!moving && task?.purpose === 'meal') {
          part(0.08, 0.285 + wave * 0.06, 0.102, 0.069, 0.089, 0.073, 0.22 * wave)
          part(0.08, 0.32 + wave * 0.06, 0.111, 0.075, 0.026, 0.076)
        } else if (carry) {
          part(0.097, 0.181 + gesture, 0.092, 0.1, jar ? 0.124 : 0.078, 0.104)
          part(0.097, 0.24 + gesture, 0.092, jar ? 0.047 : 0.113, 0.035, jar ? 0.047 : 0.108)
        } else {
          part(0, 0.325, 0, 0.052, 0.058, 0.052)
          part(0, 0.223, 0.064, 0.03, 0.021, 0.022)
        }
        if (age === 'elder') part(-0.091, 0.115, 0.096, 0.018, 0.238, 0.018, 0.1)
        else part(-0.052, 0.267, 0.044, 0.042, 0.116, 0.044, -0.19)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  move(seconds(w))
  function pick(ray: T.Ray, limit: number) {
    let best = Infinity,
      found: number | Building | undefined
    const point = new T.Vector3()
    for (const p of people) {
      point.copy(p.position)
      point.y += 0.21 * figureScale
      const depth = point.distanceTo(ray.origin)
      const delta = ray.distanceToPoint(point)
      if (depth < limit + 0.14 && delta < Math.min(0.33, 0.145 + depth * 0.006) && delta < best) {
        best = delta
        found = p.person.journey ? p.person.home : (p.unit ?? p.person.id)
      }
    }
    return found
  }
  return { mesh, move, pick, group }
}
