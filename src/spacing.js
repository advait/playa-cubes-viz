// A balanced k-d tree keeps the HUD's nearest-neighbor measurement local
// even for tall columns and widely separated rings.
export function averageSpacing(points) {
  function build(list, depth) {
    if (!list.length) return null
    const axis = depth % 3
    list.sort((a, b) => a[axis] - b[axis])
    const i = list.length >> 1
    return {
      point: list[i],
      axis,
      left: build(list.slice(0, i), depth + 1),
      right: build(list.slice(i + 1), depth + 1),
    }
  }
  const root = build(points.slice(), 0)
  function nearest(node, p, best) {
    if (!node) return best
    const q = node.point,
      delta = p[node.axis] - q[node.axis]
    if (p !== q)
      best = Math.min(
        best,
        (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2,
      )
    const nearer = delta < 0 ? node.left : node.right,
      farther = delta < 0 ? node.right : node.left
    best = nearest(nearer, p, best)
    return delta * delta < best ? nearest(farther, p, best) : best
  }
  return (
    points.reduce((sum, p) => sum + Math.sqrt(nearest(root, p, Infinity)), 0) /
    points.length
  )
}
