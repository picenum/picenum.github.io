import { altarZ, altarHeight, elevationScale } from './scale'
import * as T from 'three'
import { center } from '../data/game'
import { ritual } from '../simulation/citizens'
import type { services } from '../simulation/services'
import { floor } from './interaction'

// One transparent batch, with soft edges and independent rising particles.
const plane = new T.PlaneGeometry()
const smoke = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `
    varying vec2 v;
    varying float alpha;
    varying vec3 tint;
    void main(){
      v=uv*2.-1.;
      vec4 pos=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
      pos.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
      gl_Position=projectionMatrix*pos;
      alpha=instanceMatrix[2][2];
      tint=instanceColor;
    }`,
  fragmentShader: `
    varying vec2 v;
    varying float alpha;
    varying vec3 tint;
    void main(){
      float r=dot(v,v);
      gl_FragColor=vec4(tint,alpha*(1.-smoothstep(.0,1.,r)));
      #include <colorspace_fragment>
    }`,
})
export function embers(report: ReturnType<typeof services>) {
  const fires = [...report.emergencies]
    .filter(([, issue]) => issue === 'fire')
    .map(([b]) => ({ ...center(b), y: floor(b) + 0.4, altar: false }))
  for (const b of report.active) {
    if (b.kind !== 'temple') continue
    const a = (b.turn * Math.PI) / 4,
      c = center(b)
    fires.push({
      x: c.x + altarZ * Math.sin(a),
      z: c.z + altarZ * Math.cos(a),
      y: floor(b) - 0.04 + altarHeight * elevationScale('temple'),
      altar: true,
    })
  }
  if (!fires.length) return
  const count = 26
  const mesh = new T.InstancedMesh(plane, smoke, count * fires.length)
  mesh.frustumCulled = false
  const m = new T.Matrix4(),
    color = new T.Color()
  fires.forEach(({ altar }, j) => {
    for (let i = 0; i < count; i++)
      mesh.setColorAt(
        j * count + i,
        color.set(i < 12 ? (altar ? '#e7d6bc' : '#403632') : i % 2 ? '#ff6020' : '#ffce53'),
      )
  })
  function move(time: number) {
    fires.forEach(({ x, y, z, altar }, j) => {
      const scale = altar ? 0.15 : 1
      for (let i = 0; i < count; i++) {
        const flame = i >= 12
        const t = (time * (flame ? 1.38 : 0.41) + i * 0.618) % 1
        const phase = i * 31 + j * 19
        const radius = scale * (flame ? 0.39 * (1 - t) : 0.18)
        const width = scale * (flame ? 0.57 * (1 - t) : 0.59 + 0.94 * t)
        const alpha = altar && !ritual(time) ? 0 : flame ? 1 - t * t : 0.75 * (1 - t)
        m.makeScale(width, width * (flame ? 2.45 : 1.24), alpha).setPosition(
          x + Math.cos(phase + t * 1.8) * radius + (flame ? 0 : t * t * 0.76 * scale),
          y + scale * (flame ? t * 1.09 : 0.62 + t * 2.35),
          z + Math.sin(phase + t) * radius + (flame ? 0 : 0.42 * t * scale),
        )
        mesh.setMatrixAt(j * count + i, m)
      }
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, move }
}
