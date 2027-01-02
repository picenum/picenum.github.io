import { bearers } from './funeral'
import { rank as socialRank } from '../simulation/neighborhood'
import { raider } from '../simulation/raid'
import { figures } from './figures'
import { sexOf } from '../simulation/life'
import { embers } from './embers'
import { platformGrid } from '../simulation/construction'
import { figureScale, driverOffset } from './scale'
import { handcarts } from './handcarts'
import { herds } from './herds'
import { arrivals } from '../simulation/arrivals'
import { craft, floor, interact, workshop } from './interaction'
import * as T from 'three'
import { residents, activity, ritual } from '../simulation/citizens'
import type { World } from '../simulation/world'
import { lineLevel, walkHeight } from './buildings'
import { formation, seconds } from '../simulation/march'
import { services } from '../simulation/services'
import { height } from '../world/terrain'
import { balance, key, type Building } from '../data/game'

const geometry = new T.CylinderGeometry(0.415, 0.5, 1, 6)
const material = new T.MeshStandardMaterial({ roughness: 0.88, flatShading: true })
const maxParts = 3
const tunics = ['#94442d', '#347875', '#e8c680', '#784261', '#f7e4bf', '#607945', '#415574']
export function crowd(w: World) {
  const net = services(w)
  const decks = platformGrid(w.buildings)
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
  const stock = herds(w, people.length)
  const raid = w.incursion
  const first = stock.count + (raid ? 9 : 0)
  const { mesh, draw, shade } = figures(first + net.funerals.size * 2)
  const processions = [...net.funerals].map(([site, rite], i) =>
    bearers(group, site, rite, first + 2 * i, mesh, draw, altitude),
  )
  const scout = new T.Vector3()
  const raiders = new T.Color('#d9b178')
  if (raid) for (let i = 0; i < 9; i++) mesh.setColorAt(stock.count + i, raiders)

  group.add(shade)
  const gear = new T.InstancedMesh(geometry, material, people.length * maxParts)
  gear.frustumCulled = false
  gear.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(gear)
  const palettes: T.Color[][] = []
  const color = new T.Color(),
    body = new T.Matrix4(),
    local = new T.Matrix4(),
    scale = new T.Vector3()
  for (const {
    index,
    person: { job, id, journey, home, mourning },
    uniform,
  } of people) {
    const tones = uniform
      ? ['#57331c', '#dac19b']
      : job?.kind === 'watch'
        ? ['#b06039', '#78bddd', '#9ae3ff']
        : job?.kind === 'temple'
          ? ['#c99341', '#f6d29a']
          : job?.kind === 'goldsmith'
            ? ['#845333', '#e9b23a']
            : ['#934f30', '#bfa272']
    palettes.push([...tones, '#5b3922'].map((t) => new T.Color(t)))
    const cloth =
      job?.kind === 'temple'
        ? '#ffedcb'
        : journey === 'merchant'
          ? '#78266c'
          : job?.kind === 'watch'
            ? '#c94925'
            : job?.kind === 'engineers'
              ? '#196582'
              : socialRank(w.districts[key(home.x, home.z)]) === 1
                ? ['#914c4b', '#345488', '#724982'][id % 3]
                : tunics[id % tunics.length]
    mesh.setColorAt(index, color.set(mourning !== undefined ? '#554455' : cloth))
  }
  const levels = new Map<Building, number>()
  function altitude(b: Building) {
    if (!levels.has(b)) levels.set(b, lineLevel(b) + 0.03)
    return levels.get(b)!
  }
  function move(time: number) {
    effects?.move(time)
    carts.move(time)
    stock.move(draw, time)
    for (const moveBier of processions) moveBier(time)
    if (raid) {
      for (let i = 0; i < 9; i++) {
        const { a, b, t, x, z, angle } = raider(raid, time, i)
        const surface = (p: typeof a) => {
          const tile = net.grid.get(key(p.x, p.z))
          return tile?.kind === 'road'
            ? altitude(tile)
            : (decks.get(key(p.x, p.z)) ?? height(p.x + 0.5, p.z + 0.5)) + 0.03
        }
        scout.set(x + 0.5, surface(a) * (1 - t) + surface(b) * t, z + 0.5)
        draw(
          stock.count + i,
          scout,
          angle,
          12 + (i % 2),
          1 + (Math.floor(time * 6 + i * 0.4) % 4),
          1.08,
        )
      }
    }
    let used = 0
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
              : (decks.get(key(Math.round(f.x), Math.round(f.z))) ??
                  height(position.x, position.z)) + 0.018
      } else if (task) {
        const { a, b, t } = task
        moving = task.moving
        yaw = task.angle
        const lane = uniform ? 0 : ((id % 5) - 2) * 0.068 * Math.sin(Math.PI * t)
        position.set(
          a.x + 0.5 + (b.x - a.x) * t + Math.cos(yaw) * lane,
          walkHeight(a, b, altitude(a), altitude(b), t),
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
      const seated = resting && task.purpose === 'show'
      const acting = resting && task.purpose === 'perform'
      const sacrifice = resting && task.purpose === 'offering' && ritual(time)
      const pouring = resting && task.purpose === 'extinguish'
      const talking = resting && task.purpose === 'talk'
      const shopping = resting && (task.purpose === 'shopping' || task.purpose === 'supplies')
      const selling =
        resting && task.purpose === 'work' && ['shop', 'market'].includes(task.target.kind)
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
        task?.purpose === 'funeral' ||
        task?.purpose === 'perform' ||
        task?.purpose === 'prayer' ||
        task?.purpose === 'show'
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
      const stature = cart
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
      const style =
        (uniform
          ? 6
          : acting
            ? 8
            : age === 'child'
              ? 4
              : age === 'elder'
                ? 2
                : !journey &&
                    !working &&
                    !cart &&
                    socialRank(w.districts[key(person.home.x, person.home.z)]) === 2
                  ? 14
                  : 0) + (sexOf(id) === 'male' ? 1 : 0)
      const pose = seated
        ? 9
        : cart
          ? 5 + Number(stride > 0)
          : moving
            ? 1 + (Math.floor((beat * 2) / Math.PI) % 4)
            : acting ||
                sacrifice ||
                pouring ||
                working ||
                prayer ||
                talking ||
                task?.purpose === 'water'
              ? gesture > 0.125 || (acting && wave > 0)
                ? 8
                : 7
              : carry || shopping || selling
                ? 7
                : 0
      draw(index, position, yaw, style, pose, stature)
      let partIndex = 0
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
        gear.setColorAt(used, palettes[index][partIndex++])
        gear.setMatrixAt(used++, local)
      }
      if (uniform) {
        part(0.081, 0.278, 0.068, 0.011, 0.546, 0.011)
        part(0.081, 0.57, 0.068, 0.026, 0.065, 0.026)
      } else if (!cart && !acting) {
        if (pouring) {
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
        } else if (selling || shopping) {
          part(0.064, 0.31 + 0.016 * wave, 0.177 + 0.044 * wave, 0.104, 0.047, 0.09)
          part(0.064, 0.352 + 0.016 * wave, 0.177 + 0.044 * wave, 0.057, 0.061, 0.053)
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
        }
        if (age === 'elder') part(-0.075, 0.115, 0.067, 0.013, 0.23, 0.013, 0.1)
      }
    }
    // Send only visible tools, including the bucket stream and walking sticks.
    gear.count = used
    if (gear.instanceColor) gear.instanceColor.needsUpdate = true
    gear.instanceMatrix.needsUpdate = true
    shade.instanceMatrix.needsUpdate = true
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
