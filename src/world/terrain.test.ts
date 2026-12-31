import { describe, it, expect } from 'vitest'
import { cell, height, waterLevel, sample } from './terrain'
import { checkSite, validate, rules } from '../simulation/construction'
import { balance } from '../data/game'
describe('griglia e morfologia', () => {
  it('usa il bordo inferiore anche per valori negativi', () =>
    expect(cell(-0.02, 1.93)).toEqual({ x: -1, z: 1 }))
  it('interpola i quattro campioni', () => expect(sample((i, j) => i * j, 1.5, 2.5)).toBe(3.75))
  it('distingue il pianoro e il letto del Tronto', () => {
    expect(height(0, 0)).toBeGreaterThan(0)
    expect(height(1, -19)).toBeLessThan(waterLevel(1, -19))
  })
  it('blocca acqua, occupazione fuori mappa e pendenze', () => {
    const road = { kind: 'road', turn: 0, x: 1, z: -19 } as const
    expect(validate([], balance.stock, road)).toBe('water')
    expect(validate([], balance.stock, { ...road, x: 32 })).toBe('outside')
    const site = { lo: 1, hi: 1.2, grade: 0.2, shore: 1.5, rock: false }
    expect(checkSite(site, 'road')).toBeNull()
    expect(checkSite({ ...site, grade: rules.maxSlope + 0.01 }, 'road')).toBe('slope')
    expect(checkSite({ ...site, hi: site.lo + rules.maxRise + 0.01 }, 'road')).toBe('slope')
    expect(checkSite({ ...site, shore: 0.3 }, 'road')).toBe('shore')
    expect(checkSite({ ...site, rock: true }, 'road')).toBe('rock')
    expect(checkSite({ ...site, rock: true }, 'quarry')).toBeNull()
  })
})
