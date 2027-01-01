// Bake original, deterministic tree impostors at two camera elevations.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d')
    const tile = 192
    canvas.width = tile * 4
    canvas.height = tile * 2
    for (let col = 0; col < 4; col++)
      for (let row = 0; row < 2; row++) {
        let seed = 341 + col * 13
        const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
        const pitch = row ? 1.09 : 0.66,
          cos = Math.cos(pitch),
          sin = Math.sin(pitch)
        const project = ([x, y, z]) => [x, (1 - y) * cos + z * sin]
        ctx.save()
        ctx.translate(tile * (col + 0.5), tile * (row + 0.5))
        ctx.scale(tile / 2.5, tile / 2.5)
        ctx.lineCap = 'round'
        function branch(origin, end, width) {
          ctx.beginPath()
          ctx.moveTo(...project(origin))
          ctx.lineTo(...project(end))
          ctx.strokeStyle = '#493622'
          ctx.lineWidth = width
          ctx.stroke()
          ctx.strokeStyle = '#88613b'
          ctx.lineWidth = width * 0.48
          ctx.stroke()
        }
        const pine = col === 1,
          cypress = col === 2
        const trunk = pine ? 1.36 : cypress ? 1.74 : 0.92
        branch([0, -0.08, 0], [0, trunk, 0], 0.103)
        const leaves = []
        for (let i = 0; i < 50; i++) {
          const a = i * 2.39996,
            t = i / 50
          const spread = cypress
            ? 0.15 * (1 - t * t)
            : pine
              ? 0.71 * (1 - t ** 3)
              : 0.58 * Math.sin(Math.PI * (0.12 + t * 0.88))
          const r = spread * (0.53 + 0.47 * rand())
          const x = Math.cos(a) * r,
            z = Math.sin(a) * r,
            y = cypress ? 0.42 + t * 1.52 : pine ? 1.27 + t * 0.44 : 0.6 + t * 1.05
          const size =
            (cypress ? 0.19 * (1 - t * 0.58) : pine ? 0.31 : 0.33) * (0.63 + rand() * 0.45)
          branch([0, Math.min(trunk, y - 0.28), 0], [x, y, z], 0.033)
          for (let j = 0; j < 125; j++) {
            const theta = rand() * Math.PI * 2,
              v = rand() * 2 - 1,
              w = Math.sqrt(1 - v * v)
            const nx = Math.cos(theta) * w,
              nz = Math.sin(theta) * w
            const point = [x + nx * size, y + v * size * (pine ? 0.62 : 1), z + nz * size]
            const shade =
              0.48 + 0.27 * y - 0.24 * x + 0.2 * (-nx + v * 0.85 + nz * 0.35) + rand() * 0.29
            leaves.push({
              point,
              shade,
              depth: point[1] * sin + point[2] * cos,
              r: 0.017 + 0.043 * rand(),
            })
          }
        }
        const palette = [
          [92, 112, 47],
          [71, 96, 44],
          [44, 76, 45],
          [117, 125, 61],
        ][col]
        leaves.sort((a, b) => a.depth - b.depth)
        for (const leaf of leaves) {
          const [x, y] = project(leaf.point)
          const rgb = palette.map((c) => Math.round(c * leaf.shade))
          ctx.fillStyle = 'rgb(' + rgb.join(',') + ')'
          ctx.beginPath()
          ctx.ellipse(x, y, leaf.r, leaf.r * 0.68, leaf.depth * 3, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }
    return canvas.toDataURL()
  })
  await writeFile('src/rendering/foliage.png', Buffer.from(png.split(',')[1], 'base64'))
} finally {
  await browser.close()
}
