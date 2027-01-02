import { backdrop, limit, bank, clamp, hash, noise, rocky, cell, height, slope } from './terrain'
import { key } from '../data/game'
export type Clearing = Record<number, number>
export const woods = new Map<number, { x: number; z: number }>()
// A fixed set of interactive trees is shared by every graphics profile.
function scatter() {
  const sites = []
  for (let i = 0; i < 48000; i++) {
    const core = i < 12000
    const outer = i >= 38000
    const reach = core ? 60 : outer ? backdrop : limit + 100
    const x = hash(i, 90) * reach * 2 - reach,
      z = hash(i, 67) * reach * 2 - reach
    if (!outer && hash(i, 4) < clamp((Math.max(Math.abs(x), Math.abs(z)) - limit) / 100)) continue
    if (outer && Math.max(Math.abs(x), Math.abs(z)) < limit * 0.85) continue
    const far = Math.hypot(x, z) > 45

    const b = bank(x, z),
      v = hash(i, 2)
    if (b < 0.16) continue
    const cluster = noise(x * 0.24 + 9, z * 0.24) + noise(x * 0.54, z * 0.54) * 0.35
    const edge = Math.max(Math.abs(x) * 0.84, Math.abs(z))
    const tree =
      (edge > 4.7 || b < 2.6) &&
      v < (cluster - 0.39) * 0.58 + (b < 2.5 ? 0.22 : 0) + (far ? 0.22 : 0)

    const rock = rocky(x, z) || b < 0.86
    const tile = cell(x, z),
      id = key(tile.x, tile.z)
    const playable = x >= -limit && x < limit && z >= -limit && z < limit
    if (!tree && !rock) continue
    if (tree && !rock && slope(x, z) > 0.85) continue
    if (tree && !rock && playable) {
      if (woods.has(id)) continue
      woods.set(id, { x, z })
    }
    sites.push({ i, x, z, v, id, playable, tree, rock, h: height(x, z) })
  }
  return sites
}
export const sites = scatter()
