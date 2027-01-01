import type { World } from './world'
import { economy } from './economy'

// The renderer and panels consume the same forecast for an immutable city snapshot.
// The animation clock may change elapsed between settlements without changing goods.
const reports = new WeakMap<World, ReturnType<typeof economy>>()
export function services(world: World) {
  let report = reports.get(world)
  if (!report) {
    report = economy(world)
    reports.set(world, report)
  }
  return report
}
