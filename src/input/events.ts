import { view } from './camera'
export function input(
  canvas: HTMLCanvasElement,
  pick: (x: number, y: number, tap: boolean) => void,
  shortcut: (key: string) => void,
) {
  // WebKit can reserve edge swipes for history even with touch-action: none.
  canvas.addEventListener(
    'touchstart',
    (event) => {
      const x = event.changedTouches[0]?.clientX
      if (event.cancelable && (x < 26 || x > innerWidth - 26)) event.preventDefault()
    },
    { passive: false },
  )
  canvas.addEventListener(
    'touchmove',
    (event) => {
      if (event.cancelable) event.preventDefault()
    },
    { passive: false },
  )
  const touches = new Map<number, PointerEvent>()
  let drag = false
  let start: PointerEvent | undefined
  canvas.onpointerdown = (e) => {
    if (e.button > 1) return
    canvas.setPointerCapture(e.pointerId)
    if (!touches.size) {
      start = e
      drag = false
    }
    touches.set(e.pointerId, e)
    if (touches.size > 1) drag = true
  }
  canvas.onpointermove = (e) => {
    const old = touches.get(e.pointerId)
    if (!old) {
      if (e.pointerType === 'mouse') pick(e.clientX, e.clientY, false)
      return
    }
    if (!drag && start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 6)
      return
    drag = true
    const other = [...touches.values()].find((t) => t.pointerId !== e.pointerId)
    if (other) {
      const oldDistance = Math.hypot(old.clientX - other.clientX, old.clientY - other.clientY)
      const newDistance = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY)
      if (newDistance > 10) view.zoom(oldDistance / newDistance)
      const oldAngle = Math.atan2(old.clientY - other.clientY, old.clientX - other.clientX)
      const newAngle = Math.atan2(e.clientY - other.clientY, e.clientX - other.clientX)
      let twist = newAngle - oldAngle
      if (twist > Math.PI) twist -= Math.PI * 2
      if (twist < -Math.PI) twist += Math.PI * 2
      view.rotate(twist)
      view.pan((old.clientX - e.clientX) / 2, (old.clientY - e.clientY) / 2)
    } else view.pan(old.clientX - e.clientX, old.clientY - e.clientY)
    touches.set(e.pointerId, e)
  }
  canvas.onpointerup = (e) => {
    if (
      touches.delete(e.pointerId) &&
      !drag &&
      start &&
      Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) < 6
    )
      pick(e.clientX, e.clientY, true)
    if (!touches.size) start = undefined
  }
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
    touches.delete(e.pointerId)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    view.zoom(Math.exp(Math.max(-200, Math.min(200, e.deltaY)) * 0.0015))
  }
  canvas.oncontextmenu = (e) => {
    e.preventDefault()
    shortcut('escape')
  }
  window.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
    view.keys.add(key)
    if (!e.repeat) shortcut(key)
  }
  window.onkeyup = (e) => view.keys.delete(e.key.toLowerCase())
  window.onblur = () => view.keys.clear()
}
