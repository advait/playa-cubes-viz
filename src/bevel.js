import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

// The six inset faces share vertices with twelve bevel strips and eight
// corner triangles. Interpolated face normals soften the diffuser's edges.
export function diffuserGeometry(bevel = 0.06) {
  const vertices = [],
    normals = [],
    indices = [],
    byKey = new Map()
  function point(axis, signs) {
    const key = axis + ',' + signs.join(',')
    if (byKey.has(key)) return byKey.get(key)
    const v = signs.map((s, i) => s * (i === axis ? 0.5 : 0.5 - bevel))
    const id = vertices.length
    vertices.push(new Vector3(...v))
    normals.push(...signs.map((s, i) => (i === axis ? s : 0)))
    byKey.set(key, id)
    return id
  }
  function face(ids) {
    for (let i = 1; i < ids.length - 1; i++) {
      const [a, b, c] = [ids[0], ids[i], ids[i + 1]]
      const normal = vertices[b]
        .clone()
        .sub(vertices[a])
        .cross(vertices[c].clone().sub(vertices[a]))
      indices.push(...(normal.dot(vertices[a]) > 0 ? [a, b, c] : [a, c, b]))
    }
  }
  const signs = [-1, 1]
  for (let axis = 0; axis < 3; axis++)
    for (const sign of signs) {
      const b = (axis + 1) % 3,
        c = (axis + 2) % 3
      face(
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([u, v]) => {
          const corner = [0, 0, 0]
          corner[axis] = sign
          corner[b] = u
          corner[c] = v
          return point(axis, corner)
        }),
      )
    }
  for (let free = 0; free < 3; free++)
    for (const s of signs)
      for (const t of signs) {
        const b = (free + 1) % 3,
          c = (free + 2) % 3,
          p = [0, 0, 0]
        p[b] = s
        p[c] = t
        p[free] = -1
        const a = point(b, p),
          d = point(c, p)
        p[free] = 1
        face([a, point(b, p), point(c, p), d])
      }
  for (const x of signs)
    for (const y of signs)
      for (const z of signs)
        face([0, 1, 2].map((axis) => point(axis, [x, y, z])))
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      vertices.flatMap((v) => v.toArray()),
      3,
    ),
  )
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  g.setIndex(indices)
  return g
}
