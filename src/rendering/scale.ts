import { type Kind, workshopKinds } from '../data/game'

// Local art scale. Foundations, simulation footprints and river elevations remain in map units.
export const figureScale = 0.71
export const driverOffset = 0.526 * figureScale
export function elevationScale(kind: Kind) {
  switch (kind) {
    case 'temple':
      return 1.13
    case 'forum':
    case 'curia':
      return 1.08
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
      return 0.91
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
