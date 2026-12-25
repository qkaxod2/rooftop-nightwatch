export const STAGE_W = 1280, STAGE_H = 720
export const GRID_COLS = 6, GRID_ROWS = 3, TILE_SIZE = 128
export const PERSPECTIVE_Y = 0.68

// Exact 1-point trapezoidal deck geometry measured from battlefield.png (1280x720)
export const DECK_Y_TOP = 219, DECK_Y_BOT = 476
export const DECK_XL_TOP = 268, DECK_XR_TOP = 1008
export const DECK_XL_BOT = 242, DECK_XR_BOT = 1032

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const worldDistance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) / PERSPECTIVE_Y)

export function deckPoint(colF, rowF) {
  const t = rowF / GRID_ROWS
  const y = DECK_Y_TOP + (DECK_Y_BOT - DECK_Y_TOP) * t
  const xL = DECK_XL_TOP + (DECK_XL_BOT - DECK_XL_TOP) * t
  const xR = DECK_XR_TOP + (DECK_XR_BOT - DECK_XR_TOP) * t
  return { x: xL + (xR - xL) * (colF / GRID_COLS), y }
}

export function tileQuad(index) {
  const c = index % GRID_COLS
  const r = Math.floor(index / GRID_COLS)
  return [
    deckPoint(c, r),
    deckPoint(c + 1, r),
    deckPoint(c + 1, r + 1),
    deckPoint(c, r + 1)
  ]
}

export function slot(index) {
  const c = index % GRID_COLS
  const r = Math.floor(index / GRID_COLS)
  return deckPoint(c + 0.5, r + 0.5)
}

export function tileAt(x, y) {
  if (y < DECK_Y_TOP || y >= DECK_Y_BOT) return -1
  const t = (y - DECK_Y_TOP) / (DECK_Y_BOT - DECK_Y_TOP)
  const xL = DECK_XL_TOP + (DECK_XL_BOT - DECK_XL_TOP) * t
  const xR = DECK_XR_TOP + (DECK_XR_BOT - DECK_XR_TOP) * t
  if (x < xL || x >= xR) return -1
  const c = Math.floor(((x - xL) / (xR - xL)) * GRID_COLS)
  const r = Math.floor(t * GRID_ROWS)
  return c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS ? r * GRID_COLS + c : -1
}

export function depthScale(y) {
  return 0.90 + 0.16 * Math.max(0, Math.min(1, (y - 170) / 380))
}

const formations = [
  [],
  [[0, 4]],
  [[-22, 4], [22, 0]],
  [[0, -10], [-24, 9], [24, 9]]
]
export function formationSlot(index, slotIdx, count) {
  const { x, y } = slot(index)
  const r = Math.floor(index / GRID_COLS)
  const rowWidthFactor = 0.94 + r * 0.045
  const [dx, dy] = formations[count][slotIdx]
  return { x: x + dx * rowWidthFactor, y: y + dy }
}

const squadOffsets = [
  [],
  [[0, 4]],
  [[-17, 3], [17, -1]],
  [[0, -8], [-19, 7], [19, 7]]
]

export function deckBoundsAt(y) {
  const t = Math.max(0, Math.min(1, (y - DECK_Y_TOP) / (DECK_Y_BOT - DECK_Y_TOP)))
  return {
    xL: DECK_XL_TOP + (DECK_XL_BOT - DECK_XL_TOP) * t,
    xR: DECK_XR_TOP + (DECK_XR_BOT - DECK_XR_TOP) * t
  }
}

export function clampToDeck(x, y, padX = 28, padY = 18) {
  const cy = Math.max(DECK_Y_TOP + padY, Math.min(DECK_Y_BOT - padY, y))
  const { xL, xR } = deckBoundsAt(cy)
  const cx = Math.max(xL + padX, Math.min(xR - padX, x))
  return { x: cx, y: cy }
}

export function inDeck(x, y, margin = 12) {
  if (y < DECK_Y_TOP - margin || y > DECK_Y_BOT + margin) return false
  const { xL, xR } = deckBoundsAt(y)
  return x >= xL - margin && x <= xR + margin
}

export function memberOffset(slotIdx, count, y) {
  const t = Math.max(0, Math.min(1, (y - DECK_Y_TOP) / (DECK_Y_BOT - DECK_Y_TOP)))
  const rowWidthFactor = 0.92 + t * 0.12
  const table = squadOffsets[Math.max(1, Math.min(3, count))]
  const [dx, dy] = table[Math.min(slotIdx, table.length - 1)]
  return { dx: dx * rowWidthFactor, dy }
}

const SPAWN_ORDER = [7, 10, 3, 14, 1, 4, 8, 9, 13, 16, 2, 15, 6, 11, 0, 5, 12, 17]
export function roamSpawnPos(idx) {
  const tileIdx = SPAWN_ORDER[Math.abs(idx) % SPAWN_ORDER.length]
  const p = slot(tileIdx)
  return clampToDeck(p.x, p.y, 28, 18)
}

