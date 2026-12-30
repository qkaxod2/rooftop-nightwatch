import { STAGE_W, STAGE_H, bakeWorld, ambient, depthScale, path, clampToDeck, PERIMETER, TILE_SIZE, PERSPECTIVE_Y } from './arena.js'
import { stamp } from './icons.js'
import { borders, RECIPES, ARMED_FUSIONS } from './simulation.js'
import { AURA_RADIUS, UNIT_SCALE, PORTRAIT_CROPS } from './unitRegistry.js'

export { UNIT_SCALE }

const ink = '#08070e'
const ivory = '#f4ecd8'
const crimson = '#f5476c'
const cyan = '#7cf2ff'
const round = Math.round
const tau = Math.PI * 2
const outline = [[-2,0],[2,0],[0,-2],[0,2]]

let whiteScratch = null
let whiteCtx = null
function whiteFrame(img, sx, sy, sw, sh) {
  if (!whiteScratch) {
    whiteScratch = document.createElement('canvas')
    whiteScratch.width = Math.max(128, sw)
    whiteScratch.height = Math.max(128, sh)
    whiteCtx = whiteScratch.getContext('2d')
    whiteCtx.imageSmoothingEnabled = false
  } else if (whiteScratch.width < sw || whiteScratch.height < sh) {
    whiteScratch.width = Math.max(whiteScratch.width, sw)
    whiteScratch.height = Math.max(whiteScratch.height, sh)
    whiteCtx.imageSmoothingEnabled = false
  }
  whiteCtx.globalCompositeOperation = 'source-over'
  whiteCtx.clearRect(0, 0, sw, sh)
  whiteCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
  whiteCtx.globalCompositeOperation = 'source-in'
  whiteCtx.fillStyle = '#ffffff'
  whiteCtx.fillRect(0, 0, sw, sh)
  whiteCtx.globalCompositeOperation = 'source-over'
  return whiteScratch
}

export async function loadImage(url) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

export async function loadAtlas(d) {
  d.image = await loadImage(d.atlasUrl)
}

export function portrait(canvas, d) {
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#161b2b'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (!d) return
  ctx.fillStyle = '#1e253a'
  ctx.fillRect(0, 0, canvas.width, Math.floor(canvas.height * 0.48))
  const [sx, sy, size] = PORTRAIT_CROPS[d.id] || [38, 29, 52]
  ctx.drawImage(d.image, sx, sy, size, size, 0, 0, canvas.width, canvas.height)
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color
  ctx.fillRect(round(x), round(y), round(w), round(h))
}
function text(ctx, str, x, y, color, size = 14) {
  ctx.font = "bold " + size + "px 'Galmuri11', 'Galmuri9', monospace"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  x = round(x)
  y = round(y)
  ctx.fillStyle = ink
  for (const [dx, dy] of outline) ctx.fillText(str, x + dx, y + dy)
  ctx.fillStyle = color
  ctx.fillText(str, x, y)
}
function sprite(ctx, a, x, y, scale, d = a.def) {
  const state = d.states[a.state]
  const age = a.state === 'attack' || a.state === 'skill' ? a.age / (a.cycle || 1) : a.age
  const frame = Math.floor(age * state.fps)
  const n = state.loop ? frame % state.frame_count : Math.min(frame, state.frame_count - 1)
  const sx = n * d.frameWidth, sy = state.row * d.frameHeight
  const src = a.flash > 0 ? whiteFrame(d.image, sx, sy, d.frameWidth, d.frameHeight) : d.image
  const srcX = a.flash > 0 ? 0 : sx
  const srcY = a.flash > 0 ? 0 : sy
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.scale(a.face, 1)
  ctx.drawImage(src,
    srcX, srcY, d.frameWidth, d.frameHeight,
    -round(d.pivot.x * scale), -round(d.pivot.y * scale), round(d.frameWidth * scale), round(d.frameHeight * scale))
  ctx.restore()
}
function shadow(ctx, x, y, w) {
  rect(ctx, x - w / 2, y - 3, w, 5, 'rgba(6, 5, 14, 0.62)')
  for (const dy of [-5, 2]) rect(ctx, x - w / 2 + 5, y + dy, w - 10, 2, 'rgba(6, 5, 14, 0.42)')
}
function insetQuad(quad, inset) {
  const cx = (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4
  const cy = (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4
  return quad.map(p => {
    const dx = p.x - cx, dy = p.y - cy
    const len = Math.hypot(dx, dy) || 1
    return { x: p.x - (dx / len) * inset, y: p.y - (dy / len) * inset }
  })
}
function quadFill(ctx, quad, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(round(quad[0].x), round(quad[0].y))
  for (let i = 1; i < 4; i++) ctx.lineTo(round(quad[i].x), round(quad[i].y))
  ctx.closePath()
  ctx.fill()
}
function quadBrackets(ctx, quad, color, inset = 6, armFrac = 0.24, thickness = 3.5) {
  const q = insetQuad(quad, inset)
  ctx.strokeStyle = color
  ctx.lineWidth = thickness
  ctx.lineCap = 'square'
  for (let i = 0; i < 4; i++) {
    const p = q[i]
    const prev = q[(i + 3) % 4]
    const next = q[(i + 1) % 4]
    ctx.beginPath()
    ctx.moveTo(round(p.x + (prev.x - p.x) * armFrac), round(p.y + (prev.y - p.y) * armFrac))
    ctx.lineTo(round(p.x), round(p.y))
    ctx.lineTo(round(p.x + (next.x - p.x) * armFrac), round(p.y + (next.y - p.y) * armFrac))
    ctx.stroke()
  }
}
function ring(ctx, pos, radius, color, phase = 0, step = 15, height = PERSPECTIVE_Y) {
  const count = Math.ceil(tau * radius / step)
  for (let j = 0; j < count; j++) {
    const a = (phase + j) / count * tau
    const x = 2 * round((pos.x + Math.cos(a) * radius) / 2)
    const y = 2 * round((pos.y + Math.sin(a) * radius * height) / 2)
    rect(ctx, x - 2, y - 2, 4, 4, ink)
    rect(ctx, x - 1, y - 1, 2, 2, color)
  }
}

function badge(ctx, x, y, w, h, label, color, bg, border = color) {
  rect(ctx, x - w/2, y - h/2, w, h, ink)
  rect(ctx, x - w/2 + 2, y - h/2 + 2, w - 4, h - 4, bg)
  rect(ctx, x - w/2 + 2, y - h/2 + 2, w - 4, 2, border)
  text(ctx, label, x, y + 1, color, h > 20 ? 13 : 11)
}
function roleMark(ctx, x, y, kind) {
  const rx = round(x), ry = round(y)
  const border = kind === 'heavy' ? '#ff9b39' : kind === 'stun' ? '#ffd452'
    : kind === 'buff' ? '#ffe994' : kind === 'immune' ? '#ff7ab8'
    : kind === 'hybrid' ? '#ff4d6d' : kind === 'bond' ? '#7cf2ff'
    : kind === 'hold' ? '#ffd452' : '#c98aff'
  const bg = kind === 'heavy' ? '#331a0a' : kind === 'stun' ? '#2c200b'
    : kind === 'buff' ? '#2b2410' : kind === 'immune' ? '#301325'
    : kind === 'hybrid' ? '#330d18' : kind === 'bond' ? '#0c2230'
    : kind === 'hold' ? '#2b210b' : '#241436'
  rect(ctx, rx, ry, 14, 14, ink)
  rect(ctx, rx + 1, ry + 1, 12, 12, border)
  rect(ctx, rx + 2, ry + 2, 10, 10, bg)
  if (kind === 'hold') {
    // Crisp gold pixel padlock / position pin mark
    rect(ctx, rx + 5, ry + 3, 4, 2, '#fff2a6')
    rect(ctx, rx + 4, ry + 4, 1, 3, '#fff2a6')
    rect(ctx, rx + 9, ry + 4, 1, 3, '#fff2a6')
    rect(ctx, rx + 3, ry + 6, 8, 5, '#ffd452')
    rect(ctx, rx + 6, ry + 8, 2, 2, '#2b210b')
    return
  }
  if (kind === 'bond') {
    // Crisp interlocking pixel link mark in neon cyan
    rect(ctx, rx + 3, ry + 4, 4, 4, '#7cf2ff')
    rect(ctx, rx + 4, ry + 5, 2, 2, '#0c2230')
    rect(ctx, rx + 7, ry + 6, 4, 4, '#ffffff')
    rect(ctx, rx + 8, ry + 7, 2, 2, '#0c2230')
    return
  }
  if (kind === 'debuff') {
    // Crisp downward pixel chevron / hex mark (▼) in mint-violet
    rect(ctx, rx + 3, ry + 4, 8, 2, '#5cf2b8')
    rect(ctx, rx + 4, ry + 6, 6, 2, '#5cf2b8')
    rect(ctx, rx + 6, ry + 8, 2, 2, '#e6fff5')
  } else if (kind === 'buff') {
    // Crisp upward pixel chevron (▲) in gold-cyan
    rect(ctx, rx + 6, ry + 3, 2, 2, '#ffffff')
    rect(ctx, rx + 4, ry + 5, 6, 2, '#ffe994')
    rect(ctx, rx + 3, ry + 7, 8, 2, '#ffe994')
    rect(ctx, rx + 5, ry + 9, 4, 2, '#7cf2ff')
  } else if (kind === 'immune') {
    // Crisp pixel shield mark
    rect(ctx, rx + 4, ry + 3, 6, 2, '#ffe0eb')
    rect(ctx, rx + 3, ry + 5, 8, 3, '#ff7ab8')
    rect(ctx, rx + 4, ry + 8, 6, 2, '#ff7ab8')
    rect(ctx, rx + 6, ry + 10, 2, 2, '#ffe0eb')
  } else if (kind === 'hybrid') {
    // Crisp pixel dual-claw star (✦) in crimson-ivory
    rect(ctx, rx + 6, ry + 3, 2, 8, '#ff6b8a')
    rect(ctx, rx + 3, ry + 6, 8, 2, '#ff6b8a')
    rect(ctx, rx + 5, ry + 5, 4, 4, '#ffd0da')
    rect(ctx, rx + 6, ry + 6, 2, 2, '#ffffff')
  } else {
    // Crisp pixel lightning bolt (⚡)
    const fg = kind === 'heavy' ? '#ffe680' : '#ffd452'
    rect(ctx, rx + 7, ry + 3, 3, 2, fg)
    rect(ctx, rx + 5, ry + 5, 4, 2, fg)
    rect(ctx, rx + 4, ry + 7, 5, 1, '#fff8d4')
    rect(ctx, rx + 5, ry + 8, 3, 2, fg)
    rect(ctx, rx + 4, ry + 10, 2, 2, fg)
  }
}
function squadFootRing(ctx, pos, radius, color, thickness = 2.5, alpha = 0.85) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = thickness
  ctx.beginPath()
  ctx.ellipse(round(pos.x), round(pos.y + 18), round(radius), round(radius * 0.44), 0, 0, tau)
  ctx.stroke()
  ctx.restore()
}
function squadUI(ctx, game, s) {
  const { x, y } = s
  const u = s.members[0], n = s.members.length
  const barY = y + 32
  const bonded = game.bondsForSquad(s).length > 0
  if (n === 3) {
    const col = bonded ? cyan : '#ffd452'
    badge(ctx, x + 35, barY + 2, 24, 16, 'x3', col, bonded ? '#0e2230' : '#241c0d', col)
  } else if (n === 2) {
    badge(ctx, x + 35, barY + 2, 24, 16, 'x2', cyan, '#121826', cyan)
  }
  if (u.stars) {
    const isArmed = u.def.rank === 4
    badge(ctx, x + 34, barY + 2, 32, 16, '★' + u.stars, isArmed ? '#ff7aa8' : '#ffd452', isArmed ? '#2a0e1d' : '#261b0c', isArmed ? '#ff3d7f' : '#ffd452')
  }
  const totalW = 50
  const start = x - (n > 1 || u.stars ? 42 : totalW / 2)
  const gap = 2
  if (u.def.noSkill) {
    // Decoration/passive aura unit has no skill bar; show subtle lounge tag when hovered/active
    return
  }
  const segW = Math.floor((totalW - gap * (n - 1)) / n)
  rect(ctx, start - 2, barY - 2, segW * n + gap * (n - 1) + 4, 7, ink)
  s.members.forEach((member, idx) => {
    const sx = start + idx * (segW + gap)
    rect(ctx, sx, barY, segW, 3, '#252a3f')
    rect(ctx, sx, barY, segW * member.mp / 100, 3, member.mp >= 100 ? ivory : u.def.rank === 4 ? '#ff6b9d' : cyan)
  })
}
function echoSprite(ctx, echoDef, u, x, y, scale, time) {
  if (!echoDef?.image) return
  const acting = u.state === 'attack' || u.state === 'skill'
  const state = echoDef.states[acting ? u.state : 'idle'] || echoDef.states.idle
  const age = acting ? u.age / (u.cycle || 1) : time * 1.15
  const frame = Math.floor(age * state.fps)
  const n = state.loop ? frame % state.frame_count : Math.min(frame, state.frame_count - 1)
  const ox = x - u.face * (acting ? 8 : 15) * scale
  const oy = y - (acting ? 3 : 6 + Math.sin(time * 4) * 2) * scale
  const sx = n * echoDef.frameWidth, sy = state.row * echoDef.frameHeight
  const src = acting ? whiteFrame(echoDef.image, sx, sy, echoDef.frameWidth, echoDef.frameHeight) : echoDef.image
  const srcX = acting ? 0 : sx
  const srcY = acting ? 0 : sy
  ctx.save()
  ctx.translate(round(ox), round(oy))
  ctx.scale(u.face, 1)
  ctx.globalAlpha = acting ? 0.62 : 0.30 + 0.08 * Math.sin(time * 5)
  ctx.drawImage(src,
    srcX, srcY, echoDef.frameWidth, echoDef.frameHeight,
    -round(echoDef.pivot.x * scale), -round(echoDef.pivot.y * scale),
    round(echoDef.frameWidth * scale), round(echoDef.frameHeight * scale))
  ctx.restore()
}
function drawChicken(ctx, x, y, scale, face, time, isBoss = false, isAlly = false, seed = 0) {
  const sc = Math.max(0.65, scale * (isBoss ? 1.55 : 1.0))
  const px = 2 * sc
  const hop = Math.abs(Math.sin(time * 9 + seed)) * 5 * sc
  const flap = Math.sin(time * 22 + seed * 1.7) > 0 ? -1 : 1
  const cx = round(x), cy = round(y - hop)
  shadow(ctx, x, y, (isBoss ? 58 : 30) * sc)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(face >= 0 ? 1 : -1, 1)

  const pr = (gx, gy, gw, gh, col) => {
    ctx.fillStyle = col
    ctx.fillRect(round(gx * px), round(gy * px), Math.max(1, round(gw * px)), Math.max(1, round(gh * px)))
  }

  // Tiny orange feet stepping
  const stepA = Math.sin(time * 16 + seed) > 0 ? 1 : 0
  pr(-4, -3 + stepA, 2, 3, '#ff9820')
  pr(1, -3 + (1 - stepA), 2, 3, '#ff9820')
  pr(-5, -1 + stepA, 4, 1, '#ff9820')
  pr(0, -1 + (1 - stepA), 4, 1, '#ff9820')

  // Tail feathers (dramatic crimson-gold for Boss Rooster!)
  pr(-10, -12, 4, 5, isBoss ? '#ff365f' : '#e6e0d4')
  pr(-11, -15, 3, 4, isBoss ? '#ffd452' : '#d6cfc2')
  if (isBoss) pr(-13, -17, 3, 4, '#ff6b8a')

  // Dark outline behind plump body
  pr(-7, -14, 13, 12, ink)
  pr(-8, -12, 15, 8, ink)
  // Plump white body
  pr(-6, -13, 11, 10, '#fffdf5')
  pr(-7, -11, 13, 6, '#f4ecd8')
  pr(-5, -7, 9, 4, '#dfd6c2')

  // Ally cyan-gold ribbon scarf so player recognizes friendly chickens
  if (isAlly) {
    pr(-3, -13, 8, 2, '#3ce8ff')
    pr(-5, -12, 3, 4, '#ffd452')
  }

  // Head + outline
  pr(0, -21, 9, 9, ink)
  pr(1, -20, 7, 7, '#fffdf5')
  // Red comb & wattle
  pr(2, -24, 2, 4, '#ff3355')
  pr(4, -25, 2, 5, '#ff3355')
  pr(6, -23, 2, 3, '#ff3355')
  pr(7, -15, 2, 3, '#ff3355')
  // Orange beak
  pr(8, -18, 4, 3, ink)
  pr(8, -17, 3, 2, '#ffae24')
  // Eye
  pr(5, -18, 2, 2, ink)
  pr(6, -18, 1, 1, '#ffffff')

  // Boss Golden Crown!
  if (isBoss) {
    pr(0, -29, 9, 5, ink)
    pr(1, -28, 7, 3, '#ffd452')
    pr(1, -30, 2, 2, '#ffe985')
    pr(4, -31, 2, 3, '#ffe985')
    pr(7, -30, 2, 2, '#ffe985')
    pr(4, -27, 2, 2, '#ff365f')
  }

  // Animated flapping wing
  const wy = flap < 0 ? -12 : -9
  pr(-4, wy, 7, 5, ink)
  pr(-3, wy + 1, 5, 3, '#ede6d6')
  ctx.restore()
}

function drawTarotCardFrame(ctx, w, h, borderCol, bgCol, patternCol, flipped = false) {
  ctx.save()
  if (flipped) ctx.rotate(Math.PI)
  rect(ctx, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, ink)
  rect(ctx, -w / 2, -h / 2, w, h, borderCol)
  rect(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, bgCol)
  ctx.strokeStyle = patternCol
  ctx.lineWidth = 2
  ctx.strokeRect(round(-w / 2 + 10), round(-h / 2 + 10), round(w - 20), round(h - 20))
  ctx.restore()
}

function drawTarotShortAnim(ctx, ev, time, tarotSprites = null) {
  if (!ev) return
  const tHash = i => {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }
  const tLabel = (str, x, y, size, color) => {
    ctx.font = `bold ${size}px 'Galmuri11', 'Galmuri9', monospace`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(str, round(x), round(y))
  }
  const p = Math.max(0, Math.min(1, ev.age / ev.dur))
  const fadeOut = p > 0.86 ? Math.max(0, (1 - p) / 0.14) : 1
  const enter = Math.min(1, ev.age / 0.22)
  const cx = STAGE_W / 2, cy = 326
  const stageX = cx - 140, cardX = cx + 148
  const sheet = tarotSprites ? (ev.kind === 'success' ? tarotSprites.success : tarotSprites.fail) : null
  const frameIdx = Math.min(23, Math.max(0, Math.floor((ev.age / 2.40) * 24)))
  const fx = (frameIdx % 6) * 200
  const fy = Math.floor(frameIdx / 6) * 200

  ctx.save()
  ctx.globalAlpha = fadeOut

  if (ev.kind === 'success') {
    ctx.fillStyle = `rgba(8, 12, 28, ${(0.62 * enter).toFixed(3)})`
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)

    // Radiating golden light beams behind both panels (driven by ev.age during time-stop!)
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(ev.age * 0.45)
    for (let i = 0; i < 12; i++) {
      ctx.rotate(tau / 12)
      ctx.fillStyle = i % 2 ? 'rgba(255, 224, 112, 0.11)' : 'rgba(100, 240, 216, 0.08)'
      ctx.beginPath()
      ctx.moveTo(0, 0); ctx.lineTo(-28, -360); ctx.lineTo(28, -360); ctx.closePath(); ctx.fill()
    }
    ctx.restore()

    // Left-center live Ludia stage frame (drawing the card herself!)
    const sw = 248, sh = 248
    rect(ctx, stageX - sw / 2 - 4, cy - sh / 2 - 4, sw + 8, sh + 8, ink)
    rect(ctx, stageX - sw / 2, cy - sh / 2, sw, sh, '#ffd85c')
    rect(ctx, stageX - sw / 2 + 4, cy - sh / 2 + 4, sw - 8, sh - 8, '#101d36')
    ctx.strokeStyle = '#64f0d8'
    ctx.lineWidth = 2
    ctx.strokeRect(stageX - sw / 2 + 9, cy - sh / 2 + 9, sw - 18, sh - 18)
    // Starry dots inside Ludia stage
    for (let d = 0; d < 12; d++) {
      const dx = stageX - 108 + tHash(d + 11) * 216
      const dy = cy - 108 + tHash(d + 31) * 190
      rect(ctx, dx, dy, (Math.floor(ev.age * 6 + d) % 2) ? 4 : 2, (Math.floor(ev.age * 6 + d) % 2) ? 4 : 2, d % 2 ? '#ffe885' : '#64f0d8')
    }
    if (sheet) {
      ctx.drawImage(sheet, fx, fy, 200, 200, round(stageX - 116), round(cy - 116), 232, 232)
    }
    // Cute calm name tag below frame corner
    rect(ctx, stageX - 48, cy + sh / 2 - 14, 96, 20, ink)
    tLabel('루디아', stageX, cy + sh / 2 - 4, 12, '#64f0d8')

    // Right-center revealed Arcana card flipping cleanly as Ludia draws it
    const flipP = Math.max(0, Math.min(1, (ev.age - 0.55) / 0.48))
    const scaleX = Math.max(0.06, Math.abs(Math.cos((1 - flipP) * Math.PI / 2)))
    ctx.save()
    ctx.translate(cardX, cy - round(Math.sin(Math.min(1, ev.age / 0.9) * Math.PI) * 10))
    ctx.scale(scaleX, 1)
    const showFront = flipP > 0.38
    drawTarotCardFrame(ctx, 152, 228, '#ffd85c', showFront ? '#101d36' : '#182442', showFront ? '#64f0d8' : '#ffd85c')
    if (showFront) {
      const mCol = ev.iconKind === 'sun' ? '#ffd84d'
        : ev.iconKind === 'wheel' ? '#64f0d8'
        : ev.iconKind === 'star' ? '#a6e8ff'
        : ev.iconKind === 'empress' ? '#ff94c8' : '#96ffbe'
      for (let r = 0; r < 8; r++) {
        const ra = r * (tau / 8) + ev.age * 1.4
        rect(ctx, Math.cos(ra) * 34 - 3, -16 + Math.sin(ra) * 34 - 3, 6, 6, mCol)
      }
      rect(ctx, -20, -36, 40, 40, ink)
      rect(ctx, -16, -32, 32, 32, mCol)
      rect(ctx, -9, -25, 18, 18, '#fff7d4')
      tLabel('ARCANA', 0, -86, 13, '#64f0d8')
      tLabel(ev.cardName, 0, 56, ev.cardName.length > 11 ? 11 : 14, '#ffe885')
      tLabel(ev.subName, 0, 79, 11, ivory)
    } else {
      rect(ctx, -14, -14, 28, 28, '#64f0d8')
      rect(ctx, -8, -8, 16, 16, '#ffd85c')
    }
    ctx.restore()

    // Twinkling pixel sparkles
    for (let s = 0; s < 18; s++) {
      const sa = tHash(s + 9) * tau + ev.age * 0.6
      const sr = 125 + tHash(s + 27) * 200
      const sx = cx + Math.cos(sa) * sr
      const sy = cy + Math.sin(sa) * sr * 0.60 - (ev.age * 18)
      const sz = (Math.floor(ev.age * 8 + s) % 2) ? 6 : 4
      rect(ctx, sx - sz / 2, sy - sz / 2, sz, sz, s % 2 ? '#ffe885' : '#64f0d8')
    }

    rect(ctx, cx - 230, 122, 460, 44, ink)
    ctx.strokeStyle = '#ffd85c'
    ctx.lineWidth = 3
    ctx.strokeRect(cx - 228, 124, 456, 40)
    text(ctx, "✦ LUDIA'S TAROT · 대길! ✦", cx, 144, '#ffe885', 22)

    rect(ctx, cx - 250, 474, 500, 44, ink)
    ctx.strokeStyle = '#64f0d8'
    ctx.lineWidth = 3
    ctx.strokeRect(cx - 248, 476, 496, 40)
    text(ctx, ev.rewardText, cx, 496, ivory, 19)
  } else {
    // 1% CATASTROPHE — Ludia draws a cursed card, panics frantically, then POOF! chickens!
    const isPoof = ev.age >= 1.95
    const shakeX = (!isPoof && ev.age >= 0.75) ? Math.round(Math.sin(ev.age * 64) * 6) : 0
    const shakeY = (!isPoof && ev.age >= 0.75) ? Math.round(Math.cos(ev.age * 52) * 4) : 0
    ctx.fillStyle = `rgba(34, 6, 20, ${(0.68 * enter).toFixed(3)})`
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)

    // Left-center live Ludia panic stage frame!
    const sw = 248, sh = 248
    const lShakeX = ev.age >= 0.85 ? Math.round(Math.sin(ev.age * 46) * 4) : 0
    rect(ctx, stageX - sw / 2 - 4 + lShakeX, cy - sh / 2 - 4, sw + 8, sh + 8, ink)
    rect(ctx, stageX - sw / 2 + lShakeX, cy - sh / 2, sw, sh, '#ff365f')
    rect(ctx, stageX - sw / 2 + 4 + lShakeX, cy - sh / 2 + 4, sw - 8, sh - 8, '#220919')
    ctx.strokeStyle = '#d066ff'
    ctx.lineWidth = 2
    ctx.strokeRect(stageX - sw / 2 + 9 + lShakeX, cy - sh / 2 + 9, sw - 18, sh - 18)
    if (sheet) {
      ctx.drawImage(sheet, fx, fy, 200, 200, round(stageX - 116 + lShakeX), round(cy - 116), 232, 232)
    }
    // Comical animated pixel sweatdrops & panic bubble once the card misfires!
    if (ev.age >= 0.85) {
      const dropY = (ev.age * 38) % 24
      for (const sxOff of [-62, 58]) {
        rect(ctx, stageX + sxOff + lShakeX, cy - 82 + dropY, 6, 10, '#7cf2ff')
        rect(ctx, stageX + sxOff + 2 + lShakeX, cy - 86 + dropY, 2, 4, '#ffffff')
      }
      // Crisp panic speech bubble above Ludia's frame!
      rect(ctx, stageX - 112 + lShakeX, cy - sh / 2 - 36, 224, 28, ink)
      ctx.strokeStyle = '#ffd452'
      ctx.lineWidth = 2
      ctx.strokeRect(stageX - 111 + lShakeX, cy - sh / 2 - 35, 222, 26)
      text(ctx, '"어, 어라?! 망했다...!!"', stageX + lShakeX, cy - sh / 2 - 22, '#ffe885', 13)
    }
    rect(ctx, stageX - 58 + lShakeX, cy + sh / 2 - 14, 116, 20, ink)
    tLabel('루디아 (당황)', stageX + lShakeX, cy + sh / 2 - 4, 12, '#ff6b8a')

    // Right-center upside-down cracked Fool card -> feather POOF!
    if (!isPoof) {
      ctx.save()
      ctx.translate(cardX + shakeX, cy + shakeY)
      const tilt = ev.age >= 0.75 ? Math.sin(ev.age * 28) * 0.08 : 0
      ctx.rotate(tilt)
      drawTarotCardFrame(ctx, 152, 228, '#ff365f', '#200918', '#b855ff', true)
      drawChicken(ctx, 0, 32, 1.05, 1, ev.age * 2, true, false, 3)
      tLabel('THE FOOL', 0, -88, 14, '#ff6b8a')
      tLabel('REVERSED', 0, 74, 15, '#ffd452')
      if (ev.age > 0.75) {
        const crackP = Math.min(1, (ev.age - 0.75) / 0.65)
        ctx.strokeStyle = '#fff5d6'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(-18, -108)
        if (crackP > 0.25) ctx.lineTo(14, -46)
        if (crackP > 0.50) ctx.lineTo(-22, 18)
        if (crackP > 0.75) ctx.lineTo(24, 72)
        if (crackP >= 0.95) ctx.lineTo(-8, 108)
        ctx.stroke()
      }
      ctx.restore()
    } else {
      const bp = Math.min(1, (ev.age - 1.95) / 0.60)
      for (let i = 0; i < 30; i++) {
        const a = tHash(i + 5) * tau
        const dist = (45 + tHash(i + 41) * 260) * bp
        const px = cardX + Math.cos(a) * dist
        const py = cy + Math.sin(a) * dist * 0.75 + bp * bp * 60
        rect(ctx, px - 6, py - 3, 12, 6, i % 3 ? '#fffdf5' : '#ffe885')
      }
      const cloudR = 46 + bp * 110
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - bp * 0.8)
      rect(ctx, cardX - cloudR, cy - cloudR * 0.55, cloudR * 2, cloudR * 1.1, '#fffdf5')
      ctx.restore()
      text(ctx, 'POOF!! 꼬끼오!!', cardX, cy, '#ff365f', 28)
    }

    rect(ctx, cx - 235, 118, 470, 42, ink)
    ctx.strokeStyle = '#ff365f'
    ctx.lineWidth = 3
    ctx.strokeRect(cx - 233, 120, 466, 38)
    text(ctx, '⚠ 점괘 대실패!! (1%) ⚠', cx, 139, '#ff6b8a', 22)

    rect(ctx, cx - 265, 474, 530, 44, ink)
    ctx.strokeStyle = '#ffd452'
    ctx.lineWidth = 3
    ctx.strokeRect(cx - 263, 476, 526, 40)
    text(ctx, ev.rewardText, cx, 496, '#ffd452', 19)
  }

  ctx.restore()
}

