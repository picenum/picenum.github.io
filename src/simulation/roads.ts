import { type Building, type Stock } from '../data/game'
import { place, validate } from './construction'
import { type Point } from '../world/terrain'
export function roadPlan(start: Point, end: Point, turn = 0): Building[] {
  const points: Point[] = []
  let x = start.x,
    z = start.z
  const dx = Math.abs(end.x - x),
    dz = Math.abs(end.z - z)
  const sx = x < end.x ? 1 : -1,
    sz = z < end.z ? 1 : -1
  let error = dx - dz
  while (points.length < 301) {
    points.push({ x, z })
    if (x === end.x && z === end.z) break
    const e = error * 2
    if (e > -dz) {
      error -= dz
      x += sx
    }
    if (e < dx) {
      error += dx
      z += sz
    }
  }
  return points.map((p, i) => {
    const next = points[Math.min(i + 1, points.length - 1)],
      prev = points[Math.max(0, i - 1)]
    const a = next.x - p.x || p.x - prev.x,
      b = next.z - p.z || p.z - prev.z
    return {
      kind: 'road',
      ...p,
      turn: a && b ? (Math.sign(a) === Math.sign(b) ? 1 : 3) : turn % 2 ? 0 : turn,
    }
  })
}
export function roadIssue(list: Building[], stock: Stock, route: Building[]) {
  if (route.length > 80) return 'outside'
  const buildings = [...list],
    resources = { ...stock }
  for (const b of route) {
    const issue = validate(buildings, resources, b)
    if (issue) return issue
    place(buildings, resources, b)
  }
  return null
}
export function placeRoads(list: Building[], stock: Stock, route: Building[]) {
  if (roadIssue(list, stock, route)) return false
  for (const b of route) place(list, stock, b)
  return true
}
