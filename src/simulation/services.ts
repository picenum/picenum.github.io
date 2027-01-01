import type { World } from './world'
import { economy } from './economy'

// The renderer and panels consume the same forecast for an immutable city snapshot.
// The animation clock may change elapsed between settlements without changing goods.
const reports = new WeakMap<World, { cycle: number; report: ReturnType<typeof economy> }>()
export function services(world: World) {
  const saved = reports.get(world)
  if (saved?.cycle === world.cycle) return saved.report
  const report = economy(world)
  reports.set(world, { cycle: world.cycle, report })
  return report
}
