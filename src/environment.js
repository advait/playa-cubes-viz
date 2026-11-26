import * as T from 'three'
import { random } from './catalog.js'
import { makeReferences } from './references.js'

function playaTexture() {
  const canvas = document.createElement('canvas'),
    n = 512,
    k = 12,
    rng = random(122102)
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d'),
    pixels = ctx.createImageData(n, n)
  const sites = Array.from({ length: k * k }, () => [
    0.16 + 0.68 * rng(),
    0.16 + 0.68 * rng(),
    rng(),
  ])
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u =
          (x * k) / n +
          0.043 * Math.sin(((y * 2 * Math.PI) / n) * 10) +
          0.017 * Math.sin((((x + y) * 2 * Math.PI) / n) * 27),
        v = (y * k) / n + 0.045 * Math.sin(((x * 2 * Math.PI) / n) * 9)
      const ix = Math.floor(u),
        iy = Math.floor(v)
      let best = 9,
        next = 10,
        tint = 0
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const s = sites[((ix + i + k) % k) + k * ((iy + j + k) % k)],
            dx = ix + i + s[0] - u,
            dy = iy + j + s[1] - v,
            d = dx * dx + dy * dy
          if (d < best) {
            next = best
            best = d
            tint = s[2]
          } else if (d < next) next = d
        }
      const gap = Math.sqrt(next) - Math.sqrt(best),
        crack = Math.exp(-gap * 45),
        lip = Math.exp(-Math.abs(gap - 0.037) * 52)
      const c = 143 + tint * 18 + 15 * lip - 77 * crack + (rng() - 0.5) * 23,
        o = (x + y * n) * 4
      pixels.data.set([c, c, c, 255], o)
    }
  ctx.putImageData(pixels, 0, 0)
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
const skyVert = `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyFrag = `
varying vec3 dir; uniform float night,dust;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
 vec3 d=normalize(dir);float y=max(.0,d.y), hot=pow(max(0.,dot(normalize(vec2(-.65,-1.)),normalize(d.xz))),3.);
 vec3 horizon=mix(vec3(.18,.107,.16),vec3(.65,.232,.107),hot*.82+.13);
 vec3 dusk=mix(vec3(.043,.055,.135),horizon,exp(-y*11.5));
 dusk=mix(dusk,vec3(.009,.018,.055),smoothstep(.08,.67,y));
 vec3 midnight=mix(vec3(.002,.004,.015),vec3(.039,.036,.065),exp(-y*14.));
 vec3 c=mix(dusk,midnight,night);
 vec2 q=d.xz/max(.07,y+.095);float cloud=noise(q*vec2(2.,8.))*.55+noise(q*vec2(5.,22.))*.3+noise(q*48.)*.15;
 c+=vec3(.092,.042,.046)*(cloud-.46)*exp(-abs(y-.085)*8.)*(1.-.84*night);
 c+=dust*.024*exp(-y*16.); gl_FragColor=vec4(max(c,0.),1.);
}`
function ridge(scene, radius, layer, uniforms) {
  const p = [],
    c = [],
    idx = [],
    n = 1200,
    rows = 14
  const aHeight = (a) => {
    const v = (freq, phase) => Math.sin(freq * a + phase)
    return (
      0.045 +
      0.021 * v(3, layer * 1.2) +
      0.018 * v(6, layer * 1.3) +
      0.012 * v(13, 0.72 * layer) +
      0.006 * v(29, 3) +
      0.005 * v(47, 0.9) +
      0.0028 * v(103, 1) +
      0.0026 * v(177, layer) +
      0.0012 * v(283, 2.1)
    )
  }
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        f = j / rows,
        ra =
          radius * (1 - 0.26 * f) +
          0.012 * radius * Math.sin(a * 43 + f * 2) * f
      const ravine =
        0.009 * Math.sin(a * 34 + f * 2.8) +
        0.005 * Math.sin(a * 71 - f * 3.5) +
        0.0028 * Math.cos(a * 119 + f * 4.3)
      const h =
        radius *
        (aHeight(a) * (1 - f) ** 1.22 +
          ravine * Math.sin(f * Math.PI) -
          f * 0.008)
      p.push(Math.cos(a) * ra, h, Math.sin(a) * ra)
      const facet =
        0.47 +
        0.23 * Math.sin(a * 34 + f * 2.8) +
        0.15 * Math.cos(a * 71 - f * 3.5) +
        0.11 * Math.cos(a * 119 + f * 4.3)
      const col = layer === 0 ? [0.145, 0.103, 0.157] : [0.064, 0.06, 0.105]
      c.push(...col.map((v) => v * (0.49 + 0.64 * facet + 0.15 * (1 - f))))
      if (j < rows && i < n) {
        const k = j * (n + 1) + i
        idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.setIndex(idx)
  scene.add(
    new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms,
        vertexColors: true,
        side: T.DoubleSide,
        vertexShader: `varying vec3 col,pos;void main(){pos=position;col=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 col,pos;uniform float night;void main(){
    vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
    float stratum=.5+.5*sin(pos.y*1.7+pos.x*.23+pos.z*.15+.9*sin(pos.x*.4));
    float face=.78+.25*dot(normal,normalize(vec3(-.6,.65,-.3)))+.025*stratum;
    vec3 shaded=col*face;
    shaded=mix(shaded,vec3(.118,.079,.106),.36*exp(-max(pos.y,0.)*.103));
    gl_FragColor=vec4(shaded*(1.-night*.88),1.);}`,
      }),
    ),
  )
}
function scaleGrid() {
  const group = new T.Group(),
    m = new T.LineBasicMaterial({
      color: 0xaece9a,
      transparent: true,
      opacity: 0.34,
    })
  for (const r of [5, 10, 20]) {
    const points = Array.from(
      { length: 241 },
      (_, i) =>
        new T.Vector3(
          r * Math.sin((i * Math.PI) / 120),
          0.03,
          r * Math.cos((i * Math.PI) / 120),
        ),
    )
    group.add(new T.Line(new T.BufferGeometry().setFromPoints(points), m))
    const c = document.createElement('canvas')
    c.width = 192
    c.height = 64
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#d7ebcb'
    ctx.font = '32px monospace'
    ctx.fillText(r + ' m', 10, 44)
    const tag = new T.Sprite(
      new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthWrite: false }),
    )
    tag.scale.set(2, 0.67, 1)
    tag.position.set(r, 0.38, 0)
    group.add(tag)
  }
  return group
}
export function createEnvironment(scene, uniforms) {
  const rng = random(1391)
  const sky = new T.Mesh(
    new T.SphereGeometry(600, 40, 24),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: T.BackSide,
      depthWrite: false,
    }),
  )
  sky.renderOrder = -3
  scene.add(sky)
  const stars = [],
    mag = []
  for (let i = 0; i < 6700; i++) {
    const a = rng() * Math.PI * 2,
      y = rng(),
      h = Math.sqrt(1 - y * y)
    stars.push(540 * h * Math.cos(a), 540 * y, 540 * h * Math.sin(a))
    mag.push(rng() ** 4)
  }
  const sg = new T.BufferGeometry()
  sg.setAttribute('position', new T.Float32BufferAttribute(stars, 3))
  sg.setAttribute('mag', new T.Float32BufferAttribute(mag, 1))
  scene.add(
    new T.Points(
      sg,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        vertexShader: `attribute float mag;varying float m;uniform float night;void main(){m=(.12+.88*mag)*smoothstep(12.,130.,position.y)*(.4+night);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=.85+1.5*mag;}`,
        fragmentShader: `varying float m;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.77,.84,1.,m*(1.-smoothstep(.15,1.,r)));}`,
      }),
    ),
  )
  ridge(scene, 420, 0, uniforms)
  ridge(scene, 270, 1, uniforms)
  const tex = playaTexture()
  uniforms.soil = { value: tex }
  const groundU = uniforms
  const ground = new T.Mesh(
    new T.PlaneGeometry(1200, 1200),
    new T.ShaderMaterial({
      uniforms: groundU,
      vertexShader: `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `
    varying vec3 w;uniform sampler2D soil,spillMap;uniform float night,dust,spillRadius;
    void main(){vec2 uv=w.xz/3.4;float grain=texture2D(soil,uv).r, macro=texture2D(soil,uv*.081).r;
    float slope=grain-texture2D(soil,uv+vec2(.0026,.001)).r;
    float rough=clamp(.4+grain*.65,.3,1.);
    vec3 c=mix(vec3(.075,.049,.045),vec3(.017,.017,.027),night)*(grain*1.13+macro*.22+slope*.65);
    float dist=length(w-cameraPosition);vec3 rim=mix(vec3(.149,.093,.11),vec3(.029,.026,.040),night);
    c=mix(c,rim,(1.-exp(-dist*(.003+dust*.004)))*rough);
    c+=texture2D(spillMap,.5+.5*w.xz/spillRadius).rgb*pow(grain*1.65,3.);gl_FragColor=vec4(c,1.);}`,
    }),
  )
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  const refs = makeReferences(scene),
    grid = scaleGrid()
  scene.add(grid)
  grid.visible = false
  const city = [],
    cityColors = []
  for (let i = 0; i < 1150; i++) {
    const a = rng() * Math.PI * 2,
      r = 124 + rng() * 55
    city.push(Math.cos(a) * r, 0.2 + rng() * 0.42, Math.sin(a) * r)
    const col = new T.Color().setHSL(
      rng() < 0.72 ? 0.075 + rng() * 0.035 : rng(),
      0.5,
      0.35 + rng() * 0.3,
    )
    cityColors.push(col.r, col.g, col.b)
  }
  const cg = new T.BufferGeometry()
  cg.setAttribute('position', new T.Float32BufferAttribute(city, 3))
  cg.setAttribute('color', new T.Float32BufferAttribute(cityColors, 3))
  scene.add(
    new T.Points(
      cg,
      new T.PointsMaterial({
        size: 0.18,
        vertexColors: true,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
      }),
    ),
  )
  const dp = []
  for (let i = 0; i < 470; i++)
    dp.push((rng() - 0.5) * 72, rng() * 9, (rng() - 0.5) * 72)
  const dg = new T.BufferGeometry()
  dg.setAttribute('position', new T.Float32BufferAttribute(dp, 3))
  const motes = new T.Points(
    dg,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clockT,dust;varying float alpha;void main(){vec3 p=position;p.x=mod(p.x+36.+clockT*.17,72.)-36.;p.y+=sin(clockT*.38+p.z)*.15;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(4./max(1.,-v.z),1.,3.);alpha=dust*.19*exp(-length(v.xyz)*.052);}`,
      fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.8,.61,.55,alpha);}`,
    }),
  )
  scene.add(motes)
  return {
    update(s) {
      refs.group.visible = s.refs
      refs.arrange(s.radius)
      grid.visible = s.grid
    },
    tick: refs.tick,
  }
}
