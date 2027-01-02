import { key, type Building } from '../data/game'
import type { World } from './world'

export type Household = { level: number; prestige: number; crime: number }
export type Districts = Record<number, Household>
export const classes = ['plebs', 'middle', 'nobles'] as const
const id = (h: Building) => key(h.x, h.z)
export function rank(h?: Household) {
  return (h?.prestige ?? 0) >= 75 ? 2 : (h?.prestige ?? 0) >= 35 ? 1 : 0
}

type Amenities = {
  levels: Map<Building, number>
  luxury: Set<Building>
  bathed: Set<Building>
  furnished: Set<Building>
  educated: Set<Building>
  squares: Set<Building>
  safe: Set<Building>
  guarded: Set<Building>
  food: Set<Building>
  emergency: (h: Building) => boolean
  unpaid: boolean
}
// All neighbours read the previous cycle. Promotion cannot cascade through a
// whole street within a single tick or depend on the order of construction.
export function neighborhood(w: World, a: Amenities) {
  const next: Districts = {}
  const houses = [...a.levels.keys()]
  const streets = new Map<number, Building[]>()
  const bucket = (v: number) => Math.floor(v / 6)
  for (const h of houses) {
    const k = key(bucket(h.x), bucket(h.z))
    if (!streets.has(k)) streets.set(k, [])
    streets.get(k)!.push(h)
  }
  const quality = (h: Building) =>
    (a.levels.get(h) ?? 0) * 8 +
    Number(a.educated.has(h)) * 12 +
    Number(a.bathed.has(h)) * 10 +
    Number(a.luxury.has(h)) * 18 +
    Number(a.squares.has(h)) * 12
  let crimeTotal = 0
  const burglaries: Building[] = []
  for (const h of houses) {
    const k = id(h),
      old = w.districts[k] ?? { level: 0, prestige: 0, crime: 0 }
    const level = a.levels.get(h)!
    let value = 0,
      neighbors = 0,
      contrast = 0
    for (let x = bucket(h.x) - 1; x <= bucket(h.x) + 1; x++)
      for (let z = bucket(h.z) - 1; z <= bucket(h.z) + 1; z++)
        for (const other of streets.get(key(x, z)) ?? []) {
          if (h === other || Math.hypot(h.x - other.x, h.z - other.z) > 6) continue
          neighbors++
          value += quality(other)
          contrast = Math.max(contrast, Math.abs(rank(old) - rank(w.districts[id(other)])))
        }
    const local = neighbors ? value / neighbors : 0
    const goal = Math.min(
      a.furnished.has(h) && a.bathed.has(h) && a.luxury.has(h) ? 100 : 68,
      Math.round(0.48 * quality(h) + 0.52 * local),
    )
    const prestige = a.emergency(h)
      ? old.prestige
      : Math.max(old.prestige, Math.min(goal, old.prestige + 3))
    const patrol = (a.safe.has(h) ? 12 : 0) + (a.guarded.has(h) ? 8 : 0)
    const pressure =
      1 +
      contrast * 2 +
      Math.max(0, w.policy.tax - w.policy.wage) * 2 +
      (a.food.has(h) ? 0 : 4) +
      (a.unpaid ? 4 : 0) -
      (a.educated.has(h) ? 1 : 0) -
      Number(w.policy.wage === 2)
    let crime = Math.min(100, Math.max(0, old.crime + pressure - patrol))
    if (crime === 100 && !patrol && level > 0) {
      burglaries.push(h)
      crime = 55
    }
    next[k] = { level, prestige, crime }
    crimeTotal += crime
  }
  const counts = [0, 0, 0]
  for (const p of w.census.people) counts[rank(w.districts[p.home])]++
  return { next, counts, burglaries, crime: Math.round(crimeTotal / Math.max(1, houses.length)) }
}
