import './ui/style.css'
import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { set } from './ui/store'
import { compatible } from './persistence/save'
import type { World } from './simulation/world'
export function play(root: HTMLElement, world?: World) {
  if (world) {
    if (!compatible(world)) throw Error()
    set({ world })
  }
  createRoot(root).render(<App />)
}
