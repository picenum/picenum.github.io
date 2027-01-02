import { key, steps, type Building, type Treasury, center, size, linear, specs } from '../data/game'
import { height, bank, slope, limit, cellMeters, surveyScale, type Point } from '../world/terrain'
export const rules = {
  rockGrade: 0.72,
  levelGrade: 0.28,
  levelRise: 0.55 / surveyScale,
  stairs: 0.38,
  roadRadius: 0.355,
  terraceMeters: 18,
  theaterRise: 0.36,
  shore: 0.85 / surveyScale,
}

// All line pieces reserve one grid cell. Lots use their rotated rectangle.
export function footprint(b: Building) {
  const { x, z } = center(b),
    { w, d } = b.kind === 'terrace' ? size(b) : specs[b.kind]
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
export const obliqueLot = (b: Building) => !linear(b.kind) && b.turn % 2 === 1
function ordinaryRoad(b: Building) {
  return b.kind === 'road' && !b.gate && !b.span && b.pavement === undefined
}
// The round junction occupies only the road width, not the four corners
// of its grid square. Clamp its centre to the lot in the lot's local frame.
function touchesRoad(lot: Building, road: Building) {
  const { x, z, c, s, w, d } = footprint(lot)
  const dx = road.x + 0.5 - x,
    dz = road.z + 0.5 - z
  const side = Math.max(0, Math.abs(dx * c - dz * s) - w / 2)
  const front = Math.max(0, Math.abs(dx * s + dz * c) - d / 2)
  return side * side + front * front < rules.roadRadius ** 2 - 1e-7
}
export function overlaps(a: Building, b: Building) {
  if ((a.kind === 'terrace') !== (b.kind === 'terrace')) return false
  if (obliqueLot(a) && ordinaryRoad(b)) return touchesRoad(a, b)
  if (obliqueLot(b) && ordinaryRoad(a)) return touchesRoad(b, a)
  return intersects(footprint(a), footprint(b))
}
function intersects(u: ReturnType<typeof footprint>, v: ReturnType<typeof footprint>) {
  const dx = u.x - v.x,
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
// Two clear nodes can straddle the tip of a rotated building. Check the
// actual strip between them too. On a diagonal its axes coincide with the
// lot axes and the two endpoint tests cover the full width of a 1+ cell lot.
export function cutsTip(lot: Building, a: Point, b: Point) {
  const side = a.x === b.x ? rules.roadRadius : 0.5
  const front = a.z === b.z ? rules.roadRadius : 0.5
  return intersects(footprint(lot), {
    x: (a.x + b.x + 1) / 2,
    z: (a.z + b.z + 1) / 2,
    c: 1,
    s: 0,
    w: 2 * side,
    d: 2 * front,
    rx: side,
    rz: front,
  })
}
export function obstructsRoad(list: Building[], b: Building) {
  if (!obliqueLot(b) && !ordinaryRoad(b)) return false
  const near = list.filter((o) => Math.abs(o.x - b.x) <= 6 && Math.abs(o.z - b.z) <= 6)
  const roads = near.filter(ordinaryRoad)
  const lots = obliqueLot(b) ? [b] : near.filter(obliqueLot)
  if (!lots.length) return false
  for (const a of obliqueLot(b) ? roads : [b]) {
    for (const r of roads) {
      if (Math.abs(r.x - a.x) + Math.abs(r.z - a.z) !== 1) continue
      if (lots.some((lot) => cutsTip(lot, a, r))) return true
    }
  }
  return false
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
export function hillside(b: Building) {
  const { x, z, c, s } = footprint(b)
  // The cavea is behind the stage along the local positive Z axis.
  const row = (v: number) =>
    [-1, 0, 1].reduce((h, u) => h + height(x + u * c + v * s, z - u * s + v * c), 0) / 3
  return row(1.45) - row(-0.9) >= rules.theaterRise
}
function steep(site: ReturnType<typeof bounds>) {
  return site.grade > rules.levelGrade || site.hi - site.lo > rules.levelRise
}
export function slopeLot(b: Building, site = bounds(b)) {
  return (
    !linear(b.kind) &&
    !['terrace', 'field', 'theater', 'tower', 'plaza', 'gate', 'bridge'].includes(b.kind) &&
    steep(site)
  )
}
// The platform and the upper layer have separate lifetimes. No ground
// modification or price is implicit when placing a building.
export function platformAt(list: Building[], b: Building) {
  if (b.kind === 'terrace') return
  const p = footprint(b)
  return list.find((a) => a.kind === 'terrace' && intersects(footprint(a), p))
}
export const coping = 0.09
export function deckHeight(base: Building) {
  return base.deck ?? bounds(base).hi + coping
}
// A shared edge joins two pours. A common corner is not a connection.
function adjacent(a: Building, b: Building) {
  const u = size(a),
    v = size(b)
  const dx = Math.min(a.x + u.w, b.x + v.w) - Math.max(a.x, b.x)
  const dz = Math.min(a.z + u.d, b.z + v.d) - Math.max(a.z, b.z)
  return (dx === 0 && dz > 0) || (dz === 0 && dx > 0)
}
export function onPlatform(list: Building[], b: Building): Building {
  if (b.kind === 'terrace') {
    if (size(b).w > 12 || size(b).d > 12) return b
    let deck = bounds(b).hi + coping
    for (const a of list)
      if (a.kind === 'terrace' && adjacent(a, b)) deck = Math.max(deck, deckHeight(a))
    return { ...b, deck }
  }
  const base = platformAt(list, b)
  return base ? { ...b, deck: deckHeight(base) } : b
}
export function platformGrid(list: Building[]) {
  const map = new Map<number, number>()
  for (const a of list)
    if (a.kind === 'terrace') {
      const { w, d } = size(a),
        y = deckHeight(a)
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) map.set(key(a.x + i, a.z + j), y)
    }
  return map
}
function supported(list: Building[], b: Building, base: Building) {
  const lot = footprint(b),
    deck = footprint(base)
  if (
    Math.abs(deck.x - lot.x) + lot.rx <= deck.rx + 1e-7 &&
    Math.abs(deck.z - lot.z) + lot.rz <= deck.rz + 1e-7
  )
    return true
  const cells = platformGrid(list)
  for (let x = Math.floor(lot.x - lot.rx); x < Math.ceil(lot.x + lot.rx); x++)
    for (let z = Math.floor(lot.z - lot.rz); z < Math.ceil(lot.z + lot.rz); z++) {
      if (cells.get(key(x, z)) === deckHeight(base)) continue
      if (intersects(lot, footprint({ kind: 'road', x, z, turn: 0 }))) return false
    }
  return true
}
// Extending uphill raises the entire connected surface and its occupants.
// Replace records so the previous world stays intact.
function raisedModules(list: Building[], b: Building, deck: number) {
  const lower = list.filter((a) => a.kind === 'terrace' && deckHeight(a) < deck)
  const connected = new Set([b])
  for (const a of connected) for (const other of lower) if (adjacent(a, other)) connected.add(other)
  return connected
}
export function terraceHeight(list: Building[], b: Building) {
  const deck = onPlatform(list, b).deck!
  let low = bounds(b).lo
  for (const a of raisedModules(list, b, deck)) if (a !== b) low = Math.min(low, bounds(a).lo)
  return (deck - low) * cellMeters
}
function extend(list: Building[], b: Building) {
  const deck = deckHeight(b)
  const connected = raisedModules(list, b, deck)
  if (connected.size === 1) return
  const raised = platformGrid([...connected])
  for (const [i, a] of list.entries()) {
    if (a.kind === 'terrace') {
      if (connected.has(a)) list[i] = { ...a, deck }
    } else if (
      a.deck !== undefined &&
      raised.has(key(Math.floor(center(a).x), Math.floor(center(a).z)))
    ) {
      list[i] = { ...a, deck }
    }
  }
}
export function platformBusy(list: Building[], b: Building) {
  return b.kind === 'terrace' && list.some((a) => a !== b && intersects(footprint(b), footprint(a)))
}
// A diagonal road occupies part of each flank cell. A new platform
// must not silently sever a previously connected pair of road nodes.
function splitsRoad(list: Building[], b: Building) {
  const roads = new Set(
    list
      .flatMap((a) => a.paving ?? [a])
      .filter((a) => a.kind === 'road')
      .map((a) => key(a.x, a.z)),
  )
  const { w, d } = size(b)
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      const x = b.x + (dx === 1 ? w - 1 : 0),
        z = b.z + (dz === 1 ? d - 1 : 0)
      if (roads.has(key(x + dx, z)) && roads.has(key(x, z + dz)) && !roads.has(key(x + dx, z + dz)))
        return true
    }
  return false
}
export function terracePlan(a: Point, b: Point): Building {
  return {
    kind: 'terrace',
    x: Math.min(a.x, b.x),
    z: Math.min(a.z, b.z),
    turn: 0,
    extent: { w: Math.abs(a.x - b.x) + 1, d: Math.abs(a.z - b.z) + 1 },
  }
}
export function price(b: Building) {
  if (b.kind !== 'terrace') return specs[b.kind].cost
  const { w, d } = size(b)
  return specs.terrace.cost * w * d
}
export function validate(
  list: Building[],
  stock: Treasury,
  b: Building,
):
  | 'outside'
  | 'occupied'
  | 'poor'
  | 'water'
  | 'shore'
  | 'needsHill'
  | 'needTerrace'
  | 'partialTerrace'
  | 'tooWide'
  | 'tooHigh'
  | 'tooFlat'
  | 'roadOnTerrace'
  | 'needsWall'
  | 'needsJunction'
  | null {
  if (b.kind === 'terrace' && (size(b).w > 12 || size(b).d > 12)) return 'tooWide'
  const base = platformAt(list, b)
  if (base && ['road', 'plaza', 'gate', 'bridge'].includes(b.kind)) return 'roadOnTerrace'
  if (base && (b.kind === 'theater' || !supported(list, b, base))) return 'partialTerrace'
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
      if (checkSite(site)) return 'needsJunction'
    }
    return stock.gold < price(b) ? 'poor' : null
  }
  const { x, z, rx, rz } = footprint(b)
  if (Math.abs(x) + rx > limit + 1e-7 || Math.abs(z) + rz > limit + 1e-7) return 'outside'
  if (b.kind === 'terrace' && splitsRoad(list, b)) return 'occupied'
  if (platformBusy(list, b) || list.some((a) => overlaps(a, b))) return 'occupied'
  if (obstructsRoad(list, b)) return 'occupied'
  const site = bounds(b)
  const terrainIssue = checkSite(site)
  if (terrainIssue) return terrainIssue
  if (b.kind === 'terrace' && terraceHeight(list, b) > rules.terraceMeters) return 'tooHigh'
  if (b.kind === 'terrace' && !steep(site)) return 'tooFlat'
  if (!base && slopeLot(b, site)) return 'needTerrace'
  if (b.kind === 'theater' && steep(site) && !hillside(b)) return 'needsHill'
  if (stock.gold < price(b)) return 'poor'
  return null
}
export function checkSite({ shore }: ReturnType<typeof bounds>) {
  if (shore <= 0) return 'water'
  if (shore < rules.shore) return 'shore'
  return null
}
export function place(list: Building[], stock: Treasury, b: Building) {
  if (validate(list, stock, b)) return false
  b = onPlatform(list, b)
  stock.gold -= price(b)
  if (b.kind === 'terrace') extend(list, b)
  if (b.kind === 'tower' || b.kind === 'plaza') {
    const old = list.filter((a) => overlaps(a, b))
    for (const a of old) list.splice(list.indexOf(a), 1)
    if (b.kind === 'plaza') {
      const paving: Building[] = []
      const pavement = (b.deck ?? bounds(b).hi) + 0.096
      for (let x = b.x; x < b.x + 3; x++)
        for (let z = b.z; z < b.z + 3; z++) {
          const road = old.find((a) => a.x === x && a.z === z)
          paving.push({
            kind: 'road',
            pavement,
            deck: b.deck,
            x,
            z,
            turn: road?.turn ?? 0,
            restored: !!road,
          })
        }
      list.push({ ...b, paving })
    } else list.push({ ...b, turn: 0 })
    return true
  }
  list.push(b)
  return true
}