function hero(ctx, u, n, time = 0, byId = null, chickenMode = false) {
  if (chickenMode) {
    const ds = depthScale(u.y)
    const sc = (n > 1 ? 0.85 : 1.0) * ds
    drawChicken(ctx, u.x, u.y + 24, sc, u.face || 1, time, false, true, u.squad?.uid || 0)
    if (Math.floor(time * 2.5 + (u.squad?.uid || 0)) % 7 === 0) {
      text(ctx, (u.squad?.uid || 0) % 2 ? '꼬끼오!' : '삐약?!', u.x, u.y - 26 * ds, '#ffe885', 11)
    }
    return
  }
  const ds = depthScale(u.y)
  const unitSc = UNIT_SCALE[u.def.id] || 0.90
  const s = unitSc * (n > 1 ? 0.87 : 1.0) * ds
  // Signature counter-rotating dual seal under Rank-4 Armed units
  if (u.def.rank === 4) {
    ctx.save()
    ctx.globalAlpha = 0.78
    ring(ctx, {x: u.x, y: u.y + 24}, 30 * ds, '#ff3d7f', time * 3.2, 8, PERSPECTIVE_Y)
    ring(ctx, {x: u.x, y: u.y + 24}, 22 * ds, u.def.meta?.color || cyan, -time * 4.5, 9, PERSPECTIVE_Y)
    ctx.restore()
  }
  // Radiant golden-tier aura ring beneath awakened Legendary / Armed units
  if (u.stars > 0) {
    const auraPulse = 0.50 + 0.35 * Math.sin(time * 5.5)
    ctx.save()
    ctx.globalAlpha = auraPulse
    ring(ctx, {x: u.x, y: u.y + 24}, (27 + Math.min(8, u.stars * 2)) * ds, u.def.meta?.color || '#ffd452', -time * 2.5, 8, PERSPECTIVE_Y)
    ctx.restore()
  }
  // Pulsing crimson self-buff ring under Mirkkala / Garm
  if (u.selfBuff > 0) {
    const bp = 0.60 + 0.35 * Math.sin(time * 12)
    ctx.save()
    ctx.globalAlpha = bp
    ring(ctx, {x: u.x, y: u.y + 24}, (n > 1 ? 23 : 29) * ds, '#ff3b77', time * 6, 7, PERSPECTIVE_Y)
    ctx.restore()
  }
  // Pulsing skill-ready charge ring when MP >= 90
  if (u.mp >= 90 && u.def.meta) {
    const pulse = 0.55 + 0.45 * Math.sin(time * 10)
    ctx.save()
    ctx.globalAlpha = pulse
    ring(ctx, {x: u.x, y: u.y + 24}, (n > 1 ? 20 : 25) * ds, u.def.meta.color, time * 4, 9, PERSPECTIVE_Y)
    ctx.restore()
  }
  const shW = (n > 1 ? 30 : u.def.rank === 4 ? 42 : 38) * Math.min(1.18, Math.max(0.78, unitSc / 0.94)) * ds
  shadow(ctx, u.x, u.y + 24, shW)
  if (u.def.meta?.echoId && byId?.[u.def.meta.echoId]) {
    const echoSc = (UNIT_SCALE[u.def.meta.echoId] || unitSc) * (n > 1 ? 0.82 : 0.94) * ds
    echoSprite(ctx, byId[u.def.meta.echoId], u, u.x, u.y + 24, echoSc, time)
  }
  sprite(ctx, u, u.x, u.y + 24, s)
  // Bespoke orbiting weapon motes for Armed Wilson (Kira blades), Armed Rin (Zamiel mana shells) & Armed Seoyeon (JamielS cores)
  if (u.def.id === 'armed_wilson' || u.def.id === 'armed_rin' || u.def.id === 'armed_seoyeon') {
    const isWil = u.def.id === 'armed_wilson'
    const isSeo = u.def.id === 'armed_seoyeon'
    const c1 = isWil ? '#d97aff' : isSeo ? '#b870ff' : '#ff9b39'
    const c2 = isWil ? '#ffd452' : isSeo ? '#7cf2ff' : '#7cf2ff'
    const spd = isWil ? 4.4 : isSeo ? 3.6 : 3.2
    for (let k = 0; k < 3; k++) {
      const a = time * spd + k * (tau / 3)
      const ox = u.x + Math.cos(a) * 24 * ds
      const oy = u.y + 4 + Math.sin(a) * 11 * ds
      rect(ctx, ox - 3, oy - 3, 6, 6, ink)
      rect(ctx, ox - 2, oy - 2, 4, 4, k % 2 ? c1 : c2)
    }
  }
}
// Stepped facets use the same pixel grid as the health bars.
function shard(ctx, x, y, radius, color) {
  for (let i = -radius; i <= radius; i += 3) {
    const w = Math.max(2, Math.round((radius - Math.abs(i)) * .6))
    rect(ctx, x - w - 2, y + i, w * 2 + 4, 3, ink)
    rect(ctx, x - w, y + i, w, 3, ivory)
    rect(ctx, x, y + i, w, 3, color)
  }
}

