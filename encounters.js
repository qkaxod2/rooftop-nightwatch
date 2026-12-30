// Order is shared by the wave forecast and the actual spawn.
const rotation = [
  {kind:'lord', name:'적월 균열군주', hint:'포효 산개', color:'#ff6689'},
  {kind:'iron', skin:'skeleton_soldier', name:'흑철 중갑집행관', hint:'방깎 + 저주', color:'#8adaff'},
  {kind:'shade', skin:'necro_wraith', name:'환영 야습자', hint:'표식·화상', color:'#d19aff'},
  {kind:'brood', skin:'void_slime', name:'공허 모체', hint:'광역·기절', color:'#88f3b3'},
  {kind:'beast', skin:'orc_brute', name:'심연 폭주수', hint:'둔화·강기절', color:'#ffac58'}
]
const finalBoss = {kind:'eclipse', name:'종언의 적월성주', hint:'산개·수호석 파괴', color:'#ff375f'}

export function bossAt(wave) {
  if (wave === 60) return finalBoss
  if (wave < 5 || wave % 5) return null
  return rotation[(wave / 5 - 1) % rotation.length]
}

export function bossStatus(e) {
  switch (e.profile.kind) {
    case 'iron': return e.broken ? '장갑 파괴 · 피해 +20%' : '장갑 30% · 방깎 + 저주'
    case 'shade': return revealed(e) ? '본체 포착' : '분신 대응 · 표식·화상'
    case 'brood': return '유충 산란 ' + Math.ceil(e.patternTime) + '초'
    case 'beast':
      if (e.breakTime > 0) return '그로기 · 피해 +30%'
      return e.dash > 0 ? '질주 · 제압 ' + Math.floor(e.pressure * 100) + '%' : '질주 준비 · 둔화·강기절'
    case 'eclipse': return e.phase === 1 ? '1단계 · 포효 산개' : e.stones ? '개기 · 수호석 ' + e.stones : '개기 · 연속 포효'
    default: return e.profile.hint
  }
}

export function initBoss(e, wave, profile = null) {
  e.profile = profile || bossAt(wave)
  e.phase = 1
  e.patternTime = 1.8
  e.dash = e.breakTime = e.pressure = e.stones = 0
  e.def = {...e.def, name:e.profile.name}
}

function revealed(e) {
  return e.bloodMark > 0 || e.burn > 0
}

export function priority(e) {
  if (e.minion === 'stone') return 4
  if (e.minion === 'echo' && !revealed(e.owner)) return 3
  if (e.boss) return 2
  return e.smuggler ? 1 : 0
}

function summon(game, boss, kind, offsets, hpFraction, speed) {
  const def = kind === 'larva' ? game.monsters.find(d => d.id === 'void_slime') : boss.def
  for (const offset of offsets) {
    const add = game.makeEnemy(def, false, Math.max(0, boss.d + offset), speed, Math.ceil(boss.max * hpFraction))
    add.minion = kind
    add.owner = boss
    if (kind === 'echo') {
      add.life = 7
      add.skin = boss.skin
    }
    if (kind === 'larva') add.fuse = 4
    // No new target during an ongoing AoE or the monster update loop.
    game.pendingEnemies.push(add)
  }
}

export function bossDamage(game, e, amount) {
  if (e.profile.kind === 'iron') {
    if (!e.broken && e.vuln > 0 && e.curse > 0) {
      e.broken = true
      game.notify('흑철 장갑 파괴! 받는 피해 +20%', '#8adaff')
    }
    return amount * (e.broken ? 1.2 : .7)
  }
  if (e.breakTime > 0) return amount * 1.3
  if (e.stones > 0) return amount * .5
  return amount
}

export function checkPhase(game, e) {
  if (e.profile.kind === 'shade' && e.hp > 0) {
    while (e.phase <= 2 && e.hp <= e.max * (e.phase === 1 ? .65 : .3)) {
      e.phase++
      e.speed += 24
      summon(game, e, 'echo', [-66, 66], .05, e.speed)
      game.notify('잔상 분열! 표식·화상으로 본체 추적', e.profile.color)
    }
  }
  if (e.profile.kind === 'eclipse' && e.phase === 1 && e.hp <= e.max / 2) {
    // The transition cannot be skipped by one oversized critical hit.
    e.hp = Math.ceil(e.max / 2)
    e.phase = 2
    e.stones = 2
    e.roar = Math.min(e.roar, 1.8)
    summon(game, e, 'stone', [-125, 125], .055, 0)
    game.notify('적월 개기 · 수호석을 파괴해 결계 해제!', '#ff6582', true)
  }
}

export function tickPattern(game, e, dt) {
  const kind = e.profile.kind
  if (kind === 'brood') {
    e.patternTime -= dt
    if (e.patternTime <= 0) {
      e.patternTime = 6
      summon(game, e, 'larva', [-54, 0, 54], .018, 204)
      game.notify('공허 유충 돌진!', e.profile.color)
    }
  }
  if (kind !== 'beast') return
  if (e.breakTime > 0) {
    e.breakTime = Math.max(0, e.breakTime - dt)
    return
  }
  if (e.dash <= 0) {
    e.patternTime -= dt
    if (e.patternTime > 0) return
    e.dash = 3
    e.pressure = 0
    game.notify('폭주수 질주! 둔화·강기절로 제압', e.profile.color)
  }
  e.pressure += dt * e.slow * 2
  e.dash = Math.max(0, e.dash - dt)
  if (e.pressure >= 1) {
    e.dash = 0
    e.breakTime = 3
    e.stun = Math.max(e.stun, 3)
    e.state = 'stun'
    e.age = 0
    game.notify('질주 저지! 3초간 피해 +30%', '#87ffca')
  }
  if (!e.dash) e.patternTime = 5
}
