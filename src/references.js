import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const up = new T.Vector3(0, 1, 0)
const cloth = 0x383540,
  coat = 0x59515b,
  metal = 0x676975,
  tire = 0x191a22
const bodyMat = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
const elMat = new T.MeshBasicMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
function sculpture(build) {
  const parts = [[], []]
  function part(
    geo,
    x,
    y,
    z,
    color,
    scale = [1, 1, 1],
    q = new T.Quaternion(),
    lit = false,
  ) {
    if (geo.index) {
      const indexed = geo
      geo = indexed.toNonIndexed()
      indexed.dispose()
    }
    geo.deleteAttribute('uv')
    geo.applyMatrix4(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        q,
        new T.Vector3(...scale),
      ),
    )
    const c = new T.Color(color),
      a = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) {
      a[i] = c.r
      a[i + 1] = c.g
      a[i + 2] = c.b
    }
    geo.setAttribute('color', new T.BufferAttribute(a, 3))
    parts[+lit].push(geo)
  }
  const ball = (x, y, z, sx, sy, sz, c, lit = false) =>
    part(
      new T.SphereGeometry(1, 10, 8),
      x,
      y,
      z,
      c,
      [sx, sy, sz],
      undefined,
      lit,
    )
  const box = (x, y, z, sx, sy, sz, c, lit = false) =>
    part(new T.BoxGeometry(1, 1, 1), x, y, z, c, [sx, sy, sz], undefined, lit)
  const rod = (a, b, r, c, lit = false, r2 = r) => {
    const v = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(v),
      l = d.length()
    v.addScaledVector(d, 0.5)
    part(
      new T.CylinderGeometry(r2, r, l, 8),
      v.x,
      v.y,
      v.z,
      c,
      undefined,
      new T.Quaternion().setFromUnitVectors(up, d.normalize()),
      lit,
    )
  }
  build({ part, ball, box, rod })
  const group = new T.Group()
  parts.forEach((p, i) => {
    if (p.length) {
      group.add(new T.Mesh(mergeGeometries(p), i ? elMat : bodyMat))
      p.forEach((g) => g.dispose())
    }
  })
  return group
}
function burner(step, hue, cap) {
  return sculpture(({ ball, rod, box }) => {
    for (const k of [-1, 1]) {
      const ankle = [k * 0.115, 0.12, k * step],
        knee = [k * 0.1, 0.51, k * step * 0.43 + 0.035]
      rod(ankle, knee, 0.064, cloth, false, 0.077)
      rod(knee, [k * 0.1, 0.91, 0], 0.079, cloth, false, 0.104)
      ball(ankle[0], 0.07, ankle[2] + 0.047, 0.083, 0.068, 0.14, tire)
      const elbow = [k * 0.242, 1.13, -k * step * 0.45],
        hand = [k * 0.267, 0.94, 0.055 - k * step * 0.8]
      rod([k * 0.177, 1.39, 0], elbow, 0.076, coat, false, 0.055)
      rod(elbow, hand, 0.052, coat, false, 0.042)
      ball(...hand, 0.044, 0.065, 0.043, 0x55444a)
    }
    ball(0, 1.19, -0.01, 0.205, 0.307, 0.132, coat)
    ball(0, 0.95, 0, 0.18, 0.14, 0.12, cloth)
    rod([0, 1.42, 0], [0, 1.54, 0], 0.071, 0x4d4445)
    ball(0, 1.61, 0.01, 0.108, 0.14, 0.105, 0x504449)
    ball(0, 1.678, -0.015, 0.112, 0.077, 0.105, 0x2a242b)
    if (cap) {
      ball(0, 1.691, 0, 0.163, 0.019, 0.144, cloth)
      ball(0, 1.718, 0, 0.094, 0.044, 0.095, cloth)
    }
    rod([-0.14, 1.38, -0.12], [0.1, 1.11, -0.178], 0.009, hue, true)
    rod([-0.13, 1.41, 0.095], [0.105, 1.02, 0.096], 0.008, hue, true)
    box(0, 1.653, 0.108, 0.042, 0.017, 0.014, 0xffdfae, true)
    ball(0, 1.21, -0.119, 0.15, 0.2, 0.074, 0x33333e)
  })
}
function bicycle() {
  return sculpture(({ part, rod, ball }) => {
    for (const x of [-0.55, 0.55]) {
      part(new T.TorusGeometry(0.336, 0.034, 6, 36), x, 0.354, 0, tire)
      part(
        new T.TorusGeometry(0.301, 0.007, 4, 40),
        x,
        0.354,
        0.009,
        0xa3b3a6,
        undefined,
        undefined,
        true,
      )
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        rod(
          [x, 0.354, 0],
          [x + 0.296 * Math.cos(a), 0.354 + 0.296 * Math.sin(a), 0.012],
          0.0025,
          metal,
        )
      }
    }
    const rear = [-0.55, 0.354, 0],
      crank = [-0.065, 0.29, 0],
      seat = [-0.2, 0.73, 0],
      head = [0.32, 0.756, 0]
    for (const [a, b] of [
      [rear, crank],
      [crank, seat],
      [rear, seat],
      [crank, head],
      [seat, head],
      [head, [0.55, 0.354, 0]],
      [head, [0.32, 0.94, 0]],
      [
        [0.32, 0.94, -0.21],
        [0.32, 0.94, 0.21],
      ],
    ])
      rod(a, b, 0.016, 0x877d73)
    rod([-0.2, 0.73, 0], [-0.23, 0.83, 0], 0.021, metal)
    ball(-0.23, 0.845, 0, 0.13, 0.035, 0.07, cloth)
    rod(seat, head, 0.006, 0xe8ae64, true)
    ball(0.385, 0.85, 0.015, 0.027, 0.027, 0.027, 0xffcc88, true)
  })
}
function canopy() {
  return sculpture(({ rod, part }) => {
    for (const x of [-1.525, 1.525])
      for (const z of [-1.525, 1.525]) {
        rod([x, 0, z], [x, 2.12, z], 0.022, metal)
        rod([x, 1.8, z], [x * 0.68, 2.17, z * 0.68], 0.011, metal)
      }
    const g = new T.ConeGeometry(2.157, 0.71, 4, 1, false, Math.PI / 4)
    part(g, 0, 2.44, 0, 0xa09381)
    for (const k of [-1, 1]) {
      rod(
        [-1.525, 2.08, k * 1.525],
        [1.525, 2.08, k * 1.525],
        0.013,
        0xcca177,
        true,
      )
      rod([k * 1.525, 2.08, -1.525], [k * 1.525, 2.08, 1.525], 0.013, 0x8b7b70)
    }
  })
}
function van() {
  return sculpture(({ ball, box, part }) => {
    box(-0.55, 1.43, 0, 4.63, 1.93, 2.01, 0xc5c2b8)
    box(2.08, 0.98, 0, 1.74, 0.97, 1.96, 0xb6b2a7)
    box(1.53, 1.75, 0, 0.95, 0.88, 1.98, 0x393c47)
    box(1.49, 2.22, 0, 1.13, 0.14, 2, 0x96918f)
    box(-0.3, 2.46, 0, 4.97, 0.14, 1.82, 0x929091)
    for (const k of [-1, 1]) {
      for (const x of [-1.85, 1.9])
        part(
          new T.CylinderGeometry(0.39, 0.39, 0.18, 16),
          x,
          0.4,
          k * 0.97,
          tire,
          undefined,
          new T.Quaternion().setFromAxisAngle(
            new T.Vector3(1, 0, 0),
            Math.PI / 2,
          ),
        )
      box(-0.52, 1.36, 1.014 * k, 2.5, 0.032, 0.012, 0x7c7978)
      box(-0.55, 1.7, 1.016 * k, 0.11, 0.045, 0.018, 0x46464b)
      box(0.63, 1.72, 1.01 * k, 1.06, 0.65, 0.02, 0x323443)
      box(-2.877, 1, k * 0.83, 0.025, 0.14, 0.16, 0xcd6059, true)
      ball(2.955, 1.1, k * 0.76, 0.018, 0.055, 0.105, 0xe1bc8c, true)
    }
  })
}
export function makeReferences(scene) {
  const group = new T.Group(),
    walking = [],
    perimeter = []
  scene.add(group)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 64
  const ctx = shadowCanvas.getContext('2d'),
    shade = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
  shade.addColorStop(0, 'rgba(12,9,15,.78)')
  shade.addColorStop(0.43, 'rgba(12,9,15,.48)')
  shade.addColorStop(1, 'rgba(12,9,15,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  const shadowMat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadowCanvas),
    transparent: true,
    depthWrite: false,
  })
  const contact = new T.PlaneGeometry(1, 1)
  contact.rotateX(-Math.PI / 2)
  const add = (g, x, z, a = 0, w = 0.8, h = 0.6) => {
    const shadow = new T.Mesh(contact, shadowMat)
    shadow.scale.set(w, 1, h)
    shadow.position.y = 0.001
    shadow.renderOrder = 2
    g.add(shadow)
    g.position.set(x, 0.012, z)
    g.rotation.y = a
    group.add(g)
    if (Math.hypot(x, z) > 15) perimeter.push([g, x, z])
    return g
  }
  for (const [x, z, angle, hue, step] of [
    [-7, 4, 0.7, 0xbe78ac, 0.16],
    [6, -2, 1.4, 0x80c8b3, 0.1],
    [-3, -5, 2.2, 0xb096c8, 0],
    [10, 6, 0.4, 0xaaa57b, 0.08],
    [-16, -7, -0.5, 0xd09f6e, 0],
    [-17, -8, 1, 0x8798bb, 0.1],
    [2, -16, 2.6, 0x92d5ad, 0.14],
    [15, -9, -0.8, 0xc9a777, 0],
  ]) {
    const g = add(burner(step, hue, angle > 1), x, z, angle)
    if (step > 0.12 && Math.hypot(x, z) < 15) walking.push([g, x, z, angle])
  }
  add(bicycle(), -6.2, 4.3, 0.3, 2.1, 0.65)
  add(bicycle(), -15.7, -8.1, -0.45)
  add(bicycle(), 10.7, 6.3, 0.5, 2.1, 0.65)
  add(canopy(), -17, -4, 0.12, 4.3, 3.8)
  add(van(), -20, -15, -0.23, 7.6, 3.1)
  scene.add(new T.HemisphereLight(0xe0d6e2, 0x533944, 1.1))
  const sun = new T.DirectionalLight(0xe9c4b5, 1.1)
  sun.position.set(-13, 14, -20)
  scene.add(sun)
  const man = sculpture(({ rod, box, ball }) => {
    const glow = 0xe19c73
    for (const k of [-1, 1]) {
      rod([k * 1.55, 0, 0], [k * 0.7, 4.4, 0], 0.115, 0x685651)
      rod([k * 0.63, 4.4, 0], [k * 0.36, 5.92, 0], 0.066, glow, true)
      rod([k * 0.4, 6.05, 0], [k * 0.76, 7.48, 0], 0.055, glow, true)
      rod([k * 0.76, 7.48, 0], [k * 1.82, 8.42, 0], 0.047, glow, true)
    }
    box(0, 4.4, 0, 2.3, 0.18, 1.3, 0x72615e)
    rod([0, 5.85, 0], [0, 7.51, 0], 0.077, glow, true)
    ball(0, 7.87, 0, 0.24, 0.29, 0.21, glow, true)
  })
  man.position.set(-14, 0, -114)
  scene.add(man)
  return {
    group,
    arrange(radius) {
      for (const [g, x, z] of perimeter) {
        g.position.x = (x * radius) / 15
        g.position.z = (z * radius) / 15
      }
    },
    tick(t) {
      for (const [g, x, z, a] of walking) {
        const d = Math.sin(0.1 * t) * 1.55
        g.position.set(
          x + d * Math.sin(a),
          0.012 + 0.012 * Math.abs(Math.sin(t * 1.9)),
          z + d * Math.cos(a),
        )
      }
    },
  }
}
