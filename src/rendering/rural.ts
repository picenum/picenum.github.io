import { roof } from './architecture'
import type { Kit } from './shapes'
const wood = '#814d2c',
  dark = '#553924',
  rope = '#e0b980'

export function paddock(k: Kit, sheep: boolean) {
  const edge = sheep ? 1.39 : 0.896
  k.soil(sheep ? '#a1a562' : '#a37555', 0, 0.031, 0, edge * 2 + 0.16, 0.052, 1.96)
  for (const s of [-1, 1]) {
    for (const z of [-0.9, -0.22, 0.41, 0.89])
      k.timber(wood, s * edge, 0.238, z, 0.064, 0.412, 0.068)
    for (const y of [0.156, 0.312]) {
      k.timber(wood, s * edge, y, 0, 0.048, 0.045, 1.82)
      k.timber(wood, (s * (edge + 0.249)) / 2, y, 0.89, edge - 0.249, 0.052, 0.045)
    }
    k.timber(wood, s * 0.249, 0.239, 0.89, 0.073, 0.433, 0.076)
    k.timber(wood, s * (edge - 0.095), 0.365, -0.232, 0.079, 0.702, 0.077)
    k.timber(wood, s * (edge - 0.226), 0.577, -0.232, 0.062, 0.36, 0.065, 0, 0, -s * 0.85)
    k.timber(dark, s * (edge - 0.096), 0.362, -0.577, 0.063, 0.647, 0.646)
    k.wheat('#dabb72', s * (edge - 0.323), 0.113, -0.549, 0.402, 0.134, 0.501)
  }
  k.masonry('#b2a081', 0, 0.19, -0.87, edge * 2, 0.297, 0.099)
  k.timber(wood, 0, 0.493, -0.87, edge * 2, 0.356, 0.072)
  k.timber(wood, 0, 0.67, -0.232, edge * 2, 0.086, 0.084)
  roof(k, 0, 0.715, -0.56, edge * 2 + 0.019, 0.813, sheep ? '#b46c3c' : '#97472e')
  const x = edge - 0.392
  k.timber(dark, x, 0.119, 0.664, 0.61, 0.138, 0.212)
  for (const s of [-1, 1]) k.timber(wood, x, 0.197, 0.664 + s * 0.103, 0.62, 0.094, 0.035)
  k.wheat('#eccc78', x, 0.199, 0.664, 0.55, 0.051, 0.172)
  k.masonry('#afa087', -x, 0.126, 0.666, 0.567, 0.156, 0.226)
  k.box('#618e8d', -x, 0.207, 0.666, 0.487, 0.012, 0.16)
}

function winch(k: Kit, x: number, z: number, ore: boolean) {
  for (const s of [-1, 1]) {
    k.timber(wood, x + s * 0.384, 0.613, z, 0.087, 1.184, 0.086)
    k.timber(wood, x + s * 0.384, 0.387, z - 0.187, 0.067, 0.78, 0.062, 0, 0.51)
    k.timber(wood, x + s * 0.301, 1.032, z, 0.068, 0.284, 0.06, 0, 0, s * 0.789)
  }
  k.timber(dark, x, 1.184, z, 0.981, 0.089, 0.115)
  k.log(wood, x, 1.034, z, 0.112, 1.036, 0.112, 0, 0, Math.PI / 2)
  k.log(rope, x, 1.034, z, 0.145, 0.23, 0.145, 0, 0, Math.PI / 2)
  k.timber(dark, x + 0.487, 1.14, z, 0.052, 0.25, 0.056)
  k.log(wood, x + 0.541, 1.25, z, 0.046, 0.16, 0.042, 0, 0, Math.PI / 2)
  if (ore) {
    k.log(rope, x, 0.729, z, 0.018, 0.565, 0.018)
    k.log(dark, x, 0.36, z, 0.23, 0.219, 0.23)
    k.log('#988460', x, 0.416, z, 0.241, 0.036, 0.241)
  } else {
    for (const s of [-1, 1])
      k.log(rope, x + s * 0.094, 0.68, z, 0.021, 0.636, 0.02, 0, 0, s * 0.301)
    k.strata('#ecdbb8', x, 0.286, z, 0.478, 0.203, 0.309)
    for (const s of [-1, 1]) k.box(rope, x + s * 0.187, 0.287, z, 0.026, 0.22, 0.33)
  }
}

