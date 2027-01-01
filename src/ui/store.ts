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
import { frontage, roadPlan, placeRoads, roadIssue } from '../simulation/roads'
export type Quality = 'auto' | 'low' | 'medium' | 'high'
type State = {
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
  if (!s.tool || !p) return null
  const b = { ...p, kind: s.tool, turn: s.turn }
  if (!s.manualTurn) b.turn = frontage(b, s.world.buildings)
  return proposal(b, s.world.buildings)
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
      turn: b.turn,
      manualTurn: s.manualTurn || b.support === 'base',
      point: b.support === 'base' ? { x: b.x, z: b.z } : null,
      world: {
        ...w,
        buildings,
        stock,
        cleared: clearLots(w.cleared, buildings.slice(w.buildings.length)),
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
  set({
    ...clear,
    removing,
    world: {
      ...world,
      inventory,
      conditions,
      buildings:
        selected.support === 'built'
          ? world.buildings.map((b) =>
              b === selected ? { ...b, paused: undefined, support: 'base' as const } : b,
            )
          : world.buildings.filter((b) => b !== selected),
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
  if (key === 'r' && s.tool) set({ turn: ((draft(s)?.turn ?? s.turn) + 1) % 8, manualTurn: true })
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
