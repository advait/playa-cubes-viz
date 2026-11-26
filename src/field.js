import * as T from 'three'
import { diffuserGeometry } from './bevel.js'
import { random } from './catalog.js'
import { averageSpacing } from './spacing.js'

const program = `
uniform float clockT, gain, fade, dust, night;
uniform int showA, showB;
uniform vec3 audioBands;
uniform sampler2D positions;
float band(float phase){return .5+.5*cos(phase);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
vec4 signal(int show,vec3 p,float id){
  float t=clockT, r=length(p.xz), a=atan(p.z,p.x);
  vec3 mint=vec3(.012,1.05,.54), pink=vec3(1.34,.018,.29), blue=vec3(.022,.21,.89);
  vec3 amber=vec3(1.26,.32,.018);
  vec4 outp=vec4(0.);
  if(show==0){
    float d=length(p.xz-vec2(-5.,2.))+.72*p.y;
    float interference=sin(length(p.xz-vec2(8.,-7.))*.54-t*.48+p.y);
    float wave=band(d*.99-t*.85+interference*.9);
    float hue=band(.28*d+.16*p.x+.13*p.y-.18*t+interference*.6);
    vec3 c=mix(mix(blue,mint,smoothstep(.05,.37,hue)),pink,smoothstep(.58,.79,hue));
    c=mix(c,amber,.85*smoothstep(.9,1.,hue)*band(p.z*.35));
    outp=vec4(c*(.085+1.8*pow(wave,2.2)),.028*pow(wave,8.));
  }else if(show==1){
    float curl=sin(.23*p.x+.41*p.y+.22*t)+.56*sin(.32*p.z-.39*t+sin(.38*p.y));
    float w=band(3.2*curl+.42*p.z-.55*p.y);
    outp=vec4(mix(mint,vec3(.49,.025,1.1),smoothstep(-.35,.7,curl))*(.15+2.3*w*w),.03*w);
  }else if(show==2){
    float bass=pow(band(r*.95-t*3.05+.72*p.y),5.)*(.4+1.8*audioBands.x);
    float mid=pow(band(3.*a+.43*r+.88*p.y-t*1.6),3.)*(.32+audioBands.y);
    outp=vec4(pink*(.12+bass)+amber*mid,step(.93,hash(id+floor(t*3.)))*audioBands.z*1.2);
  }else if(show==3){
    float swarm=0.;
    for(int i=0;i<6;i++){
      float k=float(i);
      vec3 q=vec3(sin(.19*t+k*2.4)*10.,1.5+1.4*sin(.36*t+k),cos(.23*t+k*1.6)*9.);
      vec3 v=(p-q)*vec3(.44,.76,.44); swarm+=1.8*exp(-dot(v,v)*.24);
    }
    float glint=pow(band(id*5.36+t*(1.7+hash(id)*1.5)),14.);
    outp=vec4(mix(vec3(.025,.38,.13),vec3(.94,1.06,.12),glint)*(.14+swarm+glint),.14*glint);
  }else if(show==4){
    float scan=max(max(pow(band(.72*p.x-t*1.5),16.),pow(band(.82*p.z+t),16.)),pow(band(1.3*p.y+.51*t),12.));
    // A white sync flash precedes twelve Manchester-coded address bits.
    // Each bit has one bright and one dim half, so every fixture carries a clock.
    float phase=mod(t,12.), slot=floor(max(0.,phase-.55)*3.);
    float bit=mod(floor(id/exp2(min(slot,11.))),2.);
    float halfBit=step(.5,fract(max(0.,phase-.55)*3.));
    float encoded=abs(bit-halfBit);
    vec3 channel=vec3(mod(slot,3.)==0.,mod(slot,3.)==1.,mod(slot,3.)==2.);
    vec3 pulse=phase<.55?vec3(1.,.84,.69)*exp(-phase*5.):channel*(.045+1.1*encoded);
    vec3 c=mix(mix(blue,mint,band(p.y+p.z*.22))*(.16+2.45*scan),pulse,
      smoothstep(0.,.12,phase)*(1.-smoothstep(4.55,5.45,phase)));
    outp=vec4(c,scan*.12);
  }else if(show==5){
    float ember=band(r*.36+1.6*sin(p.x*.37-t*.52)+p.z*.31+p.y*.85-t);
    outp=vec4(mix(vec3(.64,.013,.022),amber,ember)*(.16+2.2*ember*ember),.24*pow(ember,9.));
  }else{
    float spiral=band(3.*a+.61*r-1.13*p.y-t*1.35);
    outp=vec4(mix(vec3(.52,.02,.93),vec3(.015,.72,1.1),band(a*2.+p.y-.24*t))*(.14+2.3*pow(spiral,2.)),.055*spiral);
  }
  return outp;
}
void main(){
  ivec2 cell=ivec2(gl_FragCoord.xy);
  vec3 p=texelFetch(positions,cell,0).xyz;
  float id=float(cell.x+64*cell.y);
  vec4 s=signal(showA,p,id);
  if(fade>0.)s=mix(s,signal(showB,p,id),fade);
  gl_FragColor=vec4((s.rgb+s.w*vec3(1.,.80,.59))*gain,1.);
}`
const readSignal = `
uniform sampler2D lights;
varying vec3 emission;
varying float distanceFog;
void lightAt(vec3 p){
  emission=texelFetch(lights,ivec2(gl_InstanceID%64,gl_InstanceID/64),0).rgb;
  distanceFog=length(cameraPosition-p);
}`
const cubeVert =
  readSignal +
  `
varying vec3 localP, normalW, toEye;
void main(){
  vec3 center=instanceMatrix[3].xyz;
  lightAt(center);
  vec4 world=instanceMatrix*vec4(position,1.);
  localP=position; normalW=normalize(mat3(instanceMatrix)*normal); toEye=cameraPosition-world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}`
