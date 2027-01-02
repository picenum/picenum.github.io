import { it, expect } from 'vitest'
import { start } from './world'
import { nextCensus, founders, stage, year } from './life'
it('sostituisce le generazioni anche a capienza piena per tre secoli', () => {
  const w = start(),
    houses = w.buildings.filter((b) => b.kind === 'house'),
    levels = new Map(houses.map((h) => [h, 3])),
    food = new Set(houses)
  let c = founders(w.buildings)
  let births = 0
  for (let i = 0; i < 300 * year; i++) {
    c = nextCensus(c, i, levels, food, 85, () => [w.buildings[0]]).next
    expect(c.people.length).toBeLessThanOrEqual(48)
    if ((i + 1) % (30 * year) === 0) {
      expect(c.births).toBeGreaterThan(births)
      expect(c.people.some((p) => stage(p, i + 1) === 'child')).toBe(true)
      births = c.births
    }
  }
  expect(c.births).toBeGreaterThan(100)
})
