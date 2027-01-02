import { key, steps, specs, type Building } from '../data/game'
import { bank, height, limit, type Point } from '../world/terrain'
import { bounds, checkSite, onPlatform, platformBusy, platformAt } from './construction'
import { occupancy } from './roads'

const inside = (p: Point) => Math.min(p.x, p.z) >= -limit && Math.max(p.x, p.z) < limit
// The clicked river cell is a point on the axis. Walk outwards to both usable banks.
export function crossing(list: Building[], b: Building, manual = false): Building[] {
  const grid = occupancy(list, 'wall')
  const at = (p: Point) =>
    list.find((b) => b.paving?.some((r) => r.x === p.x && r.z === p.z)) ?? grid.get(key(p.x, p.z))
  if (b.kind === 'gate') {
    const tile = at(b)
    if (
      platformAt(list, b) ||
      !inside(b) ||
      (tile && (tile.kind !== 'road' || tile.span || tile.gate)) ||
      checkSite(bounds({ ...b, kind: 'road' }))
    )
      return []
    const directions = steps.flatMap(([dx, dz], i) =>
      grid.get(key(b.x + dx, b.z + dz))?.kind === 'road' ? [i % 4] : [],
    )
    const turn = manual ? b.turn : (directions[0] ?? tile?.turn ?? 0)
    if (directions.some((i) => i !== turn % 4)) return []
    return [onPlatform(list, { ...b, turn, kind: 'road', gate: true })]
  }
  if (bank(b.x + 0.5, b.z + 0.5) > 0.5) return []
  function scan(turn: number): Building[] {
    const [dx, dz] = steps[turn]
    const row: Building[] = [{ ...b, turn, kind: 'road' }]
    if (at(b) || platformAt(list, b)) return []
    for (const side of [-1, 1]) {
      let found = false
      for (let i = 1; i <= 9; i++) {
        const p: Building = { kind: 'road', turn, x: b.x + side * i * dx, z: b.z + side * i * dz }
        const occupied = at(p)
        if (
          !inside(p) ||
          (occupied && (occupied.kind !== 'road' || occupied.span || occupied.gate))
        )
          return []
        if (
          dx &&
          dz &&
          (grid.has(key(p.x - side * dx, p.z)) || grid.has(key(p.x, p.z - side * dz)))
        )
          return []
        if (side === 1) row.push(p)
        else row.unshift(p)
        if (platformAt(list, p)) return []
        if (!checkSite(bounds(p))) {
          found = true
          break
        }
        if (occupied) return []
      }
      if (!found) return []
    }
    const first = row[0],
      last = row.at(-1)!
    const length = (row.length - 1) * Math.hypot(dx, dz)
    const level = (p: Point) => height(p.x + 0.5, p.z + 0.5)
    const highest = Math.max(level(first), level(last))
    if (
      length > 13 ||
      Math.abs(level(first) - level(last)) > 0.72 ||
      !row.some((p) => bank(p.x + 0.5, p.z + 0.5) < 0)
    )
      return []
    const deck = Math.max(...row.map((p) => bounds(p).hi)) + 0.075
    if (deck - highest > 0.74) return []
    return row.map((r, index) => ({
      ...r,
      span: { id: key(first.x, first.z), index, length: row.length, deck, restore: !!at(r) },
    }))
  }
  if (manual) return scan(b.turn)
  return (
    [0, 1, 2, 3]
      .map(scan)
      .filter((row) => row.length)
      .sort(
        (a, b) =>
          a.length * Math.hypot(...steps[a[0].turn]) - b.length * Math.hypot(...steps[b[0].turn]),
      )[0] ?? []
  )
}
export function crossingPrice(row: Building[]) {
  return row.length * (row[0]?.gate ? specs.gate.cost : specs.bridge.cost)
}
export function replaceRoads(list: Building[], row: Building[]) {
  const used = new Set(row.map((r) => key(r.x, r.z)))
  return [...list.filter((b) => b.kind === 'terrace' || !used.has(key(b.x, b.z))), ...row]
}
export function dismantle(list: Building[], selected: Building) {
  if (platformBusy(list, selected)) return list
  return list.flatMap((b) => {
    if (selected.span && b.span?.id === selected.span.id)
      return b.span.restore ? [{ ...b, span: undefined }] : []
    if (b === selected && b.paving)
      return b.paving
        .filter((a) => a.restored)
        .map((a) => ({ ...a, restored: undefined, pavement: undefined }))
    if (b === selected && b.kind === 'tower')
      return [{ ...b, kind: 'wall' as const, paused: undefined }]
    if (b === selected) return b.gate ? [{ ...b, gate: undefined }] : []
    return [b]
  })
}
