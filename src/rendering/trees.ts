import * as T from 'three'
import atlasUrl from './foliage.png'

// Reorient a single shared quad, including its CPU vertices for ray picking.
const plane = new T.PlaneGeometry(1, 1)
const corners = plane.attributes.position.clone()
plane.boundingSphere = new T.Sphere(new T.Vector3(), 1)
const tilt = { value: 0 }
const tile = 192
let pixels: Uint8ClampedArray | undefined
export function faceTrees(camera: T.Camera) {
  const point = new T.Vector3()
  const positions = plane.attributes.position
  const pitch = Math.asin(point.set(0, 0, 1).applyQuaternion(camera.quaternion).y)
  tilt.value = T.MathUtils.clamp((pitch - 0.66) / 0.43, 0, 1)
  const anchor = T.MathUtils.lerp(Math.cos(0.66), Math.cos(1.09), tilt.value) / 2.5
  for (let i = 0; i < 4; i++) {
    point.fromBufferAttribute(corners, i)
    point.y += anchor
    point.applyQuaternion(camera.quaternion)
    positions.setXYZ(i, point.x, point.y, point.z)
  }
  positions.needsUpdate = true
}
export function treeMaterial(redraw: () => void) {
  const map = new T.TextureLoader().load(atlasUrl, (texture) => {
    const canvas = document.createElement('canvas')
    canvas.width = tile * 4
    canvas.height = tile * 2
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(texture.image, 0, 0)
    pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
    redraw()
  })
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshBasicMaterial({ map, alphaTest: 0.32 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tilt = tilt
    shader.fragmentShader =
      'uniform float tilt;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
       vec2 tileUV = vec2((vColor.r+vMapUv.x)*.25,vMapUv.y*.5);
       vec4 nearTree=texture2D(map,tileUV+vec2(0.,.5));
       vec4 farTree=texture2D(map,tileUV);
       diffuseColor=mix(nearTree,farTree,tilt);
       diffuseColor.rgb*=vColor.g;
     `,
        )
        .replace('#include <color_fragment>', '')
  }
  return material
}
export type Crown = { x: number; y: number; z: number; scale: number; species: number; id?: number }
export function treeBatch(crowns: Crown[], material: T.Material) {
  const mesh = new T.InstancedMesh(plane, material, crowns.length)
  const matrix = new T.Matrix4(),
    color = new T.Color()
  mesh.userData.crowns = crowns
  crowns.forEach(({ x, y, z, scale, species }, i) => {
    const w = 2.5 * scale
    mesh.setMatrixAt(i, matrix.makeScale(w, w, w).setPosition(x, y + 0.035, z))
    mesh.setColorAt(i, color.setRGB(species, 0.85 + scale * 0.23, 0))
  })
  return mesh
}
export function treeAt(hit: T.Intersection) {
  const crown: Crown | undefined = hit.object.userData.crowns?.[hit.instanceId ?? -1]
  if (!crown || !hit.uv || !pixels) return
  const x = crown.species * tile + Math.floor(hit.uv.x * tile)
  const y = Math.floor((1 - hit.uv.y) * tile)
  const i = 4 * (y * tile * 4 + x) + 3
  if (T.MathUtils.lerp(pixels[i], pixels[i + tile * tile * 16], tilt.value) > 80) return crown.id
}