// Clockwise rounded-trapezoid outer rooftop lane centerline (1280x720)
// Top y=170, Bottom y=550, Left sloped x: 189(y=170)->132(y=550), Right sloped x: 1084(y=170)->1139(y=550)
function buildLoopTable() {
  const pts = []
  const addArc = (cx, cy, rx, ry, a0, a1, steps = 8) => {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (a1 - a0) * (i / steps)
      pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry })
    }
  }
  const addSeg = (x0, y0, x1, y1, steps = 12) => {
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t })
    }
  }
  // Start at top-left just exiting the curve onto the top straight
  pts.push({ x: 214, y: 170 })
  addSeg(214, 170, 1054, 170, 16)
  // Top-right rounded corner
  addArc(1054, 198, 30, 28, -Math.PI / 2, 0.14, 8)
  // Right sloped lane downward
  addSeg(pts[pts.length - 1].x, pts[pts.length - 1].y, 1134, 520, 12)
  // Bottom-right rounded corner
  addArc(1106, 522, 30, 28, 0.12, Math.PI / 2, 8)
  // Bottom straight leftward
  addSeg(1106, 550, 162, 550, 16)
  // Bottom-left rounded corner
  addArc(162, 522, 30, 28, Math.PI / 2, Math.PI - 0.14, 8)
  // Left sloped lane upward
  addSeg(pts[pts.length - 1].x, pts[pts.length - 1].y, 186, 198, 12)
  // Top-left rounded corner back to start
  addArc(214, 198, 30, 28, Math.PI + 0.12, Math.PI * 1.5, 8)

  const dists = [0]
  let total = 0
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    dists.push(total)
  }
  return { pts, dists, total }
}

const LOOP = buildLoopTable()
export const PERIMETER = Math.round(LOOP.total)

const ENTRY_START = { x: 142, y: 132 }
const ENTRY_END = LOOP.pts[0]
const ENTRY_LEN = Math.hypot(ENTRY_END.x - ENTRY_START.x, ENTRY_END.y - ENTRY_START.y)

export function path(pxDist) {
  if (pxDist < ENTRY_LEN) {
    const t = Math.max(0, pxDist / ENTRY_LEN)
    return {
      x: ENTRY_START.x + (ENTRY_END.x - ENTRY_START.x) * t,
      y: ENTRY_START.y + (ENTRY_END.y - ENTRY_START.y) * t,
      face: 1
    }
  }
  const s = ((pxDist - ENTRY_LEN) % LOOP.total + LOOP.total) % LOOP.total
  const { pts, dists } = LOOP
  let lo = 0, hi = dists.length - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (dists[mid] <= s) lo = mid
    else hi = mid
  }
  const segLen = dists[hi] - dists[lo] || 1
  const t = (s - dists[lo]) / segLen
  const a = pts[lo], b = pts[hi]
  const dx = b.x - a.x
  return {
    x: a.x + dx * t,
    y: a.y + (b.y - a.y) * t,
    face: Math.abs(dx) > 0.25 ? (dx >= 0 ? 1 : -1) : (b.y > a.y ? 1 : -1)
  }
}

export function bakeWorld(image) {
  const canvas = document.createElement('canvas')
  canvas.width = STAGE_W + 32
  canvas.height = STAGE_H + 32
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#06050a'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 16, 16)
  return canvas
}

// Neo-Noir ambient rain, rift sparks, warm AC light shimmer & aviation beacon
export function ambient(ctx, t) {
  // Subtle diagonal pixel rain streaks across the rooftop viewport (y=42..624)
  ctx.fillStyle = 'rgba(198, 214, 240, 0.22)'
  for (let i = 0; i < 42; i++) {
    const seed = i * 97.31
    const speed = 290 + (i % 5) * 45
    const progress = ((t * speed + seed * 11) % 620) / 620
    const y = Math.round(42 + progress * 580)
    const x = Math.round(((seed * 17.7 - progress * 88) % 1360 + 1360) % 1360 - 40)
    const len = 10 + (i % 3) * 4
    if (y > 42 && y + len < 626) {
      ctx.fillRect(x, y, 2, Math.floor(len / 2))
      ctx.fillRect(x - 2, y + Math.floor(len / 2), 2, Math.ceil(len / 2))
    }
  }
  // Tiny puddle ripple splashes on the wet rooftop deck & concrete
  ctx.fillStyle = 'rgba(210, 226, 250, 0.30)'
  for (let i = 0; i < 10; i++) {
    const phase = (t * 2.1 + i * 0.73) % 1
    if (phase < 0.35) {
      const px = 190 + ((i * 193) % 900)
      const py = 185 + ((i * 127) % 360)
      const w = phase < 0.18 ? 4 : 8
      ctx.fillRect(px - w / 2, py, w, 2)
    }
  }
  // Pulsing magenta-crimson dimensional rift embers at shattered top-left skylight
  for (let j = 0; j < 20; j++) {
    const p = (t * (0.55 + (j % 4) * 0.12) + j * 0.37) % 1
    const rx = 58 + ((j * 43) % 116) + Math.round(Math.sin(t * 2.4 + j) * 12)
    const ry = 54 + ((j * 31) % 92) + Math.round(p * 32)
    ctx.fillStyle = j % 3 === 0 ? '#ff99b8' : j % 3 === 1 ? '#ff4d79' : '#c8285c'
    ctx.fillRect(rx, ry, 2, 2)
  }
  // Subtle warm amber shimmer at top-right rooftop light strip
  if (Math.floor(t * 3) % 5 !== 0) {
    ctx.fillStyle = 'rgba(255, 224, 148, 0.25)'
    ctx.fillRect(894, 92, 42, 4)
  }
  // Slow blinking crimson aviation warning beacon on the right antenna mast
  const beaconOn = Math.sin(t * 2.8) > 0.15
  if (beaconOn) {
    ctx.fillStyle = 'rgba(245, 71, 108, 0.38)'
    ctx.fillRect(1247, 467, 10, 10)
    ctx.fillStyle = '#ff6d8d'
    ctx.fillRect(1250, 470, 4, 4)
  }
}
