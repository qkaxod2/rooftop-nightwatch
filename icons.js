// Crisp Neo-Noir pixel-art glyph icons matching the approved Rooftop concept art
const pixelIcons = {
  play: {
    color: '#08070e',
    rows: [
      '100000',
      '111000',
      '111110',
      '111111',
      '111110',
      '111000',
      '100000'
    ]
  },
  pause: {
    color: '#f4ecd8',
    rows: [
      '110011',
      '110011',
      '110011',
      '110011',
      '110011',
      '110011',
      '110011'
    ]
  },
  coin: {
    palette: { Y: '#f8c957', L: '#fff0a8', D: '#a4701c', K: '#08070e' },
    rows: [
      '..KKKK..',
      '.KLYYLK.',
      'KLKYYKLK',
      'KYYLLYYK',
      'KYYLLYYK',
      'KDKYYKDK',
      '.KDDDDK.',
      '..KKKK..'
    ]
  },
  ruby: {
    palette: { R: '#f5476c', L: '#ffb8cb', D: '#9d173d', K: '#08070e' },
    rows: [
      '..KKKK..',
      '.KLRRLK.',
      'KLLRRDRK',
      'KRRRRDDK',
      '.KRRDDK.',
      '..KRDK..',
      '...KK...'
    ]
  },
  summon_jet: {
    color: '#08070e',
    rows: [
      '..........11',
      '.........111',
      '..111...111.',
      '.11111.111..',
      '...1111111..',
      '11111111111.',
      '.111111111..',
      '....1111....',
      '...111......'
    ]
  },
  dice_pair: {
    palette: { K: '#08070e', W: '#f4ecd8', R: '#f5476c' },
    rows: [
      '.KKKKKKKKKK.',
      'KWWWWKKRRRRK',
      'KWKWWKKRWRRK',
      'KWWKWKKRRWRK',
      'KWWWKKKRKKRK',
      'KKKKKWWWWWWK',
      '....KWKWWKWK',
      '....KWWKWKWK',
      '....KWKWWKWK',
      '....KKKKKKKK'
    ]
  },
  sword: {
    palette: { W: '#f4ecd8', C: '#7cf2ff', D: '#9ba3b8' },
    rows: [
      '........WW',
      '.......WWW',
      '......WWC.',
      '.....WWC..',
      '.W..WWC...',
      '..WWWc....',
      '..DW......',
      '.D.W......',
      'D.........'
    ]
  },
  shard: {
    palette: { C: '#7cf2ff', W: '#eaffff', D: '#3098b8' },
    rows: [
      '....WW...',
      '...WCCW..',
      '..WCCCCD.',
      '.WCCCCDD.',
      '..WCCDDD.',
      '...WCDD..',
      '....WD...'
    ]
  },
  chevron_up: {
    color: '#f4ecd8',
    rows: [
      '...11...',
      '..1111..',
      '.11..11.',
      '11.11.11',
      '..1111..',
      '.11..11.',
      '11....11'
    ]
  },
  crosshair: {
    color: '#f4ecd8',
    rows: [
      '....1....',
      '..11111..',
      '.1..1..1.',
      '.1.....1.',
      '111.1.111',
      '.1.....1.',
      '.1..1..1.',
      '..11111..',
      '....1....'
    ]
  },
  wrench: {
    color: '#f4ecd8',
    rows: [
      '......11.',
      '.....1111',
      '.....11..',
      '....1111.',
      '...111...',
      '..111....',
      '.111.....',
      '111......',
      '11.......'
    ]
  },
  book: {
    palette: { W: '#f4ecd8', D: '#9ba0b2' },
    rows: [
      'WWWW..WWWW',
      'W..WWWW..W',
      'W.W.WW.W.W',
      'W..WWWW..W',
      'W.W.WW.W.W',
      'W..WWWW..W',
      'WWWWWWWWWW',
      'DDDD..DDDD'
    ]
  },
  clock: {
    palette: { W: '#f4ecd8', C: '#7cf2ff', D: '#59607a' },
    rows: [
      '..WWWW..',
      '.WDDDDW.',
      'WDWDDCDW',
      'WDWDDCDW',
      'WDDCCDDW',
      'WDDDDDDW',
      '.WDDDDW.',
      '..WWWW..'
    ]
  },
  skull: {
    palette: { W: '#f4ecd8', K: '#08070e', R: '#f5476c' },
    rows: [
      '.WWWWWW.',
      'WWWWWWWW',
      'WWRWWRWW',
      'WWWWWWWW',
      '.WWKKWW.',
      '.W.WW.W.',
      '.WWWWWW.'
    ]
  }
}

export function stamp(ctx, atlas, key, x, y, size, angle = 0, height) {
  const s = atlas.sprites[atlas.aliases[key] || key]
  const w = Math.round(size || s.w), h = Math.round(height || w * s.h / s.w)
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  if (angle) ctx.rotate(angle)
  ctx.drawImage(atlas.image, s.x, s.y, s.w, s.h,
    -Math.round(w * s.pivot.x / s.w), -Math.round(h * s.pivot.y / s.h), w, h)
  ctx.restore()
}

function drawPixelGlyph(ctx, spec, size) {
  const rows = spec.rows
  const gh = rows.length
  const gw = rows[0].length
  const cell = Math.max(2, Math.floor(size / Math.max(gw, gh)))
  const ox = Math.floor((size - gw * cell) / 2)
  const oy = Math.floor((size - gh * cell) / 2)
  for (let y = 0; y < gh; y++) {
    const row = rows[y]
    for (let x = 0; x < gw; x++) {
      const ch = row[x]
      if (ch === '.' || ch === '0') continue
      ctx.fillStyle = spec.palette ? (spec.palette[ch] || spec.palette[ch.toUpperCase()] || '#f4ecd8') : (spec.color || '#f4ecd8')
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell)
    }
  }
}

export function icons(atlas) {
  atlas.aliases.crown = 'crown_star'
  for (const el of document.querySelectorAll('i[data-icon]')) {
    const key = el.dataset.icon
    const canvas = document.createElement('canvas')
    const size = parseInt(getComputedStyle(el).getPropertyValue('--size')) || 24
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    if (pixelIcons[key]) {
      drawPixelGlyph(ctx, pixelIcons[key], size)
    } else if (atlas.sprites[atlas.aliases[key] || key]) {
      stamp(ctx, atlas, key, size / 2, size / 2, size)
    }
    el.replaceChildren(canvas)
    el.setAttribute('aria-hidden', 'true')
  }
}
