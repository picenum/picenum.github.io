import { expect, it } from 'vitest'
import { cartTrack } from './handcarts'
import { driverOffset } from './scale'
import type { Building } from '../data/game'

it('il carrettiere cambia lato a fine strada e segue la curva di ritorno', () => {
  const road = (x: number, z: number): Building => ({ x, z, turn: 0, kind: 'road', pavement: 1 })
  const at = cartTrack([road(0, 0), road(0, 1), road(1, 1)], 0)
  const out = at(0.5)
  expect(out.pos.z - driverOffset * Math.cos(out.yaw)).toBeLessThan(out.pos.z)
  expect(at(1 / 0.88).yaw).toBeCloseTo(Math.PI / 4)
  expect(at(2.3 / 0.88).turning).toBe(true)
  const back = at(3 / 0.88)
  expect(back.returning).toBe(true)
  expect(back.pos.x - driverOffset * Math.sin(back.yaw)).toBeGreaterThan(back.pos.x)
  expect(at(5.36 / 0.88).pos.z).toBeCloseTo(0.5)
})