export function extraction(k: Kit, kind: 'pit' | 'mine' | 'quarry') {
  k.soil(kind === 'pit' ? '#bc7149' : '#b89b72', 0, 0.026, 0, 1.977, 0.041, 1.972)
  if (kind === 'pit') {
    for (let i = 0; i < 3; i++) {
      const x = 0.295,
        z = -0.41
      const side = 0.523 - i * 0.088
      const y = 0.106 + i * 0.081
      for (const s of [-1, 1]) {
        k.strata('#d58b54', x + s * side, y, z, 0.162, 0.116, side * 2 + 0.124)
        k.strata('#b8693a', x, y, z + s * side, side * 2 - 0.156, 0.116, 0.14)
      }
    }
    k.box('#846049', 0.295, 0.249, -0.41, 0.54, 0.022, 0.54)
    for (const x of [-0.835, -0.431])
      for (const z of [-0.873, 0.07]) k.timber(wood, x, 0.417, z, 0.067, 0.764, 0.068)
    for (const h of [0.181, 0.469]) {
      k.timber(dark, -0.631, h, -0.411, 0.517, 0.049, 1.019)
      for (let i = 0; i < 4; i++)
        k.strata('#d38655', -0.635, h + 0.079, i * 0.239 - 0.764, 0.386, 0.118, 0.181)
    }
    roof(k, -0.633, 0.822, -0.406, 0.679, 1.124, '#bb5936')
    for (let i = 0; i < 10; i++)
      k.strata(
        i % 3 ? '#d28658' : '#c06f47',
        0.211 + (i % 3) * 0.249,
        0.108 + 0.111 * Math.floor(i / 6),
        0.364 + 0.278 * (Math.floor(i / 3) % 2),
        0.221,
        0.105,
        0.251,
      )
    return
  }
  if (kind === 'mine') {
    for (const s of [-1, 1]) {
      k.crag('#807366', s * 0.56, 0.39, -0.498, 0.794, 0.894, 0.96, s * 0.729, 0.171)
      k.crag('#938778', s * 0.465, 0.692, -0.559, 0.698, 0.647, 0.698, s * 0.951, 0.257)
      k.crag('#725843', s * 0.722, 0.156, -0.113, 0.451, 0.402, 0.433, s * 0.438)
      k.timber(wood, s * 0.28, 0.39, -0.138, 0.108, 0.681, 0.094)
    }
    k.crag('#85786a', 0, 0.846, -0.539, 1.25, 0.592, 0.885, 0.321)
    k.timber(wood, 0, 0.79, -0.415, 0.808, 0.059, 0.615)
    for (const s of [-1, 1])
      k.timber(wood, 0.188 * s, 0.611, -0.071, 0.06, 0.287, 0.067, 0, 0, s * 0.789)
    k.box('#201a14', 0, 0.377, -0.182, 0.51, 0.664, 0.049)
    k.timber(wood, 0, 0.711, -0.125, 0.769, 0.107, 0.166)
    for (let i = 0; i < 7; i++)
      k.crag(
        i % 2 ? '#76483a' : '#555058',
        -0.734 + 0.142 * (i % 3),
        0.12 + 0.053 * (i % 3),
        0.224 + i * 0.087,
        0.219,
        0.237,
        0.281,
        i,
      )
    winch(k, 0.409, 0.43, true)
    return
  }
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 5; i++) {
      const h = 0.235 + 0.321 * row + (i === 0 ? 0.178 : i === 4 ? 0.08 : 0)
      k.strata(
        (i + row) % 3 ? '#ecdcb8' : '#d6be97',
        (i - 2) * 0.379,
        h / 2 + 0.039,
        0.011 - row * 0.378,
        0.375,
        h,
        0.379,
      )
    }
  winch(k, -0.239, 0.351, false)
  for (let i = 0; i < 3; i++)
    k.strata('#f0d7b1', 0.643, 0.136 + i * 0.17, 0.507, 0.439, 0.168, 0.543, 0.039 * i)
}