// Each block of three rows contains four walk, stun and dissolve frames.
export function encounterSkins(image) {
  const keys = ['iron', 'shade', 'brood', 'beast', 'eclipse', 'smuggler', 'elite', 'larva']
  return Object.fromEntries(keys.map((key, index) => {
    const row = index * 3
    return [key, {
      image, frameWidth:64, frameHeight:64, pivot:{x:32, y:59},
      states:{
        walk:{row, frame_count:4, fps:key === 'smuggler' ? 11 : 8, loop:true},
        stun:{row:row + 1, frame_count:4, fps:7, loop:true},
        death:{row:row + 2, frame_count:4, fps:6, loop:false}
      }
    }]
  }))
}

export function encounterKey(e) {
  if (e.boss) return e.profile.kind
  if (e.minion === 'echo') return 'shade'
  if (e.minion === 'larva') return 'larva'
  if (e.smuggler) return 'smuggler'
  if (e.elite) return 'elite'
}

function encounterSprite(ctx, e, x, y, ds, time, skins) {
  const kind = e.profile?.kind
  const accent = e.profile?.color
  const bob = round(Math.sin(time * 5) * 4)
  if (e.minion === 'stone') {
    ring(ctx, {x,y}, 24, crimson, time * 3, 8, .4)
    shard(ctx, x, y - 32 + bob, 24, e.flash ? ivory : crimson)
    return
  }
  if (e.minion === 'echo') ctx.globalAlpha *= .55
  if (e.minion === 'larva' && e.fuse < 1.25 && e.hp > 0) {
    ring(ctx, {x,y}, 90, e.stun > 0 ? cyan : crimson, time * 6, 10)
  }
  if (kind === 'eclipse') {
    const pos = {x,y:y - 62 * ds}
    ring(ctx, pos, 56, accent, time * 4, 6, 1)
    if (e.phase === 2) ring(ctx, pos, 64, ivory, -time * 4, 12, 1)
  }
  if (e.dash > 0 || e.smuggler) {
    for (let i = 0; i < 3; i++) {
      const p = path(Math.max(0, e.d - 22 - i * 22))
      rect(ctx, p.x - 8, p.y - 8 + i * 5, 16, 3, accent || '#ffd452')
    }
  }
  const skin = skins[encounterKey(e)]
  const scale = e.boss ? (skin ? kind === 'eclipse' ? 1.85 : 2 : 1.18)
    : e.minion === 'echo' ? 1.65 : e.minion === 'larva' ? 1.1
    : e.smuggler ? 1.4 : e.elite ? 1.15 : e.fragment ? .52 : .84
  sprite(ctx, e, x, y, scale * ds, skin)
  if (e.hp <= 0) return
  if (kind === 'iron' && !e.broken) {
    for (const side of [-1, 1]) {
      rect(ctx, x + side * 42 - 4, y - 65 * ds, 8, 42, ink)
      rect(ctx, x + side * 42 - 2, y - 63 * ds, 4, 38, accent)
    }
  }
  if (kind === 'brood' || kind === 'shade') {
    for (let i = 0; i < 3; i++) {
      const a = time * 2 + i * tau / 3
      shard(ctx, x + 46 * Math.cos(a), y - 32 + 16 * Math.sin(a), 9, accent)
    }
  }
  if (e.smuggler) shard(ctx, x, y - 77 * ds + bob, 12, '#ffb72f')
}

