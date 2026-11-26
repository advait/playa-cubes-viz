import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './style.css'
import { state as s, layouts, views, shows, presets } from './catalog.js'
import { icon as I } from './icons.js'
import { drawArtwork } from './artwork.js'
import { createEngine } from './engine.js'
import { createAudio } from './audio.js'

const $ = (id) => document.getElementById(id)
const options = (xs) =>
  xs.map((x, i) => `<option value="${i}">${x}</option>`).join('')
const select = (id, label, xs) =>
  `<div class="select"><select id="${id}" aria-label="${label}">${options(xs)}</select>${I('chevron', 14)}</div>`
const switches = (id, label) =>
  `<label class="toggle-row"><span>${label}</span><input type="checkbox" id="${id}"><i></i></label>`
const smallButton = (id, title, icon) =>
  `<button class="icon-button" id="${id}" title="${title}" aria-label="${title}">${I(icon)}</button>`
const sliders = [
  ['count', 'Cube count', 100, 3000, 10, (v) => v.toLocaleString('en-US')],
  ['radius', 'Spread radius', 6, 50, 0.5, (v) => v + ' m'],
  ['size', 'Cube size', 0.05, 0.3, 0.01, (v) => Math.round(v * 100) + ' cm'],
  [
    'height',
    'Height spread',
    0,
    8,
    0.05,
    (v) => v.toFixed(2).replace(/0$/, '') + ' m',
  ],
  [
    'brightness',
    'Brightness',
    0.15,
    2.5,
    0.05,
    (v) => Math.round(v * 100) + '%',
  ],
  ['bloom', 'Bloom', 0, 1.5, 0.01, (v) => Math.round(v * 100) + '%'],
  ['haze', 'Dust haze', 0, 1, 0.01, (v) => Math.round(v * 100) + '%'],
  ['night', 'Time of night', 0, 1, 0.01, (v) => Math.round(v * 100) + '%'],
]
const slider = ([id, name, min, max, step]) =>
  `<label class="slider"><span>${name}<output id="${id}Val"></output></span><input type="range" id="${id}" aria-label="${name}" min="${min}" max="${max}" step="${step}"></label>`
$('app').innerHTML = `
<header><div class="brand"><img src="./signal.svg" alt=""><strong>Playa Signal</strong></div><span class="product">Light field simulator</span><div class="utility"><span class="location">${I('pin', 14)} Black Rock Desert, NV</span><button id="sound" title="Audio controls">${I('mute')}<span>Audio off</span></button><button id="hide" title="Hide HUD (H)">${I('hide')}<span>Hide HUD</span><kbd>H</kbd></button></div></header>
<main><div class="workspace"><section class="stage" aria-label="Field viewport"><div id="viewport"></div>
<div class="stage-top"><div class="scene-title"><div class="eyebrow"><i class="lamp"></i>Field preset <b id="presetNum"></b></div><div class="preset-name"><h1 id="title"></h1>${I('chevron', 19)}<select aria-label="Curated field preset" id="preset">${options(presets.map((p) => p.name))}</select></div></div><button id="panelBtn" title="Toggle field controls" aria-label="Toggle field controls">${I('sliders')}</button></div>
<div class="stage-foot"><div class="camera-control">${I('camera', 16)}${select('view', 'Camera viewpoint', views)}</div><div class="navmode"><button id="orbit" title="Orbit mode" aria-label="Orbit mode">${I('orbit')}<span>Orbit</span></button><button id="walk" title="Walk or fly mode" aria-label="Walk or fly mode">${I('walk')}<span>Walk</span></button></div></div>
<div id="walkpad"><button data-key="KeyW" aria-label="Move forward">↑</button><button data-key="KeyA" aria-label="Move left">←</button><button data-key="KeyS" aria-label="Move back">↓</button><button data-key="KeyD" aria-label="Move right">→</button></div></section>
<aside id="panel"><div class="panel-title"><div class="panel-icon">${I('sliders', 18)}</div><h2>Field controls</h2>${smallButton('collapse', 'Collapse controls', 'panel')}</div>
<div class="tabs">${['Field', 'Scene', 'Audio'].map((n, i) => `<button class="tab" data-tab="${i}">${n}</button>`).join('')}</div>
<div class="panel-body"><section data-page="0"><label class="label" for="layout">Spatial layout</label>${select('layout', 'Spatial layout', layouts)}
<div class="sliders">${sliders.slice(0, 4).map(slider).join('')}</div><div class="metrics"><div><span>Avg. spacing</span><strong id="spacing"></strong></div><div><span>Footprint</span><strong id="area"></strong></div></div>
</section><section data-page="1" hidden><div class="sliders scene-sliders">${sliders.slice(4).map(slider).join('')}</div><div class="ends"><span>Twilight</span><span>Midnight</span></div>${switches('refs', 'Scale references')}${switches('grid', 'Metric rings')}</section>
<section data-page="2" hidden><div class="label">Audio source</div><div class="audio-choices">${[
  ['muted', 'mute', 'Muted', 'Procedural beat envelope'],
  ['synth', 'levels', 'Playa synth', '112 BPM kick, bass and hats'],
  ['mic', 'sound', 'Microphone', 'Live frequency input'],
]
  .map(
    ([v, ic, n, sub]) =>
      `<button data-audio="${v}">${I(ic, 18)}<span>${n}<small>${sub}</small></span><i></i></button>`,
  )
  .join(
    '',
  )}</div><p id="audioStatus" role="status"></p><div class="bandmeters">${['Bass', 'Mid', 'High'].map((x, i) => `<label>${x}<span><i id="band${i}"></i></span></label>`).join('')}</div></section></div>
<div class="panel-footer"><span class="lamp"></span><span id="fieldCount"></span><span>RGBW</span></div></aside></div>
<section class="library"><div class="library-head"><div class="lib-title">${I('levels', 21)}<h2>Show library</h2></div><div class="transport"><button id="pause" aria-label="Pause show" title="Pause show (Space)">${I('pause', 13)}</button><span id="time">00:00</span><i></i><button id="auto" aria-pressed="false" title="Crossfade to the next show every 24 seconds">${I('cycle', 14)} Auto-cycle<span class="mini-switch"></span></button></div></div>
<div class="shows">${shows.map(([name], i) => `<button class="show" data-show="${i}" title="${name} (key ${i + 1})"><div class="art"><canvas></canvas><span class="num">0${i + 1}</span><span class="onair">▮▮▮</span></div><span class="show-name">${name}</span></button>`).join('')}</div></section>
<footer><span><i class="lamp"></i><span id="transportState">System live</span></span><span id="navigationHint">Drag to orbit <b>·</b> Scroll to zoom <b>·</b> Right-drag to pan</span></footer></main><button id="restore" title="Show HUD (H)">${I('panel')} Show HUD <kbd>H</kbd></button>`
const audio = createAudio()
let engine,
  tab = 0,
  custom = false
