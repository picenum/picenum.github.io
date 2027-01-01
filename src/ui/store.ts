import { crossing, crossingPrice, replaceRoads, dismantle } from '../simulation/crossings'
import { retainOrders, marchPath, seconds } from '../simulation/march'
import { services } from '../simulation/services'
import { create } from 'zustand'
import { type World, start, advance, clearLots } from '../simulation/world'
import {
  danger,
  categoryFor,
  type Category,
  specs,
  type Building,
  type Kind,
  types,
  linear,
  key,
  type Policy,
} from '../data/game'
import { covers, place, validate, proposal } from '../simulation/construction'
import { woods } from '../world/forest'
import { address } from '../simulation/economy'
import { type Point } from '../world/terrain'
import { view } from '../input/camera'
import { slot, compatible } from '../persistence/save'
import { it } from './it'
import { frontage, roadTiles, roadPlan, placeRoads, roadIssue } from '../simulation/roads'
export type Quality = 'auto' | 'low' | 'medium' | 'high'
type State = {
  commander: Building | null
  world: World
  citizen: number | null
  tree: number | null
  tool: Kind | null
  removing: boolean
  turn: number
  manualTurn: boolean
  point: Point | null
  hover: Point | null
  selected: Building | null
  panel: 'menu' | 'budget' | 'town' | 'trade' | null
  category: Category
  open: boolean
  quality: Quality
  shadows: boolean
  message: string
  icons: string[]
}
const clear = {
  commander: null,
  citizen: null,
  removing: false,
  tree: null,
  tool: null,
  turn: 0,
  manualTurn: false,
  point: null,
  selected: null,
  hover: null,
  panel: null,
}
export const useGame = create<State>(() => ({
  ...clear,
  category: 'settlement',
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
  set({
    ...clear,
    category: categoryFor(tool),
    open: true,
    tool: get().tool === tool ? null : tool,
  })
}
export function pick(p: Point, tap: boolean, hit?: Building, treeHit?: number) {
  const s = get()
  if (s.panel || s.citizen !== null) {
    if (tap) cancel()
    return
  }
  if (s.commander) {
    if (tap) set({ point: p })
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
    const selected =
      (hit && s.world.buildings.find((b) => b.paving?.includes(hit))) ??
      hit ??
      s.world.buildings.find((b) => covers(b, p)) ??
      null
    const tree = s.removing && !selected && woods.has(id) && !(id in s.world.cleared) ? id : null
    set({ selected, tree })
  }
}
export function draft(s: State): Building | null {
  const p = s.point ?? s.hover
  if (!s.tool || !p) return null
  if (s.tool === 'plaza') return { x: p.x - 1, z: p.z - 1, kind: s.tool, turn: 0 }
  if (s.tool === 'tower') return { ...p, kind: s.tool, turn: 0 }
  const b = { ...p, kind: s.tool, turn: s.turn }
  if (b.kind === 'gate' || b.kind === 'bridge') return b
  if (!s.manualTurn) b.turn = frontage(b, s.world.buildings)
  return proposal(b, s.world.buildings)
}

export function plan(s: State) {
  const b = draft(s)
  const { buildings, stock } = s.world
  if (b && (b.kind === 'gate' || b.kind === 'bridge')) {
    const route = crossing(buildings, b, s.manualTurn)
    const issue = !route.length
      ? b.kind === 'gate'
        ? ('badGate' as const)
        : ('badBridge' as const)
      : stock.gold < crossingPrice(route)
        ? ('poor' as const)
        : null
    return { b: { ...b, turn: route[0]?.turn ?? b.turn }, route, fresh: route, issue }
  }
  const route =
    b && linear(b.kind) && s.point
      ? roadPlan(s.point, s.hover ?? s.point, s.turn, buildings, b.kind)
      : null
  const used = new Set(route ? roadTiles(buildings) : [])
  const fresh = route?.filter((p) => !used.has(p))
  const issue = route ? roadIssue(buildings, stock, route) : b && validate(buildings, stock, b)
  return { b, route, fresh, issue }
}
export function recall() {
  const { selected, world } = get()
  if (selected?.kind !== 'fort' || !world.orders[address(selected)]) return
  const entrance = services(world).access(selected)[0]
  if (!entrance) return notify(it.noPath)
  const path = marchPath(world, selected, entrance, entrance)
  if (!path.length) return notify(it.noPath)
  path.push({ x: selected.x + 1, z: selected.z + 1 })
  if (path.length > 80) return notify(it.noPath)
  set({
    world: {
      ...world,
      orders: {
        ...world.orders,
        [address(selected)]: { path, start: seconds(world), returning: true },
      },
    },
  })
}
export function beginMarch() {
  const commander = get().selected
  if (commander && services(get().world).regiments.has(commander)) set({ ...clear, commander })
}
export function commandRoute({ world, point, commander }: State) {
  if (!point || !commander) return []
  const r = services(world)
  return r.regiments.has(commander) && r.access(commander).length
    ? marchPath(world, commander, r.access(commander)[0], point)
    : []
}
export function confirmBuild() {
  const s = get()
  if (s.commander) {
    const path = commandRoute(s),
      world = s.world
    if (path.length)
      set({
        ...clear,
        world: {
          ...world,
          orders: { ...world.orders, [address(s.commander)]: { path, start: seconds(world) } },
        },
      })
    return
  }
  if (s.removing) {
    demolish()
    return
  }
  const { b, route, issue } = plan(s)
  if (!s.point || !b || issue) return
  const w = s.world
  if (route && (b.kind === 'gate' || b.kind === 'bridge')) {
    const buildings = replaceRoads(w.buildings, route)
    set({
      ...clear,
      tool: s.tool,
      world: {
        ...w,
        buildings,
        orders: retainOrders(w, buildings),
        stock: { gold: w.stock.gold - crossingPrice(route) },
        cleared: clearLots(w.cleared, route),
      },
    })
    return
  }
  const buildings = [...w.buildings],
    stock = { ...w.stock }
  if (route ? placeRoads(buildings, stock, route) : place(buildings, stock, b))
    set({
      ...clear,
      tool: s.tool,
      turn: b.turn,
      manualTurn: s.manualTurn || b.support === 'base',
      point: b.support === 'base' ? { x: b.x, z: b.z } : null,
      world: {
        ...w,
        buildings,
        orders: retainOrders(w, buildings),
        stock,
        cleared: clearLots(w.cleared, route ?? [b]),
      },
    })
}
export function resumeConstruction() {
  const { selected } = get()
  if (selected?.support !== 'base') return
  const { kind, x, z, turn } = selected
  set({
    ...clear,
    category: categoryFor(kind),
    tool: kind,
    point: { x, z },
    turn,
    manualTurn: true,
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
  const conditions = { ...world.conditions }
  delete conditions[address(selected)]
  delete inventory[address(selected)]
  const buildings =
    selected.support === 'built'
      ? world.buildings.map((b) =>
          b === selected ? { ...b, paused: undefined, support: 'base' as const } : b,
        )
      : dismantle(world.buildings, selected)
  const garrisons = { ...world.garrisons }
  delete garrisons[address(selected)]
  const orders = retainOrders(world, buildings),
    monuments = { ...world.monuments }
  delete orders[address(selected)]
  delete monuments[address(selected)]
  set({
    ...clear,
    removing,
    world: {
      ...world,
      orders,
      garrisons,
      monuments,
      inventory,
      conditions,
      buildings,
    },
  })
}
export function intervene() {
  const { world, selected } = get()
  if (selected?.kind !== 'house' || world.stock.gold < danger.repair) return
  const conditions = { ...world.conditions }
  delete conditions[address(selected)]
  set({ world: { ...world, conditions, stock: { gold: world.stock.gold - danger.repair } } })
}
export function toggleWork() {
  const { world, selected } = get()
  if (!selected || !specs[selected.kind].jobs || selected.support === 'base') return
  const next = { ...selected, paused: !selected.paused }
  const buildings = world.buildings.map((b) => (b === selected ? next : b))
  set({ selected: next, world: { ...world, buildings } })
}
export function updatePolicy(changes: Partial<Policy>) {
  const { world } = get()
  set({ world: { ...world, policy: { ...world.policy, ...changes } } })
}
export function shortcut(key: string) {
  const s = get()
  if (key === 'escape') cancel()
  if (s.panel) return

  if (key === 'delete') toggleRemoval()
  if (key === 'r' && s.tool) set({ turn: ((plan(s).b?.turn ?? s.turn) + 1) % 8, manualTurn: true })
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
export async function restoreAutomatic() {
  const initial = get().world
  try {
    const saved = await slot(undefined, 'automatic')
    if (get().world !== initial || !saved) return
    if (compatible(saved)) set({ ...clear, world: saved })
    else notify(it.automaticInvalid)
  } catch {
    notify(it.automaticError)
  }
}

export function autosave() {
  let saved: World | undefined
  let writing = false
  let warned = false

  async function flush() {
    if (writing || get().world === saved) return
    writing = true
    try {
      while (get().world !== saved) {
        const world = get().world
        await slot(world, 'automatic')
        saved = world
        warned = false
      }
    } catch {
      if (!warned) notify(it.automaticError)
      warned = true
    } finally {
      writing = false
    }
  }

  const unsubscribe = useGame.subscribe((state, previous) => {
    if (state.world !== previous.world) void flush()
  })
  const interval = window.setInterval(flush, 8000)
  void flush()
  return () => {
    unsubscribe()
    window.clearInterval(interval)
  }
}

export function clock() {
  let last = performance.now()
  const timer = window.setInterval(() => {
    const now = performance.now(),
      { world, panel } = get()
    const dt = now - last
    last = now
    if (document.hidden || panel === 'menu') return
    const next = { ...world }
    if (advance(next, dt)) set({ world: next })
    else world.elapsed = next.elapsed
  }, 100)
  return () => window.clearInterval(timer)
}
