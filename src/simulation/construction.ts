import { type Building, type Stock, center, linear, specs, resources } from '../data/game'
import { height, bank, rocky, slope, limit, type Point } from '../world/terrain'
export const rules = { maxSlope: 0.38, maxRise: 0.46, shore: 0.85 }

// All line pieces reserve one grid cell. Lots use their rotated rectangle.
export function footprint(b: Building) {
  const { x, z } = center(b),
    { w, d } = specs[b.kind]
  const angle = linear(b.kind) ? 0 : (b.turn * Math.PI) / 4
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const rx = (Math.abs(c) * w + Math.abs(s) * d) / 2,
    rz = (Math.abs(s) * w + Math.abs(c) * d) / 2
  return { x, z, c, s, w, d, rx, rz }
}
export function covers(b: Building, p: Point) {
  const { x, z, c, s, w, d } = footprint(b),
    dx = p.x + 0.5 - x,
    dz = p.z + 0.5 - z
  return Math.abs(dx * c - dz * s) < w / 2 && Math.abs(dx * s + dz * c) < d / 2
}
export function overlaps(a: Building, b: Building) {
  const u = footprint(a),
    v = footprint(b),
    dx = u.x - v.x,
    dz = u.z - v.z
  if (Math.abs(dx) >= u.rx + v.rx - 1e-7 || Math.abs(dz) >= u.rz + v.rz - 1e-7) return false
  const cos = Math.abs(u.c * v.c + u.s * v.s),
    sin = Math.abs(u.c * v.s - u.s * v.c)
  function separated(m: typeof u, n: typeof u) {
    return (
      Math.abs(dx * m.c - dz * m.s) * 2 >= m.w + n.w * cos + n.d * sin - 1e-7 ||
      Math.abs(dx * m.s + dz * m.c) * 2 >= m.d + n.d * cos + n.w * sin - 1e-7
    )
  }
  return !separated(u, v) && !separated(v, u)
}
export function bounds(b: Building) {
  const { x, z, w, d, c, s } = footprint(b)
  let lo = Infinity,
    hi = -Infinity,
    grade = 0,
    shore = Infinity,
    rock = false
  for (let u = -w / 2; u <= w / 2; u += 0.5)
    for (let v = -d / 2; v <= d / 2; v += 0.5) {
      const i = x + c * u + s * v,
        j = z - s * u + c * v
      const h = height(i, j)
      lo = Math.min(lo, h)
      hi = Math.max(hi, h)
      grade = Math.max(grade, slope(i, j))
      shore = Math.min(shore, bank(i, j))
      rock ||= rocky(i, j)
    }
  return { lo, hi, grade, shore, rock }
}
export function validate(
  list: Building[],
  stock: Stock,
  b: Building,
): 'outside' | 'occupied' | 'poor' | 'rock' | 'slope' | 'water' | 'shore' | null {
  const { x, z, rx, rz } = footprint(b)
  if (Math.abs(x) + rx > limit + 1e-7 || Math.abs(z) + rz > limit + 1e-7) return 'outside'
  if (list.some((a) => overlaps(a, b))) return 'occupied'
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
