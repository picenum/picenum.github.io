import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  page.on('dialog', (d) => d.accept())
  const button = (name) => page.getByRole('button', { name, exact: true })
  const dir = 'screenshots'
  await mkdir(dir, { recursive: true })
  const picture = (name) => page.screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
  await page.goto('http://localhost:4173')
  await page.waitForSelector('nav img')
  await button('Pausa').click()
  await picture('desktop')
  const money = () => page.locator('[aria-label="Tesoro"]').innerText()
  assert.equal(await money(), '1200')
  await button('Salva partita').click()
  await page.getByText('Partita salvata').waitFor()
  await button('Strada').click()
  await page.mouse.click(780, 600)
  assert.equal(await button('Conferma').isDisabled(), true)
  await button('Annulla').click()
  await button('Strada').click()
  await page.mouse.click(550, 550)
  await picture('construction')
  assert.equal(await button('Conferma').isEnabled(), true)
  await button('Conferma').click()
  assert.equal(await money(), '1198')
  await page.keyboard.press('Escape')
  await page.mouse.click(550, 550)
  await button('Demolisci').click()
  await button('Mura').click()
  await page.mouse.click(550,550)
  await button('Ruota').click()
  await page.getByText('Mura · 45°').waitFor()
  await button('Conferma').click()
  assert.equal(await money(),'1192')
  await button('Annulla').click()
  await button('Rimuovi').click()
  await page.mouse.click(550,550)
  await button('Conferma').click()
  assert.equal(await button('Conferma').isDisabled(),true)
  await button('Annulla').click()
  await button('Mura').click()
  await page.mouse.click(550,550)
  await page.mouse.click(550,400)
  await picture('wall-preview')
  assert.equal(await button('Conferma').isEnabled(),true)
  await button('Conferma').click()
  assert.ok(Number(await money())<1186)
  await button('Annulla').click()
  await picture('wall')
  await page.locator('.objective').click()
  await page.getByText('Filiera dei cereali').waitFor()
  await button('Chiudi').click()
  await button('Menu').click()
  await button('Carica partita').click()
  await page.getByText('Partita caricata').waitFor()
  assert.equal(await money(), '1200')
  await button('Menu').click()
  await page.locator('select').selectOption('low')
  await button('Chiudi').click()
  async function benchmark(label) {
    await page.keyboard.down('e')
    const frames = await page.evaluate(async () => {
      const start = performance.now()
      let count = 0
      while (performance.now() - start < 1800) {
        await new Promise(requestAnimationFrame)
        count++
      }
      return (count * 1000) / (performance.now() - start)
    })
    console.log('RAF/s', label, frames)
    await page.keyboard.up('e')
  }
  await benchmark('low · 1440x900')
  await button('Ripristina visuale').click()
  await button('Menu').click()
  await page.locator('select').selectOption('auto')
  await button('Chiudi').click()
  for (const [width, height] of [
    [768, 1024],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await button('Ripristina visuale').tap()
    await page.waitForTimeout(400)
    await picture(width)
    assert.equal(
      await page.evaluate(() =>
        [...document.querySelectorAll('header,aside,footer')].every((e) => {
          const r = e.getBoundingClientRect()
          return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
        }),
      ),
      true,
    )
  }
  await benchmark('auto · 390x844')
  await button('Ripristina visuale').tap()
  await button('Casa').tap()
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...xs) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xs.map((x, id) => ({ x, y: 430, id })),
    })
  await touch('touchStart', 145, 215)
  await touch('touchMove', 110, 250)
  await touch('touchEnd')
  await touch('touchStart', 160)
  await touch('touchMove', 195)
  await touch('touchEnd')
  await page.getByText('Tocca il terreno').waitFor()
  await page.touchscreen.tap(200, 443)
  await button('Ruota').tap()
  assert.equal(await page.getByText('Tocca il terreno').count(), 0)
  await picture('touch')
  await button('Annulla').tap()
  assert.equal(await money(), '1200')
  await button('4×').tap()
  await page.getByText('Giorno 2', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  console.log('UI OK')
} finally {
  await browser.close()
}
