import { figureScale } from './scale'
import * as T from 'three'
import { center } from '../data/game'
import type { World } from '../simulation/world'
import { floor } from './interaction'

// Short, separate grazing tracks keep animals inside the rotated fence.
export function herds(w: World, offset: number) {
  const group = w.buildings
    .filter((b) => b.support !== 'base' && (b.kind === 'sheepfold' || b.kind === 'pigsty'))
    .flatMap((b) => {
      const sheep = b.kind === 'sheepfold'
      const c = center(b)
      const frame = new T.Matrix4()
        .makeRotationY((b.turn * Math.PI) / 4)
        .setPosition(c.x, floor(b) + 0.03, c.z)
      return Array.from({ length: 4 }, (_, i) => ({ frame, sheep, i }))
    })
  const size = new T.Vector3().setScalar(figureScale)
  const local = new T.Matrix4(),
    body = new T.Matrix4(),
    scale = new T.Vector3(),
    color = new T.Color()
  const count = offset + group.length * 10
  function paint(mesh: T.InstancedMesh) {
    group.forEach(({ sheep, i }, j) => {
      for (let k = 0; k < 10; k++) {
        const wool = i % 2 ? '#f4ebcf' : '#ded5bd'
        mesh.setColorAt(
          offset + j * 10 + k,
          color.set(
            sheep
              ? k < 2
                ? wool
                : '#594638'
              : k === 3
                ? '#eba096'
                : k >= 6
                  ? '#884d3c'
                  : '#cc816b',
          ),
        )
      }
    })
  }
  function move(mesh: T.InstancedMesh, time: number) {
    let n = offset
    function part(x: number, y: number, z: number, width: number, h: number, d: number, pitch = 0) {
      local
        .makeRotationX(pitch)
        .scale(scale.set(width, h, d))
        .setPosition(x, y, z)
        .premultiply(body)
      mesh.setMatrixAt(n++, local)
    }
    for (const { frame, sheep, i } of group) {
      const u = time * 0.45 + i * 2.7
      const turn = Math.tanh(3 * Math.cos(u))
      const down = Math.sin(u * 3) * 0.045
      body
        .makeRotationY(((1 - turn) * Math.PI) / 2 + 0.24 * Math.cos(u * 2))
        .setPosition((i - 1.5) * (sheep ? 0.59 : 0.4), 0, -0.055 + 0.235 * Math.sin(u))
        .scale(size)
        .premultiply(frame)
      part(0, 0.195, 0, sheep ? 0.232 : 0.212, 0.33, 0.213, Math.PI / 2)
      part(0, 0.235, 0.072, 0.191, 0.167, 0.214)
      part(0, 0.198 + down, 0.191, 0.135, 0.137, 0.134)
      part(0, 0.161 + down, 0.256, 0.1, 0.061, 0.079)
      for (const side of [-1, 1])
        part(side * 0.064, 0.256 + down, 0.18, 0.053, 0.08, 0.043, sheep ? 1.12 : 0.17)
      for (const side of [-1, 1])
        for (const end of [-1, 1])
          part(
            side * 0.061,
            0.083,
            end * 0.103,
            0.044,
            0.166,
            0.049,
            side * end * Math.sin(10 * u) * 0.25 * turn,
          )
    }
  }
  return { count, paint, move }
}
