import { create } from 'zustand'
import { type World, start, advance } from '../simulation/world'
import { type Building, type Kind, types } from '../data/game'
import { covers, place } from '../simulation/construction'
import { type Point } from '../world/terrain'
import { view } from '../input/camera'
import { slot, compatible } from '../persistence/save'
import { it } from './it'
import { roadPlan, placeRoads } from '../simulation/roads'
export type Quality = 'auto' | 'low' | 'medium' | 'high'
type State = {
  world: World
  speed: number
  tool: Kind | null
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
const clear = { tool: null, turn: 0, point: null, selected: null, hover: null, panel: null }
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
export function pick(p: Point, tap: boolean) {
  const s = get()
  if (s.panel) {
    if (tap) cancel()
    return
  }
  if (s.tool) {
    if (tap) {
      if (s.tool === 'road' && s.point) set({ hover: p })
      else set({ point: p, hover: p })
    } else if ((!s.point || s.tool === 'road') && (p.x !== s.hover?.x || p.z !== s.hover?.z))
      set({ hover: p })
  } else if (tap) set({ selected: s.world.buildings.find((b) => covers(b, p)) ?? null })
}
export function draft(s: State): Building | null {
  const p = s.point ?? s.hover
  return s.tool && p ? { ...p, kind: s.tool, turn: s.turn } : null
}
export function confirmBuild() {
  const s = get(),
    b = draft(s)
  if (!b || !s.point) return
  const w = s.world
  const placed =
    s.tool === 'road'
      ? placeRoads(w.buildings, w.stock, roadPlan(s.point, s.hover ?? s.point, s.turn))
      : place(w.buildings, w.stock, b)
  if (placed)
    set({
      ...clear,
      tool: s.tool === 'road' ? 'road' : null,
      world: { ...w, buildings: [...w.buildings] },
    })
}
export function demolish() {
  const { world, selected } = get()
  if (selected && confirm(it.destroy))
    set({ ...clear, world: { ...world, buildings: world.buildings.filter((b) => b !== selected) } })
}
export function shortcut(key: string) {
  const s = get()
  if (key === 'escape') cancel()
  if (s.panel) return
  if (key === ' ') set({ speed: s.speed ? 0 : 1 })
  if (key === 'r' && s.tool) set({ turn: (s.turn + 1) % 4 })
  if (key === 'enter' && s.point) confirmBuild()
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
      { world, speed, panel } = get()
    const day = world.day
    if (!document.hidden && !panel && speed) advance(world, (now - last) * speed)
    last = now
    if (day !== world.day) set({ world: { ...world } })
  }, 100)
}