function monster(ctx, atlas, e, time, chickenMode = false) {
  const ds = depthScale(e.y)
  const footOff = e.boss ? 18 : 12
  const x = e.x + e.joltX, y = e.y + e.joltY + footOff
  const pulse = Math.floor(time * 6) % 2
  if (chickenMode && e.hp > 0) {
    drawChicken(ctx, x, y, 0.90 * ds, e.face || 1, time, !!e.boss, false, round(e.d) % 13)
    if (e.boss) text(ctx, 'BOSS 닭!', x, Math.max(54, round(y - 96 * ds)), pulse ? '#ffd452' : '#ff6b8a', 14)
    return
  }
  ctx.save()
  if (e.hp <= 0 && e.age > .65) ctx.globalAlpha = Math.max(.2, round((.95 - e.age) / .3 * 4) / 4)
  if (e.boss && e.hp > 0) ring(ctx, {x, y}, 54 + pulse * 3, pulse ? ivory : e.profile.color, time * 3, 7, 0.34)
  shadow(ctx, x, y, (e.boss ? 86 : e.fragment ? 26 : 42) * ds)
  encounterSprite(ctx, e, x, y, ds, time, atlas.encounters)
  ctx.restore()
  if (e.hp <= 0) return
  const w = e.boss ? 94 : e.fragment ? 24 : 38
  const barY = Math.max(46, round(y - (e.boss ? 118 : e.fragment || e.minion === 'larva' ? 38 : e.smuggler || e.minion === 'echo' ? 98 : e.elite ? 70 : 60) * ds))
  rect(ctx, x - w/2 - 2, barY - 2, w + 4, 8, ink)
  rect(ctx, x - w/2, barY, w, 4, '#241320')
  rect(ctx, x - w/2, barY, w * e.hp / e.max, 4, e.vuln ? '#d986ff' : e.elite ? '#ffb741' : crimson)
  rect(ctx, x - w/2, barY, w * e.hp / e.max, 1, '#ffc0cf')
  const label = e.boss ? Math.ceil(100 * e.hp / e.max) + '%'
    : e.smuggler ? '밀수꾼' : e.minion === 'stone' ? '수호석' : e.minion === 'echo' ? '잔상' : ''
  if (label) text(ctx, label, x, barY >= 62 ? barY - 11 : barY + 13,
    e.profile?.color || (e.smuggler ? '#ffd452' : ivory), 13)
  if (e.vuln) stamp(ctx, atlas, 'hex_curse_mark', x - 16, y - 34, 20)
  if (e.burn) stamp(ctx, atlas, 'hellfire_fireball', x + 16, y - 34, 18, -Math.PI / 2)
  if (e.bloodMark > 0) {
    const mx = round(x) + (label ? 38 : 0), my = round(barY - 12)
    rect(ctx, mx - 5, my - 5, 10, 10, ink)
    rect(ctx, mx - 4, my - 4, 8, 8, '#ff244c')
    rect(ctx, mx - 2, my - 2, 4, 4, '#ffd0da')
    if (e.bloodMark > 1) text(ctx, String(e.bloodMark), mx + 9, my, '#ff6b8a', 11)
  }
}
function pillar(ctx, f, p) {
  const lightning = f.kind === 'lightning'
  const height = lightning ? f.y + 24 : 132
  const base = f.y + 24
  const width = (1 - p) * (lightning ? 64 : 38)
  ctx.save()
  ctx.globalAlpha = .34 * (1 - p)
  rect(ctx, f.x - width/2, base - height, width, height, f.color)
  ctx.globalAlpha = 1 - p
  if (lightning) {
    for (let k = 0; k < height; k += 8) {
      const bend = round(Math.sin(k * .08 + Math.floor(p * 14)) * 8)
      rect(ctx, f.x + bend - 8, base - k, 16, 8, ivory)
      rect(ctx, f.x + bend - 3, base - k, 6, 8, cyan)
    }
  }
  for (let j = 0; j < 20; j++) {
    const x = f.x + Math.sin(j * 41) * (18 + p * 36)
    const y = base - ((j * 29 + p * 170) % 136)
    rect(ctx, x, y, j % 2 ? 2 : 4, 4 + (j % 4) * 4, j % 3 ? f.color : ivory)
  }
  ring(ctx, {x:f.x, y:base}, 18 + 48 * p, f.color, p, 8, .35)
  ctx.restore()
}
function crescentSlash(ctx, x, y, angle, size, p, color = cyan, coreColor = '#e8fcff') {
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.rotate(angle)
  ctx.globalAlpha = 1 - p * 0.85
  const r = size * (0.36 + p * 0.24)
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, round((1 - p) * 11))
  ctx.beginPath()
  ctx.arc(-r * 0.35, 0, r, -0.82, 0.82)
  ctx.stroke()
  ctx.strokeStyle = coreColor
  ctx.lineWidth = Math.max(1, round((1 - p) * 4))
  ctx.beginPath()
  ctx.arc(-r * 0.35, 0, r + 2, -0.64, 0.64)
  ctx.stroke()
  ctx.restore()
}
function crossSlash(ctx, x, y, size, p, color, coreColor, rot = 0.78) {
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.rotate(rot)
  ctx.globalAlpha = 1 - p * 0.82
  const len = size * (0.55 + p * 0.55)
  const w = Math.max(2, round((1 - p) * 11))
  for (const ang of [0, Math.PI / 2]) {
    ctx.save()
    ctx.rotate(ang)
    ctx.fillStyle = color
    ctx.fillRect(-round(len), -round(w / 2), round(len * 2), w)
    ctx.fillStyle = coreColor
    ctx.fillRect(-round(len * 0.88), -round(Math.max(1, w / 4)), round(len * 1.76), Math.max(2, round(w / 2)))
    ctx.restore()
  }
  ctx.restore()
}
function fx(ctx, atlas, f) {
  const p = f.age / f.duration
  const { x, y, color } = f
  const core = f.core || '#ffffff'
  switch (f.kind) {
    case 'ult_dim':
      ctx.save()
      ctx.globalAlpha = 0.22 * (1 - p)
      ctx.fillStyle = '#05040a'
      ctx.fillRect(0, 40, 1280, 588)
      ctx.restore()
      break
    case 'cast_sigil': {
      const high = f.rank >= 3
      const r = (f.rank === 4 ? 54 : high ? 46 : 30) * (0.6 + p * 0.7)
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.85
      ring(ctx, {x, y: y + 24}, r, color, p * 4, 8, PERSPECTIVE_Y)
      if (high) {
        ring(ctx, {x, y: y + 24}, r * 0.65, f.rank === 4 ? '#ff3d7f' : core, -p * 6, 10, PERSPECTIVE_Y)
        const beamW = round((1 - p) * (f.rank === 4 ? 44 : 34))
        ctx.globalAlpha = (f.rank === 4 ? 0.34 : 0.28) * (1 - p)
        rect(ctx, x - beamW / 2, 40, beamW, y - 16, color)
      }
      ctx.globalAlpha = 1 - p
      if (f.label) {
        if (f.kanjiFont) {
          ctx.save()
          ctx.font = "900 18px 'Gungsuh', 'Batang', 'Noto Serif KR', 'Nanum Myeongjo', serif"
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          const tx = round(x), ty = round(y - 38 - p * 26)
          ctx.fillStyle = ink
          for (const [dx, dy] of outline) ctx.fillText(f.label, tx + dx, ty + dy)
          ctx.fillStyle = '#c81428'
          ctx.fillText(f.label, tx + 1, ty + 1)
          ctx.fillStyle = '#ffe57f'
          ctx.fillText(f.label, tx, ty)
          ctx.restore()
        } else {
          const labelSize = high ? (f.label.length >= 11 ? 12 : 14) : (f.label.length >= 11 ? 10 : 11)
          text(ctx, f.label, x, y - 34 - p * 22, high ? ivory : color, labelSize)
        }
      }
      ctx.restore()
      break
    }
    case 'lightning':
    case 'pillar': pillar(ctx, f, p); break
    case 'sprite':
      if (f.key && f.key.endsWith('_slash')) {
        crescentSlash(ctx, x, y - 10, f.angle || 0, f.size || 88, p, color || cyan, core)
      }
      stamp(ctx, atlas, f.key, x, y - 12, f.size * (1.1 - p * .55), f.angle)
      break
    case 'rail_beam': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.88
      const w = Math.max(2, round((1 - p) * 14))
      ctx.strokeStyle = color
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ctx.strokeStyle = core
      ctx.lineWidth = Math.max(1, round(w * 0.42))
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ring(ctx, {x: f.tx, y: f.ty}, 14 + p * 44, color, p * 5, 10, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ground_slam': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.85
      ring(ctx, {x, y: y + 10}, 16 + p * 78, color, p * 2, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 10 + p * 52, core, 0, 11, PERSPECTIVE_Y)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau + 0.2
        const r1 = 10 + p * 28, r2 = 24 + p * 68
        ctx.strokeStyle = i % 2 ? color : core
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(round(x + Math.cos(a) * r1), round(y + 10 + Math.sin(a) * r1 * PERSPECTIVE_Y))
        ctx.lineTo(round(x + Math.cos(a) * r2), round(y + 10 + Math.sin(a) * r2 * PERSPECTIVE_Y))
        ctx.stroke()
      }
      ctx.restore()
      break
    }
    case 'x_slash':
      crossSlash(ctx, x, y - 10, 62, p, color, core, 0.78)
      break
    case 'iaido_line':
      ctx.save()
      ctx.translate(round(x), round(y - 10))
      ctx.rotate(f.angle || 0)
      ctx.globalAlpha = 1 - p * 0.85
      const lw = 96 + p * 84, lh = Math.max(2, round((1 - p) * 12))
      rect(ctx, -lw / 2, -lh / 2, lw, lh, color)
      rect(ctx, -lw * 0.45, -Math.max(1, lh / 4), lw * 0.9, Math.max(2, lh / 2), core)
      ctx.restore()
      break
    case 'muzzle_blast':
      ring(ctx, {x, y: y - 4}, 12 + p * 52, color, p * 3, 10, PERSPECTIVE_Y)
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + p * 2
        rect(ctx, x + Math.cos(a) * (10 + p * 46), y - 6 + Math.sin(a) * (10 + p * 34), 4, 4, i % 2 ? color : core)
      }
      break
    case 'whip_arc':
      crescentSlash(ctx, x, y - 6, (f.angle || 0) - 0.3, 108, p, color, core)
      break
    case 'flame_vortex': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.75
      for (let i = 0; i < 14; i++) {
        const a = i * 0.9 + p * 9
        const r = 12 + (i % 4) * 10
        const fy = y + 12 - ((i * 11 + p * 96) % 92)
        rect(ctx, x + Math.cos(a) * r - 3, fy, 6, 8, i % 3 === 0 ? core : i % 2 === 0 ? color : '#ff2e55')
      }
      ring(ctx, {x, y: y + 10}, 20 + p * 60, color, p * 6, 8, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'dark_cleave':
      crossSlash(ctx, x, y - 10, 76, p, color, core, 0.35)
      ring(ctx, {x, y: y + 8}, 18 + p * 68, '#1a1026', -p * 4, 9, PERSPECTIVE_Y)
      break
    case 'chain_bind': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.8
      for (const a of [0.65, -0.65]) {
        ctx.save()
        ctx.translate(round(x), round(y - 6))
        ctx.rotate(a)
        for (let k = -4; k <= 4; k++) {
          rect(ctx, k * 14 - 4, -3, 9, 6, k % 2 ? color : core)
        }
        ctx.restore()
      }
      ctx.restore()
      break
    }
    case 'toxic_swarm': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      for (let i = 0; i < 10; i++) {
        const a = i * 0.63 + p * 7
        const r = 14 + p * 62
        const bx = x + Math.cos(a) * r, by = y - 6 + Math.sin(a) * r * PERSPECTIVE_Y
        rect(ctx, bx - 4, by - 2, 4, 4, i % 2 ? color : '#c27aff')
        rect(ctx, bx + 1, by - 2, 4, 4, i % 2 ? core : color)
      }
      ctx.restore()
      break
    }
    // ==================== 6 LEGENDARY BESPOKE ULTIMATES ====================
    case 'ult_cyansword': {
      crossSlash(ctx, x, y - 12, 118, p, color, core, 0.78)
      crossSlash(ctx, x, y - 12, 92, p, core, ivory, 0)
      for (let k = 0; k < 6; k++) {
        const a = k * 1.04 + 0.2
        ctx.strokeStyle = k % 2 ? color : core
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(round(x), round(y + 8))
        ctx.lineTo(round(x + Math.cos(a) * (35 + p * 98)), round(y + 8 + Math.sin(a) * (35 + p * 98) * PERSPECTIVE_Y))
        ctx.stroke()
      }
      break
    }
    case 'ult_ruby': {
      for (let i = 0; i < 3; i++) {
        crescentSlash(ctx, x, y - 10, p * 8 + i * 2.09, 138 - i * 16, p, i === 0 ? '#ff2f5e' : '#ff6b8f', core)
      }
      for (let i = 0; i < 14; i++) {
        const a = i * 0.45 + p * 4
        const r = 18 + p * 92
        rect(ctx, x + Math.cos(a) * r - 3, y - 6 + Math.sin(a) * r * PERSPECTIVE_Y - 3, 6, 6, i % 2 ? '#ff2f5e' : core)
      }
      break
    }
    case 'ult_foxfire': {
      ctx.save()
      const R = Math.max(110, (f.size || 170) * 0.78)
      ctx.globalAlpha = 1 - p * 0.72
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * tau + p * 7
        const r = R * (0.28 + Math.sin(p * Math.PI) * 0.72)
        const fx = x + Math.cos(a) * r, fy = y - 10 + Math.sin(a) * r * PERSPECTIVE_Y - p * 22
        rect(ctx, fx - 8, fy - 8, 16, 16, color)
        rect(ctx, fx - 4, fy - 4, 8, 8, core)
      }
      ring(ctx, {x, y: y + 8}, R * (0.25 + p * 0.75), '#ff4d2e', p * 5, 8, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_lotus': {
      ctx.save()
      const R = Math.max(110, (f.size || 170) * 0.78)
      ctx.globalAlpha = 1 - p * 0.70
      const r = R * (0.25 + p * 0.78)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau + p * 1.4
        const px = x + Math.cos(a) * r, py = y + 6 + Math.sin(a) * r * PERSPECTIVE_Y
        rect(ctx, px - 8, py - 5, 16, 10, i % 2 ? color : '#ff9fd3')
        rect(ctx, px - 3, py - 2, 6, 4, core)
      }
      ring(ctx, {x, y: y + 6}, r * 0.62, core, -p * 4, 8, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_necro': {
      // Colossal Necromantic Ritual Circle + Octagram + Giant Skull Comet + Triple Soul Geysers
      ctx.save()
      const R = Math.max(120, (f.size || 190) * 0.85)
      const rr = R * (0.45 + p * 0.55)
      const fade = 1 - Math.max(0, (p - 0.15) / 0.85) * 0.82
      ctx.globalAlpha = 0.52 * fade
      ctx.fillStyle = '#140824'
      ctx.beginPath()
      ctx.ellipse(round(x), round(y + 8), round(rr), round(rr * PERSPECTIVE_Y), 0, 0, tau)
      ctx.fill()

      ctx.globalAlpha = fade
      // Double-ring rotating necromantic seal (#b870ff outer + #5effc2 inner runes)
      ring(ctx, {x, y: y + 8}, rr, '#b870ff', p * 4, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, rr * 0.68, '#5effc2', -p * 6, 9, PERSPECTIVE_Y)

      // Crisp inscribed octagram star lines connecting 8 vertices across the ellipse
      ctx.strokeStyle = 'rgba(184, 112, 255, 0.88)'
      ctx.lineWidth = 2
      for (let i = 0; i < 8; i++) {
        const a1 = (i / 8) * tau + p * 1.4
        const a2 = (((i + 3) % 8) / 8) * tau + p * 1.4
        ctx.beginPath()
        ctx.moveTo(round(x + Math.cos(a1) * rr * 0.94), round(y + 8 + Math.sin(a1) * rr * 0.94 * PERSPECTIVE_Y))
        ctx.lineTo(round(x + Math.cos(a2) * rr * 0.94), round(y + 8 + Math.sin(a2) * rr * 0.94 * PERSPECTIVE_Y))
        ctx.stroke()
      }

      // Massive triple soul-geyser eruption (86px central violet-emerald pillar + 2 flanking 36px columns)
      const mainH = Math.round(210 * (1 - p * 0.38))
      const sideH = Math.round(150 * (1 - p * 0.42))
      ctx.globalAlpha = 0.42 * fade
      rect(ctx, x - 43, y + 8 - mainH, 86, mainH, '#b870ff')
      rect(ctx, x - 20, y + 8 - mainH, 40, mainH, '#5effc2')
      rect(ctx, x - 78, y + 8 - sideH, 36, sideH, '#9850e8')
      rect(ctx, x + 42, y + 8 - sideH, 36, sideH, '#9850e8')
      ctx.globalAlpha = 0.72 * fade
      rect(ctx, x - 11, y + 8 - mainH, 22, mainH, '#f0dbff')
      rect(ctx, x - 64, y + 8 - sideH, 8, sideH, '#5effc2')
      rect(ctx, x + 56, y + 8 - sideH, 8, sideH, '#5effc2')

      // Giant exploding necro_skull_large stamp at epicenter (128px -> 156px)
      ctx.globalAlpha = 1 - p * 0.65
      stamp(ctx, atlas, 'necro_skull_large', x, y - 18 - p * 14, 128 + p * 28)

      // 24 rising neon-mint & violet soul wisps
      ctx.globalAlpha = fade
      for (let k = 0; k < 24; k++) {
        const wx = x + Math.sin(k * 2.1 + p * 2.4) * (rr * 0.85)
        const wy = y + 10 - ((k * 19 + p * 210) % 190)
        rect(ctx, wx - 3, wy - 3, 6, 8, k % 3 === 0 ? '#f0dbff' : k % 2 === 0 ? '#5effc2' : '#b870ff')
      }
      ctx.restore()
      break
    }
    case 'ult_reaper': {
      crescentSlash(ctx, x, y - 14, (f.angle || 0) - 0.15, 196, p, '#12081c', '#f5476c')
      crescentSlash(ctx, x, y - 14, (f.angle || 0) - 0.15, 184, p, '#f5476c', '#fff0f5')
      crossSlash(ctx, x, y - 14, 92, p, '#12081c', crimson, 0.78)
      for (let i = 0; i < 16; i++) {
        const a = i * 0.41 + p * 3
        const r = 14 + p * 105
        const fx = x + Math.cos(a) * r, fy = y - 10 + Math.sin(a) * r * PERSPECTIVE_Y - p * 26
        rect(ctx, fx, fy, 8, 3, i % 3 === 0 ? crimson : '#100c18')
      }
      break
    }
    // ==================== BATCH 3 HERO VFX ====================
    case 'merc_aura': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.8
      const r = 34 + p * 74
      ring(ctx, {x, y: y + 18}, r, color, p * 4, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 18}, r * 0.65, core, -p * 5, 11, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'shining_punch': {
      ctx.save()
      ctx.translate(round(f.ox ?? x), round(f.oy ?? y))
      ctx.rotate(f.angle || 0)
      ctx.globalAlpha = 1 - p * 0.82
      const len = 180 + p * 90, w = Math.max(4, round((1 - p) * 28))
      rect(ctx, 14, -round(w / 2), len, w, color)
      rect(ctx, 14, -round(Math.max(2, w * 0.42)), len * 0.92, Math.max(2, round(w * 0.84)), core)
      ctx.restore()
      crossSlash(ctx, x, y - 10, 84, p, color, core, 0.78)
      break
    }
    case 'thunder_strike': {
      ctx.save()
      const h = 240, bw = Math.max(4, round((1 - p) * 34))
      ctx.globalAlpha = 1 - p * 0.82
      for (let k = 0; k < h; k += 12) {
        const j = round(Math.sin(k * 0.14 + Math.floor(p * 16)) * 11)
        rect(ctx, x + j - bw / 2, y + 10 - k, bw, 12, color)
        rect(ctx, x + j - bw * 0.28, y + 10 - k, bw * 0.56, 12, core)
      }
      ring(ctx, {x, y: y + 12}, 22 + p * 86, color, p * 6, 8, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'blood_detonate': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      crossSlash(ctx, x, y - 10, 74, p, color, core, 0.78)
      ring(ctx, {x, y: y + 8}, 16 + p * 74, color, p * 3, 7, PERSPECTIVE_Y)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau + p * 2
        const r = 10 + p * 62
        rect(ctx, x + Math.cos(a) * r - 3, y - 6 + Math.sin(a) * r * PERSPECTIVE_Y - 3, 6, 6, i % 2 ? color : '#7a0a22')
      }
      ctx.restore()
      break
    }
    case 'vampire_awaken': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.75
      ring(ctx, {x, y: y + 16}, 26 + p * 88, color, p * 5, 7, PERSPECTIVE_Y)
      for (let i = 0; i < 14; i++) {
        const a = i * 0.45 + p * 5
        const rx = x + Math.cos(a) * (18 + p * 52)
        const ry = y + 16 - ((i * 15 + p * 120) % 120)
        rect(ctx, rx - 3, ry - 4, 6, 8, i % 2 ? color : core)
      }
      ctx.restore()
      break
    }
    case 'ult_gabriel': {
      ctx.save()
      const fade = 1 - Math.max(0, (p - 0.15) / 0.85) * 0.8
      ctx.globalAlpha = 0.48 * fade
      const pw = Math.max(10, round((1 - p * 0.35) * 84))
      rect(ctx, x - pw / 2, 40, pw, y - 22, color)
      ctx.globalAlpha = 0.82 * fade
      rect(ctx, x - pw * 0.24, 40, pw * 0.48, y - 22, core)
      // Giant golden cross halo
      const arm = 72 + p * 54
      rect(ctx, x - arm, y - 14, arm * 2, 10, color)
      rect(ctx, x - 5, y - 14 - arm * 0.85, 10, arm * 1.7, color)
      ring(ctx, {x, y: y + 10}, 28 + p * 112, color, -p * 4, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 18 + p * 74, core, p * 5, 10, PERSPECTIVE_Y)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * tau + p * 1.8
        const r = 20 + p * 108
        rect(ctx, x + Math.cos(a) * r - 5, y - 12 + Math.sin(a) * r * PERSPECTIVE_Y - 2, 10, 4, i % 2 ? core : color)
      }
      ctx.restore()
      break
    }
    case 'ult_shino': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      // Blinding triple iaido Z-slash arcs
      const angles = [-0.42, 0.28, -0.08]
      angles.forEach((ang, idx) => {
        ctx.save()
        ctx.translate(round(x), round(y - 12 + (idx - 1) * 14))
        ctx.rotate(ang)
        const lw = 180 + p * 130, lh = Math.max(2, round((1 - p) * (idx === 2 ? 16 : 10)))
        rect(ctx, -lw / 2, -lh / 2, lw, lh, idx === 1 ? '#7cf2ff' : color)
        rect(ctx, -lw * 0.45, -Math.max(1, lh / 4), lw * 0.9, Math.max(2, lh / 2), core)
        ctx.restore()
      })
      ring(ctx, {x, y: y + 8}, 16 + p * 68, '#7cf2ff', p * 8, 9, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_garm': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.76
      // Ferocious dual triple-claw crimson slashes + dark blood shock ring
      for (const side of [-1, 1]) {
        ctx.save()
        ctx.translate(round(x), round(y - 10))
        ctx.rotate(side * 0.58)
        for (const off of [-18, 0, 18]) {
          const lw = 148 + p * 104, lh = Math.max(2, round((1 - p) * (off === 0 ? 11 : 7)))
          rect(ctx, -lw / 2, off - lh / 2, lw, lh, color)
          rect(ctx, -lw * 0.44, off - Math.max(1, lh / 4), lw * 0.88, Math.max(2, lh / 2), core)
        }
        ctx.restore()
      }
      ring(ctx, {x, y: y + 10}, 24 + p * 102, '#1f0610', -p * 4, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 18 + p * 84, color, p * 5, 9, PERSPECTIVE_Y)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * tau + p * 2.6
        const r = 18 + p * 92
        rect(ctx, x + Math.cos(a) * r - 3, y - 6 + Math.sin(a) * r * PERSPECTIVE_Y - 3, 6, 6, i % 2 ? color : core)
      }
      ctx.restore()
      break
    }
    // ==================== RANK-4 ARMED BESPOKE ULTIMATES ====================
    case 'ult_armed_sora': {
      ctx.save()
      const fade = 1 - p * 0.75
      // Black-moon eclipse backdrop + magenta/cyan double seal
      ctx.globalAlpha = 0.52 * fade
      ctx.fillStyle = '#0d0618'
      ctx.beginPath()
      const mr = 44 + p * 66
      ctx.ellipse(round(x), round(y - 10), round(mr), round(mr * 0.85), 0, 0, tau)
      ctx.fill()
      ctx.globalAlpha = fade
      ring(ctx, {x, y: y + 8}, 26 + p * 104, '#ff3d7f', -p * 6, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, 18 + p * 78, '#42f5ff', p * 8, 8, PERSPECTIVE_Y)
      const angles = [-0.52, 0.44, -0.06, 1.15]
      angles.forEach((ang, idx) => {
        ctx.save()
        ctx.translate(round(x), round(y - 12 + (idx - 1.5) * 11))
        ctx.rotate(ang)
        const lw = 210 + p * 150, lh = Math.max(2, round((1 - p) * (idx === 2 ? 18 : 11)))
        rect(ctx, -lw / 2, -lh / 2, lw, lh, idx === 3 ? '#ff3d7f' : '#42f5ff')
        rect(ctx, -lw * 0.46, -Math.max(1, lh / 4), lw * 0.92, Math.max(2, lh / 2), '#ffffff')
        ctx.restore()
      })
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * tau + p * 3.2
        const r = 20 + p * 110
        rect(ctx, x + Math.cos(a) * r - 3, y - 8 + Math.sin(a) * r * PERSPECTIVE_Y - 3, 6, 4, i % 3 === 0 ? '#ff3d7f' : i % 2 ? '#42f5ff' : '#ffffff')
      }
      ctx.restore()
      break
    }
    case 'ult_armed_rin': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.80
      const w = Math.max(4, round((1 - p) * 26))
      ctx.strokeStyle = '#ff9b39'
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ctx.strokeStyle = '#7cf2ff'
      ctx.lineWidth = Math.max(2, round(w * 0.56))
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = Math.max(1, round(w * 0.24))
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ring(ctx, {x: f.x, y: f.y + 8}, 16 + p * 46, '#ff3d7f', -p * 5, 8, PERSPECTIVE_Y)
      ring(ctx, {x: f.tx, y: f.ty}, 22 + p * 84, '#ff9b39', p * 6, 8, PERSPECTIVE_Y)
      ring(ctx, {x: f.tx, y: f.ty}, 14 + p * 56, '#7cf2ff', -p * 7, 9, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_armed_wilson': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.76
      crossSlash(ctx, x, y - 12, 112, p, '#d97aff', '#ffffff', 0.78)
      crossSlash(ctx, x, y - 12, 88, p, '#ffd452', '#fff9e6', 0)
      ring(ctx, {x, y: y + 8}, 24 + p * 98, '#ff3d7f', p * 6, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, 16 + p * 72, '#d97aff', -p * 8, 9, PERSPECTIVE_Y)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * tau + p * 7
        const r = 18 + p * 96
        const kx = x + Math.cos(a) * r, ky = y - 8 + Math.sin(a) * r * PERSPECTIVE_Y
        stamp(ctx, atlas, 'spinning_kunai_alt', kx, ky, 34, a + p * 12)
      }
      ctx.restore()
      break
    }
    // ==================== BATCH 6 HERO VFX ====================
    case 'dragon_slam': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.76
      const h = round(210 * (1 - p * 0.35))
      const pw = Math.max(6, round((1 - p * 0.5) * 34))
      rect(ctx, x - pw / 2, y + 10 - h, pw, h, color)
      rect(ctx, x - pw * 0.25, y + 10 - h, pw * 0.5, h, core)
      crescentSlash(ctx, x, y - 6, (f.angle || 0) - 0.3, 128, p, color, core)
      ring(ctx, {x, y: y + 12}, 22 + p * 92, color, p * 5, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 12}, 14 + p * 58, '#ffd452', -p * 6, 10, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_makina': {
      ctx.save()
      const R = Math.max(96, (f.size || 150) * 0.78)
      const fade = 1 - p * 0.72
      ctx.globalAlpha = fade
      // Orbital cyan targeting reticle + 3 descending drone beams
      ring(ctx, {x, y: y + 8}, R * (0.35 + p * 0.65), color, p * 5, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, R * 0.52, '#7cf2ff', -p * 7, 10, PERSPECTIVE_Y)
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * tau + p * 2.2
        const bx = x + Math.cos(a) * R * 0.42
        const by = y + 8 + Math.sin(a) * R * 0.42 * PERSPECTIVE_Y
        const bw = Math.max(3, round((1 - p) * 16))
        ctx.globalAlpha = 0.52 * fade
        rect(ctx, bx - bw / 2, 40, bw, by - 40, color)
        ctx.globalAlpha = 0.90 * fade
        rect(ctx, bx - bw * 0.25, 40, Math.max(2, bw * 0.5), by - 40, core)
        rect(ctx, bx - 7, by - 4, 14, 8, core)
      }
      ctx.restore()
      break
    }
    case 'dual_judge': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      crossSlash(ctx, x, y - 10, 82, p, '#ff5277', '#ffffff', 0.78)
      crossSlash(ctx, x, y - 10, 68, p, '#8cf2ff', '#ffffff', 0)
      ring(ctx, {x, y: y + 8}, 18 + p * 68, '#ff5277', p * 5, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, 14 + p * 52, '#8cf2ff', -p * 6, 9, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_shun': {
      ctx.save()
      const R = Math.max(120, (f.size || 185) * 0.85)
      const fade = 1 - Math.max(0, (p - 0.15) / 0.85) * 0.80
      ctx.globalAlpha = 0.48 * fade
      ctx.fillStyle = '#120624'
      ctx.beginPath()
      ctx.ellipse(round(x), round(y + 8), round(R * (0.45 + p * 0.55)), round(R * (0.45 + p * 0.55) * PERSPECTIVE_Y), 0, 0, tau)
      ctx.fill()
      ctx.globalAlpha = fade
      ring(ctx, {x, y: y + 8}, R * (0.35 + p * 0.65), color, p * 4.5, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, R * 0.62, core, -p * 6, 9, PERSPECTIVE_Y)
      // Surging Wraith Lord stamp + orbiting phantom silhouettes
      stamp(ctx, atlas, 'necro_skull_large', x, y - 16 - p * 10, 114 + p * 24)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * tau + p * 4.2
        const wx = x + Math.cos(a) * R * (0.3 + p * 0.5)
        const wy = y - 6 + Math.sin(a) * R * (0.3 + p * 0.5) * PERSPECTIVE_Y - Math.sin(p * Math.PI) * 14
        stamp(ctx, atlas, 'necro_skull_orb', wx, wy, 36 + (i % 2) * 8)
      }
      for (let k = 0; k < 18; k++) {
        const wx = x + Math.sin(k * 1.9 + p * 3.0) * (R * 0.88)
        const wy = y + 12 - ((k * 17 + p * 220) % 180)
        rect(ctx, wx - 3, wy - 3, 6, 7, k % 2 ? color : core)
      }
      ctx.restore()
      break
    }
    case 'quickdraw_fan': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.80
      for (let i = -2; i <= 2; i++) {
        const ang = (f.angle || 0) + i * 0.22
        ctx.save()
        ctx.translate(round(f.ox ?? x), round(f.oy ?? y))
        ctx.rotate(ang)
        const len = 84 + p * 74, w = Math.max(2, round((1 - p) * 6))
        rect(ctx, 18 + p * 16, -w / 2, len, w, i % 2 ? color : core)
        ctx.restore()
      }
      crossSlash(ctx, x, y - 10, 62, p, color, core, 0.4)
      ctx.restore()
      break
    }
    case 'ult_seoyeon': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.80
      const w = Math.max(4, round((1 - p) * 22))
      ctx.strokeStyle = '#8e7aff'
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ctx.strokeStyle = '#e8e4ff'
      ctx.lineWidth = Math.max(2, round(w * 0.45))
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ring(ctx, {x: f.tx, y: f.ty}, 22 + p * 72, '#8e7aff', p * 6, 8, PERSPECTIVE_Y)
      rect(ctx, f.tx - 16, f.ty - 1, 32, 2, ivory)
      rect(ctx, f.tx - 1, f.ty - 16, 2, 32, ivory)
      ctx.restore()
      break
    }
    case 'ult_armed_seoyeon': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      const w = Math.max(5, round((1 - p) * 32))
      ctx.strokeStyle = '#b870ff'
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ctx.strokeStyle = '#7cf2ff'
      ctx.lineWidth = Math.max(3, round(w * 0.56))
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = Math.max(1, round(w * 0.24))
      ctx.beginPath()
      ctx.moveTo(round(f.x), round(f.y - 12))
      ctx.lineTo(round(f.tx), round(f.ty))
      ctx.stroke()
      ring(ctx, {x: f.x, y: f.y + 8}, 18 + p * 54, '#ff3d7f', -p * 6, 8, PERSPECTIVE_Y)
      ring(ctx, {x: f.tx, y: f.ty}, 28 + p * 96, '#b870ff', p * 7, 8, PERSPECTIVE_Y)
      ring(ctx, {x: f.tx, y: f.ty}, 18 + p * 68, '#7cf2ff', -p * 8, 9, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'jamiel_pulse': {
      ctx.save()
      const R = Math.max(96, f.size || 130)
      ctx.globalAlpha = 1 - p * 0.78
      ring(ctx, {x, y: y + 16}, R * (0.28 + p * 0.72), '#b870ff', p * 4, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 16}, R * (0.18 + p * 0.54), '#7cf2ff', -p * 6, 10, PERSPECTIVE_Y)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau + p * 3
        const rx = x + Math.cos(a) * R * (0.25 + p * 0.65)
        const ry = y + 12 + Math.sin(a) * R * (0.25 + p * 0.65) * PERSPECTIVE_Y - p * 18
        rect(ctx, rx - 3, ry - 3, 6, 6, i % 2 ? '#7cf2ff' : '#ffffff')
      }
      ctx.restore()
      break
    }
    // ==================== BATCH 7 HERO VFX ====================
    case 'maya_slam': {
      ctx.save()
      const R = Math.max(96, (f.size || 150) * 0.78)
      ctx.globalAlpha = 1 - p * 0.76
      ring(ctx, {x, y: y + 10}, R * (0.25 + p * 0.75), '#b870ff', p * 5, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, R * (0.18 + p * 0.52), '#ffe680', -p * 6, 10, PERSPECTIVE_Y)
      crescentSlash(ctx, x, y - 10, (f.angle || 0) - 0.25, 134, p, '#b870ff', '#ffe680')
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau + p * 2.4
        const r = 16 + p * R * 0.82
        rect(ctx, x + Math.cos(a) * r - 4, y + 6 + Math.sin(a) * r * PERSPECTIVE_Y - 4, 8, 8, i % 2 ? '#ffe680' : '#b870ff')
      }
      ctx.restore()
      break
    }
    case 'ult_kairos': {
      ctx.save()
      const R = Math.max(110, (f.size || 168) * 0.82)
      ctx.globalAlpha = 1 - p * 0.74
      ring(ctx, {x, y: y + 8}, R * (0.32 + p * 0.68), '#ffae38', p * 6, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 8}, R * 0.64, '#7cf2ff', -p * 8, 9, PERSPECTIVE_Y)
      // Rotating clock hands
      for (const [len, spd, col] of [[R * 0.78, 8, '#ffae38'], [R * 0.54, 14, '#7cf2ff']]) {
        const a = p * spd - Math.PI / 2
        ctx.strokeStyle = col
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(round(x), round(y + 8))
        ctx.lineTo(round(x + Math.cos(a) * len), round(y + 8 + Math.sin(a) * len * PERSPECTIVE_Y))
        ctx.stroke()
      }
      crossSlash(ctx, x, y - 10, 88, p, '#ffae38', '#7cf2ff', 0.5)
      ctx.restore()
      break
    }
    case 'time_freeze': {
      ctx.save()
      const fade = 1 - p * 0.78
      ctx.globalAlpha = 0.22 * fade
      rect(ctx, 0, 0, 1280, 720, '#7cf2ff')
      ctx.globalAlpha = fade
      ring(ctx, {x, y: y + 10}, 42 + p * 320, '#7cf2ff', p * 3, 10, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 28 + p * 220, '#ffae38', -p * 4, 12, PERSPECTIVE_Y)
      text(ctx, 'TIME STOP! +1s', x, y - 54 - p * 34, '#7cf2ff', 18)
      ctx.restore()
      break
    }
    case 'trie_meow': {
      ctx.save()
      const R = Math.max(96, f.size || 130)
      ctx.globalAlpha = 1 - p * 0.76
      ring(ctx, {x, y: y + 14}, R * (0.28 + p * 0.72), '#7effb2', p * 4, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 14}, R * (0.18 + p * 0.54), '#fff4b8', -p * 5, 10, PERSPECTIVE_Y)
      text(ctx, '야옹!', x, y - 46 - p * 26, '#7effb2', 16)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau + p * 2.5
        const rx = x + Math.cos(a) * R * (0.25 + p * 0.6)
        const ry = y + 8 + Math.sin(a) * R * (0.25 + p * 0.6) * PERSPECTIVE_Y - p * 14
        rect(ctx, rx - 3, ry - 3, 6, 6, i % 2 ? '#fff4b8' : '#7effb2')
      }
      ctx.restore()
      break
    }
    case 'ult_freya': {
      ctx.save()
      const fade = 1 - Math.max(0, (p - 0.15) / 0.85) * 0.78
      const pw = Math.max(10, round((1 - p * 0.35) * 76))
      ctx.globalAlpha = 0.45 * fade
      rect(ctx, x - pw / 2, 40, pw, y - 22, '#ffd84d')
      ctx.globalAlpha = 0.82 * fade
      rect(ctx, x - pw * 0.25, 40, pw * 0.5, y - 22, '#8aff70')
      ring(ctx, {x, y: y + 10}, 28 + p * 108, '#ffd84d', p * 4.5, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 18 + p * 74, '#8aff70', -p * 6, 9, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    // ==================== BATCH 8 HERO VFX ====================
    case 'wolf_knockback': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      crossSlash(ctx, x, y - 10, 96, p, '#ff8b3d', '#fff2cc', 0.35)
      ring(ctx, {x, y: y + 10}, 20 + p * 84, '#ff8b3d', p * 6, 8, PERSPECTIVE_Y)
      text(ctx, 'KNOCKBACK!', x, y - 42 - p * 24, '#ffe0a6', 12)
      ctx.restore()
      break
    }
    case 'ult_ludia': {
      ctx.save()
      const R = Math.max(105, (f.size || 150) * 0.80)
      ctx.globalAlpha = 1 - p * 0.76
      ring(ctx, {x, y: y + 10}, R * (0.3 + p * 0.7), '#64f0d8', p * 5, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, R * 0.55, '#ffe885', -p * 7, 10, PERSPECTIVE_Y)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * tau + p * 3.8
        const kx = x + Math.cos(a) * R * 0.52
        const ky = y - 4 + Math.sin(a) * R * 0.52 * PERSPECTIVE_Y - p * 16
        rect(ctx, kx - 5, ky - 7, 10, 14, ink)
        rect(ctx, kx - 4, ky - 6, 8, 12, i % 2 ? '#ffe885' : '#64f0d8')
      }
      ctx.restore()
      break
    }
    case 'rene_rush': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.80
      ring(ctx, {x, y: y + 12}, 22 + p * 58, '#4de8ff', p * 8, 8, PERSPECTIVE_Y)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * tau + p * 5
        rect(ctx, x + Math.cos(a) * (18 + p * 36) - 3, y - 6 + Math.sin(a) * 14 - 3, 6, 6, '#ffffff')
      }
      text(ctx, '전속전진! +65% SPD', x, y - 44 - p * 22, '#4de8ff', 12)
      ctx.restore()
      break
    }
    case 'ult_lilith': {
      ctx.save()
      const R = Math.max(122, (f.size || 180) * 0.86)
      const fade = 1 - p * 0.74
      ctx.globalAlpha = 0.36 * fade
      ctx.fillStyle = '#28071a'
      ctx.beginPath()
      ctx.ellipse(round(x), round(y + 10), round(R * (0.4 + p * 0.6)), round(R * (0.4 + p * 0.6) * PERSPECTIVE_Y), 0, 0, tau)
      ctx.fill()
      ctx.globalAlpha = fade
      ring(ctx, {x, y: y + 10}, R * (0.35 + p * 0.65), '#e0367c', p * 5, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, R * 0.62, '#ffd6eb', -p * 6, 9, PERSPECTIVE_Y)
      crossSlash(ctx, x, y - 12, 114, p, '#e0367c', '#ffd6eb', 0.78)
      ctx.restore()
      break
    }
    case 'lilim_pop': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.78
      crossSlash(ctx, x, y - 10, 82, p, '#ff7ad9', '#fff0fa', 0.5)
      ring(ctx, {x, y: y + 10}, 16 + p * 62, '#ff7ad9', p * 6, 8, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_samael': {
      ctx.save()
      const R = Math.max(115, (f.size || 175) * 0.82)
      ctx.globalAlpha = 1 - p * 0.75
      ring(ctx, {x, y: y + 10}, R * (0.35 + p * 0.65), '#52c4ff', p * 4.5, 7, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, R * 0.60, '#e0f7ff', -p * 7, 9, PERSPECTIVE_Y)
      crescentSlash(ctx, x, y - 12, (f.angle || 0), 132, p, '#52c4ff', '#e0f7ff')
      stamp(ctx, atlas, 'necro_skull_large', x, y - 16 - p * 12, 92 + p * 26)
      ctx.restore()
      break
    }
    case 'dragon_flurry': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.74
      for (let i = 0; i < 4; i++) {
        crescentSlash(ctx, x + (i - 1.5) * 14, y - 10, (f.angle || 0) + (i - 1.5) * 0.65, 118 - i * 8, p, i % 2 ? '#ff3b3b' : '#ffe066', '#ffffff')
      }
      ring(ctx, {x, y: y + 10}, 24 + p * 98, '#ff3b3b', p * 7, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 16 + p * 66, '#ffe066', -p * 8, 9, PERSPECTIVE_Y)
      ctx.restore()
      break
    }
    case 'ult_zirnitra':
    case 'zirnitra_surge': {
      ctx.save()
      const isGlobal = f.kind === 'zirnitra_surge'
      const R = isGlobal ? 320 : Math.max(120, (f.size || 165) * 0.85)
      const fade = 1 - p * 0.72
      if (isGlobal) {
        ctx.globalAlpha = 0.16 * fade
        rect(ctx, 0, 40, 1280, 588, '#38e8ff')
      }
      ctx.globalAlpha = fade
      ring(ctx, {x, y: y + 10}, 30 + p * R, '#38e8ff', p * 4, 8, PERSPECTIVE_Y)
      ring(ctx, {x, y: y + 10}, 18 + p * R * 0.68, '#ffffff', -p * 6, 10, PERSPECTIVE_Y)
      if (isGlobal) text(ctx, '✦ 마딜 ×1.50 · 물/마 ×1.25! ✦', x, y - 52 - p * 28, '#38e8ff', 18)
      ctx.restore()
      break
    }
    case 'execute_mark':
      crossSlash(ctx, x, y - 18, 42, p, crimson, ivory, 0.78)
      text(ctx, 'EXECUTE!', x, y - 46 - p * 28, crimson, 15)
      break
    case 'roar':
      ring(ctx, f, f.size * p, crimson, 0, 7, 0.52)
      ring(ctx, f, f.size * p * .80, '#ff8da6', 0, 11, 0.52)
      break
    case 'nova':
      stamp(ctx, atlas, 'nova_burst_ring', x, y, Math.min(96, 24 + p * f.size * 0.65))
      ring(ctx, f, f.size * p, color, 0, 12, PERSPECTIVE_Y)
      break
    case 'move_ping': {
      ctx.save()
      ctx.globalAlpha = 1 - p * 0.85
      const r = Math.max(4, 24 * (1 - p * 0.72))
      ring(ctx, {x, y: y + 12}, r, color, p * 4, 8, PERSPECTIVE_Y)
      rect(ctx, x - 6, y + 11, 12, 2, ivory)
      rect(ctx, x - 1, y + 7, 2, 10, ivory)
      ctx.restore()
      break
    }
    case 'loot':
      stamp(ctx, atlas, 'gem', x - 16, y - 54 - p * 38, 20)
      text(ctx, f.text, x + 6, y - 54 - p * 38, cyan)
      break
    case 'number': {
      const ty = Math.max(f.crit ? 74 : 58, y - 48 * p - 8 * Math.sin(p * Math.PI))
      if (f.crit) text(ctx, 'CRIT!', x, ty - 20, crimson, 14)
      text(ctx, f.text, x, ty, color, f.crit ? 22 : 15)
      break
    }
  }
}

