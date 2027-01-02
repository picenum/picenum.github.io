import { expect, it } from 'vitest'
import { categories, types } from '../data/game'
import { sexOf } from '../simulation/life'
import { citizenName, it as texts } from './it'

it('assegna un nome coerente con la figura anche dopo diverse generazioni', () => {
  const names = new Set<string>()
  for (let id = 0; id < 500; id++) {
    const name = citizenName(id)
    const [first, family] = name.split(' ')
    expect(texts.names[sexOf(id)]).toContain(first)
    expect(texts.families[sexOf(id)]).toContain(family)
    names.add(name)
  }
  expect(names.size).toBe(500)
})
it('include ogni costruzione una sola volta e almeno quattro voci per categoria', () => {
  const groups = Object.values(categories)
  expect(groups.flat().sort()).toEqual([...types].sort())
  expect(groups.every((g) => g.length >= 4)).toBe(true)
})
