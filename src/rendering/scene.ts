import * as T from 'three'
import { landscape, vegetation, distantWaterways } from './landscape'
import { Kit, dispose } from './shapes'
import { model } from './buildings'
import { view } from '../input/camera'
import { input } from '../input/events'
import { draft, get, pick, set, shortcut, useGame } from '../ui/store'
import { size, types } from '../data/game'
import { cell, height, waterLevel, limit } from '../world/terrain'
import { bounds, validate } from '../simulation/construction'
import { district } from '../simulation/population'
import { roadPlan, roadIssue } from '../simulation/roads'

function lights(scene: T.Scene) {
  const sun = new T.DirectionalLight(0xffedcf, 2.55)
  sun.position.set(-15, 23, 10)
  scene.add(new T.HemisphereLight(0xf3f8ff, 0xffdbac, 1.42), sun)
  return sun
}
function icons(renderer: T.WebGLRenderer) {
  renderer.setSize(160, 104, false)
  const scene = new T.Scene()
  lights(scene)
  const camera = new T.OrthographicCamera(-1, 1, 0.65, -0.65, 0.1, 30)
  camera.position.set(-4, 4, 7)
  return types.map((kind) => {
    const k = new Kit(),
      b = { kind, x: 0, z: 0, turn: 0 }
    model(k, b, true)
    const group = k.build()
    scene.add(group)
    const box = new T.Box3().setFromObject(group)
    const target = box.getCenter(new T.Vector3())
    camera.lookAt(target)
    camera.zoom =
      kind === 'road'
        ? 1.04
        : kind === 'well'
          ? 0.78
          : kind === 'field'
            ? 0.53
            : kind === 'farm'
              ? 0.47
              : 0.51
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    dispose(group)
    return renderer.domElement.toDataURL()
  })
}
export function mount(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  set({ icons: icons(renderer) })
  const scene = new T.Scene()
  scene.background = new T.Color('#d5e6db')
  scene.fog = new T.FogExp2('#e3ebcd', 0.008)
  const sun = lights(scene)
  sun.castShadow = true
  scene.add(sun.target)
  sun.shadow.normalBias = 0.018
  sun.shadow.bias = -0.00022
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  let ground: T.Mesh | undefined, water: T.Mesh | undefined
  const low = landscape(true),
    lowWater = landscape(true, true)
  scene.add(low, lowWater, distantWaterways())
  let town = new T.Group(),
    trees = new T.Group()
  function resize() {
    const { quality, shadows } = get()
    const level =
      quality === 'auto' ? (Math.min(innerWidth, innerHeight) < 700 ? 'medium' : 'high') : quality
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        level === 'low'
          ? 0.75
          : quality === 'auto' && innerWidth < 700
            ? 0.8
            : level === 'medium'
              ? 1
              : 1.5,
      ),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    renderer.shadowMap.enabled =
      shadows && level !== 'low' && !(quality === 'auto' && innerWidth < 700)
    sun.shadow.mapSize.setScalar(level === 'high' ? 2048 : 1024)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    if (level === 'high' && !ground) {
      ground = landscape(false)
      water = landscape(false, true)
      scene.add(ground, water)
    }
    if (ground && water) ground.visible = water.visible = level === 'high'
    low.visible = lowWater.visible = level !== 'high'
    view.camera.aspect = innerWidth / innerHeight
    view.camera.updateProjectionMatrix()
    view.dirty = true
  }
  function plant() {
    dispose(trees)
    trees = vegetation(
      get().world.buildings,
      !ground?.visible ? 0.3 : sun.shadow.mapSize.x === 1024 ? 0.42 : 1,
    )
    scene.add(trees)
    renderer.shadowMap.needsUpdate = true
  }
  let levelSignature = ''
  function build() {
    dispose(town)
    const k = new Kit()
    const world = get().world
    const levels = district(world.buildings, world.people, world.stock.grain).levels
    levelSignature = world.buildings.map((b) => levels.get(b) ?? 0).join(',')
    world.buildings.forEach((b) => model(k, b, false, levels.get(b) ?? 1))
    town = k.build()
    scene.add(town)
    plant()
  }
  const cells = new T.Mesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.59, depthWrite: false }),
  )
  scene.add(cells)
  const grid = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xfff6d2, opacity: 0.44, transparent: true }),
  )
  scene.add(grid)
  function lattice() {
    const verts = []
    const cx = Math.round(view.target.x),
      cz = Math.round(view.target.z)
    for (let i = -16; i <= 16; i++)
      for (let j = -16; j < 16; j += 0.5) {
        for (const [x, z, dx, dz] of [
          [cx + i, cz + j, 0, 0.5],
          [cx + j, cz + i, 0.5, 0],
        ]) {
          if (
            Math.abs(x + dx) > limit ||
            Math.abs(z + dz) > limit ||
            Math.min(height(x, z), height(x + dx, z + dz)) < 0.26
          )
            continue
          verts.push(x, height(x, z) + 0.043, z, x + dx, height(x + dx, z + dz) + 0.043, z + dz)
        }
      }
    grid.geometry.dispose()
    grid.geometry = new T.BufferGeometry().setAttribute(
      'position',
      new T.Float32BufferAttribute(verts, 3),
    )
  }
  let ghost = new T.Group()
  const transparent = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  })
  function preview() {
    const s = get(),
      b = draft(s) ?? s.selected
    dispose(ghost)
    grid.visible = !!s.tool
    cells.visible = !!b
    if (!b) return
    const { w, d } = size(b)
    const { hi } = bounds(b)
    cells.position.set(b.x + w / 2, Math.max(hi + 0.066, 0.05), b.z + d / 2)
    cells.scale.set(w + 0.08, 0.06, d + 0.08)
    const route =
      s.tool === 'road' && s.point ? roadPlan(s.point, s.hover ?? s.point, s.turn) : null
    const issue = route
      ? roadIssue(s.world.buildings, s.world.stock, route)
      : validate(s.world.buildings, s.world.stock, b)
    cells.material.color.set(s.selected ? '#ffd442' : issue ? '#ff2920' : '#45ff68')
    if (!s.selected) {
      const k = new Kit()
      for (const path of route ?? [b]) model(k, path)
      ghost = k.build()
      ghost.position.y = Math.max(0.086, 0.08 - hi)
      ghost.children.forEach((m) => {
        m.castShadow = false
        if (m instanceof T.Mesh) m.material = transparent
      })
      scene.add(ghost)
    }
  }
  const ray = new T.Raycaster()
  // Trace the elevation field rather than testing every triangle on pointer move.
  function trace() {
    const p = new T.Vector3()
    let near = 0
    const step = Math.max(0.2, view.radius / 100)
    for (let t = step; t < view.camera.far; t += step) {
      ray.ray.at(t, p)
      if (p.y <= Math.max(waterLevel(p.x, p.z), height(p.x, p.z))) {
        let far = t
        for (let i = 0; i < 8; i++) {
          const mid = (near + far) / 2
          ray.ray.at(mid, p)
          if (p.y > Math.max(waterLevel(p.x, p.z), height(p.x, p.z))) near = mid
          else far = mid
        }
        return cell(p.x, p.z)
      }
      near = t
    }
  }
  input(
    canvas,
    (x, y, tap) => {
      if (!tap && (!get().tool || get().point)) return
      ray.setFromCamera(
        new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
        view.camera,
      )
      if (tap && !get().tool) {
        const hit = ray.intersectObject(town)[0]
        if (hit) {
          const p = hit.point
          pick(cell(p.x, p.z), true)
          return
        }
      }
      const hit = trace()
      if (hit) pick(hit, tap)
    },
    shortcut,
  )
  window.onresize = () => {
    resize()
    plant()
  }
  resize()
  view.reset()
  build()
  preview()
  let redraw = true,
    last = performance.now(),
    center = ''
  useGame.subscribe((s, old) => {
    if (s.quality !== old.quality || s.shadows !== old.shadows) {
      resize()
      plant()
    }
    if (s.world.buildings !== old.world.buildings) build()
    else if (s.world !== old.world && s.world.stock.grain !== old.world.stock.grain) {
      const levels = district(s.world.buildings, s.world.people, s.world.stock.grain).levels
      if (s.world.buildings.map((b) => levels.get(b) ?? 0).join(',') !== levelSignature) build()
    }
    if (
      s.tool !== old.tool ||
      s.hover !== old.hover ||
      s.point !== old.point ||
      s.selected !== old.selected ||
      s.turn !== old.turn ||
      (s.tool && s.world !== old.world)
    ) {
      preview()
      redraw = true
    }
  })
  function frame(now: number) {
    requestAnimationFrame(frame)
    view.move(Math.min(0.06, (now - last) / 1000))
    last = now
    if (!view.dirty && !redraw) return
    view.update()
    document.documentElement.style.setProperty('--angle', view.angle + 'rad')
    const key = Math.round(view.target.x) + ',' + Math.round(view.target.z)
    if (grid.visible && key !== center) {
      center = key
      lattice()
    }
    const extent = Math.min(43, Math.max(11, view.radius * 0.68))
    // A camera rotation does not change the shadow projection.
    if (!sun.target.position.equals(view.target) || sun.shadow.camera.right !== extent)
      renderer.shadowMap.needsUpdate = true
    sun.target.position.copy(view.target)
    sun.position.copy(view.target).add(new T.Vector3(-15, 23, 10))
    Object.assign(sun.shadow.camera, {
      left: -extent,
      right: extent,
      bottom: -extent,
      top: extent,
      far: 100,
    })
    sun.shadow.camera.updateProjectionMatrix()

    ;(scene.fog as T.FogExp2).density = 0.16 / view.radius
    renderer.render(scene, view.camera)
    redraw = false
  }
  frame(last)
}