// Draw living title-screen shadow hounds & 3 oversized hero defenders (NO combat UI)
function drawTitleActors(ctx, titleTime, heroDefs, houndDef, alpha = 1) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = alpha

  // 3 staggered shadow hounds silently stalking clockwise along the wet rooftop perimeter
  if (houndDef) {
    const offsets = [140, 1280, 1980]
    for (let i = 0; i < offsets.length; i++) {
      const dist = (titleTime * 48 + offsets[i]) % PERIMETER
      const pos = path(dist)
      const ds = depthScale(pos.y)
      const actor = { def: houndDef, state: 'walk', age: titleTime + i * 0.31, face: pos.face, flash: 0 }
      shadow(ctx, pos.x, pos.y + 12, 46 * ds)
      sprite(ctx, actor, pos.x, pos.y + 12, 0.90 * ds)
    }
  }

  ctx.restore()

  // Obsidian environmental veil + right-side stepped shadow scrim behind title lockup
  const veilAlpha = 0.30 * alpha
  if (veilAlpha > 0.005) {
    ctx.fillStyle = `rgba(8, 7, 14, ${veilAlpha.toFixed(3)})`
    ctx.fillRect(0, 0, 1280, 720)
    // Stepped Neo-Noir obsidian banding on right half (x = 580..1280) for crisp wordmark contrast
    const bands = [
      [580, 0.14],
      [624, 0.28],
      [664, 0.44],
      [708, 0.60],
      [760, 0.72]
    ]
    for (const [bx, op] of bands) {
      ctx.fillStyle = `rgba(8, 7, 14, ${(op * alpha).toFixed(3)})`
      ctx.fillRect(bx, 0, 1280 - bx, 720)
    }
  }

  // Subtle 4-step crimson rift pulse hugging the shattered top-left skylight
  const riftStep = Math.floor(titleTime / 0.8) % 4
  const riftOp = [0.02, 0.05, 0.08, 0.04][riftStep] * alpha
  if (riftOp > 0.004) {
    ctx.fillStyle = `rgba(245, 71, 108, ${riftOp.toFixed(3)})`
    ctx.fillRect(0, 40, 175, 118)
    ctx.fillStyle = `rgba(245, 71, 108, ${(riftOp * 0.5).toFixed(3)})`
    ctx.fillRect(175, 40, 68, 92)
    ctx.fillRect(0, 158, 175, 48)
  }

  // 3 oversized signature heroes holding the left rooftop deck facing the breach
  ctx.save()
  ctx.globalAlpha = alpha
  const angel = heroDefs.blackwing_angel
  const sniper = heroDefs.sniper_elite
  const katana = heroDefs.katana_master

  if (sniper) {
    shadow(ctx, 514, 342, 74)
    sprite(ctx, { def: sniper, state: 'idle', age: titleTime + 0.4, face: -1, flash: 0 }, 514, 342, 1.85)
  }
  if (angel) {
    shadow(ctx, 376, 384, 82)
    sprite(ctx, { def: angel, state: 'idle', age: titleTime, face: -1, flash: 0 }, 376, 384, 1.92)
  }
  if (katana) {
    // Deterministic 8-second patrol cycle (±24px horizontal walk, then pause/idle)
    const phase = titleTime % 8
    let dx = -24, state = 'idle', face = -1
    if (phase < 2.2) {
      const p = phase / 2.2
      dx = -24 + 48 * p
      state = 'walk'
      face = 1
    } else if (phase < 4.0) {
      dx = 24
      state = 'idle'
      face = -1
    } else if (phase < 6.2) {
      const p = (phase - 4.0) / 2.2
      dx = 24 - 48 * p
      state = 'walk'
      face = -1
    } else {
      dx = -24
      state = 'idle'
      face = -1
    }
    const kx = 452 + dx
    shadow(ctx, kx, 488, 76)
    sprite(ctx, { def: katana, state, age: titleTime + 0.2, face, flash: 0 }, kx, 488, 1.90)
  }
  ctx.restore()
}

