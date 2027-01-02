import * as T from 'three'
import atlas from './figures.webp'
import { view } from '../input/camera'
import { figureScale } from './scale'

// Layout shared with scripts/figures.mjs. Four blocks per row, eight
// headings across each block, ten poses down. The local foot is 14/60
// of a tile from its bottom edge, including space for a forward stride.
const plane = new T.PlaneGeometry()
const flat = new T.Matrix4().makeRotationX(-Math.PI / 2)
// Soft contact at ground level even when the device has shadow maps off.
const contact = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `
    varying vec2 ground;
    void main(){
      ground=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec2 ground;
    void main(){
      gl_FragColor=vec4(.07,.04,.02,.37*(1.-smoothstep(.05,1.,dot(ground,ground))));
    }`,
})
let material: T.MeshBasicMaterial | undefined
function spriteMaterial() {
  const map = new T.TextureLoader().load(atlas, () => {
    view.dirty = true
  })
  map.colorSpace = T.SRGBColorSpace
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.32 })
  m.onBeforeCompile = (shader) => {
    // The green dye in the adult model is a mask. Restore the selected
    // tunic colour while retaining the lighting baked into each fold.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      vec3 fabric=diffuseColor.rgb;
      float dye=smoothstep(.03,.14,fabric.g-max(fabric.r,fabric.b));
      diffuseColor.rgb=mix(fabric,vColor.rgb*fabric.g*2.,dye);
    `,
    )
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
   vec4 data=instanceMatrix[0];
   float eye=atan(viewMatrix[0][2],viewMatrix[2][2]);
   float direction=mod(floor((data.y-eye)*1.273239545+.5),8.);
   vec2 tile=vec2(mod(data.z,4.)*8.+direction,39.-floor(data.z/4.)*10.-data.w);
   vMapUv=(tile+uv)/vec2(32.,40.);
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=vec2(position.x*.6,position.y*.6+.16)*data.x;
   // The front hoof of a foreshortened animal projects below its
   // centre. Bring the lower edge forward so the ground cannot cut it.
   mvPosition.z+=max(0.,-.16-position.y*.6)*data.x*1.6;
   gl_Position=projectionMatrix*mvPosition;
 `,
    )
  }
  return m
}
export function figures(count: number) {
  material ??= spriteMaterial()
  const mesh = new T.InstancedMesh(plane, material, count)
  // The fragment shader also needs a colour buffer in animal-only towns.
  if (count) mesh.setColorAt(0, new T.Color())
  else mesh.visible = false
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const shade = new T.InstancedMesh(plane, contact, count)
  shade.frustumCulled = false
  shade.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const matrix = new T.Matrix4(),
    disc = new T.Matrix4(),
    rad = new T.Vector3()
  function draw(
    index: number,
    p: T.Vector3,
    yaw: number,
    style: number,
    pose: number,
    scale: number,
  ) {
    // Pack per-instance parameters in the unused basis of a facing quad.
    const data = matrix.elements
    const extent = scale * figureScale
    const width = style === 10 || style === 11 ? 0.27 : 0.22
    const length = style === 10 || style === 11 ? 0.49 : 0.19
    disc
      .makeRotationY(yaw)
      .multiply(flat)
      .scale(rad.set(width * extent, length * extent, 1))
      .setPosition(p.x, p.y - 0.008, p.z)
    shade.setMatrixAt(index, disc)
    data[0] = extent
    data[1] = yaw
    data[2] = style
    data[3] = pose
    mesh.setMatrixAt(index, matrix.setPosition(p))
  }
  return { mesh, draw, shade }
}
