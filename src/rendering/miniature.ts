import * as T from 'three'

// A tilt-shift lens approximation. Keep the playing strip sharp and sample
// a small disk around each pixel only near the foreground and horizon.
export function miniature(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1)
  const size = new T.Vector2()
  const scene = new T.Scene()
  const camera = new T.Camera()
  const shader = new T.ShaderMaterial({
    uniforms: { picture: { value: target.texture }, pixels: { value: size } },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
    varying vec2 coord;
    void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}
  `,
    fragmentShader: `
    uniform sampler2D picture;
    uniform vec2 pixels;
    varying vec2 coord;
    void main(){
      vec3 rgb=texture2D(picture,coord).rgb;
      float blur=smoothstep(.15,.55,abs(coord.y-.47));
      if(blur>.01){
        vec2 r=blur*min(4.0,pixels.y*.0045)/pixels;
        vec3 sum=rgb*2.;
        for(int i=0;i<10;i++){
          float a=float(i)*2.39996;
          vec2 offset=r*vec2(cos(a),sin(a))*sqrt((float(i)+1.)*.1);
          sum+=texture2D(picture,coord+offset).rgb;
        }
        rgb=sum/12.;
      }
      vec2 p=coord*2.-1.;
      float light=dot(rgb,vec3(.2126,.7152,.0722));
      rgb=mix(vec3(light),rgb,1.10)*(1.04-.105*dot(p,p));
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }
  `,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
  plane.frustumCulled = false
  scene.add(plane)
  return (town: T.Scene, eye: T.Camera, enabled: boolean) => {
    if (!enabled) {
      if (target.width > 1) target.setSize(1, 1)
      renderer.render(town, eye)
      return
    }
    renderer.getDrawingBufferSize(size)
    target.samples = Math.min(innerWidth, innerHeight) < 700 ? 0 : 2
    target.setSize(size.x, size.y)
    renderer.setRenderTarget(target)
    renderer.render(town, eye)
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
  }
}
