import { figureScale } from './scale'
import * as T from 'three'
import { key, type Building } from '../data/game'
import type { Resident } from '../simulation/citizens'
import { lineLevel, landing } from './buildings'
import { Kit } from './shapes'

// One frame of reference for axle, shafts and hands, including the two U-turns.
export function cartTrack(route: Building[], phase: number) {
  const points: T.Vector3[] = []
  for (const [i, p] of route.entries()) {
    const current = new T.Vector3(p.x + 0.5, lineLevel(p) + 0.02, p.z + 0.5)
    const prev = points.at(-1)
    if (prev) {
      const edge = landing(route[i - 1], p, current.y - prev.y)
      if (edge !== 0.5)
        points.push(
          prev
            .clone()
            .lerp(current, 0.5)
            .setY(edge ? current.y : prev.y),
        )
    }
    points.push(current)
  }
  const along = [0]
  for (let i = 1; i < points.length; i++)
    along.push(along[i - 1] + points[i].distanceTo(points[i - 1]))
  const length = along.at(-1)!,
    turn = 0.68,
    half = length + turn
  const pos = new T.Vector3(),
    forward = new T.Vector3(),
    back = new T.Vector3()
  function sample(v: T.Vector3, d: number) {
    const i = Math.max(
      1,
      along.findIndex((n) => n >= Math.min(d, length)),
    )
    return v.lerpVectors(points[i - 1], points[i], (d - along[i - 1]) / (along[i] - along[i - 1]))
  }
  return (time: number) => {
    const u = (time * 0.88 + phase) % (2 * half)
    const returning = u >= half
    const leg = u % half,
      travel = Math.min(leg, length)
    const d = returning ? length - travel : travel
    const turnBy = Math.max(0, (leg - length) / turn)
    sample(pos, d)
    sample(forward, Math.min(length, d + 0.19))
    sample(back, Math.max(0, d - 0.19))
    forward.sub(back).normalize()
    const yaw = Math.atan2(forward.x, forward.z) + Math.PI * ((returning ? 1 : 0) + turnBy)
    const slope =
      Math.asin(T.MathUtils.clamp(forward.y, -1, 1)) *
      (returning ? -1 : 1) *
      Math.cos(Math.PI * turnBy)
    const distance = (returning ? length : 0) + travel
    return { pos, yaw, slope, returning, turning: turnBy > 0, distance }
  }
}

export function handcarts(people: Resident[]) {
  const kit = new Kit()
  const drivers = new Map<Building, ReturnType<typeof cartTrack>>()
  for (const { job, haul } of people) {
    if (!job || !haul) continue
    drivers.set(job, cartTrack(haul, Math.abs(key(job.x, job.z) % 73) * 0.041))
    kit.owner = job
    const timber = '#92572c'
    kit.box('#724022', 0, 0.151, 0, 0.32, 0.073, 0.45)
    for (const s of [-1, 1]) {
      kit.box(timber, s * 0.15, 0.219, 0, 0.031, 0.129, 0.45)
      kit.box('#b58050', s * 0.082, 0.198, -0.29, 0.026, 0.031, 0.275, 0, 0.26)
      kit.box(timber, 0, 0.215, s * 0.214, 0.316, 0.124, 0.022)
    }
    kit.log('#46291c', 0, 0.114, 0, 0.042, 0.448, 0.042, 0, 0, Math.PI / 2)
  }
  const fixed = kit.build()
  kit.parts.clear()
  for (const job of drivers.keys()) {
    kit.owner = job
    for (const s of [-1, 1]) {
      kit.log('#503321', s * 0.191, 0, 0, 0.233, 0.044, 0.233, 0, 0, Math.PI / 2)
      kit.log('#ba8547', s * 0.219, 0, 0, 0.063, 0.029, 0.063, 0, 0, Math.PI / 2)
      for (let i = 0; i < 3; i++)
        kit.box('#b5834c', s * 0.215, 0, 0, 0.011, 0.197, 0.016, 0, (Math.PI * i) / 3)
    }
  }
  const wheels = kit.build()
  kit.parts.clear()
  for (const job of drivers.keys()) {
    kit.owner = job
    for (const side of [-1, 1]) {
      if (['forest', 'baths'].includes(job.kind))
        kit.log('#c28c54', side * 0.065, 0.308, 0, 0.119, 0.486, 0.119, 0, Math.PI / 2)
      else if (['carpenter', 'shop', 'weaver'].includes(job.kind))
        kit.box(
          job.kind === 'weaver' ? '#9c4939' : '#bf8251',
          0,
          0.32,
          side * 0.09,
          0.265,
          0.134,
          0.161,
        )
      else
        kit.rock(
          ['quarry', 'mine', 'plaza'].includes(job.kind)
            ? '#aea897'
            : job.kind === 'sheepfold'
              ? '#fff0d4'
              : '#dcbb81',
          0,
          0.305,
          side * 0.092,
          0.25,
          0.185,
          0.24,
        )
    }
  }
  const cargo = kit.build()
  const group = new T.Group()
  group.add(fixed, wheels, cargo)
  const size = new T.Vector3().setScalar(figureScale)
  const root = new T.Matrix4(),
    spin = new T.Matrix4(),
    matrix = new T.Matrix4(),
    empty = new T.Matrix4().makeScale(0, 0, 0)
  const batches = [fixed, wheels, cargo].flatMap((part) =>
    part.children.map((child) => {
      const mesh = child as T.InstancedMesh
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const locals = Array.from({ length: mesh.count }, (_, i) => {
        const local = new T.Matrix4()
        mesh.getMatrixAt(i, local)
        return local
      })
      return { part, mesh, locals }
    }),
  )
  const poses = new Map<Building, ReturnType<ReturnType<typeof cartTrack>>>()
  function move(time: number) {
    for (const [b, sample] of drivers) poses.set(b, sample(time))
    for (const { part, mesh, locals } of batches) {
      let prev: Building | undefined
      locals.forEach((local, i) => {
        const b: Building = mesh.userData.owners[i]
        if (prev !== b) {
          prev = b
          const { pos, yaw, slope, returning, distance } = poses.get(b)!
          root.makeRotationY(yaw).multiply(spin.makeRotationX(-slope)).scale(size).setPosition(pos)
          if (part === wheels)
            root
              .multiply(spin.makeTranslation(0, 0.114, 0))
              .multiply(spin.makeRotationX(distance / (0.114 * figureScale)))
          if (part === cargo && returning) root.copy(empty)
        }
        mesh.setMatrixAt(i, matrix.multiplyMatrices(root, local))
      })
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  return { group, move, poses }
}
