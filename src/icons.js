const paths = {
  sliders:
    '<path d="M4 7h8m5 0h3M4 17h3m5 0h8"/><circle cx="14.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>',
  sound:
    '<path d="M3 10h4l5-4v12l-5-4H3zM15 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M3 10h4l5-4v12l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  hide: '<path d="M3 4h18v16H3zM15 4v16m2-12 2 2-2 2"/>',
  chevron: '<path d="m8 10 4 4 4-4"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3"/>',
  pause: '<path stroke-width="3.5" d="M8 5v14M16 5v14"/>',
  play: '<path d="m7 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
  cycle:
    '<path d="m16 2 4 4-4 4M4 12V9a3 3 0 0 1 3-3h13M8 22l-4-4 4-4m12-2v3a3 3 0 0 1-3 3H4"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  cube: '<path d="m12 3 9 5v9l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v9"/>',
  orbit:
    '<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="2"/>',
  walk: '<circle cx="13" cy="4" r="1.4"/><path d="m7 12 3-4 4-.5 2 4 3 1m-6-4-2 7-4 6m4-7 4 3 1 4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zm-8 9 8 5 8-5m-16 5 8 5 8-5"/>',
  mesh: '<circle cx="12" cy="12" r="8"/><path d="M2 12h20m-10-10v20"/>',
  levels: '<path d="M3 15v-4m4 8V7m5 14V3m5 14V8m4 6v-4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  panel: '<path d="M3 4h18v16H3zm12 0v16"/>',
}
export function icon(id, size = 16) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">' +
    paths[id] +
    '</svg>'
  )
}
