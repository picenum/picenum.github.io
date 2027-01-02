import * as T from 'three'
import { center } from '../data/game'
import type { World } from '../simulation/world'
import { floor } from './interaction'
import type { figures } from './figures'

// Short, separate grazing tracks keep animals inside the rotated fence.
export function herds(w: World, offset: number) {
  const animals = w.buildings
    .filter((b) => b.kind === 'sheepfold' || b.kind === 'pigsty')
    .flatMap((b) => {
      const sheep = b.kind === 'sheepfold',
        a = (b.turn * Math.PI) / 4,
        c = center(b)
      const frame = new T.Matrix4().makeRotationY(a).setPosition(c.x, floor(b) + 0.018, c.z)
      return Array.from({ length: 4 }, (_, i) => ({ frame, a, i, sheep }))
    })
  const position = new T.Vector3()
  function move(draw: ReturnType<typeof figures>['draw'], time: number) {
    let n = offset
    for (const { frame, a, i, sheep } of animals) {
      const u = time * (0.38 + i * 0.043) + i * 2.7
      const turn = Math.tanh(3 * Math.cos(u))
      const yaw = a + ((1 - turn) * Math.PI) / 2 + 0.24 * Math.cos(u * 2)
      position
        .set((i - 1.5) * (sheep ? 0.59 : 0.4), 0, 0.105 + 0.285 * Math.sin(u))
        .applyMatrix4(frame)
      const pose = (Math.abs(turn) < 0.85 ? 5 : 1) + (Math.floor(10 * u) % 4)
      draw(n++, position, yaw, sheep ? 10 : 11, pose, (sheep ? 0.95 : 0.84) + i * 0.04)
    }
  }
  return { count: offset + animals.length, move }
}