const cubeFrag = `
varying vec3 emission,localP,normalW,toEye; varying float distanceFog; uniform float dust;
void main(){
  vec3 n=normalize(normalW);
  float edge=pow(1.-max(0.,dot(normalize(toEye),n)),2.8);
  float core=exp(-9.*max(0.,dot(localP,localP)-.25));
  float grain=fract(sin(dot(localP,vec3(1025.4,382.51,772.3)))*2342.8);
  float facets=.57+.27*n.y+.17*n.x+.095*n.z;
  vec3 color=emission*(facets+.31*core+.14*edge+.042*grain);
  color+=vec3(.18,.11,.076)*core*dot(emission,vec3(.25,.52,.23))+.012*max(.1,n.y);
  gl_FragColor=vec4(color*exp(-distanceFog*.0025*dust),1.);
}`
const spillVertex =
  readSignal +
  `
uniform float spillRadius; varying vec2 radial; varying float altitude;
void main(){
  vec3 center=instanceMatrix[3].xyz; lightAt(center);
  float size=length(instanceMatrix[0].xyz);
  altitude=max(0.,center.y-.5*size); float reach=size*4.15+.81*altitude;
  vec3 world=vec3(center.x+position.x*reach,.006,center.z+position.y*reach);
  radial=position.xy; gl_Position=vec4(world.xz/spillRadius,0.,1.);
}`
const spillFragment = `
uniform float spillRadius; varying vec2 radial; varying float altitude; varying vec3 emission;
void main(){float r=dot(radial,radial);float pool=exp(-6.8*r)*pow(max(0.,1.-r),2.);
  gl_FragColor=vec4(emission*pool*.17/(1.+altitude*altitude*1.65),1.);}`

