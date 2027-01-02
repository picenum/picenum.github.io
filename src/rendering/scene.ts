import { rank } from '../simulation/neighborhood'
import { miniature } from './miniature'
import { replaceRoads } from '../simulation/crossings'
import { crowd } from './crowd'
import * as T from 'three'
import { faceTrees, treeMaterial, treeAt } from './trees'
import { landscape, vegetation } from './landscape'
import { Kit, dispose } from './shapes'
import { model, fittings, lineLevel } from './buildings'
import { view } from '../input/camera'
import { input } from '../input/events'
import { commandRoute, plan, get, pick, set, shortcut, useGame } from '../ui/store'
import { steps, key, civic, size, specs, types, linear, balance, type Building } from '../data/game'
import { cell, height, waterLevel, limit } from '../world/terrain'
import { bounds, deckHeight, platformGrid } from '../simulation/construction'
import { services } from '../simulation/services'
import { woods } from '../world/forest'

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
          ? 0.58
          : kind === 'field'
            ? 0.53
            : kind === 'plaza' ||
                kind === 'fort' ||
                kind === 'forum' ||
                kind === 'bridge' ||
                kind === 'theater'
              ? 0.3
              : kind === 'baths' || kind === 'temple' || kind === 'necropolis'
                ? 0.39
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
  const draw = miniature(renderer)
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
  const land = landscape()
  scene.add(land.group)
  const foliage = treeMaterial(() => {
    view.dirty = true
  })
  let density = 1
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
          : quality === 'auto' && Math.min(innerWidth, innerHeight) < 700
            ? 0.8
            : level === 'medium'
              ? 1
              : 1.5,
      ),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    renderer.shadowMap.enabled =
      shadows && level !== 'low' && !(quality === 'auto' && Math.min(innerWidth, innerHeight) < 700)
    sun.shadow.mapSize.setScalar(level === 'high' ? 2048 : 1024)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
    density = level === 'high' ? 1 : 0.3
    view.camera.aspect = innerWidth / innerHeight
    view.camera.updateProjectionMatrix()
    view.dirty = true
  }
  function plant() {
    dispose(trees)
    trees = vegetation(get().world.buildings, density, get().world.cleared, foliage, land.shade)
    scene.add(trees)
    renderer.shadowMap.needsUpdate = true
  }
  function signature(levels: Map<Building, number>, routes: Map<Building, Building[]>) {
    return (
      Object.entries(get().world.burials)
        .map(([id, graves]) => id + '-' + graves.length)
        .join(',') +
      '|' +
      Object.keys(get().world.monuments).join(',') +
      '|' +
      [...services(get().world).emergencies].map(([h, e]) => h.x + '_' + h.z + e).join(',') +
      '|' +
      [...levels].map(([b, l]) => l + '-' + rank(get().world.districts[key(b.x, b.z)])).join(',') +
      '|' +
      [...routes]
        .map(([b, r]) => [b.x, b.z, r[0]?.x, r[0]?.z, r.at(-1)?.x, r.at(-1)?.z].join(':'))
        .join(',')
    )
  }
  let levelSignature = ''
  let walkers = crowd(get().world)
  scene.add(walkers.mesh, walkers.group)
  function build(replant = true) {
    dispose(town)
    const k = new Kit()
    const world = get().world
    const { levels, routes } = services(world)
    levelSignature = signature(levels, routes)
    world.buildings.forEach((b) => {
      if (linear(b.kind)) return
      k.owner = b
      model(
        k,
        b,
        false,
        b.kind === 'necropolis'
          ? (world.burials[key(b.x, b.z)]?.length ?? 0)
          : b.kind === 'plaza'
            ? Number(world.monuments[key(b.x, b.z)] ?? false)
            : b.kind === 'baths'
              ? Number(routes.has(b))
              : (levels.get(b) ?? 1),
        rank(world.districts[key(b.x, b.z)]),
      )
    })
    k.owner = undefined
    fittings(k, world.buildings)
    town = k.build()
    scene.add(town)
    if (replant) plant()
    renderer.shadowMap.needsUpdate = true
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
    for (const b of get().world.buildings) {
      if (b.kind !== 'terrace' || Math.abs(b.x - cx) > 28 || Math.abs(b.z - cz) > 28) continue
      const { x, z } = b,
        { w, d } = size(b),
        y = deckHeight(b) + 0.014
      for (let i = 0; i <= w; i++) verts.push(x + i, y, z, x + i, y, z + d)
      for (let i = 0; i <= d; i++) verts.push(x, y, z + i, x + w, y, z + i)
    }
    grid.geometry.dispose()
    grid.geometry = new T.BufferGeometry().setAttribute(
      'position',
      new T.Float32BufferAttribute(verts, 3),
    )
  }
  let highlights = new T.Group()
  const overlay = new T.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false })
  function highlight(b?: Building | null) {
    dispose(highlights)
    if (
      !b ||
      (!(b.kind in civic) &&
        !services(get().world).customers.has(b) &&
        !services(get().world).routes.has(b))
    )
      return
    const w = get().world
    const { routes, customers, performances } = services(w)
    const k = new Kit()
    const response = services(w).brigade.missions.get(b)
    const route = response
      ? [...response.out, ...response.back.slice(1)]
      : (routes.get(b) ?? performances.get(b) ?? [])
    for (const r of route) {
      k.at(r.x + 0.5, lineLevel(r) + 0.09, r.z + 0.5)
      k.log('#ffda50', 0, 0, 0, 0.4, 0.04, 0.4)
    }
    for (const h of customers.get(b) ?? []) {
      k.at(h.x + 1, (h.deck ?? bounds(h).hi) + 0.08, h.z + 1, (h.turn * Math.PI) / 4)
      k.box('#50ffb0', 0, 0, 0, 2, 0.08, 2)
    }
    highlights = k.build()
    for (const m of highlights.children)
      if (m instanceof T.Mesh) {
        m.material = overlay
        m.castShadow = false
      }
    scene.add(highlights)
  }
  let ghost = new T.Group()
  const transparent = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  })
  function preview() {
    const s = get(),
      { b: pending, fresh, issue } = plan(s),
      b = pending ?? s.selected
    dispose(ghost)
    grid.visible = !!s.tool || !!s.commander
    if (s.commander) {
      const path = commandRoute(s),
        r = services(s.world)
      cells.visible = !!s.point
      const decks = platformGrid(s.world.buildings)
      const elevation = (x: number, z: number) =>
        r.grid.get(key(x, z))?.span?.deck ??
        decks.get(key(x, z)) ??
        Math.max(height(x + 0.5, z + 0.5), waterLevel(x + 0.5, z + 0.5))
      if (s.point) {
        cells.material.color.set(path.length ? '#45ff68' : '#ff2920')
        cells.position.set(s.point.x + 0.5, elevation(s.point.x, s.point.z) + 0.09, s.point.z + 0.5)
        cells.rotation.y = 0
        cells.scale.set(0.98, 0.095, 0.98)
      }
      const k = new Kit()
      for (const { x, z } of path)
        k.log('#ffdb68', x + 0.5, elevation(x, z) + 0.135, z + 0.5, 0.25, 0.06, 0.25)
      ghost = k.build()
      scene.add(ghost)
      return
    }
    const tree = s.tree !== null ? woods.get(s.tree) : undefined
    cells.visible = !!b || !!tree
    if (tree) {
      cells.material.color.set('#ff432a')
      cells.position.set(tree.x, height(tree.x, tree.z) + 0.82, tree.z)
      cells.rotation.y = 0
      cells.scale.set(1.05, 1.8, 1.05)
      return
    }
    if (!b) return
    const { w, d } = size(b)
    const hi = issue === 'tooWide' ? height(b.x, b.z) : (b.deck ?? bounds(b).hi)
    cells.position.set(
      b.x + w / 2,
      Math.max(
        (b.span?.deck ?? fresh?.[0]?.span?.deck ?? hi) + 0.066,
        waterLevel(b.x + 0.5, b.z + 0.5) + 0.03,
      ),
      b.z + d / 2,
    )

    cells.rotation.y = (b.turn * Math.PI) / 4
    cells.scale.set(
      (b.extent?.w ?? specs[b.kind].w) + 0.08,
      0.06,
      (b.extent?.d ?? specs[b.kind].d) + 0.08,
    )
    cells.material.color.set(s.removing || issue ? '#ff2920' : s.selected ? '#ffd442' : '#45ff68')
    transparent.color.set(issue || s.removing ? '#ff6450' : '#ffffff')
    if (b.span) {
      const [dx, dz] = steps[b.turn]
      const n = (b.span.length - 1) / 2 - b.span.index
      cells.position.x += dx * n
      cells.position.z += dz * n
      cells.scale.z = (b.span.length - 1) * Math.hypot(dx, dz) + 0.6
      return
    }
    if (issue === 'tooWide') return
    if (!s.selected || s.removing) {
      const k = new Kit()
      const pieces = fresh?.length ? fresh : [b]
      if (!fresh?.length) for (const piece of pieces) model(k, piece)
      if (fresh?.length)
        fittings(
          k,
          b.kind === 'bridge' || b.kind === 'gate'
            ? replaceRoads(s.world.buildings, fresh)
            : [...s.world.buildings, ...fresh],
          new Set(fresh),
        )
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
      if (get().tool || get().commander) {
        const hit = ray.intersectObject(town)[0]
        const base: Building | undefined = hit?.object.userData.owners?.[hit.instanceId ?? -1]
        if (base?.kind === 'terrace' || base?.deck !== undefined) {
          if (get().tool !== 'tower') {
            pick(cell(hit.point.x, hit.point.z), tap)
            return
          }
        }
      }
      if (tap && get().tool === 'tower') {
        const h = ray.intersectObject(town)[0]
        const wall: Building | undefined = h?.object.userData.owners?.[h.instanceId ?? -1]
        if (wall?.kind === 'wall') {
          pick({ x: wall.x, z: wall.z }, true)
          return
        }
      }
      if (tap && (get().commander || get().tool === 'road')) {
        const h = ray.intersectObject(town)[0]
        const owner: Building | undefined = h?.object.userData.owners?.[h.instanceId ?? -1]
        if (owner?.span) {
          const [dx, dz] = steps[owner.turn]
          const u =
            ((h.point.x - owner.x - 0.5) * dx + (h.point.z - owner.z - 0.5) * dz) /
            (dx * dx + dz * dz)
          const i = Math.max(0, Math.min(owner.span.length - 1, Math.round(u)))
          pick({ x: owner.x + i * dx, z: owner.z + i * dz }, true)
          return
        }
      }
      if (tap && !get().tool && !get().commander) {
        const hit = ray.intersectObject(town)[0]
        if (!get().removing && !get().panel) {
          const citizen = walkers.pick(ray.ray, hit?.distance ?? Infinity)
          if (citizen !== undefined) {
            if (typeof citizen === 'number') set({ citizen, selected: null })
            else set({ citizen: null, selected: citizen })
            return
          }
        }
        if (get().removing) {
          const tree = ray.intersectObject(trees).find((h) => treeAt(h) !== undefined)
          if (tree && (!hit || tree.distance < hit.distance)) {
            const id = treeAt(tree)!
            const p = woods.get(id)!
            pick(cell(p.x, p.z), true, undefined, id)
            return
          }
        }
        if (hit) {
          const p = hit.point
          pick(cell(p.x, p.z), true, hit.object.userData.owners?.[hit.instanceId ?? -1])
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
    if (s.world !== old.world) {
      scene.remove(walkers.mesh)
      walkers.mesh.dispose()
      dispose(walkers.group)
      walkers = crowd(s.world)
      scene.add(walkers.mesh, walkers.group)
      redraw = true
    }
    if (s.miniature !== old.miniature) redraw = true
    if (s.quality !== old.quality || s.shadows !== old.shadows) {
      resize()
      plant()
    }
    if (s.world.buildings !== old.world.buildings) {
      center = ''
      build()
      redraw = true
    } else if (s.world !== old.world) {
      const { levels, routes } = services(s.world)
      if (signature(levels, routes) !== levelSignature) {
        build(false)
        redraw = true
      }
    }
    if (
      s.world.buildings === old.world.buildings &&
      s.world.cleared !== old.world.cleared &&
      Object.keys(s.world.cleared).join() !== Object.keys(old.world.cleared).join()
    ) {
      plant()
      redraw = true
    }
    if (s.selected !== old.selected || (s.selected && s.world !== old.world)) {
      highlight(s.removing ? null : s.selected)
      redraw = true
    }
    if (
      s.commander !== old.commander ||
      s.tree !== old.tree ||
      s.tool !== old.tool ||
      s.hover !== old.hover ||
      s.point !== old.point ||
      s.selected !== old.selected ||
      s.turn !== old.turn ||
      ((s.tool || s.commander) && s.world !== old.world)
    ) {
      preview()
      redraw = true
    }
  })
  let lastCartTime = -1,
    tickAt = 0,
    animatedAt = 0
  function frame(now: number) {
    requestAnimationFrame(frame)
    view.move(T.MathUtils.clamp((now - last) / 1000, 0, 0.06))
    last = now
    if (walkers.mesh.count) {
      const { world, panel } = get()
      const tick = world.elapsed / balance.stepMs
      if (tick !== lastCartTime) tickAt = now
      // The first RAF timestamp can precede performance.now() from setup.
      const offset = T.MathUtils.clamp(now - tickAt, 0, 100)
      const t = Math.min(1, tick + offset / balance.stepMs)
      if (
        panel !== 'menu' &&
        now - tickAt <= 100 &&
        now - animatedAt >= (view.radius < 24 && get().quality !== 'low' ? 32 : 90)
      ) {
        animatedAt = now
        walkers.move(((world.cycle + t) * balance.stepMs) / 1000)
        redraw = true
      }
      lastCartTime = tick
    }
    if (!view.dirty && !redraw) return
    view.update()
    faceTrees(view.camera)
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
    draw(scene, view.camera, get().miniature && get().quality !== 'low' && view.radius < 85)
    redraw = false
  }
  requestAnimationFrame(frame)
}