export function renderer(board, image, atlas, tarotSprites = null) {
  const ctx = board.getContext('2d', { alpha: false })
  ctx.imageSmoothingEnabled = false
  const world = bakeWorld(image)

  function paintGameplayScene(game, hover, drag, shake, highlightRecipeId = '', selectBox = null) {
    ctx.save()
    ctx.translate(shake.x, shake.y)
    ctx.drawImage(world, -16, -16)
    ambient(ctx, game.time)

    // Pre-pass: dim rooftop slightly underneath effects if an ult_dim is active
    for (const f of game.effects) {
      if (f.kind === 'ult_dim') fx(ctx, atlas, f)
    }

    const selSet = game.selectedUids || new Set()
    const selFieldList = game.squads.filter(s => selSet.has(s.uid))
    const selField = selFieldList.length === 1 ? selFieldList[0] : null
    const lead = selField?.members[0] || null

    if (selField && !selField.def.noAttack) {
      if (selField.def.globalRange) {
        squadFootRing(ctx, selField, 32, '#ff4d6d', 3, 0.9)
        text(ctx, 'ALL MAP', selField.x, selField.y - 48, '#ff6b8a', 11)
      } else {
        const effR = game.effectiveRange(lead)
        const buffedR = effR > selField.def.range + 0.01
        ring(ctx, {x: selField.x, y: selField.y + 16}, effR * TILE_SIZE, buffedR ? 'rgba(88, 245, 255, 0.85)' : 'rgba(124, 242, 255, 0.68)', game.time * 1.4, 18, PERSPECTIVE_Y)
      }
    }
    for (const s of selFieldList) {
      if ((s.holdTime > 0 || s.locked) && Math.hypot(s.holdX - s.x, s.holdY - s.y) > 8) {
        ctx.save()
        ctx.strokeStyle = s.locked ? 'rgba(255, 212, 82, 0.58)' : 'rgba(244, 236, 216, 0.45)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.moveTo(round(s.x), round(s.y + 16))
        ctx.lineTo(round(s.holdX), round(s.holdY + 16))
        ctx.stroke()
        ctx.restore()
        ring(ctx, {x: s.holdX, y: s.holdY + 16}, 12, s.locked ? '#ffd452' : ivory, game.time * 3, 8, 0.45)
      }
    }

    // Highlight circular aura buff radius when Waldo or Gabriel is selected or dragged
    const dragSq = drag?.source === 'field' ? game.squads.find(q => q.uid === drag.uid)
      : drag?.source === 'bench' ? game.bench.find(q => q.uid === drag.uid) : null
    const dragPos = drag ? clampToDeck(drag.x, drag.y, 28, 18) : null
    const auraSourceSq = (dragSq?.def.isBuffer && dragPos) ? { ...dragPos, def: dragSq.def }
      : (selField?.def.isBuffer ? selField : null)
    if (auraSourceSq) {
      if (auraSourceSq.def.id === 'violetta_bar') {
        const pct = game.hasBond('hound_and_beauty') ? '+26%' : '+18%'
        squadFootRing(ctx, auraSourceSq, 36, '#ff8ad4', 3, 0.92)
        text(ctx, `ALL MAP 공속 ${pct}`, auraSourceSq.x, auraSourceSq.y - 48, '#ff8ad4', 11)
      } else {
        const auraCol = {
          whitewing_angel: '#ffe994',
          jamiel_s: '#b870ff',
          makina_drone: '#3be8ff',
          suit_gunfu: '#7cf2ff',
          trie_cat: '#7effb2',
          freya_oracle: '#ffd84d',
          ludia_fortune: '#64f0d8',
          zirnitra_mage: '#38e8ff'
        }[auraSourceSq.def.id] || '#7cf2ff'
        const rad = (AURA_RADIUS[auraSourceSq.def.id] || 1.55) * TILE_SIZE
        ctx.save()
        ctx.globalAlpha = 0.14
        ctx.fillStyle = auraCol
        ctx.beginPath()
        ctx.ellipse(round(auraSourceSq.x), round(auraSourceSq.y + 16), round(rad), round(rad * PERSPECTIVE_Y), 0, 0, tau)
        ctx.fill()
        ctx.restore()
        ring(ctx, {x: auraSourceSq.x, y: auraSourceSq.y + 16}, rad, auraCol, game.time * 1.8, 14, PERSPECTIVE_Y)
      }
    }

    if (dragSq && dragPos && !dragSq.def.noAttack) {
      if (dragSq.def.globalRange) {
        squadFootRing(ctx, dragPos, 32, '#ff4d6d', 3, 0.9)
        text(ctx, 'ALL MAP', dragPos.x, dragPos.y - 48, '#ff6b8a', 11)
      } else {
        ring(ctx, {x: dragPos.x, y: dragPos.y + 16}, dragSq.def.range * TILE_SIZE, 'rgba(140, 240, 255, 0.55)', game.time * 2.2, 20, PERSPECTIVE_Y)
      }
    }

    // Track field squads participating in any craftable Legendary recipe
    const craftableUids = new Set()
    for (const r of game.craftableRecipes()) {
      for (const sq of game.ingredientsFor(r.id) || []) {
        if (sq && !sq.onBench) craftableUids.add(sq.uid)
      }
    }

    // Subtle tier footing arc under every field squad (ivory = selected, gold = locked)
    for (const sq of game.squads) {
      const isSel = selSet.has(sq.uid)
      const isHov = hover && hover.uid === sq.uid
      const col = isSel ? ivory : isHov ? '#d8e8ff' : sq.locked ? '#ffd452' : borders[sq.def.rank]
      squadFootRing(ctx, sq, sq.members.length > 1 ? 29 : 23, col, isSel ? 3 : sq.locked ? 2.2 : 1.8, isSel ? 0.95 : isHov ? 0.72 : sq.locked ? 0.78 : 0.45)
    }

    if (selField) {
      const partners = game.partnerSquadsFor(selField).filter(p => !p.squad.onBench)
      for (const { squad: psq, kind } of partners) {
        const col = kind === 'armed' ? '#ff3d7f' : cyan
        ctx.save()
        ctx.strokeStyle = kind === 'armed' ? 'rgba(255, 61, 127, 0.80)' : 'rgba(124, 242, 255, 0.72)'
        ctx.lineWidth = 2
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        ctx.moveTo(round(selField.x), round(selField.y + 12))
        ctx.lineTo(round(psq.x), round(psq.y + 12))
        ctx.stroke()
        ctx.restore()
        squadFootRing(ctx, psq, psq.members.length > 1 ? 31 : 25, col, 2.5, 0.9)
      }
    }

    // Highlight hovered Legendary recipe or Armed fusion ingredients on the field
    if (highlightRecipeId) {
      const isArmedHi = ARMED_FUSIONS.some(f => f.id === highlightRecipeId)
      const rawParts = isArmedHi ? game.armedPartsFor(highlightRecipeId) : game.ingredientsFor(highlightRecipeId)
      const fieldParts = (rawParts || []).filter(sq => sq && !sq.onBench)
      const pulseCol = isArmedHi
        ? (Math.floor(game.time * 8) % 2 ? '#ff7aa8' : '#ff3d7f')
        : (Math.floor(game.time * 8) % 2 ? '#ffe985' : '#f8c957')
      if (fieldParts.length >= 2) {
        ctx.save()
        ctx.strokeStyle = isArmedHi ? 'rgba(255, 61, 127, 0.80)' : 'rgba(248, 201, 87, 0.72)'
        ctx.lineWidth = 2
        ctx.setLineDash([6, 4])
        ctx.beginPath()
        fieldParts.forEach((sq, k) => {
          if (k === 0) ctx.moveTo(round(sq.x), round(sq.y + 12))
          else ctx.lineTo(round(sq.x), round(sq.y + 12))
        })
        if (fieldParts.length === 3) ctx.closePath()
        ctx.stroke()
        ctx.restore()
      }
      for (const sq of fieldParts) {
        squadFootRing(ctx, sq, 34, pulseCol, 3, 0.95)
      }
    }

    // Boss roar circular warning zones (drawn on deck beneath actors for clarity!)
    for (const boss of game.bosses) for (const z of boss.roarZones || []) {
      const pulse = Math.floor(game.time * 9) % 2
      ctx.save()
      ctx.globalAlpha = pulse ? 0.34 : 0.18
      ctx.fillStyle = crimson
      ctx.beginPath()
      ctx.ellipse(round(z.x), round(z.y + 14), round(z.r), round(z.r * PERSPECTIVE_Y), 0, 0, tau)
      ctx.fill()
      ctx.restore()
      ring(ctx, {x: z.x, y: z.y + 14}, z.r, pulse ? ivory : crimson, game.time * 4, 12, PERSPECTIVE_Y)
      text(ctx, '!', z.x, z.y - 24, pulse ? ivory : crimson, 24)
    }

    // Subtle glowing cyan arcane circle while Zirnitra's magic surge is active
    if (game.magicSurgeTime > 0) {
      ctx.save()
      ctx.globalAlpha = 0.22 + 0.10 * Math.sin(game.time * 8)
      ring(ctx, { x: 640, y: 345 }, 290, '#38e8ff', game.time * 1.6, 14, PERSPECTIVE_Y)
      ring(ctx, { x: 640, y: 345 }, 215, '#ffffff', -game.time * 2.2, 18, PERSPECTIVE_Y)
      ctx.restore()
    }

    const chickenMode = (game.chickenTime || 0) > 0
    for (const e of game.fallen) monster(ctx, atlas, e, game.time, false)
    const actors = [
      ...game.enemies.map(e => ({ kind: 'enemy', footY: e.y + (e.boss ? 18 : 12), e })),
      ...game.units.map(u => ({ kind: 'hero', footY: u.y + 24, u }))
    ].sort((a, b) => a.footY - b.footY)
    for (const a of actors) {
      if (a.kind === 'enemy') monster(ctx, atlas, a.e, game.time, chickenMode)
      else hero(ctx, a.u, a.u.squad.members.length, game.time, game.byId, chickenMode)
    }

    for (const s of game.shots) {
      if (!s.age) continue
      const spin = s.key.startsWith('spinning') ? s.age * 26 : s.angle
      const beam = s.key === 'sniper_pierce_beam'
      const isNecroLarge = s.key === 'necro_skull_large'
      const isNecroOrb = s.key === 'necro_skull_orb'
      const isFoxLarge = s.key === 'fox_fireball_large'
      if (isNecroLarge) {
        // Multi-layered necrotic violet/cyan comet aura & trailing wisps
        ctx.save()
        ctx.globalAlpha = 0.42
        rect(ctx, s.x - 36, s.y - 36, 72, 72, '#b870ff')
        rect(ctx, s.x - 22, s.y - 22, 44, 44, '#5effc2')
        ctx.globalAlpha = 0.85
        for (let k = 1; k <= 4; k++) {
          const tx = s.x - Math.cos(s.angle) * (k * 16)
          const ty = s.y - Math.sin(s.angle) * (k * 16)
          rect(ctx, tx - 5, ty - 5, 10, 10, k % 2 ? '#b870ff' : '#5effc2')
        }
        ctx.restore()
      } else if (isFoxLarge) {
        ctx.save()
        ctx.globalAlpha = 0.8
        for (let k = 1; k <= 3; k++) {
          const tx = s.x - Math.cos(s.angle) * (k * 14)
          const ty = s.y - Math.sin(s.angle) * (k * 14)
          rect(ctx, tx - 4, ty - 4, 8, 8, k % 2 ? '#ff7b29' : '#fff1ad')
        }
        ctx.restore()
      } else if (s.u?.def.id === 'armed_wilson') {
        ctx.save()
        ctx.globalAlpha = 0.85
        for (let k = 1; k <= 3; k++) {
          const tx = s.x - Math.cos(s.angle) * (k * 13)
          const ty = s.y - Math.sin(s.angle) * (k * 13)
          rect(ctx, tx - 4, ty - 4, 8, 8, k % 2 ? '#d97aff' : '#ffd452')
        }
        ctx.restore()
      } else if (s.u?.def.id === 'armed_rin') {
        const len = beam ? 78 : 34
        ctx.save()
        ctx.strokeStyle = '#ff9b39'
        ctx.lineWidth = beam ? 7 : 4
        ctx.beginPath()
        ctx.moveTo(round(s.x - Math.cos(s.angle) * len), round(s.y - Math.sin(s.angle) * len))
        ctx.lineTo(round(s.x), round(s.y))
        ctx.stroke()
        ctx.strokeStyle = cyan
        ctx.lineWidth = beam ? 3 : 2
        ctx.beginPath()
        ctx.moveTo(round(s.x - Math.cos(s.angle) * len), round(s.y - Math.sin(s.angle) * len))
        ctx.lineTo(round(s.x), round(s.y))
        ctx.stroke()
        ctx.restore()
      } else if (s.u?.def.id === 'armed_seoyeon' || s.u?.def.id === 'seoyeon_sniper') {
        const isArmedS = s.u.def.id === 'armed_seoyeon'
        const len = beam ? (isArmedS ? 84 : 66) : 34
        ctx.save()
        ctx.strokeStyle = isArmedS ? '#b870ff' : '#8e7aff'
        ctx.lineWidth = beam ? (isArmedS ? 8 : 5) : 4
        ctx.beginPath()
        ctx.moveTo(round(s.x - Math.cos(s.angle) * len), round(s.y - Math.sin(s.angle) * len))
        ctx.lineTo(round(s.x), round(s.y))
        ctx.stroke()
        ctx.strokeStyle = isArmedS ? cyan : '#e8e4ff'
        ctx.lineWidth = beam ? 3 : 2
        ctx.beginPath()
        ctx.moveTo(round(s.x - Math.cos(s.angle) * len), round(s.y - Math.sin(s.angle) * len))
        ctx.lineTo(round(s.x), round(s.y))
        ctx.stroke()
        ctx.restore()
      } else if (s.key === 'sniper_bullet' || beam) {
        const len = beam ? 58 : 22
        ctx.save()
        ctx.strokeStyle = beam ? cyan : ivory
        ctx.lineWidth = beam ? 4 : 2
        ctx.beginPath()
        ctx.moveTo(round(s.x - Math.cos(s.angle) * len), round(s.y - Math.sin(s.angle) * len))
        ctx.lineTo(round(s.x), round(s.y))
        ctx.stroke()
        ctx.restore()
      }
      const drawSize = beam ? 128 : isNecroLarge ? 92 : isFoxLarge ? 76 : isNecroOrb ? 44 : s.skill ? 50 : 28
      stamp(ctx, atlas, s.key, s.x, s.y, drawSize, spin, beam ? 40 : undefined)
    }
    for (const f of game.effects) {
      if (f.kind !== 'ult_dim') fx(ctx, atlas, f)
    }
    for (const sq of game.squads) {
      if (!sq.members.length) continue
      squadUI(ctx, game, sq)
      // Tiny gold star for craftable Legendary ingredient, or cyan bond mark
      if (craftableUids.has(sq.uid)) {
        text(ctx, '★', sq.x + 26, sq.y - 40, Math.floor(game.time * 4) % 2 ? '#fff2a6' : '#f8c957', 12)
      } else if (sq.locked) {
        roleMark(ctx, sq.x + 19, sq.y - 48, 'hold')
      } else if (game.bondsForSquad(sq).length > 0) {
        roleMark(ctx, sq.x + 19, sq.y - 48, 'bond')
      }
      // Crisp top-left Stun / Debuff / Buff / Immune / Hybrid role mark
      const leadDef = sq.def
      if (leadDef.isStunner || leadDef.isDebuffer || leadDef.isBuffer || leadDef.stunImmune || leadDef.isHybrid) {
        let mx = sq.x - 32, my = sq.y - 48
        if (leadDef.isStunner) {
          roleMark(ctx, mx, my, leadDef.heavyStun ? 'heavy' : 'stun')
          mx += 15
        }
        if (leadDef.isDebuffer) {
          roleMark(ctx, mx, my, 'debuff')
          mx += 15
        }
        if (leadDef.isBuffer) {
          roleMark(ctx, mx, my, 'buff')
          mx += 15
        }
        if (leadDef.stunImmune) {
          roleMark(ctx, mx, my, 'immune')
          mx += 15
        }
        if (leadDef.isHybrid) {
          roleMark(ctx, mx, my, 'hybrid')
        }
      }
    }

    if (dragSq && drag) {
      const groupUids = drag.source === 'field' && drag.uids?.length > 1 ? drag.uids : [drag.uid]
      const dragSquads = drag.source === 'field'
        ? game.squads.filter(q => groupUids.includes(q.uid))
        : [dragSq]
      if (drag.source === 'field' && dragSquads.length === 1) {
        const steps = Math.max(2, Math.floor(Math.hypot(drag.x - dragSq.x, drag.y - dragSq.y) / 18))
        for (let k = 1; k < steps; k++) {
          const px = dragSq.x + (drag.x - dragSq.x) * k / steps
          const py = dragSq.y + (drag.y - dragSq.y) * k / steps
          rect(ctx, px - 3, py - 3, 6, 6, ink)
          rect(ctx, px - 2, py - 2, 4, 4, ivory)
        }
      }
      ctx.save()
      ctx.globalAlpha = 0.80
      const cols = Math.ceil(Math.sqrt(dragSquads.length))
      const rows = Math.ceil(dragSquads.length / cols)
      dragSquads.forEach((dsq, idx) => {
        const c = idx % cols, r = Math.floor(idx / cols)
        const gx = dragSquads.length > 1 ? drag.x + (c - (cols - 1) / 2) * 44 : drag.x
        const gy = dragSquads.length > 1 ? drag.y + (r - (rows - 1) / 2) * 34 : drag.y
        if (dragSquads.length > 1) ring(ctx, {x: gx, y: gy + 16}, 14, cyan, game.time * 2, 10, PERSPECTIVE_Y)
        const scale = (dsq.members.length > 1 ? 0.78 : 0.90) * depthScale(gy)
        for (const u of dsq.members) {
          const ox = drag.source === 'field' ? (u.x - dsq.x) : 0
          const oy = drag.source === 'field' ? (u.y - dsq.y) : 0
          sprite(ctx, u, gx + ox, gy + oy + 24, scale)
        }
      })
      ctx.restore()
    }
    if (selectBox) {
      const bx = round(Math.min(selectBox.x1, selectBox.x2))
      const by = round(Math.min(selectBox.y1, selectBox.y2))
      const bw = round(Math.abs(selectBox.x2 - selectBox.x1))
      const bh = round(Math.abs(selectBox.y2 - selectBox.y1))
      ctx.save()
      ctx.fillStyle = 'rgba(124, 242, 255, 0.14)'
      ctx.fillRect(bx, by, bw, bh)
      ctx.strokeStyle = cyan
      ctx.lineWidth = 2
      ctx.strokeRect(bx + 1, by + 1, Math.max(0, bw - 2), Math.max(0, bh - 2))
      rect(ctx, bx - 1, by - 1, 4, 4, ivory)
      rect(ctx, bx + bw - 3, by - 1, 4, 4, ivory)
      rect(ctx, bx - 1, by + bh - 3, 4, 4, ivory)
      rect(ctx, bx + bw - 3, by + bh - 3, 4, 4, ivory)
      ctx.restore()
    }
    if (game.magicSurgeTime > 0 && !game.tarotEvent) {
      rect(ctx, 480, 82, 320, 26, ink)
      ctx.strokeStyle = '#38e8ff'
      ctx.lineWidth = 2
      ctx.strokeRect(481, 83, 318, 24)
      text(ctx, `✦ 마딜 ×1.50 · 물/마 ×1.25 (${game.magicSurgeTime.toFixed(1)}s)`, 640, 95, '#38e8ff', 12)
    }
    if (chickenMode && !game.tarotEvent) {
      rect(ctx, 415, 102, 450, 32, ink)
      ctx.strokeStyle = '#ffd452'
      ctx.lineWidth = 2
      ctx.strokeRect(416, 103, 448, 30)
      text(ctx, `CHICKEN HAPPENING · ${game.chickenTime.toFixed(1)}s (적 이동 외 정지)`, 640, 118, '#ffe885', 14)
    }
    if (game.tarotEvent) {
      drawTarotShortAnim(ctx, game.tarotEvent, game.time, tarotSprites)
    }
    ctx.restore()
  }

  function paintTitle(titleTime, heroDefs, houndDef) {
    ctx.drawImage(world, -16, -16)
    ambient(ctx, titleTime)
    drawTitleActors(ctx, titleTime, heroDefs, houndDef, 1)
  }

  function paintDeploy(titleTime, progress, game, heroDefs, houndDef) {
    // Draw live Wave 0 board underneath (rain phase continuous)
    ctx.drawImage(world, -16, -16)
    ambient(ctx, titleTime)

    ctx.save()
    ctx.globalAlpha = Math.min(1, progress * 1.15)
    for (const u of game.units) hero(ctx, u, u.squad.members.length, titleTime, game.byId)
    for (const sq of game.squads) {
      const sel = progress > 0.78 && sq.uid === game.selectedUid
      squadFootRing(ctx, sq, sq.members.length > 1 ? 29 : 23, sel ? ivory : borders[sq.def.rank], sel ? 3 : 1.8, sel ? 0.95 : 0.5)
    }
    ctx.restore()

    drawTitleActors(ctx, titleTime, heroDefs, houndDef, Math.max(0, 1 - progress * 1.25))
  }

  let defeatRuins = null
  const D_RED = '#ff365f'
  const D_IVORY = '#fff6e5'
  const D_CYAN = '#5cf0ff'
  const D_GOLD = '#ffd452'
  const D_TEAL_DARK = '#1b5e73'
  const D_CYAN_SHAD = '#196e87'
  const BANNER_AT = 1.75
  const SHATTER_AT = 3.75
  const SHATTER_DUR = 1.10

  const clamp01 = v => Math.max(0, Math.min(1, v))
  const easeOut3 = v => 1 - (1 - clamp01(v)) ** 3
  const kick = (t, dur) => (t >= 0 && t < dur ? (1 - t / dur) ** 2 : 0)
  const hash = i => {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }

  function resetDefeat() {
    defeatRuins = null
  }

  function defeatLabel(str, x, y, size, color, align = 'center') {
    ctx.font = `bold ${size}px 'Galmuri11', 'Galmuri9', monospace`
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(str, round(x), round(y))
  }

  function defeatTicks(x, y, count, h, color) {
    for (let i = 0; i < count; i++) {
      const tx = x + i * 28
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(tx + 12, y)
      ctx.lineTo(tx + 26, y)
      ctx.lineTo(tx + 14, y + h)
      ctx.lineTo(tx, y + h)
      ctx.closePath()
      ctx.fill()
    }
  }

  function drawDefeatRain(time, count, speedMul = 1) {
    ctx.save()
    for (let i = 0; i < count; i++) {
      const h = hash(i + 13)
      const x = ((h * (STAGE_W + 260) - time * (320 + h * 180) * speedMul) % (STAGE_W + 260) + (STAGE_W + 260)) % (STAGE_W + 260) - 130
      const y = ((hash(i + 91) * (STAGE_H + 140) + time * (920 + h * 360) * speedMul) % (STAGE_H + 140)) - 70
      const len = 18 + Math.floor(h * 22)
      ctx.strokeStyle = i % 7 === 0 ? 'rgba(255, 82, 118, 0.42)' : 'rgba(220, 232, 255, 0.34)'
      ctx.lineWidth = i % 9 === 0 ? 2 : 1
      ctx.beginPath()
      ctx.moveTo(round(x), round(y))
      ctx.lineTo(round(x - len * 0.28), round(y + len))
      ctx.stroke()
    }
    ctx.restore()
  }

  function drawDefeatSparks(cx, cy, p, count, spread) {
    const q = clamp01(p)
    ctx.save()
    for (let i = 0; i < count; i++) {
      const a = hash(i + 3) * tau
      const dist = (0.18 + 0.82 * hash(i + 51)) * spread * easeOut3(q)
      const x = cx + Math.cos(a) * dist
      const y = cy + Math.sin(a) * dist * 0.72
      const sz = Math.max(2, round((1 - q) * (4 + (i % 5))))
      rect(ctx, x - sz / 2, y - sz / 2, sz, sz, i % 4 === 0 ? D_IVORY : D_RED)
    }
    ctx.restore()
  }

  function drawFallenBoard(game, age, isBannerPhase, shakeEnabled = true) {
    const zoom = 1.0 + 0.04 * easeOut3(clamp01(age / 1.10))
    const rampIn = clamp01(age / 0.12)
    const shakeAmt = !shakeEnabled ? 0
      : isBannerPhase ? kick(age - BANNER_AT, 0.35) * 3.5 : rampIn * (kick(age, 0.75) * 6 + kick(age - 0.80, 0.40) * 2.5)
    const sx = shakeAmt * Math.sin(age * 42)
    const sy = shakeAmt * Math.cos(age * 34)

    ctx.save()
    ctx.translate(round(STAGE_W / 2 + sx), round(STAGE_H / 2 + sy))
    ctx.scale(zoom, zoom)
    ctx.translate(-STAGE_W / 2, -STAGE_H / 2)

    ctx.drawImage(world, -16, -16)
    ambient(ctx, game.time + age)

    // Living enemies continue advancing slightly on the perimeter track
    for (const e of game.enemies) {
      if (e.hp <= 0) continue
      const advD = e.d + Math.min(48, age * 18)
      const pos = path(advD)
      const eClone = { ...e, x: pos.x, y: pos.y, d: advD, age: e.age + age * 0.75, flash: 0 }
      monster(ctx, atlas, eClone, game.time + age)
    }

    // Heroes knocked back slowly into stun -> death poses without mutating game.units
    const units = game.units || []
    const sorted = units.map((u, idx) => ({ u, idx })).sort((a, b) => a.u.y - b.u.y)
    for (const { u, idx } of sorted) {
      const dir = u.face || 1
      const stagger = (idx % 5) * 0.07
      const knockP = easeOut3(clamp01(age / 0.65))
      const arcY = -28 * Math.sin(Math.PI * clamp01(age / 0.70))
      const ux = u.x - dir * 32 * knockP
      const uy = u.y + 12 * knockP + arcY
      const switchAt = 0.55 + stagger
      const wanted = age < switchAt ? 'stun' : 'death'
      const state = u.def.states?.[wanted] ? wanted : (u.def.states?.stun ? 'stun' : 'idle')
      const uAge = wanted === 'stun' ? age * 0.85 : (age - switchAt) * 0.85
      const memberCount = u.squad?.members?.length || 1
      const unitSc = UNIT_SCALE[u.def.id] || 0.90
      const ds = depthScale(uy)
      const sc = unitSc * (memberCount > 1 ? 0.87 : 1.0) * ds
      shadow(ctx, ux, uy + 24, (memberCount > 1 ? 30 : 38) * ds)
      const uClone = { ...u, x: ux, y: uy, state, age: Math.max(0, uAge), flash: 0 }
      sprite(ctx, uClone, ux, uy + 24, sc)
    }

    ctx.restore()

    // Smooth gradual Neo-Noir desaturation & soft dark crimson mood wash
    ctx.save()
    ctx.globalCompositeOperation = 'saturation'
    ctx.fillStyle = `rgba(68, 68, 68, ${clamp01((age - 0.20) / 1.15) * 0.88})`
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)
    ctx.restore()
    ctx.fillStyle = `rgba(32, 5, 27, ${0.26 * clamp01(age / 1.1)})`
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)
  }

  function drawDefeatBanner(game, age, reason, shakeEnabled = true) {
    const isBoss = reason && reason.includes('보스')
    drawFallenBoard(game, age, true, shakeEnabled)
    ctx.fillStyle = 'rgba(8, 7, 14, 0.38)'
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)
    drawDefeatRain(age, 185, 0.82)

    const k = Math.max(0, age - BANNER_AT)
    const enter = easeOut3(clamp01(k / 0.36))
    const d = kick(k, 0.38)
    const y = 343 + round(10 * d)
    const alpha = 0.15 + 0.85 * clamp01(k / 0.18)

    ctx.save()
    ctx.globalAlpha = alpha

    // Full-width black band + double crimson rails + caution slashes
    rect(ctx, 0, y - 110, STAGE_W, 220, ink)
    for (const sgn of [-1, 1]) {
      rect(ctx, 0, y + 109 * sgn - 4, STAGE_W, 8, D_RED)
      rect(ctx, 0, y + 121 * sgn, STAGE_W, 3, D_RED)
      defeatTicks(503 + sgn * 488, y - 37, 5, 74, '#8f163b')
    }

    // Top red-framed breach pill
    const pillText = isBoss ? 'BOSS TIME OVER' : `LIMIT ${game.capacity}/${game.capacity}`
    rect(ctx, 483, 147, 314, 68, ink)
    ctx.save()
    ctx.strokeStyle = D_RED
    ctx.lineWidth = 5
    ctx.strokeRect(485.5, 149.5, 309, 63)
    ctx.restore()
    defeatLabel(pillText, 640, 181, isBoss ? 27 : 32, D_IVORY)

    // Giant DEFEAT with soft settled shadow kick
    defeatLabel('DEFEAT', 640 + round(14 * d), y + 9, 144, '#9c173e')
    defeatLabel('DEFEAT', 640, y, 144, D_RED)

    // Bottom crimson ribbon
    const subText = isBoss ? '보스 토벌 실패' : '방어선 붕괴'
    rect(ctx, 431, y + 113, 418, 81, D_RED)
    defeatLabel(subText, 640, y + 153, isBoss ? 42 : 48, ink)

    ctx.restore()

    if (enter < 1 && d > 0.01) {
      ctx.fillStyle = `rgba(255, 54, 95, ${0.10 * d})`
      ctx.fillRect(0, 0, STAGE_W, STAGE_H)
    }
  }

  function drawEndlessBoard(game, age) {
    const zoom = 1.0 + 0.035 * easeOut3(clamp01(age / 1.15))
    ctx.save()
    ctx.translate(round(STAGE_W / 2), round(STAGE_H / 2))
    ctx.scale(zoom, zoom)
    ctx.translate(-STAGE_W / 2, -STAGE_H / 2)

    ctx.drawImage(world, -16, -16)
    ambient(ctx, game.time + age)

    // Remaining enemies gently fade out as the endless operation concludes
    const enemyAlpha = Math.max(0.25, 1 - clamp01(age / 1.2) * 0.7)
    ctx.save()
    ctx.globalAlpha = enemyAlpha
    for (const e of game.enemies) {
      if (e.hp <= 0) continue
      const eClone = { ...e, age: e.age + age * 0.65, flash: 0 }
      monster(ctx, atlas, eClone, game.time + age)
    }
    ctx.restore()

    // Heroes stand tall in idle pose with golden/cyan tactical footing rings
    const units = game.units || []
    const sorted = units.map((u, idx) => ({ u, idx })).sort((a, b) => a.u.y - b.u.y)
    for (const { u, idx } of sorted) {
      const memberCount = u.squad?.members?.length || 1
      const unitSc = UNIT_SCALE[u.def.id] || 0.90
      const ds = depthScale(u.y)
      const sc = unitSc * (memberCount > 1 ? 0.87 : 1.0) * ds
      ring(ctx, { x: u.x, y: u.y + 24 }, 26 * ds, u.def.rank >= 3 ? D_GOLD : D_CYAN, (game.time + age) * 1.4, 8, PERSPECTIVE_Y)
      shadow(ctx, u.x, u.y + 24, (memberCount > 1 ? 30 : 38) * ds)
      const idleClone = { ...u, state: 'idle', age: Math.max(0, (game.time + age) * 0.8 + idx * 0.13), flash: 0 }
      sprite(ctx, idleClone, u.x, u.y + 24, sc)
    }

    ctx.restore()

    // Subtle cool midnight-slate tint (no greyscale defeat desaturation)
    ctx.fillStyle = `rgba(10, 22, 38, ${0.30 * clamp01(age / 1.0)})`
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)
  }

  function drawEndlessEmbers(age, count) {
    ctx.save()
    for (let i = 0; i < count; i++) {
      const h = hash(i + 29)
      const speed = 28 + h * 46
      const x = ((h * STAGE_W) + Math.sin(age * 0.9 + i) * 18 + STAGE_W) % STAGE_W
      const y = ((hash(i + 107) * STAGE_H - age * speed) % STAGE_H + STAGE_H) % STAGE_H
      const sz = i % 5 === 0 ? 4 : 2
      ctx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(age * 2.2 + i * 1.3))
      rect(ctx, x, y, sz, sz, i % 3 === 0 ? D_GOLD : D_CYAN)
    }
    ctx.restore()
  }

  function drawEndlessBanner(game, age) {
    drawEndlessBoard(game, age)
    ctx.fillStyle = 'rgba(6, 11, 22, 0.42)'
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)
    drawDefeatRain(age, 150, 0.72)

    const k = Math.max(0, age - BANNER_AT)
    const enter = easeOut3(clamp01(k / 0.36))
    const d = kick(k, 0.38)
    const y = 343 + round(8 * d)
    const alpha = 0.15 + 0.85 * clamp01(k / 0.18)
    const waveLabel = 'ENDLESS · WAVE ' + String(game.wave || 61).padStart(2, '0')

    ctx.save()
    ctx.globalAlpha = alpha

    // Full-width tactical band + cyan/gold rails + side caution ticks
    rect(ctx, 0, y - 110, STAGE_W, 220, ink)
    for (const sgn of [-1, 1]) {
      rect(ctx, 0, y + 109 * sgn - 4, STAGE_W, 8, D_CYAN)
      rect(ctx, 0, y + 121 * sgn, STAGE_W, 3, D_GOLD)
    }
    defeatTicks(15, y - 37, 5, 74, D_TEAL_DARK)
    defeatTicks(1110, y - 37, 5, 74, D_TEAL_DARK)

    // Top cyan-framed record pill
    rect(ctx, 420, 147, 440, 68, ink)
    ctx.save()
    ctx.strokeStyle = D_CYAN
    ctx.lineWidth = 5
    ctx.strokeRect(422.5, 149.5, 435, 63)
    ctx.restore()
    defeatLabel(waveLabel, 640, 181, 30, D_IVORY)

    // Headline: OPERATION END
    defeatLabel('OPERATION END', 640 + round(10 * d), y + 7, 82, D_CYAN_SHAD)
    defeatLabel('OPERATION END', 640, y, 82, D_CYAN)

    // Bottom gold ribbon
    rect(ctx, 431, y + 113, 418, 81, D_GOLD)
    defeatLabel('작전 종료', 640, y + 153, 48, ink)

    ctx.restore()

    if (enter < 1 && d > 0.01) {
      ctx.fillStyle = `rgba(92, 240, 255, ${0.08 * d})`
      ctx.fillRect(0, 0, STAGE_W, STAGE_H)
    }
  }

  function paintDefeat(game, age, reason = '몬스터 한도 초과', isEndless = Boolean(game?.endless), shakeEnabled = true) {
    if (isEndless) {
      // Endless Mode Phase 1: Tactical Stand-Down (0.00 .. 1.75s)
      if (age < BANNER_AT) {
        const enter = easeOut3(clamp01(age / 0.28))
        drawEndlessBoard(game, age)
        ctx.fillStyle = `rgba(92, 240, 255, ${enter * (0.06 + 0.08 * kick(age - 0.06, 0.65))})`
        ctx.fillRect(0, 0, STAGE_W, STAGE_H)

        const bw = 6 + round(3 * Math.sin(age * 3.5))
        ctx.save()
        ctx.globalAlpha = enter * 0.80
        ctx.strokeStyle = D_CYAN
        ctx.lineWidth = bw
        ctx.strokeRect(bw / 2, bw / 2, STAGE_W - bw, STAGE_H - bw)
        ctx.restore()

        drawEndlessEmbers(age, 42)
        drawDefeatRain(age, 180, 0.78)

        // Top telemetry bar slides smoothly down
        const topY = round(-76 * (1 - enter))
        rect(ctx, 0, topY, STAGE_W, 76, ink)
        rect(ctx, 0, topY + 76, STAGE_W, 4, D_CYAN)
        defeatLabel('ENDLESS', 48, topY + 39, 32, D_CYAN, 'left')
        for (let j = 0; j < 60; j++) {
          rect(ctx, 235 + j * 13, topY + 26, 10, 26, j % 5 === 0 ? D_GOLD : D_CYAN)
        }
        defeatLabel('W.' + String(game.wave || 61).padStart(2, '0'), 1130, topY + 39, 36, D_GOLD)
        return
      }

      // Endless Mode Phase 2: OPERATION END / 작전 종료 banner (1.75 .. 3.75s)
      if (age < SHATTER_AT) {
        drawEndlessBanner(game, age)
        return
      }

      // Endless Mode Phase 3: Clean cyan/gold scanline sweep (3.75 .. 4.85s)
      if (age < SHATTER_AT + SHATTER_DUR) {
        if (!defeatRuins) {
          drawEndlessBanner(game, SHATTER_AT - 0.02)
          defeatRuins = document.createElement('canvas')
          defeatRuins.width = STAGE_W
          defeatRuins.height = STAGE_H
          defeatRuins.getContext('2d').drawImage(board, 0, 0)
        }

        drawEndlessBoard(game, SHATTER_AT)
        ctx.fillStyle = 'rgba(6, 11, 22, 0.56)'
        ctx.fillRect(0, 0, STAGE_W, STAGE_H)

        const k = age - SHATTER_AT
        const p = clamp01(k / SHATTER_DUR)
        for (let j = 0; j < 90; j++) {
          const stripY = j * 8
          const dir = j % 2 ? 1 : -1
          const dist = hash(j + 17)
          const slide = clamp01((p - dist * 0.45) * 1.82)
          const dx = round(dir * (kick(k, 0.28) * 28 + 1500 * slide * slide))
          if (p < 1) {
            ctx.drawImage(defeatRuins, 0, stripY, STAGE_W, 8, dx, stripY, STAGE_W, 8)
            rect(ctx, dx + (dir === 1 ? 0 : STAGE_W - 134), stripY, 134, 8, j % 5 ? D_CYAN : D_GOLD)
            if (j % 4 === 0) rect(ctx, dx, stripY, STAGE_W, 2, 'rgba(92, 240, 255, 0.45)')
          }
        }

        if (k < 0.30) {
          ctx.fillStyle = `rgba(92, 240, 255, ${0.12 * kick(k, 0.30)})`
          ctx.fillRect(0, 0, STAGE_W, STAGE_H)
        }
        for (let j = 0; j < 36; j++) {
          const x = 640 + (hash(j) - 0.5) * STAGE_W * (1 + p)
          const y = 380 + (hash(j + 113) - 0.5) * 760 * (1 + p)
          rect(ctx, x, y, hash(j + 68) * 96 * (1 - p), 4 + (j % 7), j % 5 ? D_CYAN : D_GOLD)
        }
        drawDefeatRain(age, 160, 0.72)
        return
      }

      // Endless Mode Phase 4: Serene rain-lit rooftop with heroes standing
      drawEndlessBoard(game, SHATTER_AT)
      ctx.fillStyle = 'rgba(6, 11, 22, 0.58)'
      ctx.fillRect(0, 0, STAGE_W, STAGE_H)
      drawDefeatRain(age, 130, 0.68)
      return
    }

    const isBoss = reason && reason.includes('보스')

    // Phase 1: BREACH (0.00 .. 1.75s)
    if (age < BANNER_AT) {
      const enter = easeOut3(clamp01(age / 0.28))
      drawFallenBoard(game, age, false, shakeEnabled)
      const washAlpha = enter * (0.10 + 0.12 * kick(age - 0.06, 0.65))
      ctx.fillStyle = `rgba(255, 54, 95, ${washAlpha})`
      ctx.fillRect(0, 0, STAGE_W, STAGE_H)

      const bw = 6 + round(4 * Math.sin(age * 4.5))
      ctx.save()
      ctx.globalAlpha = enter * 0.88
      ctx.strokeStyle = D_RED
      ctx.lineWidth = bw
      ctx.strokeRect(bw / 2, bw / 2, STAGE_W - bw, STAGE_H - bw)
      ctx.restore()

      if (age < 1.05) drawDefeatSparks(640, 350, age / 1.05, 48, 600)
      drawDefeatRain(age, 240, 0.90)

      // Top breach gauge bar slides smoothly down over 0.28s
      const topY = round(-76 * (1 - enter))
      rect(ctx, 0, topY, STAGE_W, 76, ink)
      rect(ctx, 0, topY + 76, STAGE_W, 4, D_RED)
      defeatLabel(isBoss ? 'BOSS' : 'LIMIT', 60, topY + 39, 36, D_RED, 'left')
      for (let j = 0; j < 60; j++) {
        rect(ctx, 235 + j * 13, topY + 26, 10, 26, D_RED)
      }
      defeatLabel(isBoss ? 'TIME OVER' : `${game.capacity}/${game.capacity}`, 1123, topY + 39, isBoss ? 30 : 42, D_RED)
      return
    }

    // Phase 2: DEFEAT banner (1.75 .. 3.75s)
    if (age < SHATTER_AT) {
      drawDefeatBanner(game, age, reason, shakeEnabled)
      return
    }

    // Phase 3: SHATTER scanline drift (3.75 .. 4.85s)
    if (age < SHATTER_AT + SHATTER_DUR) {
      if (!defeatRuins) {
        drawDefeatBanner(game, SHATTER_AT - 0.02, reason, shakeEnabled)
        defeatRuins = document.createElement('canvas')
        defeatRuins.width = STAGE_W
        defeatRuins.height = STAGE_H
        defeatRuins.getContext('2d').drawImage(board, 0, 0)
      }

      drawFallenBoard(game, SHATTER_AT, true, shakeEnabled)
      ctx.fillStyle = 'rgba(8, 7, 14, 0.64)'
      ctx.fillRect(0, 0, STAGE_W, STAGE_H)

      const k = age - SHATTER_AT
      const p = clamp01(k / SHATTER_DUR)
      for (let j = 0; j < 90; j++) {
        const stripY = j * 8
        const dir = j % 2 ? 1 : -1
        const dist = hash(j + 17)
        const slide = clamp01((p - dist * 0.45) * 1.82)
        const dx = round(dir * (kick(k, 0.28) * 28 + 1500 * slide * slide))
        if (p < 1) {
          ctx.drawImage(defeatRuins, 0, stripY, STAGE_W, 8, dx, stripY, STAGE_W, 8)
          rect(ctx, dx + (dir === 1 ? 0 : STAGE_W - 134), stripY, 134, 8, j % 5 ? D_RED : D_IVORY)
          if (j % 4 === 0) rect(ctx, dx, stripY, STAGE_W, 2, 'rgba(226, 29, 73, 0.52)')
        }
      }

      if (k < 0.30) {
        ctx.fillStyle = `rgba(255, 54, 95, ${0.16 * kick(k, 0.32)})`
        ctx.fillRect(0, 0, STAGE_W, STAGE_H)
      }
      for (let j = 0; j < 42; j++) {
        const x = 640 + (hash(j) - 0.5) * STAGE_W * (1 + p)
        const y = 380 + (hash(j + 113) - 0.5) * 760 * (1 + p)
        rect(ctx, x, y, hash(j + 68) * 108 * (1 - p), 4 + (j % 7), j % 7 ? D_RED : D_IVORY)
      }
      drawDefeatRain(age, 180, 0.78)
      return
    }

    // Phase 4: Settled dark rainy fallen rooftop behind result modal
    drawFallenBoard(game, SHATTER_AT, true, shakeEnabled)
    ctx.fillStyle = 'rgba(8, 7, 14, 0.66)'
    ctx.fillRect(0, 0, STAGE_W, STAGE_H)
    drawDefeatRain(age, 140, 0.72)
  }

  return { paint: paintGameplayScene, paintTitle, paintDeploy, paintDefeat, resetDefeat }
}
