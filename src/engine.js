import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createEnvironment } from './environment.js'
import { createField } from './field.js'

export function createEngine(host, s, audio, report, cycle) {
  const r = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 1.08
  host.append(r.domElement)
  r.domElement.tabIndex = 0
  r.domElement.setAttribute(
    'aria-label',
    'Interactive three-dimensional playa. Drag to look around.',
  )
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(51, 1, 0.035, 850)
  const controls = new OrbitControls(cam, r.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.minDistance = 0.3
  controls.maxDistance = 135
  controls.maxPolarAngle = Math.PI * 0.94
  const uniforms = Object.fromEntries(
    Object.entries({
      clockT: 0,
      gain: s.brightness,
      fade: 0,
      dust: s.haze,
      night: s.night,
      showA: s.show,
      showB: s.show,
      audioBands: new T.Vector3(),
    }).map(([k, value]) => [k, { value }]),
  )
  const env = createEnvironment(scene, uniforms),
    field = createField(scene, uniforms)
  const composer = new EffectComposer(r)
  composer.addPass(new RenderPass(scene, cam))
  const bloom = new UnrealBloomPass(
    new T.Vector2(480, 320),
    s.bloom * 0.22,
    0.13,
    0.72,
  )
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  let t = 0,
    last = 0,
    lastUi = 0,
    elapsed = 0,
    fadeAge = 0,
    transition = false,
    queued = null,
    drift = false,
    tween = null,
    initial = true
  const yawPitch = new T.Euler(0, 0, 0, 'YXZ'),
    keys = new Set(),
    direction = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  function view(index, instant = false) {
    const rad = s.radius,
      aspect = host.clientWidth / Math.max(1, host.clientHeight),
      wide = aspect < 1 ? 1.28 : 1
    const cameras = [
      [
        [rad * 0.74 * wide, rad * 0.31 + 1.0, rad * 1.47 * wide],
        [0, 0.75, -rad * 0.06],
      ],
      [
        [-0.17 * rad, 1.7, 0.14 * rad],
        [0.31 * rad, s.layout === 1 ? 3.8 : 1.55, -rad],
      ],
      [
        [10, 1.7, Math.sqrt(525)],
        [0, 1.3, -2],
      ],
      [
        [1.7, 0.35, rad * 0.46],
        [-1, 0.56, -rad * 0.24],
      ],
      [
        [0, rad * 2.55 * wide, 0.015],
        [0, 0, 0],
      ],
      [
        [rad * 0.85, rad * 0.29 + 1, rad * 1.12],
        [0, 0.8, 0],
      ],
    ]
    const [eye, aim] = cameras[index].map((a) => new T.Vector3(...a))
    drift = index === 5
    controls.autoRotate = false
    if (instant || initial) {
      cam.position.copy(eye)
      controls.target.copy(aim)
      cam.lookAt(aim)
      controls.update()
      tween = null
      initial = false
    } else
      tween = {
        a: cam.position.clone(),
        b: controls.target.clone(),
        eye,
        aim,
        u: 0,
      }
    yawPitch.setFromQuaternion(cam.quaternion)
  }
  function mode(value) {
    controls.enabled = value === 'orbit'
    keys.clear()
    drift = false
    tween = null
    if (value === 'walk') {
      cam.position.y = 1.7
      yawPitch.setFromQuaternion(cam.quaternion)
      yawPitch.x = T.MathUtils.clamp(yawPitch.x, -0.35, 0.35)
      cam.quaternion.setFromEuler(yawPitch)
    } else {
      cam.getWorldDirection(direction)
      controls.target
        .copy(cam.position)
        .addScaledVector(direction, Math.min(12, s.radius))
      controls.target.y = Math.max(0.1, controls.target.y)
      controls.update()
    }
  }
  function changeShow(index) {
    elapsed = 0
    if (transition) {
      queued = index
      return
    }
    if (index === uniforms.showA.value) return
    uniforms.showB.value = index
    fadeAge = 0
    transition = true
  }
  function updateGeometry() {
    s.spacing = field.update(s)
  }
  function updateScene() {
    uniforms.gain.value = s.brightness
    uniforms.dust.value = s.haze
    uniforms.night.value = s.night
    bloom.strength = s.bloom * 0.22
    env.update(s)
  }
  let quality = 1,
    frameTotal = 0,
    frameCount = 0
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    r.setPixelRatio(
      Math.min(devicePixelRatio, 1.5, Math.sqrt(1750000 / (w * h))) * quality,
    )
    r.setSize(w, h, false)
    composer.setPixelRatio(r.getPixelRatio())
    composer.setSize(w, h)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(host)
  resize()
  const canvas = r.domElement
  let drag = null
  canvas.addEventListener('pointerdown', (e) => {
    canvas.focus({ preventScroll: true })
    tween = null
    drift = false
    if (s.mode === 'walk') {
      drag = [e.clientX, e.clientY]
      canvas.setPointerCapture(e.pointerId)
      yawPitch.setFromQuaternion(cam.quaternion)
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return
    yawPitch.y -= (e.clientX - drag[0]) * 0.004
    yawPitch.x = T.MathUtils.clamp(
      yawPitch.x - (e.clientY - drag[1]) * 0.004,
      -1.53,
      1.53,
    )
    cam.quaternion.setFromEuler(yawPitch)
    drag = [e.clientX, e.clientY]
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, () => (drag = null))
  window.addEventListener('keydown', (e) => {
    if (
      s.mode !== 'walk' ||
      e.ctrlKey ||
      e.metaKey ||
      ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)
    )
      return
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyQ',
        'KeyE',
        'ShiftLeft',
        'ShiftRight',
      ].includes(e.code)
    ) {
      e.preventDefault()
      keys.add(e.code)
      tween = null
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => keys.clear())
  function movement(dt) {
    const speed =
      dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7.2 : 2.35)
    cam.getWorldDirection(direction)
    direction.y = 0
    direction.normalize()
    side.crossVectors(direction, up)
    const held = (a, b) => Number(keys.has(a) || keys.has(b))
    cam.position
      .addScaledVector(
        direction,
        speed * (held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')),
      )
      .addScaledVector(
        side,
        speed * (held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')),
      )
    cam.position.y = T.MathUtils.clamp(
      cam.position.y +
        speed * (Number(keys.has('KeyE')) - Number(keys.has('KeyQ'))),
      0.18,
      80,
    )
    controls.target
      .copy(cam.position)
      .addScaledVector(cam.getWorldDirection(direction), 6)
  }
  function frame(now) {
    const realDt = Math.min(0.5, (now - (last || now)) / 1000),
      dt = Math.min(0.1, realDt)
    last = now
    if (realDt > 0 && document.visibilityState === 'visible') {
      frameTotal += realDt
      frameCount++
      if (frameCount >= 60) {
        const mean = frameTotal / frameCount
        const next =
          mean > 0.027
            ? Math.max(0.67, quality - 0.11)
            : mean < 0.0175
              ? Math.min(1, quality + 0.05)
              : quality
        if (next !== quality) {
          quality = next
          resize()
        }
        frameCount = 0
        frameTotal = 0
      }
    }
    if (s.playing) {
      t += realDt
      elapsed += realDt
    }
    if (transition) {
      fadeAge += realDt
      const u = Math.min(1, fadeAge / 1.65)
      uniforms.fade.value = u * u * (3 - 2 * u)
      if (u === 1) {
        uniforms.showA.value = uniforms.showB.value
        uniforms.fade.value = 0
        transition = false
        if (queued !== null) {
          const next = queued
          queued = null
          changeShow(next)
        }
      }
    }
    if (s.auto && elapsed >= 24) cycle()
    if (tween) {
      tween.u = Math.min(1, tween.u + realDt * 1.35)
      const u = tween.u * tween.u * (3 - 2 * tween.u)
      cam.position.lerpVectors(tween.a, tween.eye, u)
      controls.target.lerpVectors(tween.b, tween.aim, u)
      cam.lookAt(controls.target)
      if (tween.u === 1) {
        tween = null
        yawPitch.setFromQuaternion(cam.quaternion)
      }
    } else if (s.mode === 'walk') movement(dt)
    if (s.mode === 'orbit') {
      controls.autoRotate = drift && s.playing
      controls.autoRotateSpeed = 0.65
      controls.update(dt)
      if (cam.position.y < 0.12) cam.position.y = 0.12
    }
    uniforms.clockT.value = t
    audio.bands(t, uniforms.audioBands.value)
    if (s.refs) env.tick(t)
    field.tick(r)
    composer.render()
    if (now - lastUi > 240) {
      report(t, elapsed, uniforms.audioBands.value)
      lastUi = now
    }
  }
  updateGeometry()
  updateScene()
  view(s.view, true)
  r.setAnimationLoop(frame)
  return {
    view,
    mode,
    updateGeometry,
    updateScene,
    changeShow,
    moveKey: (key, down) => (down ? keys.add(key) : keys.delete(key)),
  }
}