function displaySlider(info) {
  const [id, , min, max, , format] = info,
    v = s[id],
    el = $(id)
  el.value = v
  el.style.setProperty('--fill', ((v - min) / (max - min)) * 100 + '%')
  $(id + 'Val').textContent = format(v)
}
function render() {
  $('title').textContent = presets[s.preset].name
  $('presetNum').textContent =
    String(s.preset + 1).padStart(2, '0') + (custom ? ' / EDITED' : ' / 06')
  $('preset').value = s.preset
  $('view').value = s.view
  $('layout').value = s.layout
  sliders.forEach(displaySlider)
  const area = Math.PI * s.radius * s.radius
  $('area').innerHTML =
    Math.round(area).toLocaleString('en-US') + ' <small>m²</small>'
  $('spacing').innerHTML =
    (s.spacing ?? Math.sqrt(area / s.count)).toFixed(2) + ' <small>m</small>'
  $('spacing').title =
    'Mean 3D distance from each cube center to its closest neighbor'
  $('fieldCount').textContent =
    s.count.toLocaleString('en-US') + ' cubes online'
  $('refs').checked = s.refs
  $('grid').checked = s.grid
  document
    .querySelectorAll('[data-show]')
    .forEach((b, i) => b.setAttribute('aria-pressed', i === s.show))
  $('pause').innerHTML = I(s.playing ? 'pause' : 'play', 13)
  $('pause').setAttribute(
    'aria-label',
    s.playing ? 'Pause show' : 'Resume show',
  )
  $('auto').setAttribute('aria-pressed', s.auto)
  $('transportState').textContent = s.playing ? 'System live' : 'Show paused'
  $('sound').innerHTML =
    I(s.audio === 'muted' ? 'mute' : 'sound') +
    '<span>' +
    { muted: 'Audio off', synth: 'Synth on', mic: 'Mic on' }[s.audio] +
    '</span>'
  document
    .querySelectorAll('[data-audio]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.audio === s.audio))
  for (const id of ['orbit', 'walk'])
    $(id).setAttribute('aria-pressed', s.mode === id)
  document.body.classList.toggle('walking', s.mode === 'walk')
  $('navigationHint').innerHTML =
    s.mode === 'orbit'
      ? 'Drag to orbit <b>·</b> Scroll to zoom <b>·</b> Right-drag to pan'
      : 'WASD to walk <b>·</b> Drag to look <b>·</b> Q/E to fly <b>·</b> Shift to sprint'
}
function setTab(i) {
  tab = i
  document
    .querySelectorAll('[data-tab]')
    .forEach((b, n) => b.setAttribute('aria-pressed', i === n))
  document
    .querySelectorAll('[data-page]')
    .forEach((b, n) => (b.hidden = i !== n))
}
function playShow(i) {
  s.show = i
  custom = true
  engine?.changeShow(i)
  render()
}
function setMode(m) {
  s.mode = m
  engine?.mode(m)
  render()
}
function choosePreset(i) {
  Object.assign(s, presets[i], { preset: i, mode: 'orbit' })
  custom = false
  engine?.mode('orbit')
  engine?.updateGeometry()
  engine?.updateScene()
  engine?.changeShow(s.show)
  engine?.view(s.view)
  render()
}
$('preset').onchange = (e) => choosePreset(+e.target.value)
$('view').onchange = (e) => {
  s.view = +e.target.value
  if (s.view === 5) setMode('orbit')
  engine?.view(s.view)
  render()
}
$('layout').onchange = (e) => {
  s.layout = +e.target.value
  custom = true
  engine?.updateGeometry()
  render()
}
for (const [i, info] of sliders.entries())
  $(info[0]).oninput = (e) => {
    s[info[0]] = +e.target.value
    custom = true
    if (i < 4) engine?.updateGeometry()
    else engine?.updateScene()
    render()
  }
for (const id of ['refs', 'grid'])
  $(id).onchange = (e) => {
    s[id] = e.target.checked
    engine?.updateScene()
  }
for (const el of document.querySelectorAll('[data-show]')) {
  const i = +el.dataset.show
  drawArtwork(el.querySelector('canvas'), i)
  el.onclick = () => playShow(i)
}
for (const el of document.querySelectorAll('[data-tab]'))
  el.onclick = () => setTab(+el.dataset.tab)
let audioRev = 0
for (const el of document.querySelectorAll('[data-audio]'))
  el.onclick = async () => {
    const rev = ++audioRev
    $('audioStatus').textContent =
      el.dataset.audio === 'mic' ? 'Waiting for microphone permission…' : ''
    try {
      await audio.set(el.dataset.audio)
      if (rev !== audioRev) return
      s.audio = el.dataset.audio
      $('audioStatus').textContent = ''
    } catch (err) {
      if (rev !== audioRev) return
      s.audio = 'muted'
      $('audioStatus').textContent =
        err.name === 'NotAllowedError'
          ? 'Microphone access was declined. Choose Playa synth or allow access in your browser.'
          : 'Audio input unavailable on this device.'
    }
    render()
  }
function panel(open) {
  document.body.classList.toggle('panel-off', !open)
  document.body.classList.toggle('panel-open', open)
}
$('sound').onclick = () => {
  setTab(2)
  panel(true)
}
$('panelBtn').onclick = () =>
  panel(getComputedStyle($('panel')).display === 'none')
$('collapse').onclick = () => panel(false)
$('restore').onclick = $('hide').onclick = () =>
  document.body.classList.toggle('hud-off')
$('orbit').onclick = () => setMode('orbit')
$('walk').onclick = () => setMode('walk')
$('pause').onclick = () => {
  s.playing = !s.playing
  render()
}
$('auto').onclick = () => {
  s.auto = !s.auto
  render()
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  if (e.key.toLowerCase() === 'h') {
    $('hide').click()
    return
  }
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
  if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
    e.preventDefault()
    $('pause').click()
  }
  if (/^[1-7]$/.test(e.key)) playShow(Number(e.key) - 1)
})
for (const b of document.querySelectorAll('[data-key]')) {
  b.onpointerdown = (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    engine?.moveKey(b.dataset.key, true)
  }
  b.onpointerup = b.onpointercancel = () =>
    engine?.moveKey(b.dataset.key, false)
}
setTab(tab)
render()
try {
  engine = createEngine(
    $('viewport'),
    s,
    audio,
    (t, elapsed, bands) => {
      $('time').textContent =
        String(Math.floor(elapsed / 60)).padStart(2, '0') +
        ':' +
        String(Math.floor(elapsed % 60)).padStart(2, '0')
      if (tab === 2)
        bands
          .toArray()
          .forEach(
            (v, i) => ($('band' + i).style.transform = 'scaleX(' + v + ')'),
          )
    },
    () => playShow((s.show + 1) % shows.length),
  )
  render()
} catch (error) {
  const p = document.createElement('p')
  p.className = 'render-error'
  p.textContent =
    'This field requires WebGL 2. Enable graphics acceleration and reload.'
  $('viewport').append(p)
  console.error(error)
}
