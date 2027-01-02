import { describe, it, expect } from 'vitest'
import {
  bank,
  cell,
  height,
  waterLevel,
  sample,
  base,
  limit,
  backdrop,
  surveyScale,
  cellMeters,
} from './terrain'
import { steepCells } from './slopes'
import { bounds, checkSite, validate, rules } from '../simulation/construction'
import { balance } from '../data/game'
describe('griglia e morfologia', () => {
  it('usa il bordo inferiore anche per valori negativi', () =>
    expect(cell(-0.02, 1.93)).toEqual({ x: -1, z: 1 }))
  it('interpola i quattro campioni', () => expect(sample((i, j) => i * j, 1.5, 2.5)).toBe(3.75))
  it('distingue il pianoro e il letto del Tronto', () => {
    expect(height(0, 0)).toBeGreaterThan(0)
    expect(height(22, -24)).toBeLessThan(waterLevel(22, -24))
  })
  it('usa il DEM anche oltre il confine edificabile', () => {
    expect(limit).toBe(100)
    expect(2 * limit * cellMeters).toBe(3000)
    expect(backdrop * cellMeters).toBe(6500)
    expect(Math.abs(base(200, 40) - base(300, 40))).toBeGreaterThan(0.1)
  })
  it('blocca acqua e occupazione fuori mappa ma ammette tutti i pendii', () => {
    const road = { kind: 'road', turn: 0, x: 22, z: -24 } as const
    expect(validate([], balance.stock, road)).toBe('water')
    expect(validate([], balance.stock, { ...road, x: 150 })).toBe('outside')
    const site = { lo: 1, hi: 1.2, grade: 0.2, shore: 1.5 }
    expect(checkSite(site)).toBeNull()
    expect(checkSite({ ...site, grade: rules.rockGrade + 0.01 })).toBeNull()
    expect(checkSite({ ...site, hi: 2, grade: rules.rockGrade })).toBeNull()
    expect(checkSite({ ...site, shore: 0.3 })).toBe('shore')
  })
})

it('mantiene inciso tutto il corso dei due fiumi anche fuori dal limite', () => {
  const { paths } = import.meta.glob<{ paths: { name: string; coordinates: number[][] }[] }>(
    './far_rivers.json',
    { eager: true, import: 'default' },
  )['./far_rivers.json']
  for (const { coordinates: raw, name } of paths) {
    const coordinates = raw.map((p) => p.map((a) => a / surveyScale))
    let last = Infinity
    for (const [i, [x, z]] of coordinates.entries()) {
      if (i > 0) {
        const [a, b] = coordinates[i - 1]
        expect(bank((a + x) / 2, (b + z) / 2)).toBeLessThan(-0.7 / surveyScale)
      }
      expect(bank(x, z)).toBeLessThan(-0.7 / surveyScale)
      const water = waterLevel(x, z)
      expect(water).toBeLessThanOrEqual(last + 0.001)
      expect(height(x, z)).toBeLessThan(water)
      expect((base(x, z) - water) * surveyScale).toBeGreaterThan(
        name === 'Fiume Tronto' ? 0.95 : 0.5,
      )
      last = water
    }
  }
})

it('colora la roccia in base al gradiente dei lotti singoli', () => {
  const steep = steepCells()
  let steepCount = 0
  for (let z = -limit; z < limit; z += 11)
    for (let x = -limit; x < limit; x += 7) {
      const { grade } = bounds({ kind: 'road', x, z, turn: 0 })
      const value = steep[(z + limit) * 2 * limit + x + limit]
      expect(!!value).toBe(grade > rules.rockGrade)
      steepCount += value
    }
  expect(steepCount).toBeGreaterThan(0)
  expect(steep[limit * 2 * limit + limit]).toBe(0)
})

it('conserva il pendio di accesso e concentra il salto sopra il Castellano', () => {
  expect(
    height(-30, 39 / surveyScale) * surveyScale - height(-30, 41 / surveyScale) * surveyScale,
  ).toBeGreaterThan(3)
  expect(height(-30, 39 / surveyScale) * surveyScale).toBeGreaterThan(
    base(-30, 39 / surveyScale) * surveyScale + 1.5,
  )
  const rise =
    height(-30, 14 / surveyScale) * surveyScale - height(-30, 12 / surveyScale) * surveyScale
  expect(rise).toBeGreaterThan(0.45)
  expect(rise).toBeLessThan(1.2)
})
