import { bakeWorld, ambient, slot, tileQuad, depthScale, path, PERIMETER, TILE_SIZE, PERSPECTIVE_Y } from './arena.js'
import { stamp } from './icons.js'
import { borders } from './simulation.js'

const ink = '#08070e'
const ivory = '#f4ecd8'
const crimson = '#f5476c'
const cyan = '#7cf2ff'
const round = Math.round
const tau = Math.PI * 2
const outline = [[-2,0],[2,0],[0,-2],[0,2],[0,2]]

export async function loadImage(url) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

export async function loadAtlas(d) {
  d.image = await loadImage(d.atlasUrl)
  d.white = document.createElement('canvas')
  d.white.width = d.image.width
  d.white.height = d.image.height
  const c = d.white.getContext('2d')
  c.imageSmoothingEnabled = false
  c.drawImage(d.image, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = '#ffffff'
  c.fillRect(0, 0, d.white.width, d.white.height)
}

const portraitCrops = {
  necro_scythe: [542, 290, 64],
  blackwing_angel: [150, 406, 84]
}
export function portrait(canvas, d) {
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#161b2b'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (!d) return
  ctx.fillStyle = '#1e253a'
  ctx.fillRect(0, 0, canvas.width, Math.floor(canvas.height * 0.48))
  const [sx, sy, size] = portraitCrops[d.id] || [38, 29, 52]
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
function sprite(ctx, a, x, y, scale) {
  const d = a.def, state = d.states[a.state]
  const age = a.state === 'attack' || a.state === 'skill' ? a.age / (a.cycle || 1) : a.age
  const frame = Math.floor(age * state.fps)
  const n = state.loop ? frame % state.frame_count : Math.min(frame, state.frame_count - 1)
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.scale(a.face, 1)
  ctx.drawImage(a.flash > 0 ? d.white : d.image,
    n * d.frameWidth, state.row * d.frameHeight, d.frameWidth, d.frameHeight,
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

export function mergeHit(game, x, y) {
  return game.grid.findIndex((s, i) => {
    if (s.length !== 3) return false
    const center = slot(i)
    return Math.abs(center.x - x) <= 32 && Math.abs(center.y - 46 - y) <= 13
  })
}
function badge(ctx, x, y, w, h, label, color, bg, border = color) {
  rect(ctx, x - w/2, y - h/2, w, h, ink)
  rect(ctx, x - w/2 + 2, y - h/2 + 2, w - 4, h - 4, bg)
  rect(ctx, x - w/2 + 2, y - h/2 + 2, w - 4, 2, border)
  text(ctx, label, x, y + 1, color, h > 20 ? 13 : 11)
}
function squadUI(ctx, game, stack, i) {
  const { x, y } = slot(i)
  const u = stack[0], n = stack.length
  const bright = Math.floor(game.time * 5) % 2
  const barY = y + 34
  if (n === 3) {
    badge(ctx, x, y - 46, 60, 22, '합성!', bright ? ivory : '#fff', bright ? crimson : '#8e203b', ivory)
    badge(ctx, x + 28, barY + 2, 48, 17, 'x3 MAX', ivory, '#161522', crimson)
  } else if (n === 2) {
    badge(ctx, x + 36, barY + 2, 26, 17, 'x2', cyan, '#121826', cyan)
  }
  if (u.stars) badge(ctx, x + 34, barY + 2, 34, 17, '★' + u.stars, '#ffd452', '#261b0c', '#ffd452')
  const totalW = n === 3 ? 42 : 56
  const start = x - (n > 1 || u.stars ? 46 : totalW / 2)
  const gap = 2
  const segW = Math.floor((totalW - gap * (n - 1)) / n)
  rect(ctx, start - 2, barY - 2, segW * n + gap * (n - 1) + 4, 7, ink)
  stack.forEach((member, idx) => {
    const sx = start + idx * (segW + gap)
    rect(ctx, sx, barY, segW, 3, '#252a3f')
    rect(ctx, sx, barY, segW * member.mp / 100, 3, member.mp >= 100 ? ivory : cyan)
  })
}
function hero(ctx, u, n) {
  const s = (n > 1 ? 0.78 : 0.90) * depthScale(u.y)
  shadow(ctx, u.x, u.y + 24, (n > 1 ? 30 : 38) * depthScale(u.y))
  sprite(ctx, u, u.x, u.y + 24, s)
}
function monster(ctx, atlas, e, time) {
  const ds = depthScale(e.y)
  const footOff = e.boss ? 18 : 12
  const x = e.x + e.joltX, y = e.y + e.joltY + footOff
  const pulse = Math.floor(time * 6) % 2
  ctx.save()
  if (e.hp <= 0 && e.age > .65) ctx.globalAlpha = Math.max(.2, round((.95 - e.age) / .3 * 4) / 4)
  if (e.boss && e.hp > 0) ring(ctx, {x, y}, 54 + pulse * 3, pulse ? '#ff8ba3' : crimson, time * 3, 7, 0.34)
  shadow(ctx, x, y, (e.boss ? 86 : 42) * ds)
  sprite(ctx, e, x, y, (e.boss ? 1.18 : 0.84) * ds)
  ctx.restore()
  if (e.hp <= 0) return
  const w = e.boss ? 94 : 38
  const barY = Math.max(46, round(y - (e.boss ? 104 : 60) * ds))
  rect(ctx, x - w/2 - 2, barY - 2, w + 4, 8, ink)
  rect(ctx, x - w/2, barY, w, 4, '#241320')
  rect(ctx, x - w/2, barY, w * e.hp / e.max, 4, e.vuln ? '#d986ff' : crimson)
  rect(ctx, x - w/2, barY, w * e.hp / e.max, 1, '#ffc0cf')
  if (e.boss) text(ctx, 'BOSS', x, barY >= 62 ? barY - 11 : barY + 13, pulse ? '#ff9db3' : crimson, 15)
  if (e.vuln) stamp(ctx, atlas, 'hex_curse_mark', x - 16, y - 34, 20)
  if (e.burn) stamp(ctx, atlas, 'hellfire_fireball', x + 16, y - 34, 18, -Math.PI / 2)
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
function crescentSlash(ctx, x, y, angle, size, p) {
  ctx.save()
  ctx.translate(round(x), round(y))
  ctx.rotate(angle)
  ctx.globalAlpha = 1 - p * 0.85
  const r = size * (0.36 + p * 0.22)
  ctx.strokeStyle = cyan
  ctx.lineWidth = Math.max(2, round((1 - p) * 10))
  ctx.beginPath()
  ctx.arc(-r * 0.35, 0, r, -0.78, 0.78)
  ctx.stroke()
  ctx.strokeStyle = '#e8fcff'
  ctx.lineWidth = Math.max(1, round((1 - p) * 4))
  ctx.beginPath()
  ctx.arc(-r * 0.35, 0, r + 2, -0.62, 0.62)
  ctx.stroke()
  ctx.restore()
}
function fx(ctx, atlas, f) {
  const p = f.age / f.duration
  const { x, y, color } = f
  switch (f.kind) {
    case 'lightning':
    case 'pillar': pillar(ctx, f, p); break
    case 'sprite':
      if (f.key && f.key.endsWith('_slash')) {
        crescentSlash(ctx, x, y - 10, f.angle || 0, f.size || 88, p)
      }
      stamp(ctx, atlas, f.key, x, y - 12, f.size * (1.1 - p * .55), f.angle)
      break
    case 'roar':
      ring(ctx, f, f.size * p, crimson, 0, 7, 0.52)
      ring(ctx, f, f.size * p * .80, '#ff8da6', 0, 11, 0.52)
      break
    case 'nova':
      stamp(ctx, atlas, 'nova_burst_ring', x, y, Math.min(96, 24 + p * f.size * 0.65))
      ring(ctx, f, f.size * p, color, 0, 12, PERSPECTIVE_Y)
      break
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

export function renderer(board, image, atlas) {
  const ctx = board.getContext('2d', { alpha: false })
  ctx.imageSmoothingEnabled = false
  const world = bakeWorld(image)

  function paintGameplayScene(game, hover, drag, shake) {
    ctx.save()
    ctx.translate(shake.x, shake.y)
    ctx.drawImage(world, -16, -16)
    ambient(ctx, game.time)

    const selected = game.selectedTile, lead = game.at(selected)
    if (lead) ring(ctx, slot(selected), lead.def.range * TILE_SIZE, 'rgba(124, 242, 255, 0.72)', game.time * 1.4, 18, PERSPECTIVE_Y)
    if (drag && hover >= 0 && game.at(drag.from)) {
      ring(ctx, slot(hover), game.at(drag.from).def.range * TILE_SIZE, 'rgba(140, 240, 255, 0.55)', game.time * 2.2, 22, PERSPECTIVE_Y)
    }

    game.grid.forEach((s, i) => {
      if (!s.length || i === selected) return
      quadBrackets(ctx, tileQuad(i), borders[s[0].def.rank], 6, 0.08, 2)
    })
    if (hover >= 0 && hover !== selected) {
      quadBrackets(ctx, tileQuad(hover), drag ? '#8cf0ff' : 'rgba(244, 236, 216, 0.55)', 6, 0.16, 2.5)
    }
    if (lead) {
      quadBrackets(ctx, tileQuad(selected), ivory, 6, 0.24, 3.5)
    }

    for (const e of game.fallen) monster(ctx, atlas, e, game.time)
    const actors = [
      ...game.enemies.map(e => ({ kind: 'enemy', footY: e.y + (e.boss ? 18 : 12), e })),
      ...game.units.map(u => ({ kind: 'hero', footY: u.y + 24, u }))
    ].sort((a, b) => a.footY - b.footY)
    for (const a of actors) {
      if (a.kind === 'enemy') monster(ctx, atlas, a.e, game.time)
      else hero(ctx, a.u, game.grid[a.u.index].length)
    }

    for (const s of game.shots) {
      if (!s.age) continue
      const spin = s.key.startsWith('spinning') ? s.age * 26 : s.angle
      const beam = s.key === 'sniper_pierce_beam'
      if (s.key === 'sniper_bullet' || beam) {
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
      stamp(ctx, atlas, s.key, s.x, s.y, beam ? 128 : s.skill ? 50 : 28, spin, beam ? 40 : undefined)
    }
    for (const f of game.effects) fx(ctx, atlas, f)
    game.grid.forEach((s, i) => { if (s.length) squadUI(ctx, game, s, i) })

    for (const i of game.boss?.roarTiles || []) {
      const quad = tileQuad(i), pos = slot(i), pulse = Math.floor(game.time * 8) % 2
      quadFill(ctx, quad, pulse ? 'rgba(245, 71, 108, 0.36)' : 'rgba(245, 71, 108, 0.16)')
      quadBrackets(ctx, quad, pulse ? ivory : crimson, 4, 0.28, 4)
      text(ctx, '!', pos.x, pos.y - 16, pulse ? ivory : crimson, 28)
    }

    if (drag) {
      const squad = game.grid[drag.from], center = slot(drag.from)
      const steps = Math.max(2, Math.floor(Math.hypot(drag.x - center.x, drag.y - center.y) / 16))
      for (let k = 1; k < steps; k++) {
        const px = center.x + (drag.x - center.x) * k / steps
        const py = center.y + (drag.y - center.y) * k / steps
        rect(ctx, px - 3, py - 3, 6, 6, ink)
        rect(ctx, px - 2, py - 2, 4, 4, ivory)
      }
      ctx.globalAlpha = .8
      const scale = (squad.length > 1 ? 0.78 : 0.90) * depthScale(drag.y)
      for (const u of squad) sprite(ctx, u, drag.x + u.x - center.x, drag.y + u.y - center.y + 24, scale)
      ctx.globalAlpha = 1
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

    // Cross-fade Wave 0 starting formation in while title actors/scrim fade out
    ctx.save()
    ctx.globalAlpha = Math.min(1, progress * 1.15)
    for (const u of game.units) hero(ctx, u, game.grid[u.index].length)
    game.grid.forEach((s, i) => {
      if (s.length) quadBrackets(ctx, tileQuad(i), borders[s[0].def.rank], 6, 0.08, 2)
    })
    if (progress > 0.78 && game.at(game.selectedTile)) {
      quadBrackets(ctx, tileQuad(game.selectedTile), ivory, 6, 0.24, 3.5)
    }
    ctx.restore()

    drawTitleActors(ctx, titleTime, heroDefs, houndDef, Math.max(0, 1 - progress * 1.25))
  }

  return { paint: paintGameplayScene, paintTitle, paintDeploy }
}
