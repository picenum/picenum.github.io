import { type Building, type Stock, size, specs, resources } from '../data/game'
import { height, bank, rocky, slope, limit, type Point } from '../world/terrain'
export const rules = { maxSlope: 0.38, maxRise: 0.46, shore: 0.85 }
export function covers(b: Building, p: Point) {
  const { w, d } = size(b)
  return p.x >= b.x && p.x < b.x + w && p.z >= b.z && p.z < b.z + d
}
export function bounds(b: Building) {
  const { x, z } = b,
    { w, d } = size(b)
  let lo = Infinity,
    hi = -Infinity,
    grade = 0,
    shore = Infinity,
    rock = false
  for (let i = x; i <= x + w; i += 0.5)
    for (let j = z; j <= z + d; j += 0.5) {
      const h = height(i, j)
      lo = Math.min(lo, h)
      hi = Math.max(hi, h)
      grade = Math.max(grade, slope(i, j))
      shore = Math.min(shore, bank(i, j))
      rock ||= rocky(i, j)
    }
  return { lo, hi, grade, shore, rock }
}
export function validate(list: Building[], stock: Stock, b: Building) {
  const { x, z } = b,
    { w, d } = size(b)
  if (x < -limit || z < -limit || x + w > limit || z + d > limit) return 'outside'
  if (
    list.some((a) => {
      const s = size(a)
      return x < a.x + s.w && x + w > a.x && z < a.z + s.d && z + d > a.z
    })
  )
    return 'occupied'
  const terrainIssue = checkSite(bounds(b), b.kind)
  if (terrainIssue) return terrainIssue
  if (resources.some((k) => stock[k] < specs[b.kind].cost[k])) return 'poor'
  return null
}
export function checkSite(
  { lo, hi, grade, shore, rock }: ReturnType<typeof bounds>,
  kind: Building['kind'],
) {
  if (shore <= 0) return 'water'
  if (shore < rules.shore) return 'shore'
  if (grade > rules.maxSlope || hi - lo > rules.maxRise) return 'slope'
  if (rock && kind !== 'quarry') return 'rock'
  return null
}
export function place(list: Building[], stock: Stock, b: Building) {
  if (validate(list, stock, b)) return false
  for (const k of resources) stock[k] -= specs[b.kind].cost[k]
  list.push(b)
  return true
}
