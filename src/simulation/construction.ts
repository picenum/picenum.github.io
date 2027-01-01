import { steps, type Building, type Treasury, center, linear, specs } from '../data/game'
import { height, bank, slope, limit, type Point } from '../world/terrain'
export const rules = {
  maxSlope: 0.72,
  levelGrade: 0.28,
  levelRise: 0.55,
  stairs: 0.18,
  shore: 0.85,
}

// All line pieces reserve one grid cell. Lots use their rotated rectangle.
export function footprint(b: Building) {
  const { x, z } = center(b),
    { w, d } = b.legacy ? { w: 2, d: 2 } : specs[b.kind]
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
    shore = Infinity
  for (let u = -w / 2; u <= w / 2; u += 0.5)
    for (let v = -d / 2; v <= d / 2; v += 0.5) {
      const i = x + c * u + s * v,
        j = z - s * u + c * v
      const h = height(i, j)
      lo = Math.min(lo, h)
      hi = Math.max(hi, h)
      grade = Math.max(grade, slope(i, j))
      shore = Math.min(shore, bank(i, j))
    }
  return { lo, hi, grade, shore }
}
export function needsSupport(b: Building, site = bounds(b)) {
  return !linear(b.kind) && (site.grade > rules.levelGrade || site.hi - site.lo > rules.levelRise)
}
export function price(b: Building) {
  if (b.support !== 'base') return specs[b.kind].cost
  const { w, d } = specs[b.kind]
  const { hi, lo } = bounds(b)
  return Math.ceil(w * d * (3 + 6 * (hi - lo)))
}
export function proposal(b: Building, list: Building[]): Building {
  if (b.kind === 'plaza' || b.kind === 'tower') return { ...b, turn: 0 }
  if (linear(b.kind)) return b
  const site = bounds(b)
  if (checkSite(site) || !needsSupport(b, site)) return b
  const finished: Building = { ...b, support: 'built' }
  return list.some((a) => matchingBase(a, finished)) ? finished : { ...b, support: 'base' }
}
function matchingBase(a: Building, b: Building) {
  return (
    b.support === 'built' &&
    a.support === 'base' &&
    a.kind === b.kind &&
    a.x === b.x &&
    a.z === b.z &&
    a.turn === b.turn
  )
}
export function validate(
  list: Building[],
  stock: Treasury,
  b: Building,
):
  | 'outside'
  | 'occupied'
  | 'poor'
  | 'foundationRequired'
  | 'slope'
  | 'water'
  | 'shore'
  | 'needsWall'
  | 'needsJunction'
  | null {
  if (b.kind === 'tower' || b.kind === 'plaza') {
    if (Math.min(b.x, b.z) < -limit || Math.max(b.x, b.z) + specs[b.kind].w > limit)
      return 'outside'
    const existing = list.filter((a) => overlaps(a, b))
    if (b.turn !== 0) return b.kind === 'tower' ? 'needsWall' : 'needsJunction'
    if (b.kind === 'tower') {
      if (existing.length !== 1 || existing[0].kind !== 'wall') return 'needsWall'
    } else {
      const roads = new Set(existing.map((a) => [a.x - b.x - 1, a.z - b.z - 1].join()))
      if (
        existing.some((a) => a.kind !== 'road' || a.gate || a.span) ||
        !roads.has('0,0') ||
        steps
          .slice(0, 4)
          .filter(([dx, dz]) => roads.has([dx, dz].join()) && roads.has([-dx, -dz].join())).length <
          2
      )
        return 'needsJunction'
      const site = bounds(b)
      if (checkSite(site) || needsSupport(b, site)) return 'needsJunction'
    }
    return stock.gold < price(b) ? 'poor' : null
  }
  const { x, z, rx, rz } = footprint(b)
  if (Math.abs(x) + rx > limit + 1e-7 || Math.abs(z) + rz > limit + 1e-7) return 'outside'
  if (list.some((a) => overlaps(a, b) && !matchingBase(a, b))) return 'occupied'
  const site = bounds(b)
  const terrainIssue = checkSite(site)
  if (terrainIssue) return terrainIssue
  if (b.support === 'built' && !list.some((a) => matchingBase(a, b))) return 'foundationRequired'
  if (!b.support && needsSupport(b, site)) return 'foundationRequired'
  if (stock.gold < price(b)) return 'poor'
  return null
}
export function checkSite({ grade, shore }: ReturnType<typeof bounds>) {
  if (shore <= 0) return 'water'
  if (shore < rules.shore) return 'shore'
  if (grade > rules.maxSlope) return 'slope'
  return null
}
export function place(list: Building[], stock: Treasury, b: Building) {
  if (validate(list, stock, b)) return false
  stock.gold -= price(b)
  if (b.kind === 'tower' || b.kind === 'plaza') {
    const old = list.filter((a) => overlaps(a, b))
    for (const a of old) list.splice(list.indexOf(a), 1)
    if (b.kind === 'plaza') {
      const paving: Building[] = []
      const pavement = bounds(b).hi + 0.096
      for (let x = b.x; x < b.x + 3; x++)
        for (let z = b.z; z < b.z + 3; z++) {
          const road = old.find((a) => a.x === x && a.z === z)
          paving.push({ kind: 'road', pavement, x, z, turn: road?.turn ?? 0, restored: !!road })
        }
      list.push({ ...b, paving })
    } else list.push({ ...b, turn: 0 })
    return true
  }
  const index = list.findIndex((a) => matchingBase(a, b))
  if (index >= 0) list[index] = b
  else list.push(b)
  return true
}
