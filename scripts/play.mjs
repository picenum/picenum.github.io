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
  page.on('pageerror', (e) => errors.push(e.stack ?? e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  page.on('dialog', (d) => d.accept())
  const button = (name) => page.getByRole('button', { name, exact: true })
  const dir = 'screenshots'
  await mkdir(dir, { recursive: true })
  const picture = (name) => page.screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
  // Keep the economy still during price assertions even on software WebGL.
  // Resume it for the rest of the playthrough.
  await page.addInitScript(() => {
    const interval = window.setInterval.bind(window)
    window.setInterval = (callback, ms, ...args) =>
      interval(
        ms === 100
          ? () => {
              if (window.runEconomy) callback(...args)
            }
          : callback,
        ms,
        ...args,
      )
  })
  await page.goto('http://localhost:4173')
  await button('Crediti').waitFor()
  for (const [width,height] of [[320,640],[390,844],[844,390],[768,1024],[1440,900]]) {
    await page.setViewportSize({width,height})
    const rect=await button('Crediti').boundingBox()
    assert.ok(rect && rect.y+rect.height<=height)
  }
  await picture('title')
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/assets/play-'))),false)
  await button('Crediti').click()
  await button('Indietro').click()
  assert.equal(await page.locator('canvas').count(),0)
  await button('Nuova partita').click()
  await page.waitForSelector('nav img')
  assert.equal(await page.locator('.objective, .minimap').count(), 0)
  assert.equal(await button('Pausa').count(), 0)
  await picture('desktop')
  const money = () => page.locator('[aria-label="Denari"]').innerText()
  assert.equal(await money(), '1200')
  const residents = button('Abitanti').locator('span').first()
  assert.equal(await residents.innerText(), '16')
  await button('Abitanti').click()
  assert.equal(await button('Città').getAttribute('aria-pressed'), 'true')
  await button('Chiudi').click()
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
  await page.waitForFunction(() => new Promise((resolve, reject) => {
    const open = indexedDB.open('picenum')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('city')
      const read = tx.objectStore('city').get('automatic')
      tx.oncomplete = () => {
        db.close()
        resolve(read.result?.stock.gold === 1198)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  }))
  await page.reload()
  await button('Continua').click()
  await page.waitForSelector('nav img')
  assert.equal(await money(), '1198')
  await page.keyboard.press('Escape')
  await page.mouse.click(550, 550)
  await button('Demolisci').click()
  await button('Mura').click()
  await page.mouse.click(550, 550)
  await button('Ruota').click()
  await page.getByText('Mura · 45°').waitFor()
  await button('Conferma').click()
  assert.equal(await money(), '1192')
  await button('Annulla').click()
  await button('Rimuovi').click()
  await page.mouse.click(550, 550)
  await button('Conferma').click()
  assert.equal(await button('Conferma').isDisabled(), true)
  await button('Annulla').click()
  await button('Mura').click()
  await page.mouse.click(550, 550)
  await page.mouse.click(550, 400)
  await picture('wall-preview')
  assert.equal(await button('Conferma').isEnabled(), true)
  await button('Conferma').click()
  assert.ok(Number(await money()) < 1186)
  await button('Annulla').click()
  await picture('wall')
  await button('Amministrazione').click()
  await button('Commercio').click()
  const wood = page.getByLabel('Commercio · Legname')
  await wood.selectOption('sell')
  await page.getByLabel('Soglia · Legname').fill('12')
  await picture('trade')
  await button('Chiudi').click()
  await button('Menu').click()
  await button('Carica partita').click()
  await page.getByText('Partita caricata').waitFor()
  assert.equal(await money(), '1200')
  await button('Menu').click()
  await page.getByLabel('Effetto miniatura').uncheck()
  await page.getByLabel('Effetto miniatura').check()
  await page.locator('select').selectOption('low')
  assert.equal(await page.getByLabel('Effetto miniatura').isDisabled(),true)
  await button('Chiudi').click()
  await page.evaluate(() => {
    window.runEconomy = true
  })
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
    [320, 640],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await button('Ripristina visuale').tap()
    await page.waitForTimeout(400)
    await picture(width)
    assert.equal(
      await page.evaluate(() =>
        [...document.querySelectorAll('header,.stock button,.actions,aside,footer')].every((e) => {
          const r = e.getBoundingClientRect()
          return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
        }),
      ),
      true,
    )
  }
  await benchmark('auto · 390x844')
  await button('Ripristina visuale').tap()
  assert.equal(await button('Porta').count(), 1)
  await button('Casa').tap()
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, ...xs) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: xs.map((x, id) => ({ x, y: 430, id })),
    })
  const current = page.url()
  await touch('touchStart', 3)
  await touch('touchMove', 98)
  await touch('touchEnd')
  assert.equal(page.url(),current)
  await button('Ripristina visuale').tap()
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
  await button('Amministrazione').tap()
  await button('Commercio').tap()
  assert.equal(await wood.inputValue(), 'keep')
  await picture('trade-mobile')
  assert.ok(Number(await residents.innerText()) > 16)
  await button('Abitanti').tap()
  await page.getByText('Abitanti e posti letto').waitFor()
  await picture('city-mobile')
  await button('Chiudi').tap()
  await button('Ripristina visuale').tap()
  await page.waitForTimeout(500)
  await button('Rimuovi').tap()
  await page.touchscreen.tap(159, 544)
  await page.getByText('Rimuovi · Albero').waitFor()
  await button('Conferma').tap()
  await button('Annulla').tap()
  await button('Campi e allevamenti').tap()
  await picture('herds-mobile')
  await button('Ovile').tap()
  await button('Annulla').tap()
  await button('Artigianato').tap()
  await button('Tessitura').tap()
  await button('Annulla').tap()
  await button('Alimenti').tap()
  await button('Frantoio').tap()
  await button('Annulla').tap()
  await button('Artigianato').tap()
  await button('Scultore').tap()
  await button('Annulla').tap()
  await button('Sicurezza').tap()
  await button('Vigili').tap()
  await button('Annulla').tap()
  await button('Artigianato').tap()
  await button('Vasaio').tap()
  await button('Annulla').tap()
  await button('Abitato').tap()
  await button('Ripristina visuale').tap()
  for (let i = 0; i < 6; i++) await button('Avvicina').tap()
  await page.waitForTimeout(500)
  await page.touchscreen.tap(275, 341)
  await page.getByText('Casa con portico').waitFor()
  await picture('house-mobile')
  await page.getByRole('button', { name: /Costruisci · Bottega/ }).tap()
  await page.getByText('Bottega · 0°').waitFor()
  await button('Annulla').tap()
  await button('Vita pubblica').tap()
  assert.equal(await button('Sala della musica').count(), 0)
  await button('Necropoli').tap()
  await page.getByText('Necropoli · 0°').waitFor()
  await button('Annulla').tap()
  await button('Centro città').tap()
  await button('Annulla').tap()
  await button('Servizi').tap()
  assert.equal(await button('Scuola').count(), 0)
  await button('Lavatoi').tap()
  await button('Annulla').tap()
  await button('Bagni pubblici').tap()
  await page.touchscreen.tap(60, 162)
  await button('Conferma').tap()
  await button('Annulla').tap()
  await page.touchscreen.tap(188, 128)
  await page.getByText(/Con 2 unità di legname per ciclo/).waitFor()
  await button('Sospendi attività').tap()
  await picture('baths-mobile')
  await button('Riapri attività').tap()
  await button('Sospendi attività').waitFor()
  assert.deepEqual(errors, [])
  console.log('UI OK')
} finally {
  await browser.close()
}
