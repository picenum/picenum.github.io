import { height, limit } from './terrain'
import { rules } from '../simulation/construction'

// A half-cell lattice gives the same nine probes as bounds() for every 1×1 lot.
// Share the adjacent height samples, keeping just one row in memory.
export function steepCells() {
  const size = limit * 2
  const steep = new Uint8Array(size * size)
  const north = new Float64Array(2 * size + 1)
  for (let col = 0; col < north.length; col++) north[col] = height(col / 2 - limit, -limit - 0.25)
  for (let row = 0; row <= 2 * size; row++) {
    const z = row / 2 - limit
    let west = height(-limit - 0.25, z)
    for (let col = 0; col < north.length; col++) {
      const x = col / 2 - limit
      const east = height(x + 0.25, z),
        south = height(x, z + 0.25)
      const grade = Math.hypot(east - west, south - north[col]) * 2
      west = east
      north[col] = south
      if (grade <= rules.rockGrade) continue
      // An edge or corner belongs to every adjacent lot.
      for (let j = Math.max(0, Math.floor((row - 1) / 2)); j <= row / 2 && j < size; j++)
        for (let i = Math.max(0, Math.floor((col - 1) / 2)); i <= col / 2 && i < size; i++)
          steep[j * size + i] = 1
    }
  }
  return steep
}
