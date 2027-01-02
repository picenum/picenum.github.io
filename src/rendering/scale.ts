import { type Kind, workshopKinds } from '../data/game'

// Local art scale. Foundations, simulation footprints and river elevations remain in map units.
export const figureScale = 0.56
export const driverOffset = 0.526 * figureScale
export function elevationScale(kind: Kind) {
  switch (kind) {
    case 'temple':
      return 1.24
    case 'forum':
      return 1.16
    case 'theater':
      return 1.04
    case 'tower':
    case 'plaza':
      return 1
    case 'well':
      return 0.58
    case 'house':
      return 0.76
    case 'market':
    case 'shop':
      return 0.68
    case 'fort':
    case 'baths':
    case 'library':
      return 1.03
    case 'forest':
    case 'quarry':
    case 'pit':
    case 'mine':
      return 0.86
    case 'tavern':
      return 0.72
    default:
      return workshopKinds.includes(kind) ? 0.73 : 0.8
  }
}

export const templeSteps = Array.from({ length: 8 }, (_, i) => ({
  top: 0.05 + i * 0.045,
  front: 1.425 - i * 0.06,
}))
export const altarZ = templeSteps[4].front - 0.03
export const altarHeight = 0.396
