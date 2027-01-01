import { balance, key, specs, type Building } from '../data/game'
import type { district } from './population'
export type Dispatch = Record<number, { route: string; start: number }>
const id = (b: Building) => key(b.x, b.z)
export function dispatch(
  net: ReturnType<typeof district>,
  fires: Building[],
  prior: Dispatch,
  cycle: number,
) {
  const next: Dispatch = {}
  const rescued = new Set<Building>()
  const assigned = new Set<Building>()
  const wells = [...net.active].filter((b) => b.kind === 'well')
  const missions = new Map<
    Building,
    {
      well: Building
      house: Building
      out: Building[]
      back: Building[]
      start: number
      fetch: number
      carry: number
    }
  >()
  const tick = balance.stepMs / 1000
  for (const station of net.active) {
    if (station.kind !== 'watch') continue
    const old = prior[id(station)]
    const options = fires
      .filter((h) => !assigned.has(h) && net.path(station, h).steps <= specs.watch.capacity)
      .flatMap((house) =>
        wells.flatMap((well) =>
          net.access(well).map((stop) => ({
            house,
            well,
            stop,
            cost: net.path(station, stop).steps + net.path(house, stop).steps,
          })),
        ),
      )
      .filter((o) => Number.isFinite(o.cost))
      .sort((a, b) => a.cost - b.cost)
    const best =
      options.find((o) =>
        old?.route.startsWith([id(o.house), id(o.well), id(o.stop), ''].join('/')),
      ) ?? options[0]
    if (!best) continue
    const { house, well, stop } = best
    const out = net.path(station, stop, true).route.reverse(),
      back = net.path(house, stop, true).route
    const route = [house, well, stop, ...out, ...back].map(id).join('/')
    const start = old?.route === route ? old.start : cycle * tick
    const fetch = (out.length - 1) / 1.15,
      carry = (back.length - 1) / 0.96
    assigned.add(house)
    missions.set(station, { house, well, out, back, start, fetch, carry })
    if ((cycle + 1) * tick >= start + fetch + 3 + carry + 2) rescued.add(house)
    else next[id(station)] = { route, start }
  }
  return { missions, rescued, next }
}