export function createField(scene, uniforms) {
  // Evaluate the show once per fixture. Both instanced passes read the same
  // HDR texel, independent of bevel tessellation and screen resolution.
  const cells = new Float32Array(64 * 47 * 4)
  const positions = new T.DataTexture(cells, 64, 47, T.RGBAFormat, T.FloatType)
  const lights = new T.WebGLRenderTarget(64, 47, {
    type: T.HalfFloatType,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
    depthBuffer: false,
  })
  uniforms.positions = { value: positions }
  uniforms.lights = { value: lights.texture }
  const lightScene = new T.Scene(),
    camera = new T.Camera()
  const evaluator = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: program,
      depthTest: false,
      depthWrite: false,
    }),
  )
  evaluator.frustumCulled = false
  lightScene.add(evaluator)
  const spillMap = new T.WebGLRenderTarget(384, 384, {
    type: T.HalfFloatType,
    depthBuffer: false,
  })
  const spillScene = new T.Scene()
  uniforms.spillMap = { value: spillMap.texture }
  uniforms.spillRadius = { value: 25 }
  const cube = new T.InstancedMesh(
    diffuserGeometry(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: cubeVert,
      fragmentShader: cubeFrag,
    }),
    3000,
  )
  const spill = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: spillVertex,
      fragmentShader: spillFragment,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.FrontSide,
    }),
    3000,
  )
  spill.instanceMatrix = cube.instanceMatrix
  spill.renderOrder = 1
  cube.frustumCulled = spill.frustumCulled = false
  scene.add(cube)
  spillScene.add(spill)
  const dummy = new T.Object3D()
  function update(s) {
    const points = []
    const rng = random(1759),
      tau = Math.PI * 2
    cube.count = spill.count = s.count
    uniforms.spillRadius.value = s.radius + 3 + s.height
    for (let i = 0; i < s.count; i++) {
      const u = (i + 0.4) / s.count,
        a = i * 2.399963 + (rng() - 0.5) * 0.022
      let r = Math.sqrt(u) * s.radius,
        x = r * Math.cos(a),
        z = r * Math.sin(a),
        y = 0
      if (s.layout === 0) {
        x += (rng() - 0.5) * s.radius * 0.038
        z += (rng() - 0.5) * s.radius * 0.038
        const trail = z - Math.sin(x * 0.23) * 1.9
        z += Math.sign(trail) * 0.75 * Math.exp(-Math.abs(trail) * 0.24)
        y =
          s.height *
          Math.pow(rng(), 3) *
          (0.27 + 0.73 * Math.pow(Math.sin(x * 0.19 + z * 0.14), 2))
      } else if (s.layout === 1) {
        y =
          2 +
          s.height *
            (0.12 +
              0.53 * (0.5 + 0.5 * Math.sin(0.24 * x + 0.17 * z)) +
              0.35 * rng())
      } else if (s.layout === 2) {
        const rings = 17,
          ring = Math.min(rings - 1, Math.floor(Math.sqrt(u) * rings))
        r = s.radius * (0.19 + (0.81 * ring) / (rings - 1))
        x = r * Math.cos(a)
        z = r * Math.sin(a)
        y = s.height * (ring / (rings - 1)) ** 1.5
      } else if (s.layout === 3) {
        const cluster = i % 9,
          v = rng(),
          arch = cluster % 2 === 0,
          rot = cluster * 2.39996
        const along = arch
          ? (v - 0.5) * s.radius * 0.4
          : (rng() - 0.5) * s.radius * 0.09
        const across = (rng() - 0.5) * s.radius * 0.09
        x =
          s.radius * 0.73 * Math.cos(rot) +
          along * Math.cos(rot) +
          across * Math.sin(rot)
        z =
          s.radius * 0.73 * Math.sin(rot) +
          along * Math.sin(rot) -
          across * Math.cos(rot)
        y =
          s.height *
          (arch ? Math.sin(v * Math.PI) * (0.75 + 0.25 * rng()) : rng())
      } else {
        if (i % 3 === 0) {
          r = s.radius * (0.61 + 0.27 * rng())
          x = r * Math.cos(a)
          z = r * Math.sin(a)
          y = s.height * (0.69 + 0.21 * Math.cos(a * 3) + 0.1 * rng())
        } else y = 0.12 * s.height * rng()
      }
      dummy.position.set(x, y + s.size * 0.5 + 0.012, z)
      points.push(dummy.position.toArray())
      dummy.position.toArray(cells, i * 4)
      dummy.rotation.set(0, rng() * tau, 0)
      dummy.scale.setScalar(s.size)
      dummy.updateMatrix()
      cube.setMatrixAt(i, dummy.matrix)
    }
    cube.instanceMatrix.needsUpdate = true
    positions.needsUpdate = true
    return averageSpacing(points)
  }
  return {
    update,
    tick(renderer) {
      renderer.setRenderTarget(lights)
      renderer.render(lightScene, camera)
      renderer.setRenderTarget(spillMap)
      renderer.render(spillScene, camera)
      renderer.setRenderTarget(null)
    },
  }
}
