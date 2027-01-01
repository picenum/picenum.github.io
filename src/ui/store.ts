import { create } from 'zustand'
import { type World, start, advance, clearLots } from '../simulation/world'
import {
  type Building,
  type Kind,
  types,
  linear,
  key,
  address,
  residence,
  household,
  type Policy,
  type TradeRoute,
} from '../data/game'
import { covers, place, validate } from '../simulation/construction'
import { woods } from '../world/forest'
import { services } from '../simulation/services'
import { type Point } from '../world/terrain'
import { view } from '../input/camera'
import { slot, compatible } from '../persistence/save'
import { it } from './it'
import { roadPlan, placeRoads, roadIssue } from '../simulation/roads'
export type Quality = 'auto' | 'low' | 'medium' | 'high'
type State = {
  world: World
  tree: number | null
  tool: Kind | null
  removing: boolean
  turn: number
  point: Point | null
  hover: Point | null
  selected: Building | null
  panel: 'menu' | 'budget' | 'town' | 'trade' | 'caravans' | null
  open: boolean
  quality: Quality
  shadows: boolean
  message: string
  icons: string[]
}
const clear = {
  removing: false,
  tree: null,
  tool: null,
  turn: 0,
  point: null,
  selected: null,
  hover: null,
  panel: null,
}
export const useGame = create<State>(() => ({
  ...clear,
  world: start(),

  open: true,
  quality: 'auto',
  shadows: true,
  message: '',
  icons: [],
}))
export const get = useGame.getState,
  set = useGame.setState
let timeout: number
export function notify(message: string) {
  set({ message })
  clearTimeout(timeout)
  timeout = window.setTimeout(() => set({ message: '' }), 2400)
}
export const cancel = () => set(clear)
export function choose(tool: Kind) {
  set({ ...clear, open: true, tool: get().tool === tool ? null : tool })
}
export function pick(p: Point, tap: boolean, hit?: Building, treeHit?: number) {
  const s = get()
  if (s.panel) {
    if (tap) cancel()
    return
  }
  if (s.tool) {
    if (tap) {
      if (linear(s.tool) && s.point) set({ hover: p })
      else set({ point: p, hover: p })
    } else if ((!s.point || s.tool === 'road') && (p.x !== s.hover?.x || p.z !== s.hover?.z))
      set({ hover: p })
  } else if (tap) {
    const id = treeHit ?? key(p.x, p.z)
    const selected = hit ?? s.world.buildings.find((b) => covers(b, p)) ?? null
    const tree = s.removing && !selected && woods.has(id) && !(id in s.world.cleared) ? id : null
    set({ selected, tree })
  }
}
export function draft(s: State): Building | null {
  const p = s.point ?? s.hover
  return s.tool && p ? { ...p, kind: s.tool, turn: s.turn } : null
}

export function plan(s: State) {
  const b = draft(s)
  const { buildings, stock } = s.world
  const route =
    b && linear(b.kind) && s.point
      ? roadPlan(s.point, s.hover ?? s.point, s.turn, buildings, b.kind)
      : null
  const fresh = route?.filter((p) => !buildings.includes(p))
  const issue = route ? roadIssue(buildings, stock, route) : b && validate(buildings, stock, b)
  return { b, route, fresh, issue }
}
export function confirmBuild() {
  const s = get()
  if (s.removing) {
    demolish()
    return
  }
  const { b, route, issue } = plan(s)
  if (!s.point || !b || issue) return
  const w = s.world
  const buildings = [...w.buildings],
    stock = { ...w.stock }
  if (route ? placeRoads(buildings, stock, route) : place(buildings, stock, b))
    set({
      ...clear,
      tool: s.tool,
      turn: s.turn,
      world: {
        ...w,
        buildings,
        stock,
        cleared: clearLots(w.cleared, buildings.slice(w.buildings.length)),
      },
    })
}
export function toggleRemoval() {
  set({ ...clear, removing: !get().removing })
}
export function demolish() {
  const { world, selected, removing, tree } = get()
  if (removing && tree !== null) {
    set({ ...clear, removing, world: { ...world, cleared: { ...world.cleared, [tree]: 0 } } })
    return
  }
  if (!selected || (!removing && !confirm(it.destroy))) return
  const inventory = { ...world.inventory }
  const id = address(selected)
  delete inventory[id]
  const households = { ...world.households }
  delete households[id]
  set({
    ...clear,
    removing,
    world: {
      ...world,
      inventory,
      households,
      caravans: world.caravans.filter((r) => r.from !== id && r.to !== id),
      buildings: world.buildings.filter((b) => b !== selected),
    },
  })
}
export function updatePolicy(changes: Partial<Policy>) {
  const { world } = get()
  set({ world: { ...world, policy: { ...world.policy, ...changes } } })
}
export function promote() {
  const { world, selected } = get()
  if (
    !selected ||
    !services(world).promotable.has(selected) ||
    world.stock.gold < residence.promotion
  )
    return
  const homes = world.households
  set({
    world: {
      ...world,
      stock: { gold: world.stock.gold - residence.promotion },
      households: {
        ...homes,
        [address(selected)]: { ...household(homes, selected), tier: 'artisans' },
      },
    },
  })
}
export function addCaravan(route: TradeRoute) {
  const { world } = get()
  const buildings = world.buildings.filter((b) => b.kind === 'depot')
  const from = buildings.find((b) => address(b) === route.from)
  const to = buildings.find((b) => address(b) === route.to)
  if (
    !from ||
    !to ||
    from === to ||
    world.caravans.some((r) => r.from === route.from && r.to === route.to && r.good === route.good)
  )
    return
  set({ world: { ...world, caravans: [...world.caravans, route] } })
}
export function removeCaravan(route: TradeRoute) {
  const { world } = get()
  set({ world: { ...world, caravans: world.caravans.filter((r) => r !== route) } })
}
export function shortcut(key: string) {
  const s = get()
  if (key === 'escape') cancel()
  if (s.panel) return

  if (key === 'delete') toggleRemoval()
  if (key === 'r' && s.tool) set({ turn: (s.turn + 1) % 8 })
  if (key === 'enter' && (s.point || s.removing)) confirmBuild()
  if (types[+key - 1]) choose(types[+key - 1])
}
export async function persist(action: 'save' | 'load' | 'fresh') {
  try {
    if (action === 'fresh') {
      if (confirm(it.discard)) {
        set({ ...clear, world: start() })
        view.reset()
      }
      return
    }
    const saved = await slot()
    if (action === 'save') {
      if (saved && !confirm(it.overwrite)) return
      await slot(get().world)
      notify(it.saved)
    } else {
      if (!saved) return notify(it.empty)

      if (!compatible(saved)) return notify(it.invalid)
      if (!confirm(it.discard)) return
      set({ ...clear, world: saved })
      view.reset()
      notify(it.loaded)
    }
  } catch {
    notify(it.error)
  }
}
export function clock() {
  let last = performance.now()
  setInterval(() => {
    const now = performance.now(),
      { world, panel } = get()
    const dt = now - last
    last = now
    if (document.hidden || panel === 'menu') return
    const next = { ...world }
    if (advance(next, dt)) set({ world: next })
    else world.elapsed = next.elapsed
  }, 100)
}
