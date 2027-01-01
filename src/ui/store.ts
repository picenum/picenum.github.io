import { create } from 'zustand'
import { type World, start, advance } from '../simulation/world'
import { type Building, type Kind, types, linear } from '../data/game'
import { covers, place, validate } from '../simulation/construction'
import { type Point } from '../world/terrain'
import { view } from '../input/camera'
import { slot, compatible, upgrade } from '../persistence/save'
import { it } from './it'
import { roadPlan, placeRoads, roadIssue } from '../simulation/roads'
export type Quality = 'auto' | 'low' | 'medium' | 'high'
type State = {
  world: World
  speed: number
  tool: Kind | null
  removing: boolean
  turn: number
  point: Point | null
  hover: Point | null
  selected: Building | null
  panel: 'menu' | 'city' | null
  open: boolean
  quality: Quality
  shadows: boolean
  message: string
  icons: string[]
}
const clear = {
  removing: false,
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
  speed: 1,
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
export function pick(p: Point, tap: boolean, hit?: Building) {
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
  } else if (tap) set({ selected: hit ?? s.world.buildings.find((b) => covers(b, p)) ?? null })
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
    set({ ...clear, tool: s.tool, turn: s.turn, world: { ...w, buildings, stock } })
}
export function toggleRemoval() {
  set({ ...clear, removing: !get().removing })
}
export function demolish() {
  const { world, selected, removing } = get()
  if (selected && (removing || confirm(it.destroy)))
    set({
      ...clear,
      removing,
      world: { ...world, buildings: world.buildings.filter((b) => b !== selected) },
    })
}
export function shortcut(key: string) {
  const s = get()
  if (key === 'escape') cancel()
  if (s.panel) return
  if (key === ' ') set({ speed: s.speed ? 0 : 1 })
  if (key === 'delete') toggleRemoval()
  if (key === 'r' && s.tool) set({ turn: (s.turn + 1) % 8 })
  if (key === 'enter' && (s.point || s.removing)) confirmBuild()
  if (types[+key - 1]) choose(types[+key - 1])
}
export async function persist(action: 'save' | 'load' | 'fresh') {
  try {
    if (action === 'fresh') {
      if (confirm(it.discard)) {
        set({ ...clear, world: start(), speed: 1 })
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
      const restored = upgrade(saved)
      if (!compatible(restored)) return notify(it.invalid)
      if (!confirm(it.discard)) return
      set({ ...clear, world: restored })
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
      { world, speed, panel } = get()
    const day = world.day
    const dt = (now - last) * speed
    const next = { ...world, stock: { ...world.stock } }
    if (!document.hidden && !panel && speed) advance(next, dt)
    last = now
    if (day !== next.day) set({ world: next })
    else world.elapsed = next.elapsed
  }, 100)
}
