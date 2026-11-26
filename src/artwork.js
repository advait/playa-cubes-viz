import { random, shows } from './catalog.js'

export function drawArtwork(canvas, index) {
  const w = 480,
    h = 136
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d'),
    rng = random(944 + index)
  ctx.fillStyle = [
    '#09251e',
    '#152322',
    '#32182b',
    '#202819',
    '#102534',
    '#361e17',
    '#201e37',
  ][index]
  ctx.fillRect(0, 0, w, h)
  const a = shows[index][1],
    b = shows[index][2],
    grad = ctx.createLinearGradient(0, 0, w, 0)
  grad.addColorStop(0, a)
  grad.addColorStop(0.57, b)
  grad.addColorStop(1, a)
  ctx.lineWidth = 1.3
  ctx.strokeStyle = grad
  const path = (fn, lo, hi, step) => {
    ctx.beginPath()
    for (let x = lo; x <= hi; x += step) {
      const [u, v] = fn(x)
      if (x === lo) ctx.moveTo(u, v)
      else ctx.lineTo(u, v)
    }
    ctx.stroke()
  }
  if (index === 0) {
    for (let j = 0; j < 40; j++) {
      ctx.globalAlpha = 0.35 + 0.52 * Math.sin(j * 0.37) ** 2
      path(
        (t) => [
          w * 0.56 +
            Math.cos(t) * (j * 7 + 12) * (1 + 0.1 * Math.sin(t * 3 + j * 0.07)),
          h * 0.55 +
            Math.sin(t) *
              (j * 3.7 + 9) *
              (1 + 0.16 * Math.sin(3 * t + j * 0.12)),
        ],
        0,
        6.31,
        0.024,
      )
    }
  } else if (index === 1) {
    for (let i = 0; i < 64; i++) {
      ctx.globalAlpha = 0.28 + 0.5 * Math.cos(i * 0.08) ** 2
      path(
        (x) => [
          x,
          7 +
            i * 1.86 +
            32 * Math.sin(x * 0.019 + i * 0.048) +
            19 * Math.cos(x * 0.009 - i * 0.03),
        ],
        -5,
        w + 5,
        3,
      )
    }
  } else if (index === 2) {
    for (let x = 0; x < w; x += 3.1) {
      const amp =
        (0.16 +
          0.84 *
            Math.abs(
              Math.sin(x * 0.035) * Math.cos(x * 0.014) +
                0.24 * Math.sin(x * 0.066),
            )) *
        (0.22 + 0.78 * rng()) *
        h *
        0.53
      ctx.strokeStyle = grad
      ctx.globalAlpha = 0.72 + rng() * 0.28
      path((y) => [x, y], h * 0.5 - amp, h * 0.5 + amp, 1)
    }
  } else if (index === 3) {
    for (let i = 0; i < 490; i++) {
      const x = rng() * w,
        y = rng() * h,
        sz = 0.55 + 3 * rng() ** 6
      ctx.globalAlpha = 0.19 + 0.8 * rng()
      ctx.fillStyle = i % 5 === 0 ? '#f4ffc4' : a
      ctx.beginPath()
      ctx.arc(x, y, sz, 0, 7)
      ctx.fill()
      if (sz > 2.4) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, sz * 4.6)
        g.addColorStop(0, '#dcf98690')
        g.addColorStop(1, '#aace4f00')
        ctx.fillStyle = g
        ctx.fillRect(x - 19, y - 19, 38, 38)
      }
    }
  } else if (index === 4) {
    for (let i = -12; i <= 12; i++) {
      ctx.globalAlpha = 0.4
      path((t) => [w * 0.5 + i * 13 + t * 0.85, h * 0.46 + t], -90, 110, 3)
      path((t) => [w * 0.5 + i * 17 - t * 1.7, h * 0.46 + t], -90, 110, 3)
    }
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.65
      ctx.lineWidth = 2
      path((t) => [w * 0.5 + t * 1.4, h * 0.5 + i * 5 + 0.19 * t], -220, 220, 2)
    }
  } else if (index === 5) {
    for (let i = 0; i < 700; i++) {
      const x = rng() * w,
        y = h * (0.22 + 0.62 * rng()) + 24 * Math.sin(x * 0.019),
        r = 0.7 + 3 * rng() ** 5
      ctx.globalAlpha = 0.28 + 0.68 * rng()
      ctx.fillStyle = i % 4 === 0 ? a : b
      ctx.fillRect(x, y, r, r * 0.78)
    }
    for (let i = 0; i < 14; i++) {
      ctx.globalAlpha = 0.16
      path(
        (x) => [x, h * 0.44 + 20 * Math.sin(x * 0.016 + i * 0.2) + i * 3],
        0,
        w,
        3,
      )
    }
  } else {
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = 0.48 + 0.28 * Math.cos(i * 0.3)
      path(
        (x) => [
          x,
          h * 0.51 +
            (29 + i * 0.66) * Math.sin(x * 0.024 + i * 0.103) +
            14 * Math.cos(x * 0.009),
        ],
        0,
        w,
        2,
      )
    }
  }
  ctx.globalAlpha = 0.16
  ctx.fillStyle = '#d9e0cb'
  for (let i = 0; i < 1700; i++) ctx.fillRect(rng() * w, rng() * h, 1, 1)
}
