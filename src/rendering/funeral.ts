import * as T from 'three'
import type { Building } from '../data/game'
import { activity, procession, type Resident } from '../simulation/citizens'
import type { Rite } from '../simulation/funerals'
import { walkHeight } from './buildings'
import type { figures } from './figures'
import { interact } from './interaction'
import { Kit } from './shapes'

// The bier and both attendants use the same path and door as the mourners.
export function bearers(
  group: T.Group,
  site: Building,
  rite: Rite,
  first: number,
  mesh: T.InstancedMesh,
  draw: ReturnType<typeof figures>['draw'],
  altitude: (b: Building) => number,
) {
  const leader: Resident = {
    id: rite.dead.id,
    home: rite.home,
    age: 'adult',
    ...procession(site, rite, 0),
  }
  const kit = new Kit()
  kit.timber('#754627', 0, 0, 0, 0.14, 0.026, 0.316)
  kit.linen('#fff0ce', 0, 0.037, 0, 0.111, 0.056, 0.285)
  for (const s of [-1, 1]) {
    kit.timber('#6b4124', s * 0.065, 0, 0, 0.019, 0.022, 0.399)
    kit.linen('#97442a', 0, 0.042, s * 0.082, 0.116, 0.06, 0.021)
  }
  const bier = kit.build()
  group.add(bier)
  const point = new T.Vector3(),
    offset = new T.Vector3()
  for (let i = 0; i < 2; i++) mesh.setColorAt(first + i, new T.Color('#553b42'))
  return (time: number) => {
    const task = activity(leader, time)!
    const { a, b, t } = task
    point.set(
      a.x + 0.5 + (b.x - a.x) * t,
      walkHeight(a, b, altitude(a), altitude(b), t),
      a.z + 0.5 + (b.z - a.z) * t,
    )
    let yaw = task.angle
    if (task.approach > 0) yaw = interact(point, task, leader.id, time)
    if (task.returning && task.approach < 1) yaw += Math.PI
    const lowering =
      task.purpose === 'funeral' && task.approach === 1
        ? Math.max(0, Math.min(1, task.rest - 7))
        : 0
    bier.visible =
      time >= rite.start + 2 && (task.purpose === 'funeral' ? task.rest < 8 : time < rite.start + 3)
    bier.position.copy(point)
    bier.position.y += 0.135 - 0.109 * lowering
    bier.rotation.y = yaw
    const pose = task.moving || task.approach < 1 ? 1 + (Math.floor(time * 5) % 4) : 7
    for (let i = 0; i < 2; i++) {
      const lateral = i ? 0.119 : -0.119
      offset.set(lateral * Math.cos(yaw), 0, -lateral * Math.sin(yaw)).add(point)
      draw(first + i, offset, yaw, 1, pose, 1)
    }
  }
}
