// PICENUM figure atlas v3. Original models and animation, local Three.js only.
// CHROMIUM=/usr/bin/chromium node scripts/figures.mjs
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.route('http://bake/**', (r) => {
    const name = new URL(r.request().url()).pathname.slice(1)
    return name
      ? r.fulfill({
          path: resolve('node_modules/three/build', name),
          contentType: 'text/javascript',
        })
      : r.fulfill({ body: '<body></body>', contentType: 'text/html' })
  })
  await page.goto('http://bake/')
  const data = await page.evaluate(async () => {
    const T = await import('/three.module.js')
    const renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    })
    renderer.setSize(128, 128)
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-0.3, 0.3, 0.46, -0.14, 0.1, 10)
    camera.position.set(0, 1.42, 1.88)
    camera.lookAt(0, 0, 0)
    const sun = new T.DirectionalLight(0xffefd7, 2.4)
    sun.position.set(-2, 3, 1.8)
    const rim = new T.DirectionalLight(0xffdfaf, 1.9)
    rim.position.set(1, 2, -3)
    scene.add(sun, rim, new T.HemisphereLight(0xe9f3ff, 0xd7b59d, 1.57))
    const sheet = document.createElement('canvas'),
      ctx = sheet.getContext('2d')
    sheet.width = 2048
    sheet.height = 2560
    ctx.imageSmoothingQuality = 'high'
    const sphere = new T.SphereGeometry(1, 16, 12),
      materials = new Map()
    const group = new T.Group()
    scene.add(group)
    function form(geometry, color, x, y, z, w, h, d) {
      if (!materials.has(color))
        materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.8 }))
      const mesh = new T.Mesh(geometry, materials.get(color))
      mesh.scale.set(w, h, d)
      mesh.position.set(x, y, z)
      group.add(mesh)
      return mesh
    }
    function oval(...args) {
      return form(sphere, ...args)
    }
    function limb(color, a, b, r, t = r) {
      const p = new T.Vector3(...a),
        q = new T.Vector3(...b),
        mid = p.clone().lerp(q, 0.5)
      const g = new T.CylinderGeometry(t, r, p.distanceTo(q), 12)
      const mesh = form(g, color, mid.x, mid.y, mid.z, 1, 1, 1)
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize())
    }
    const leather = 0x5c3320,
      gold = 0xe5ac4e,
      dark = 0x291e1b
    const linen = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      side: T.DoubleSide,
    })
    function person(style, pose) {
      const senone = style === 12 || style === 13,
        noble = style >= 14
      const woman = !senone && style % 2 === 0,
        elder = style === 2 || style === 3,
        child = style === 4 || style === 5,
        army = style === 6 || style === 7,
        actor = style === 8 || style === 9
      const hair = senone
          ? style === 12
            ? 0x9a5429
            : 0xba833e
          : elder
            ? 0xb3a795
            : woman
              ? 0x36211c
              : 0x502f1e,
        skin = woman ? 0xe4a075 : 0xc67c50
      const tunic = [
        0x30ba82, 0x30ba82, 0x904058, 0x5a7362, 0xe58755, 0x4b89af, 0xe0c895, 0x9b3024, 0x9c3542,
        0x265d7a, 0, 0, 0x334868, 0x712b20, 0x7d2554, 0xf5dfbd,
      ][style]
      const trim = noble ? 0xe7a93b : 0xffe6bc
      const seated = pose === 9,
        push = pose === 5 || pose === 6
      const stride = [0, 1, 0, -1, 0, 1, -1, 0, 0, 0][pose]
      const y = seated ? -0.088 : Math.abs(stride) * -0.006
      const lean = elder ? 0.027 : push ? 0.016 : 0
      for (const s of [-1, 1]) {
        const x = s * 0.026,
          step = s * stride * 0.073,
          lift = (pose === 2 && s === 1) || (pose === 4 && s === -1) ? 0.031 : 0
        const knee = [
          x,
          (seated ? 0.107 : 0.115) + lift,
          seated ? 0.096 : step * 0.53 + 0.008 + lift,
        ]
        limb(skin, [x, 0.208 + y, 0], knee, 0.027, 0.02)
        const foot = [x, 0.016 + lift, seated ? 0.103 : step - lift]
        limb(senone ? 0x66432f : skin, knee, foot, 0.019, 0.011)
        if (army) {
          limb(
            0xba8646,
            [x, knee[1] - 0.008, knee[2] + 0.006],
            [x, foot[1] + 0.023, foot[2] + 0.007],
            0.019,
            0.012,
          )
          oval(gold, x, knee[1] - 0.01, knee[2] + 0.018, 0.015, 0.022, 0.008)
        }
        oval(leather, x, foot[1] - 0.006, foot[2] + 0.01, 0.017, 0.01, 0.036)
        oval(0x91512f, x, foot[1], foot[2] + 0.015, 0.016, 0.009, 0.022)
        limb(leather, foot, [x, foot[1] + 0.017, foot[2]], 0.0125, 0.013)
      }
      // Fluted linen, with woven borders, fitted waist and pleated hem.
      const hem = seated ? 0.097 : (woman && !army) || actor ? 0.045 : 0.142 + y
      function folds(hue, rows) {
        const verts = [],
          ix = [],
          n = 48
        rows.forEach(([height, width, depth, z], row) => {
          for (let j = 0; j <= n; j++) {
            const t = (j * 2 * Math.PI) / n,
              r = 1 + 0.06 * Math.cos(12 * t + row * 0.43)
            verts.push(
              Math.cos(t) * width * r,
              height + 0.002 * Math.cos(6 * t),
              z + Math.sin(t) * depth * r,
            )
            const i = row * (n + 1) + j
            if (row && j) ix.push(i - 1, i, i - n - 1, i - 1, i - n - 1, i - n - 2)
          }
        })
        const g = new T.BufferGeometry()
        g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
        g.setIndex(ix)
        g.computeVertexNormals()
        // Woven stripes with irregular yarn. Bake the cloth into every pose.
        const colors = []
        const thread = new T.Color(hue)
        for (let i = 0; i < verts.length / 3; i++) {
          const band = i % (n + 1)
          const accent = noble && band % 12 === 2 ? gold : senone && band % 5 === 1 ? 0xc99b61 : hue
          thread.set(accent).multiplyScalar(0.96 + 0.12 * Math.sin(band * 52 + i * 0.8))
          colors.push(thread.r, thread.g, thread.b)
        }
        g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        const fabric = form(g, hue, 0, 0, 0, 1, 1, 1)
        fabric.material = linen
      }
      const flare = seated ? 0.075 : 0.056 + Math.abs(stride) * (woman ? 0.041 : 0.012)
      folds(tunic, [
        [hem, 0.071, flare, seated ? 0.045 : 0],
        [0.19 + y, 0.06, 0.05, 0],
        [0.224 + y, 0.046, 0.039, 0],
        [0.285 + y, 0.059, 0.046, lean],
        [0.315 + y, 0.068, 0.036, lean],
        [0.327 + y, 0.022, 0.021, lean],
      ])
      folds(trim, [
        [hem + 0.003, 0.072, flare + 0.001, seated ? 0.045 : 0],
        [hem + 0.009, 0.071, flare + 0.001, seated ? 0.045 : 0],
      ])
      for (const s of [-1, 1]) {
        const x = s * 0.064
        const reach =
          pose === 8
            ? 0.145
            : pose === 7
              ? 0.096
              : push
                ? 0.116
                : army
                  ? 0.06
                  : seated
                    ? 0.079
                    : -s * stride * 0.055
        const hand = [
          s * 0.073,
          y +
            (pose === 8
              ? 0.385
              : pose === 7
                ? 0.273
                : push
                  ? 0.239
                  : seated
                    ? 0.23
                    : army
                      ? 0.26
                      : 0.175 + Math.abs(reach) * 0.4),
          reach + 0.018,
        ]
        const elbow = [x * 1.23, y + (pose === 8 ? 0.302 : 0.226), reach * 0.47]
        const sleeve = [x * 1.14, y + 0.264, lean + reach * 0.22]
        limb(skin, sleeve, elbow, 0.019, 0.015)
        limb(skin, elbow, hand, 0.016, 0.011)
        oval(skin, ...elbow, 0.016, 0.017, 0.016)
        oval(skin, ...hand, 0.013, 0.021, 0.015)
        oval(tunic, x * 0.92, 0.29 + y, lean, 0.027, 0.032, 0.031)
        limb(tunic, [x * 0.87, 0.304 + y, lean], sleeve, 0.029, 0.026)
      }
      if (senone) {
        oval(0x86582e, -0.078, 0.226 + y, 0.073, 0.089, 0.125, 0.024)
        oval(style === 12 ? 0x154252 : 0x8c4122, -0.078, 0.226 + y, 0.081, 0.082, 0.117, 0.025)
        oval(gold, -0.078, 0.226 + y, 0.103, 0.024, 0.027, 0.014)
        for (const s of [-1, 1])
          oval(trim, -0.078, 0.226 + y + s * 0.058, 0.105, 0.009, 0.038, 0.004).rotation.z =
            0.73 * s
        limb(leather, [0.083, 0.021, 0.065], [0.083, 0.46, 0.065], 0.006)
        limb(0xccccbd, [0.083, 0.46, 0.065], [0.083, 0.53, 0.065], 0.017, 0)
      }
      if (noble) {
        oval(0x7b193c, 0, 0.252 + y, -0.04, 0.075, 0.096, 0.025)
        oval(gold, 0, 0.338 + y, 0.008, 0.042, 0.009, 0.033)
      }
      if (army) {
        // Italic triple-disc cuirass, shoulder straps and a bronze belt.
        for (const side of [-1, 1]) {
          limb(0x915c29, [side * 0.034, 0.323 + y, -0.04], [side * 0.034, 0.323 + y, 0.039], 0.011)
          for (const [x, level] of [
            [-0.027, 0.294],
            [0.027, 0.294],
            [0, 0.25],
          ]) {
            const depth = side * 0.044
            oval(0x7d4924, x, level + y, depth, 0.028, 0.028, 0.011)
            oval(gold, x, level + y, depth + side * 0.006, 0.024, 0.024, 0.012)
            oval(0xc2863b, x, level + y, depth + side * 0.015, 0.015, 0.015, 0.006)
          }
        }
        limb(0xb28040, [0, 0.201 + y, 0], [0, 0.226 + y, 0], 0.059, 0.054)
        // Curved painted shield with a raised spine and metal edge.
        const panel = new T.Shape()
        panel.moveTo(-0.061, -0.099)
        panel.quadraticCurveTo(0, -0.116, 0.061, -0.099)
        panel.lineTo(0.061, 0.099)
        panel.quadraticCurveTo(0, 0.116, -0.061, 0.099)
        panel.closePath()
        for (const [c, scale, depth] of [
          [0xb78a48, 1, 0.097],
          [style === 6 ? 0x852d23 : 0x263e52, 0.9, 0.103],
        ]) {
          const face = form(
            new T.ExtrudeGeometry(panel, { depth: 0.008, bevelEnabled: false, curveSegments: 4 }),
            c,
            -0.097,
            0.225 + y,
            depth,
            scale,
            scale,
            1,
          )
          face.rotation.y = -0.32
        }
        oval(gold, -0.1, 0.225 + y, 0.115, 0.014, 0.101, 0.009)
        oval(0xd79c48, -0.1, 0.225 + y, 0.12, 0.028, 0.03, 0.017)
        for (const side of [-1, 1])
          oval(trim, -0.101, 0.225 + y + 0.06 * side, 0.117, 0.038, 0.006, 0.003).rotation.y = -0.32
      } else {
        limb(trim, [-0.052, 0.313 + y, lean + 0.021], [0.036, 0.227 + y, 0.027], 0.018, 0.012)
        oval(gold, -0.045, 0.305 + y, lean + 0.04, 0.009, 0.009, 0.005)
      }
      limb(leather, [0, 0.215 + y, 0], [0, 0.232 + y, 0], 0.052, 0.051)
      oval(gold, 0, 0.222 + y, 0.049, 0.012, 0.008, 0.004)
      const h = 0.363 + y - (elder ? 0.014 : 0),
        z = lean + 0.009
      oval(skin, 0, h - 0.039, z, 0.022, 0.036, 0.023)
      const mask = actor ? trim : skin
      oval(mask, 0, h, z, child ? 0.042 : 0.035, 0.046, 0.038)
      oval(mask, 0, h - 0.007, z + 0.038, 0.007, 0.012, 0.009)
      for (const s of [-1, 1]) {
        oval(skin, s * 0.035, h, z, 0.007, 0.011, 0.008)
        oval(
          dark,
          s * 0.014,
          h + 0.003,
          z + 0.035,
          actor ? 0.009 : 0.004,
          actor ? 0.006 : 0.003,
          0.003,
        )
      }
      oval(actor ? dark : 0x8c4231, 0, h - 0.021, z + 0.033, 0.009, actor ? 0.008 : 0.002, 0.004)
      oval(army ? 0xaf7a39 : hair, 0, h + 0.023, z - 0.006, 0.042, 0.034, 0.045)
      oval(hair, 0, h - 0.003, z - 0.027, 0.034, 0.038, 0.023)
      if (senone) {
        oval(hair, 0, h - 0.006, z - 0.042, 0.044, 0.058, 0.022)
        for (const side of [-1, 1])
          oval(hair, 0.017 * side, h - 0.016, z + 0.033, 0.019, 0.006, 0.008).rotation.z =
            -0.42 * side
      }
      if (noble) oval(gold, 0, h + 0.022, z - 0.005, 0.043, 0.005, 0.046)
      if (army) {
        oval(0xc79147, 0, h + 0.029, z - 0.005, 0.048, 0.036, 0.052)
        oval(gold, 0, h + 0.016, z - 0.002, 0.052, 0.007, 0.057)
        for (const s of [-1, 1]) {
          oval(0xb2793d, s * 0.035, h - 0.004, z + 0.014, 0.008, 0.031, 0.019)
          limb(0xc69949, [s * 0.025, h + 0.05, z], [s * 0.037, h + 0.07, z - 0.005], 0.005)
          oval(
            style === 6 ? 0x83231d : 0xf9eed0,
            s * 0.044,
            h + 0.09,
            z - 0.022,
            0.009,
            0.038,
            0.012,
          ).rotation.x = -0.52
        }
      } else if (woman) {
        oval(hair, 0, h + 0.015, z - 0.053, 0.03, 0.03, 0.028)
        for (const s of [-1, 1]) oval(hair, s * 0.032, h + 0.008, z - 0.009, 0.009, 0.025, 0.024)
      } else if (!child && !actor) oval(hair, 0, h - 0.031, z + 0.013, 0.03, 0.02, 0.023)
    }
    function animal(sheep, pose) {
      const coat = sheep ? 0xe2d2b7 : 0xc9826b,
        face = sheep ? 0x553b2b : 0xe49981
      const down = pose >= 5 ? 0.071 : 0
      for (const s of [-1, 1])
        for (const j of [-1, 1]) {
          const x = s * 0.046,
            z = j * 0.101,
            t = s * j * Math.sin((pose * Math.PI) / 2) * 0.028
          limb(face, [x, 0.132, z], [x, 0.018, z + t], 0.026, 0.011)
          oval(dark, x, 0.014, z + t + 0.006, 0.014, 0.014, 0.019)
        }
      oval(coat, 0, 0.144, 0, 0.091, 0.092, 0.166)
      if (sheep)
        for (let j = 1; j < 9; j++)
          for (let i = 0; i < 13; i++) {
            const a = i * 0.483 + j * 0.25,
              r = Math.sin(j * 0.314)
            oval(
              i % 3 ? coat : 0xd9c7aa,
              0.077 * r * Math.cos(a),
              0.145 + 0.079 * r * Math.sin(a),
              0.147 * Math.cos(0.314 * j),
              0.023,
              0.024,
              0.026,
            )
          }
      oval(face, 0, 0.169 - down, 0.148, 0.061, 0.063, 0.071)
      oval(face, 0, 0.141 - down, 0.202, 0.04, 0.039, 0.043)
      oval(sheep ? dark : 0xa0584c, 0, 0.137 - down, 0.238, 0.033, 0.021, 0.01)
      for (const s of [-1, 1]) {
        oval(face, s * 0.059, 0.204 - down, 0.144, 0.024, 0.044, 0.013).rotation.z =
          -s * (sheep ? 1.49 : 0.77)
        oval(dark, s * 0.036, 0.177 - down, 0.2, 0.006, 0.007, 0.006)
        oval(dark, s * 0.012, 0.141 - down, 0.246, 0.004, 0.005, 0.003)
      }
      oval(coat, 0, 0.17, -0.165, 0.013, 0.029, 0.014)
    }
    for (let style = 0; style < 16; style++)
      for (let pose = 0; pose < 10; pose++) {
        if (style < 10 || style >= 12) person(style, pose)
        else animal(style === 10, pose)
        for (let dir = 0; dir < 8; dir++) {
          group.rotation.y = (dir * Math.PI) / 4
          renderer.render(scene, camera)
          ctx.drawImage(
            renderer.domElement,
            64 * ((style % 4) * 8 + dir),
            64 * (Math.floor(style / 4) * 10 + pose),
            64,
            64,
          )
        }
        for (const m of group.children) if (m.geometry !== sphere) m.geometry.dispose()
        group.clear()
      }
    return sheet.toDataURL('image/webp', 0.89).split(',')[1]
  })
  await writeFile('src/rendering/figures.webp', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
