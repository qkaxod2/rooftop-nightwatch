import { TILE_SIZE, PERSPECTIVE_Y, slot, formationSlot, path, distance, worldDistance } from './arena.js'

export const ranks = ['일반', '희귀', '영웅', '전설', '무장']
export const borders = ['#d2e3f1', '#62c5ff', '#d692ff', '#ffd452', '#ff3d7f']
export const types = {physical:'물리', magic:'마법', debuffer:'디버프', hybrid:'물/마'}
export const ranges = {melee:'근거리', mid:'중거리', ranged:'원거리'}
export const REROLL_COST = 3
export const PICK_COST = 50
export function bossTickets(wave) {
  return wave <= 10 ? 1 : wave <= 15 ? 2 : wave <= 25 ? 3 : wave <= 35 ? 4 : 5
}
export const ARMED_FUSIONS = [
  { id: 'armed_soratetsu', parts: [['katana_master', 3], ['hakama_iaido', 1]], gold: 0, gems: 0, inheritFrom: 'hakama_iaido', title: '신기합일' },
  { id: 'armed_rin', parts: [['sniper_elite', 3], ['cloak_rifle', 3]], gold: 180, gems: 6, inheritFrom: '', title: '마탄 자미엘 동화' },
  { id: 'armed_wilson', parts: [['blonde_kunai', 3], ['kunoichi', 3]], gold: 240, gems: 8, inheritFrom: '', title: '천영 키라 동화' }
]
export const BONDS = [
  { id: 'vampire_friends', name: '진조의 벗', relation: '진조 친구', members: [['furcoat_boss', 1], ['redcoat_chain', 1]],
    desc: '엘리리프 약화·기절 적에게 미르칼라 피해 +35% · 진조재림 중 엘리리프 공속 +25% & 평타 MP +6' },
  { id: 'blood_thorn_pact', name: '피와 가시의 계약', relation: '계약자', members: [['wolf_rubysword', 1], ['pink_flower', 1]],
    desc: '바르테스 저주 적에게 하디 타격 시 25% 추가 진홍 폭발 · 바르테스 스킬 시 하디 MP +25 충전' },
  { id: 'back_to_back', name: '백투백 파트너', relation: '파트너', members: [['blonde_sword', 3], ['pistol_girl', 3]],
    desc: '양쪽 공격력 +35% · 공속 +28% · 오티나 스킬 시 클레이 회전일섬(160% + 기절) 합동 추격' },
  { id: 'blade_lineage', name: '검의 계승', relation: '부녀', members: [['blonde_sword', 3], ['cyansword_hero', 1]],
    desc: '리베르 피해 +22% · 치명 +15% · 스킬 시 MP +25 반환 / 클레이 공격력 +50%' },
  { id: 'paradox_self', name: '패러독스', relation: '동일인물', members: [['blonde_sword', 3], ['batwing_demon', 1]],
    desc: 'C 공격력 +25% · 클레이 공격력 +45% · 클레이 회전일섬 시 C가 암흑 일섬(180%) 복제 발사' },
  { id: 'echo_partner', name: '잔향의 파트너', relation: '파트너', members: [['batwing_demon', 1], ['pistol_girl', 3]],
    desc: '오티나 탄환에 C 공격력 35% 암흑 마력탄 합산 · 오티나 스킬 2회마다 C 추가 암흑 참격(200%)' }
]
export const RECIPES = [
  ['cyansword_hero', 'dopo_club', 'katana_master', 'blonde_sword'],
  ['wolf_rubysword', 'sniper_elite', 'spear_veteran', 'dagger_rider'],
  ['gumiho_fire', 'rapier_flame', 'hairpin_needle', 'blonde_kunai'],
  ['pink_flower', 'mint_butterfly', 'kunoichi', 'monk_whip'],
  ['necro_scythe', 'redcoat_chain', 'poncho_recon', 'cloak_rifle'],
  ['blackwing_angel', 'batwing_demon', 'oni_brawler', 'pistol_girl'],
  ['whitewing_angel', 'blood_dress', 'spiral_brawler', 'suit_gunfu'],
  ['hakama_iaido', 'furcoat_boss', 'scar_fighter', 'blonde_sword'],
  ['garm_claw', 'batwing_demon', 'katana_master', 'dagger_rider']
].map(([id, ...ingredients]) => ({id, ingredients}))

export function auraTiles(index, id) {
  const c = index % 6, r = Math.floor(index / 6)
  const out = []
  const radius = id === 'whitewing_angel' ? 1 : id === 'suit_gunfu' ? 1 : 0
  if (!radius) return out
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue
      if (id === 'suit_gunfu' && Math.abs(dr) + Math.abs(dc) !== 1) continue
      const nr = r + dr, nc = c + dc
      if (nr >= 0 && nr < 3 && nc >= 0 && nc < 6) out.push(nr * 6 + nc)
    }
  }
  return out
}

// Skill text and the atlas keys for normal attacks and powered attacks.
const abilities = {
  blonde_kunai: ['회전 단검으로 주변 적을 기절시킨다.', 'spinning_kunai'],
  dagger_rider: ['단검을 던져 적 무리를 기절시킨다.', 'spinning_kunai_alt'],
  cloak_rifle: ['폭발탄으로 주변 적에게 피해를 준다.', 'sniper_bullet'],
  monk_whip: ['채찍에 맞은 적의 이동 속도가 45% 감소한다.', 'golden_slash'],
  pistol_girl: ['폭발탄에 이어 두 발을 더 쏜다.', 'sniper_bullet'],
  blonde_sword: ['회전 베기로 범위 안의 적을 기절시킨다.', 'golden_slash'],
  oni_brawler: ['강한 주먹으로 주변 적을 오래 기절시킨다.', 'crimson_slash'],
  kunoichi: ['다섯 개의 표창을 연속으로 던진다.', 'spinning_kunai_alt'],
  katana_master: ['치명타 확률 34%. 발도로 적을 기절시킨다.', 'cyan_slash'],
  hairpin_needle: ['관통하는 비녀에 이어 네 발을 더 쏜다.', 'hairpin_needle'],
  spear_veteran: ['긴 창으로 일직선의 적을 관통한다.', 'golden_slash'],
  poncho_recon: ['폭발탄에 이어 세 발을 더 쏜다.', 'sniper_bullet'],
  sniper_elite: ['직선상의 적을 모두 꿰뚫는 저격탄을 쏜다.', 'sniper_bullet', 'sniper_pierce_beam'],
  dopo_club: ['철쇄봉으로 주변 적을 오래 기절시킨다.', 'golden_slash'],
  redcoat_chain: ['사슬로 적을 약화시키고 기절시킨다.', 'chain_hook'],
  mint_butterfly: ['독나비가 적을 느리게 하고 받는 피해를 높인다.', 'curse_butterfly', 'hex_curse_mark'],
  batwing_demon: ['마력의 검으로 주변 적을 기절시킨다.', 'violet_hex_slash'],
  rapier_flame: ['화염을 터뜨려 3초간 화상을 입힌다.', 'hellfire_fireball'],
  cyansword_hero: ['청광 참격으로 적 무리를 기절시킨다.', 'cyan_slash'],
  wolf_rubysword: ['루비 폭풍으로 넓은 범위를 벤다.', 'crimson_slash'],
  gumiho_fire: ['여우불 3발을 쏴 주변 적에게 화상을 입힌다.', 'fox_fireball', 'fox_fireball_large'],
  pink_flower: ['저주로 이동 속도를 낮추고 받는 피해를 높인다.', 'curse_butterfly', 'hex_curse_mark'],
  necro_scythe: ['거대한 해골 구슬로 적 무리를 폭격한다.', 'necro_skull_orb', 'necro_skull_large'],
  blackwing_angel: ['체력이 30% 미만인 적에게 스킬 피해 2.2배.', 'violet_hex_slash'],
  suit_gunfu: ['상하좌우 아군 공속 +10/16/24%. 스킬 시 3초 +15%.', 'sniper_bullet'],
  scar_fighter: ['전방 직선 2.4타일을 관통하는 빛펀치로 기절시킨다.', 'golden_slash'],
  spiral_brawler: ['낙뢰를 내려 주변 적을 오래 강기절시킨다.', 'cyan_slash'],
  blood_dress: ['평타 혈흔(최대 3) → 스킬 시 범위 무관 일제 기폭+디버프.', 'crimson_slash'],
  furcoat_boss: ['스턴 완전 면역(피격 시 MP+25). 스킬 시 6초 자버프.', 'crimson_slash'],
  whitewing_angel: ['주변 8칸 아군 딜+24%·MP+35%. 스킬 시 MP+20 충전.', 'golden_slash'],
  hakama_iaido: ['치명 38%. 스킬 3연 발도 확정 치명 · 보스 피해 2배.', 'cyan_slash'],
  garm_claw: ['물리·마법 강화 동시 적용 & 맵 전체 평타. 스킬 시 6초 광폭 자버프.', 'crimson_slash'],
  armed_soratetsu: ['치명 45%. 스킬 3연 발도 확정 치명 · 보스 2.4배 · 강기절.', 'cyan_slash'],
  armed_rin: ['평타 마탄 폭발. 스킬 직선 전열 관통 + 적중마다 연쇄 폭발.', 'sniper_bullet', 'sniper_pierce_beam'],
  armed_wilson: ['평타 비표 2회 도탄. 스킬 5연 도탄 비표 폭풍 + 일제 기절.', 'spinning_kunai_alt']
}
const volleys = {pistol_girl:3, poncho_recon:4, kunoichi:5, hairpin_needle:5, gumiho_fire:3, suit_gunfu:2, armed_wilson:5}

// Distinct per-character VFX identity (color, core highlight, signature shape, title)
const SKILL_META = {
  blonde_kunai:    { style: 'x_slash',       color: '#f4ecd8', core: '#ffffff', title: '윌슨난무' },
  dagger_rider:    { style: 'x_slash',       color: '#ff4d6d', core: '#ffd0da', title: '사냥꾼 사냥' },
  cloak_rifle:     { style: 'muzzle_blast',  color: '#ff9b39', core: '#fff1b8', title: '마탄폭발' },
  monk_whip:       { style: 'whip_arc',      color: '#ffd452', core: '#fff7cc', title: '낙인새기기' },
  pistol_girl:     { style: 'muzzle_blast',  color: '#7cf2ff', core: '#ffffff', title: '착탄, 더블탭.' },
  blonde_sword:    { style: 'iaido_line',    color: '#a8e6ff', core: '#ffffff', title: '회전일섬' },
  oni_brawler:     { style: 'ground_slam',   color: '#ff9b39', core: '#fff0a8', title: '도깨비 주먹!!!' },
  kunoichi:        { style: 'x_slash',       color: '#c98aff', core: '#f6e8ff', title: '오연비표' },
  katana_master:   { style: 'iaido_line',    color: '#7cf2ff', core: '#ffffff', title: '아마츠치류-아침구름' },
  hairpin_needle:  { style: 'rail_beam',     color: '#ffe07d', core: '#ffffff', title: '비침폭우' },
  spear_veteran:   { style: 'iaido_line',    color: '#ffd452', core: '#fffbe0', title: '수리발톱' },
  poncho_recon:    { style: 'muzzle_blast',  color: '#9ef0c8', core: '#ffffff', title: 'ALL CLEAR' },
  sniper_elite:    { style: 'rail_beam',     color: '#7cf2ff', core: '#ffffff', title: '꿰뚫어줘, 자미엘.' },
  dopo_club:       { style: 'ground_slam',   color: '#ffb833', core: '#fff5c2', title: '분쇄' },
  redcoat_chain:   { style: 'chain_bind',    color: '#f5476c', core: '#ffd6e0', title: '혈쇄봉인' },
  mint_butterfly:  { style: 'toxic_swarm',   color: '#5cf2b8', core: '#e6fff5', title: '화려하게 빛나는 나비처럼' },
  batwing_demon:   { style: 'dark_cleave',   color: '#b474ff', core: '#f1e3ff', title: '파프닐 스탬프' },
  rapier_flame:    { style: 'flame_vortex',  color: '#ff6438', core: '#fff0b3', title: '블루밍 플레어' },
  cyansword_hero:  { style: 'ult_cyansword', color: '#42ecff', core: '#e8fcff', title: '섬멸해라, 발뭉' },
  wolf_rubysword:  { style: 'ult_ruby',      color: '#ff2f5e', core: '#ffd6e2', title: '적마광참' },
  gumiho_fire:     { style: 'ult_foxfire',   color: '#ff7b29', core: '#fff1ad', title: '구미 요화진' },
  pink_flower:     { style: 'ult_lotus',     color: '#ff66b8', core: '#ffe0f1', title: '몽마의 화원' },
  necro_scythe:    { style: 'ult_necro',     color: '#b870ff', core: '#f0dbff', title: '사령추락' },
  blackwing_angel: { style: 'ult_reaper',    color: '#f5476c', core: '#ffe6ed', title: '고하나니 죽음이 도래하노라' },
  suit_gunfu:      { style: 'merc_aura',     color: '#7cf2ff', core: '#e6ffff', title: '용병지휘' },
  scar_fighter:    { style: 'shining_punch', color: '#ffe066', core: '#ffffff', title: '샤이닝 펀치' },
  spiral_brawler:  { style: 'thunder_strike',color: '#8ad8ff', core: '#ffffff', title: '콜 아스트라페' },
  blood_dress:     { style: 'blood_detonate',color: '#ff244c', core: '#ffd0da', title: '사랑해사랑해사랑해사랑해' },
  furcoat_boss:    { style: 'vampire_awaken',color: '#ff3b77', core: '#ffe0eb', title: '진조재림' },
  whitewing_angel: { style: 'ult_gabriel',   color: '#ffe994', core: '#ffffff', title: '하늘의 자비' },
  hakama_iaido:    { style: 'ult_shino',     color: '#d8f4ff', core: '#ffffff', title: '생자필멸/청천' },
  garm_claw:       { style: 'ult_garm',      color: '#ff1e42', core: '#ffd0da', title: '혈광 폭주' },
  armed_soratetsu: { style: 'ult_armed_sora',   color: '#42f5ff', core: '#fff0fb', title: '淸天' },
  armed_rin:       { style: 'ult_armed_rin',    color: '#ff9b39', core: '#7cf2ff', title: '종언마탄 · 자미엘', echoId: 'cloak_rifle' },
  armed_wilson:    { style: 'ult_armed_wilson', color: '#d97aff', core: '#fff4d8', title: '천영비도 · 키라', echoId: 'kunoichi' }
}
const pick = list => list[Math.floor(Math.random() * list.length)]
const indices = Array.from({length:18}, (_, i) => i)
const sumKills = units => units.reduce((n, u) => n + u.kills, 0)

export function prepare(data) {
  return data.map((d, i) => {
    const rank = ['common','rare','epic','legendary','armed'].indexOf(d.tier)
    const delay = [1.34,1.28,1.58,1.42,1.26,1.5][i % 6]
    const power = {melee:46, mid:33, ranged:22}[d.rangeType] * [1,2.35,5.4,13.5,22.5][rank]
    const range = {sniper_elite:4.40, spear_veteran:2.85, gumiho_fire:3.75,
      whitewing_angel:3.50, cyansword_hero:2.35, wolf_rubysword:2.85, hakama_iaido:2.70,
      blood_dress:2.75, spiral_brawler:2.45, furcoat_boss:2.15, scar_fighter:2.15,
      garm_claw:12.0, armed_soratetsu:3.10, armed_rin:4.80, armed_wilson:3.05}[d.id]
      || {melee:2.10, mid:2.70, ranged:3.40}[d.rangeType]
    const [description, attack, skill = attack] = abilities[d.id]
    const base = d.id === 'garm_claw'
      ? Math.round(23 * 13.5 * delay)
      : Math.round(power * delay * (d.damageType === 'debuffer' ? .78 : 1))
    const meta = SKILL_META[d.id] || { style: 'iaido_line', color: '#7cf2ff', core: '#ffffff', title: '스킬' }
    const heavyStun = d.id === 'oni_brawler' || d.id === 'dopo_club' || d.id === 'spiral_brawler' || d.id === 'armed_soratetsu'
    const isStunner = (d.rangeType === 'melee' && d.id !== 'furcoat_boss') || d.id === 'redcoat_chain' || d.id === 'spiral_brawler' || d.id === 'armed_soratetsu' || d.id === 'armed_wilson'
    const isDebuffer = (d.damageType === 'debuffer' && d.id !== 'suit_gunfu' && d.id !== 'whitewing_angel') || d.id === 'monk_whip' || d.id === 'blood_dress'
    const isBuffer = d.id === 'suit_gunfu' || d.id === 'whitewing_angel'
    const stunImmune = d.id === 'furcoat_boss'
    const globalRange = d.id === 'garm_claw'
    const isHybrid = d.damageType === 'hybrid'
    const isArmed = rank === 4
    const baseMp = d.rangeType === 'melee' ? 25 : d.rangeType === 'mid' ? 21 : 18
    return {...d, rank, range, delay, base, mpGain:baseMp + i * 3 % 7, description, attack, skill, meta, heavyStun, isStunner, isDebuffer, isBuffer, stunImmune, globalRange, isHybrid, isArmed}
  })
}

export function prepareMonsters(data) {
  return data.map(d => {
    const [hpMult, speedMult] = {
      goblin_raider:[.88,1.16], skeleton_soldier:[1,1], void_slime:[1.12,.92],
      orc_brute:[1.38,.84], necro_wraith:[.95,1.12], demon_overlord:[1,1]
    }[d.id]
    return {...d, hpMult, speedMult}
  })
}

function animate(actor, state) {
  actor.state = state
  actor.age = 0
}

export class Match {
  constructor(data, notify = () => {}, monsters = [], juice = () => {}, onUlt = () => {}) {
    this.data = data
    this.byId = Object.fromEntries(data.map(d => [d.id, d]))
    this.monsters = monsters.filter(d => !d.isBoss)
    this.overlord = monsters.find(d => d.isBoss)
    this.notify = notify
    this.juice = juice
    this.onUlt = onUlt
    this.grid = Array.from({length:18}, () => [])
    this.selectedTile = -1
    this.enemies = []
    this.fallen = []
    this.effects = []
    this.shots = []
    this.gold = 135
    this.gems = 5
    this.tickets = 0
    this.cost = 20
    this.levels = {physical:0, magic:0, debuffer:0}
    this.time = this.wave = this.remaining = this.kills = 0
    this.boss = null
    this.endless = false
    this.autoMerge = false
    this.autoAwaken = false
    this.result = ''
    for (const [index, id] of [[7,'blonde_sword'], [7,'blonde_sword'], [3,'batwing_demon'],
      [10,'katana_master'], [13,'spear_veteran']]) this.place(this.byId[id], index, true)
  }

  get units() { return this.grid.flat() }
  at(i) { return this.grid[i]?.[0] }
  random(rank) {
    const pool = this.data.filter(d => d.rank === rank)
    if (Math.random() < 0.18) {
      const wanted = new Set()
      for (const s of this.grid) {
        if (s.length === 2 && s[0].def.rank === rank) wanted.add(s[0].def.id)
      }
      for (const r of RECIPES) {
        const owned = r.ingredients.filter(id => this.countById(id) > 0)
        if (owned.length === 2) {
          const miss = r.ingredients.find(id => this.countById(id) === 0)
          if (miss && this.byId[miss]?.rank === rank) wanted.add(miss)
        }
      }
      const biased = pool.filter(d => wanted.has(d.id))
      if (biased.length) return pick(biased)
    }
    return pick(pool)
  }
  buffsAt(tileIndex) {
    let waldoSpd = 0, gabAtk = 0, gabMp = 0
    for (let i = 0; i < 18; i++) {
      const stack = this.grid[i]
      if (!stack?.length) continue
      const lead = stack[0]
      if (lead.def.id === 'suit_gunfu' && auraTiles(i, 'suit_gunfu').includes(tileIndex)) {
        const val = [0, 0.10, 0.16, 0.24][stack.length] + (lead.auraBoost > 0 ? 0.15 : 0)
        if (val > waldoSpd) waldoSpd = val
      } else if (lead.def.id === 'whitewing_angel' && auraTiles(i, 'whitewing_angel').includes(tileIndex)) {
        const atk = 0.24 + 0.08 * lead.stars + 0.015 * this.levels.debuffer + (lead.auraBoost > 0 ? 0.15 : 0)
        const mp = 0.35 + 0.10 * lead.stars
        if (atk > gabAtk) gabAtk = atk
        if (mp > gabMp) gabMp = mp
      }
    }
    return { atkMult: 1 + gabAtk, spdAdd: waldoSpd, mpMult: 1 + gabMp }
  }
  refund(u) { return [10,22,48,105,210][u.def.rank] + u.stars * 60 }
  isBondMemberMet(id, need) {
    return need === 3 ? this.grid.some(s => s.length === 3 && s[0].def.id === id) : this.countById(id) >= need
  }
  activeBonds() {
    return BONDS.filter(b => b.members.every(([id, need]) => this.isBondMemberMet(id, need)))
  }
  hasBond(bondId) {
    const b = BONDS.find(x => x.id === bondId)
    return !!b && b.members.every(([id, need]) => this.isBondMemberMet(id, need))
  }
  bondsForTile(index) {
    const stack = this.grid[index]
    if (!stack?.length) return []
    const uid = stack[0].def.id, n = stack.length
    return this.activeBonds().filter(b => b.members.some(([id, need]) => id === uid && n >= need))
  }
  partnerTilesFor(index) {
    const stack = this.grid[index]
    if (!stack?.length) return []
    const uid = stack[0].def.id
    const out = []
    for (const b of this.bondsForTile(index)) {
      for (const [mid, need] of b.members) {
        if (mid === uid) continue
        for (let ti = 0; ti < 18; ti++) {
          if (this.grid[ti][0]?.def.id === mid && this.grid[ti].length >= need) out.push({ tile: ti, kind: 'bond' })
        }
      }
    }
    for (const f of ARMED_FUSIONS) {
      const part = f.parts.find(([pid]) => pid === uid)
      if (!part || stack.length < part[1]) continue
      for (const [pid, need] of f.parts) {
        if (pid === uid) continue
        for (let ti = 0; ti < 18; ti++) {
          if (this.grid[ti][0]?.def.id === pid && this.grid[ti].length >= need) out.push({ tile: ti, kind: 'armed' })
        }
      }
    }
    return out
  }
  isProtectedStack(index) {
    const stack = this.grid[index]
    if (!stack || stack.length !== 3 || stack[0].def.rank >= 3) return false
    if (this.bondsForTile(index).length > 0) return true
    const uid = stack[0].def.id
    return ARMED_FUSIONS.some(f => f.parts.some(([pid]) => pid === uid) && f.parts.every(([pid]) => this.countById(pid) > 0))
  }
  price(track) {
    const lv = this.levels[track]
    return 30 + lv * 20 + lv * lv * 3
  }
  upgrade(track) {
    const amount = this.price(track)
    if (this.gold < amount) return this.notify('골드가 부족합니다')
    this.gold -= amount
    this.levels[track]++
    this.notify((track === 'debuffer' ? '전술' : types[track]) + ' 강화 Lv.' + this.levels[track], '#69ffcc')
  }
  stats(u, skill = false) {
    const type = u.def.damageType, id = u.def.id
    const squadLen = this.grid[u.index]?.length || 1
    const buffs = this.buffsAt(u.index)
    const selfAtk = u.selfBuff > 0 ? (id === 'garm_claw' ? 1.40 : 1.55) : 1
    const selfSpd = u.selfBuff > 0 ? (id === 'garm_claw' ? 0.50 : 0.45) : 0
    let bondAtk = 1, bondSpd = 0
    if (id === 'redcoat_chain' && this.hasBond('vampire_friends') && this.units.some(x => x.def.id === 'furcoat_boss' && x.selfBuff > 0)) {
      bondSpd += 0.25
    }
    if ((id === 'blonde_sword' || id === 'pistol_girl') && squadLen === 3 && this.hasBond('back_to_back')) {
      bondAtk *= 1.35
      bondSpd += 0.28
    }
    if (this.hasBond('blade_lineage')) {
      if (id === 'cyansword_hero') bondAtk *= 1.22
      else if (id === 'blonde_sword' && squadLen === 3) bondAtk *= 1.50
    }
    if (this.hasBond('paradox_self')) {
      if (id === 'batwing_demon') bondAtk *= 1.25
      else if (id === 'blonde_sword' && squadLen === 3) bondAtk *= 1.45
    }
    const baseMult = type === 'hybrid'
      ? 1 + 0.15 * (this.levels.physical + this.levels.magic)
      : 1 + (type === 'debuffer' ? .15 : .2) * this.levels[type]
    const trackSkillLv = type === 'hybrid'
      ? 0.65 * (this.levels.physical + this.levels.magic)
      : type === 'physical' ? 0.85 * this.levels.physical : this.levels.magic
    const skillAmp = skill ? (1 + .12 * trackSkillLv) * (1 + .25 * u.stars) : 1
    const atk = Math.round(u.def.base * baseMult * skillAmp * (1 + 1.20 * u.stars) * buffs.atkMult * selfAtk * bondAtk)
    const interval = u.def.delay / (1 + .1 * this.levels.debuffer + .15 * u.stars + buffs.spdAdd + selfSpd + bondSpd)
    return {atk, interval, dps:Math.round(atk / interval)}
  }
  effect(kind, pos, color, duration, extra = {}) {
    this.effects.push({kind, x:pos.x, y:pos.y, age:0, duration, color, ...extra})
  }

  align(index, instant = false) {
    const squad = this.grid[index]
    squad.forEach((u, i) => {
      u.index = index
      const end = formationSlot(index, i, squad.length)
      if (instant || u.x === undefined) {
        Object.assign(u, end)
      } else if (distance(u, end) || u.motion) {
        u.motion = {x:u.x, y:u.y, end, age:0, duration:.16 + distance(u, end) / 820}
        if (!u.stun) animate(u, 'walk')
      }
    })
  }
  place(def, index, instant = false) {
    const stack = this.grid[index]
    if (stack.length && (def.rank >= 3 || stack.length >= 3 || stack[0].def.id !== def.id)) return
    const phase = .23 * stack.length
    const u = {def, index, face:index % 6 < 3 ? -1 : 1, state:'idle', age:phase, cd:phase,
      target:null, mp:0, kills:0, stars:0, flash:0, stun:0}
    stack.push(u)
    this.align(index, instant)
    return u
  }
  partial(def) {
    return this.grid.findIndex(s => s.length > 0 && s.length < 3 && def.rank < 3 && s[0].def.id === def.id)
  }
  summon(gems = 0) {
    if (!gems && this.gold < this.cost) return this.notify('골드가 부족합니다')
    if (this.gems < gems) return this.notify('보석이 부족합니다')
    const r = Math.random()
    const rank = gems === 5 ? (r < .25 ? 3 : 2) : gems === 2 ? (r < .28 ? 2 : 1)
      : r < .60 ? 0 : r < .88 ? 1 : r < .982 ? 2 : 3
    const empty = indices.filter(i => !this.at(i))
    let result
    if (!empty.length && rank === 3) {
      const hero = pick(this.units.filter(u => u.def.rank === 3))
      if (!hero) return this.notify('빈 제단이 필요합니다! 3스택 유닛을 합성하세요')
      result = this.awaken(hero)
    } else {
      let def
      if (!empty.length) {
        const candidates = this.data.filter(d => this.partial(d) >= 0)
        def = pick(candidates.filter(d => d.rank === rank)) || pick(candidates)
        if (!def) return this.notify('전장이 가득 찼습니다! 합성하거나 판매하세요')
      } else def = this.random(rank)
      const partial = this.partial(def)
      result = this.place(def, partial >= 0 ? partial : pick(empty))
      const count = this.grid[result.index].length
      const suffix = count === 3 ? ' (x3 합성 가능!)' : count === 2 ? ' (x2 분대 합류!)' : ' 소환!'
      if (def.rank === 3) {
        this.effect('ult_dim', {x:0, y:0}, def.meta.color, .26)
        this.effect('lightning', slot(result.index), def.meta.color, .85)
        this.juice(45, 6)
        this.onUlt(def, '전설 강림')
        this.notify('『' + def.name + '』 강림!', borders[3], true)
      } else {
        this.effect('pillar', slot(result.index), borders[def.rank], .52)
        this.notify(ranks[def.rank] + ' · ' + def.name + suffix, borders[def.rank])
      }
    }
    if (gems) this.gems -= gems
    else {
      this.gold -= this.cost
      this.cost = Math.min(48, this.cost + 1)
    }
    return result
  }
  sell(index = this.selectedTile) {
    const u = this.grid[index]?.pop()
    if (!u) return
    this.gold += this.refund(u)
    this.align(index)
    if (!this.at(index) && index === this.selectedTile) this.selectedTile = -1
    this.notify('판매 완료  +' + this.refund(u) + 'G', '#ffd168')
  }
  partner(hero) {
    return this.units.find(u => u !== hero && (u.def.id === hero.def.id
      || (hero.def.id === 'armed_soratetsu' && u.def.id === 'hakama_iaido')))
  }
  awaken(hero, donor) {
    if (donor) {
      this.grid[donor.index].pop()
      hero.kills += donor.kills
    }
    hero.stars += 1 + (donor?.stars || 0)
    const label = '★' + hero.stars + (hero.def.rank === 4 ? ' 무장 각성' : ' 전설 각성')
    this.effect('ult_dim', {x:0, y:0}, hero.def.meta.color, .28)
    this.effect('lightning', slot(hero.index), hero.def.meta.color, .92)
    this.juice(45, 6)
    this.onUlt(hero.def, label)
    this.notify('★' + hero.stars + ' 각성 · ' + hero.def.name, borders[hero.def.rank], true)
    return hero
  }
  merge(index = this.selectedTile) {
    const lead = this.at(index)
    if (!lead) return
    if (lead.def.rank >= 3) {
      const donor = this.partner(lead)
      if (donor) return this.awaken(lead, donor)
      return
    }
    if (this.grid[index].length !== 3) return
    const kills = sumKills(this.grid[index])
    this.grid[index] = []
    const def = this.random(lead.def.rank + 1)
    const dest = this.partial(def)
    const u = this.place(def, dest < 0 ? index : dest)
    u.kills = kills
    if (this.selectedTile === index) this.selectedTile = u.index
    this.effect('pillar', slot(u.index), borders[def.rank], .76)
    this.juice(40, 4)
    this.notify('합성 성공 · ' + def.name, borders[def.rank])
    return u
  }
  move(from, to) {
    const a = this.grid[from], b = this.grid[to]
    if (!a?.length || !b || a === b) return
    this.selectedTile = -1
    if (a[0].def.id === 'hakama_iaido' && b[0]?.def.id === 'armed_soratetsu') {
      return this.awaken(b[0], a[0])
    }
    if (a[0].def.id === b[0]?.def.id) {
      if (a[0].def.rank >= 3) return this.awaken(b[0], a[0])
      if (b.length === 3) return this.merge(to)
      b.push(...a.splice(-Math.min(a.length, 3 - b.length)))
    } else {
      this.grid[from] = b
      this.grid[to] = a
    }
    this.align(from)
    this.align(to)
  }

  reroll(index = this.selectedTile) {
    const u = this.at(index)
    if (!u || u.def.rank !== 3) return
    if (this.gems < REROLL_COST) return this.notify('보석이 부족합니다 (' + REROLL_COST + '◆ 필요)')
    const pool = this.data.filter(d => d.rank === 3 && d.id !== u.def.id)
    if (!pool.length) return
    const prevName = u.def.name
    const nextDef = pick(pool)
    this.gems -= REROLL_COST
    u.def = nextDef
    u.mp = 0
    u.selfBuff = 0
    u.auraBoost = 0
    u.cd = 0.2
    u.target = null
    u.state = 'idle'
    u.age = 0
    u.flash = 0.12
    this.effect('ult_dim', {x:0, y:0}, nextDef.meta.color, .24)
    this.effect('lightning', slot(u.index), nextDef.meta.color, .82)
    this.juice(40, 5)
    this.onUlt(nextDef, '전설 변환')
    this.notify('전설 변환 · ' + prevName + ' → ' + nextDef.name, borders[3], true)
    return u
  }

  buyCommon(id) {
    const def = this.byId[id]
    if (!def || def.rank !== 0) return
    const useTicket = this.tickets > 0
    if (!useTicket && this.gold < PICK_COST) return this.notify('골드가 부족합니다 (' + PICK_COST + 'G 필요)')
    const partial = this.partial(def)
    const empty = indices.filter(i => !this.at(i))
    if (partial < 0 && !empty.length) return this.notify('전장이 가득 찼습니다! 합성하거나 판매하세요')
    if (useTicket) this.tickets--
    else this.gold -= PICK_COST
    const u = this.place(def, partial >= 0 ? partial : pick(empty))
    this.effect('pillar', slot(u.index), borders[0], .52)
    const count = this.grid[u.index].length
    const suffix = count === 3 ? ' (x3 합성 가능!)' : count === 2 ? ' (x2 분대 합류!)' : ''
    this.notify((useTicket ? '티켓 사용 · ' : '지정 구매 · ') + def.name + suffix, useTicket ? '#ffd452' : '#7cf2ff')
    return u
  }

  sweepAuto() {
    let changed = false
    for (let guard = 0; guard < 16; guard++) {
      let did = false
      if (this.autoAwaken) {
        const highTiles = indices.filter(i => this.at(i)?.def.rank >= 3)
        outer: for (let a = 0; a < highTiles.length; a++) {
          for (let b = a + 1; b < highTiles.length; b++) {
            const ua = this.at(highTiles[a]), ub = this.at(highTiles[b])
            if (ua && ub && ua.def.id === ub.def.id) {
              const keep = ub.stars > ua.stars ? ub : ua
              const donor = keep === ua ? ub : ua
              this.awaken(keep, donor)
              if (this.selectedTile === donor.index) this.selectedTile = keep.index
              did = changed = true
              break outer
            }
          }
        }
      }
      if (!did && this.autoMerge) {
        const fullIdx = this.grid.findIndex((s, idx) => s.length === 3 && s[0].def.rank < 3 && !this.isProtectedStack(idx))
        if (fullIdx >= 0) {
          this.merge(fullIdx)
          did = changed = true
        }
      }
      if (!did) break
    }
    return changed
  }

  armedPartsFor(id) {
    const f = ARMED_FUSIONS.find(x => x.id === id)
    if (!f) return null
    return f.parts.map(([pid, need]) => {
      const matches = indices.filter(i => this.at(i)?.def.id === pid && this.grid[i].length >= need)
      if (!matches.length) return undefined
      if (pid === f.inheritFrom) return matches.sort((a, b) => (this.at(b).stars || 0) - (this.at(a).stars || 0))[0]
      return matches.sort((a, b) => this.grid[a].length - this.grid[b].length)[0]
    })
  }
  canFuseArmed(id, checkCost = true) {
    const f = ARMED_FUSIONS.find(x => x.id === id)
    const tiles = this.armedPartsFor(id)
    if (!f || !tiles || !tiles.every(i => i !== undefined)) return false
    const freesTile = f.parts.some(([, need], idx) => this.grid[tiles[idx]].length === need) || this.grid.some(s => !s.length)
    if (!freesTile) return false
    return !checkCost || (this.gold >= f.gold && this.gems >= f.gems)
  }
  fusableArmed(checkCost = false) {
    return ARMED_FUSIONS.filter(f => this.canFuseArmed(f.id, checkCost))
  }
  fuseArmed(id) {
    const f = ARMED_FUSIONS.find(x => x.id === id)
    if (!f) return
    if (!this.canFuseArmed(id, false)) return this.notify('무장 합체 재료가 부족합니다')
    if (this.gold < f.gold) return this.notify('골드가 부족합니다 (' + f.gold + 'G 필요)')
    if (this.gems < f.gems) return this.notify('보석이 부족합니다 (' + f.gems + '◆ 필요)')
    const tiles = this.armedPartsFor(id)
    this.gold -= f.gold
    this.gems -= f.gems
    let inheritedStars = 0, totalKills = 0
    f.parts.forEach(([pid, need], idx) => {
      const ti = tiles[idx]
      const removed = this.grid[ti].splice(-need)
      for (const ru of removed) {
        totalKills += ru.kills
        if (pid === f.inheritFrom) inheritedStars = Math.max(inheritedStars, ru.stars || 0)
      }
      this.align(ti)
    })
    const existing = this.units.find(u => u.def.id === id)
    if (existing) {
      existing.kills += totalKills
      existing.stars += 1 + inheritedStars
      this.selectedTile = existing.index
      this.effect('ult_dim', {x:0, y:0}, existing.def.meta.color, .30)
      this.effect('lightning', slot(existing.index), borders[4], .95)
      this.juice(48, 6.5)
      this.onUlt(existing.def, '★' + existing.stars + ' 무장 초월')
      this.notify('★' + existing.stars + ' 무장 각성 · ' + existing.def.name, borders[4], true)
      return existing
    }
    const dest = tiles.find(i => !this.at(i)) ?? this.grid.findIndex(s => !s.length)
    const hero = this.place(this.byId[id], dest)
    hero.kills = totalKills
    hero.stars = inheritedStars
    this.selectedTile = dest
    this.effect('ult_dim', {x:0, y:0}, borders[4], .32)
    this.effect('lightning', slot(dest), hero.def.meta.color, 1.0)
    this.juice(50, 7)
    this.onUlt(hero.def, f.title)
    this.notify('『' + hero.def.name + '』 무장 합체!', borders[4], true)
    return hero
  }

  countById(id) {
    return this.grid.reduce((n, stack) => n + (stack[0]?.def.id === id ? stack.length : 0), 0)
  }
  ingredientsFor(id) {
    const recipe = RECIPES.find(r => r.id === id)
    return recipe?.ingredients.map(key => indices.filter(i => this.at(i)?.def.id === key)
      .sort((a, b) => this.grid[a].length - this.grid[b].length)[0])
  }
  canCraft(id) {
    const tiles = this.ingredientsFor(id)
    return !!tiles && tiles.every(i => i !== undefined)
      && (this.grid.some(s => !s.length) || tiles.some(i => this.grid[i].length === 1))
  }
  craftableRecipes() { return RECIPES.filter(r => this.canCraft(r.id)) }
  craft(id) {
    if (!this.canCraft(id)) return
    const tiles = this.ingredientsFor(id)
    const consumed = tiles.map(i => {
      const u = this.grid[i].pop()
      this.align(i)
      return u
    })
    const dest = tiles.find(i => !this.at(i)) ?? this.grid.findIndex(s => !s.length)
    const hero = this.place(this.byId[id], dest)
    hero.kills = sumKills(consumed)
    this.selectedTile = dest
    this.effect('ult_dim', {x:0, y:0}, hero.def.meta.color, .28)
    this.effect('lightning', slot(dest), hero.def.meta.color, .95)
    this.juice(45, 6)
    this.onUlt(hero.def, '전설 강림')
    this.notify('『' + hero.def.name + '』 강림!', borders[3], true)
    return hero
  }

  next() {
    this.wave++
    if (this.wave > 1) {
      this.gold += 18 + Math.round(this.wave * 3.5)
    }
    this.remaining = 14 + this.wave
    this.spawnCd = 0
    this.waveTime = 24
    if (this.wave % 5 === 0) {
      this.boss = this.spawn(true)
      this.bossTime = 45
      this.spawnCd = 1.4
    }
    this.notify('WAVE ' + String(this.wave).padStart(2, '0') + (this.boss ? ' · 지옥군주 출현!' : ''),
      this.boss ? '#ff6678' : '#ffda71', true)
  }
  spawn(boss = false) {
    const w = this.wave
    const poolIdx = (w * 2 + this.remaining * 3) % this.monsters.length
    const def = boss ? this.overlord : this.monsters[poolIdx]
    const hp = Math.round(boss ? 8600 * 2.85 ** ((w - 5) / 5) : 185 * 1.245 ** (w - 1) * def.hpMult)
    const baseTilesPerSec = 1.23 + Math.min(.22, w * .015)
    const speed = boss ? 118 : baseTilesPerSec * TILE_SIZE * def.speedMult
    const e = {def, boss, ...path(0), d:0, speed, hp, max:hp, state:'walk', age:Math.random(),
      stun:0, slow:0, vuln:0, burn:0, curse:0, bloodMark:0, bloodMarkTime:0, flash:0, joltX:0, joltY:0, roar:3.2, roarTiles:null}
    this.enemies.push(e)
    if (this.enemies.length > 60) this.result = '몬스터 한도 초과'
    return e
  }
  damage(u, e, amount, crit = false, heavy = false) {
    if (e.hp <= 0) return
    const isPhys = u.def.damageType === 'physical' || u.def.damageType === 'hybrid'
    const critMult = 1.8 + (isPhys ? 0.045 * this.levels.physical : 0)
    const n = Math.round(amount * (1 + e.vuln) * (crit ? critMult : 1))
    e.hp -= n
    e.flash = .065
    const force = (crit || heavy ? 7 : 4) / (distance(e, u) || 1)
    e.joltX = (e.x - u.x) * force
    e.joltY = (e.y - u.y) * force
    e.joltTime = .09
    if (!e.boss && (heavy || crit)) e.d = Math.max(0, e.d - (crit ? 6 : 3))
    if (crit && (n >= 70 || heavy || u.def.rank >= 1)) this.juice(40, 3.5, true)
    const color = crit ? '#ffda37' : u.def.damageType === 'hybrid' ? '#ff8aa8' : u.def.damageType === 'magic' ? '#98f4ff' : '#fff6de'
    this.effect('number', e, color, .66, {text:String(n), crit, x:e.x + Math.random() * 34 - 17, y:e.y - 28 - Math.random() * 14})
    if (e.hp > 0) return
    u.kills++
    this.kills++
    const bossGold = 120 + (this.wave >= 25 ? (this.wave - 20) * 4 : 0)
    const mobGold = this.wave >= 21 ? 6 + Math.min(3, Math.floor((this.wave - 21) / 10)) : (this.wave >= 11 ? 5 : 4)
    this.gold += e.boss ? bossGold : mobGold
    const gems = e.boss ? (this.wave >= 25 ? 7 : 5) : (this.kills % 12 === 0 || Math.random() < .035 ? 1 : 0)
    if (gems) {
      this.gems += gems
      this.effect('loot', e, '#68f9ff', 1.25, {text:'+' + gems})
    }
    animate(e, 'death')
    this.fallen.push(e)
    if (e.boss) {
      this.boss = null
      const tix = bossTickets(this.wave)
      this.tickets += tix
      this.juice(45, 6)
      this.notify('보스 처치!  +' + bossGold + 'G  +' + gems + '◆  +1성 티켓 ' + tix + '장', '#ffe284', true)
    }
  }
  impact(u, target, skill, scale = 1) {
    const d = u.def, id = d.id
    const melee = d.rangeType === 'melee'
    const heavy = id === 'oni_brawler' || id === 'dopo_club' || id === 'spiral_brawler' || id === 'armed_soratetsu'
    const pierce = ['sniper_elite', 'spear_veteran', 'hairpin_needle', 'scar_fighter', 'armed_rin'].includes(id)
    const extraSplash = skill && id === 'necro_scythe' ? 0.35 : 0
    const starAoEMult = skill ? 1 + .15 * u.stars : 1
    let radius = (skill ? (1.12 + Math.min(3.5, d.rank) * .31 + extraSplash) * starAoEMult
      : melee ? .92 : id === 'armed_rin' ? .85 : id === 'garm_claw' && u.selfBuff > 0 ? .85 : pierce ? .45 : 0) * TILE_SIZE
    if (skill && id === 'hakama_iaido') radius *= 0.52
    if (skill && id === 'armed_soratetsu') radius *= 0.78
    const power = this.stats(u, skill).atk * scale * (skill ? 2.35 + .35 * Math.min(4, d.rank) : 1)
    const angle = Math.atan2(target.y - u.y, target.x - u.x)
    const fxKey = skill ? d.skill : d.attack
    const meta = d.meta
    if (fxKey.endsWith('_slash')) {
      this.effect('sprite', target, meta.color, .24, {key:fxKey, angle, size:skill ? 132 : 90, core:meta.core})
    }
    if (!skill && id === 'armed_rin') {
      this.effect('muzzle_blast', target, '#ff9b39', .28, {core: '#7cf2ff'})
    }
    this.effect('sprite', target, meta.color, .18, {key:'impact_sparks', angle, size:48})
    if (skill) {
      this.effect('nova', target, meta.color, d.rank >= 3 ? .62 : .42, {size:radius})
      if (meta.style === 'rail_beam') {
        this.effect('rail_beam', u, meta.color, .34, {tx:target.x, ty:target.y - 12, core:meta.core, angle})
      } else if (meta.style === 'ult_armed_rin') {
        this.effect('ult_armed_rin', u, meta.color, .55, {tx:target.x, ty:target.y - 12, core:meta.core, angle})
      } else {
        const dur = meta.style === 'ult_necro' ? .95 : d.rank >= 3 ? .85 : .42
        this.effect(meta.style, target, meta.color, dur, {angle, size:radius, core:meta.core, ox:u.x, oy:u.y - 14})
      }
    }
    const dx = target.x - u.x, dy = (target.y - u.y) / PERSPECTIVE_Y
    const length = Math.hypot(dx, dy) || 1
    const pierceRange = id === 'scar_fighter' ? 2.85 : id === 'armed_rin' ? d.range + 1.2 : d.range + 0.8
    const pierceWidth = id === 'armed_rin' ? 48 : id === 'scar_fighter' ? 42 : 38
    const vampBond = id === 'furcoat_boss' && this.hasBond('vampire_friends')
    const pactBond = id === 'wolf_rubysword' && this.hasBond('blood_thorn_pact')
    const lineageCrit = id === 'cyansword_hero' && this.hasBond('blade_lineage') ? 0.15 : 0
    const echoC = id === 'pistol_girl' && this.hasBond('echo_partner') ? this.units.find(x => x.def.id === 'batwing_demon') : null
    for (const e of this.enemies) {
      if (e.hp <= 0) continue
      const ex = e.x - u.x, ey = (e.y - u.y) / PERSPECTIVE_Y
      const inLine = pierce && skill && worldDistance(u, e) < pierceRange * TILE_SIZE
        && ex * dx + ey * dy > 0
        && Math.abs(ex * dy - ey * dx) < length * pierceWidth
      if (worldDistance(target, e) > radius && !inLine) continue
      if (skill && id === 'armed_rin' && inLine) {
        this.effect('muzzle_blast', e, '#ff9b39', .38, {core: '#7cf2ff'})
      }
      if (d.damageType === 'debuffer' && !d.isBuffer) {
        const mult = (1 + .1 * this.levels.debuffer) * (skill ? 2 : 1) * (id === 'pink_flower' ? 1.25 : 1)
        const slowCap = id === 'pink_flower' ? .75 : .72
        const vulnCap = id === 'pink_flower' ? 1.65 : 1.5
        e.slow = Math.min(slowCap, e.slow + .13 * mult)
        e.vuln = Math.min(vulnCap, e.vuln + .18 * mult)
        e.curse = 4
      }
      if (skill && id === 'monk_whip') {
        e.slow = Math.max(e.slow, .45)
        e.curse = 3
      }
      if (!skill && id === 'blood_dress') {
        e.bloodMark = Math.min(3, (e.bloodMark || 0) + 1)
        e.bloodMarkTime = 7.0
        e.vuln = Math.max(e.vuln, e.bloodMark * 0.06)
        e.curse = Math.max(e.curse, 4)
      }
      if (id === 'spiral_brawler' && !skill && Math.random() < .12) {
        e.stun = Math.max(e.stun, .35 * (e.boss ? .42 : 1))
        animate(e, 'stun')
      }
      if ((heavy && (skill || (id !== 'spiral_brawler' && id !== 'armed_soratetsu' && Math.random() < .19)))
        || (skill && ((melee && id !== 'furcoat_boss') || id === 'redcoat_chain' || id === 'armed_wilson'))) {
        const dur = id === 'spiral_brawler' ? 1.20 : id === 'armed_soratetsu' ? 1.05 : heavy ? 1.45
          : id === 'armed_wilson' ? .85 : id === 'scar_fighter' ? .70 : .66
        e.stun = Math.max(e.stun, dur * (e.boss ? .42 : 1))
        animate(e, 'stun')
      }
      if (skill && ['gumiho_fire','rapier_flame'].includes(id)) {
        e.burn = 3
        e.caster = u
        e.fireCd = .5
      }
      const isExecute = skill && id === 'blackwing_angel' && e.hp < e.max * .30
      const execute = isExecute ? 2.2 : 1
      if (isExecute && e.hp > 0) this.effect('execute_mark', e, '#f5476c', .58)
      const physCritBonus = (d.damageType === 'physical' || d.damageType === 'hybrid')
        ? Math.min(0.24, 0.012 * this.levels.physical) : 0
      const baseCrit = id === 'armed_soratetsu' ? (skill ? 1.0 : .45)
        : id === 'hakama_iaido' ? (skill ? 1.0 : .38)
        : id === 'garm_claw' ? (u.selfBuff > 0 ? .37 : .15)
        : id === 'katana_master' ? .34 : id === 'armed_rin' ? .28 : id === 'armed_wilson' ? .26 : id === 'sniper_elite' ? .20
        : (u.selfBuff > 0 ? .32 : .12)
      const critChance = Math.min(1.0, baseCrit + lineageCrit + physCritBonus)
      const crit = Math.random() < critChance
      const bossMult = (skill && id === 'armed_soratetsu' && e.boss) ? 2.4
        : (skill && id === 'hakama_iaido' && e.boss) ? 2.0 : 1.0
      const vampMult = vampBond && (e.vuln > 0 || e.stun > 0) ? 1.35 : 1.0
      const hitDmg = power * (e === target || skill ? 1 : .62) * execute * bossMult * vampMult
      this.damage(u, e, hitDmg, crit, heavy || skill)
      if (pactBond && (e.vuln > 0 || e.slow > 0) && e.hp > 0) {
        if (e === target) this.effect('blood_detonate', e, '#ff2f5e', .34, {core: '#ffe0f1'})
        this.damage(u, e, hitDmg * 0.25, false, false)
      }
      if (echoC && e.hp > 0 && e === target) {
        this.damage(echoC, e, this.stats(echoC, false).atk * 0.35, false, false)
      }
    }
  }
  find(u) {
    let chosen = null
    const center = slot(u.index)
    for (const e of this.enemies) {
      if (e.hp <= 0 || (!u.def.globalRange && worldDistance(center, e) > u.def.range * TILE_SIZE)) continue
      if (e.boss) return e
      if (!chosen || e.d > chosen.d) chosen = e
    }
    return chosen
  }
  release(u, skill) {
    const e = u.target.hp > 0 ? u.target : this.find(u)
    if (!e) return
    const d = u.def, key = skill ? d.skill : d.attack
    if (skill) {
      u.mp = 0
      u.flash = .06
      const isHigh = d.rank >= 3
      if (isHigh) {
        this.juice(d.rank === 4 ? 50 : 45, d.rank === 4 ? 6.5 : 5.5)
        this.effect('ult_dim', {x:0, y:0}, d.meta.color, d.rank === 4 ? .30 : .26)
        this.onUlt(d, d.meta.title)
      }
      this.effect('cast_sigil', slot(u.index), d.meta.color, isHigh ? .68 : .40, {
        style: d.meta.style,
        rank: d.rank,
        label: d.rank >= 2 ? d.meta.title : ''
      })
      if (d.id === 'cyansword_hero' && this.hasBond('blade_lineage')) {
        u.mp = 25
      }
      if (d.id === 'pink_flower' && this.hasBond('blood_thorn_pact')) {
        for (const ally of this.units) {
          if (ally.def.id === 'wolf_rubysword') ally.mp = Math.min(100, ally.mp + 25)
        }
      }
      if (d.id === 'blonde_sword' && this.hasBond('paradox_self') && (this._paradoxCd || 0) <= 0) {
        this._paradoxCd = 1.8
        for (const cUnit of this.units.filter(x => x.def.id === 'batwing_demon')) {
          this.effect('dark_cleave', e, '#b474ff', .48, {core: '#f1e3ff'})
          const cDmg = this.stats(cUnit, true).atk * 1.80
          for (const foe of this.enemies) {
            if (foe.hp > 0 && worldDistance(e, foe) <= 1.25 * TILE_SIZE) this.damage(cUnit, foe, cDmg, false, true)
          }
        }
      }
      if (d.id === 'pistol_girl') {
        if (this.hasBond('back_to_back') && (this._b2bCd || 0) <= 0) {
          this._b2bCd = 1.6
          const clay = this.units.find(x => x.def.id === 'blonde_sword')
          if (clay) {
            this.effect('iaido_line', e, '#a8e6ff', .40, {core: '#ffffff', angle: Math.atan2(e.y - clay.y, e.x - clay.x)})
            const kDmg = this.stats(clay, true).atk * 1.60
            for (const foe of this.enemies) {
              if (foe.hp > 0 && worldDistance(e, foe) <= 1.15 * TILE_SIZE) {
                foe.stun = Math.max(foe.stun, .45 * (foe.boss ? .42 : 1))
                animate(foe, 'stun')
                this.damage(clay, foe, kDmg, false, true)
              }
            }
          }
        }
        if (this.hasBond('echo_partner')) {
          this._echoCount = (this._echoCount || 0) + 1
          if (this._echoCount >= 2) {
            this._echoCount = 0
            const cUnit = this.units.find(x => x.def.id === 'batwing_demon')
            if (cUnit) {
              this.effect('dark_cleave', e, '#b474ff', .50, {core: '#7cf2ff'})
              const cDmg = this.stats(cUnit, true).atk * 2.0
              for (const foe of this.enemies) {
                if (foe.hp > 0 && worldDistance(e, foe) <= 1.35 * TILE_SIZE) this.damage(cUnit, foe, cDmg, false, true)
              }
            }
          }
        }
      }
      if (d.id === 'suit_gunfu') {
        u.auraBoost = 3.0
        this.effect('merc_aura', slot(u.index), d.meta.color, .55, {size: 118, core: d.meta.core})
      } else if (d.id === 'whitewing_angel') {
        u.auraBoost = 4.0
        for (const ti of auraTiles(u.index, 'whitewing_angel')) {
          for (const ally of this.grid[ti]) {
            if (!(ally.selfBuff > 0)) ally.mp = Math.min(100, ally.mp + 20)
          }
        }
      } else if (d.id === 'furcoat_boss') {
        u.selfBuff = 6.0
        this.effect('vampire_awaken', slot(u.index), d.meta.color, .55, {size: 120, core: d.meta.core})
        return this.impact(u, e, true, 0.72)
      } else if (d.id === 'garm_claw') {
        u.selfBuff = 6.0
        this.effect('vampire_awaken', slot(u.index), d.meta.color, .60, {size: 132, core: d.meta.core})
        return this.impact(u, e, true, 1.0)
      } else if (d.id === 'blood_dress') {
        const marked = this.enemies.filter(a => a.hp > 0 && a.bloodMark > 0)
        if (marked.length) {
          const baseAtk = this.stats(u, true).atk
          const splashed = new Set()
          for (const m of marked) {
            const stacks = m.bloodMark
            const dmg = baseAtk * [0, 0.90, 1.25, 1.60][stacks] * (2.35 + .35 * d.rank)
            this.effect('blood_detonate', m, d.meta.color, .52, {size: 0.85 * TILE_SIZE, core: d.meta.core})
            m.slow = Math.max(m.slow, .35)
            m.vuln = Math.min(1.5, m.vuln + .28)
            m.curse = 4
            m.bloodMark = 0
            m.bloodMarkTime = 0
            this.damage(u, m, dmg, Math.random() < .18, true)
            for (const other of this.enemies) {
              if (other === m || other.hp <= 0 || splashed.has(other)) continue
              if (worldDistance(m, other) <= 0.85 * TILE_SIZE) {
                splashed.add(other)
                other.slow = Math.max(other.slow, .35)
                other.vuln = Math.min(1.5, other.vuln + .28)
                other.curse = 4
                this.damage(u, other, dmg * 0.5, false, false)
              }
            }
          }
          return
        }
      }
    } else if (!(u.selfBuff > 0)) {
      const buffs = this.buffsAt(u.index)
      const bonusMp = d.id === 'redcoat_chain' && this.hasBond('vampire_friends') && this.units.some(x => x.def.id === 'furcoat_boss' && x.selfBuff > 0) ? 6 : 0
      u.mp = Math.min(100, u.mp + (d.mpGain + 5 * u.stars + bonusMp) * buffs.mpMult)
    }
    if (key.endsWith('_slash')) return this.impact(u, e, skill)
    const count = skill ? volleys[d.id] || 1 : 1
    const targets = this.enemies.filter(a => a.hp > 0 && worldDistance(slot(u.index), a) <= d.range * TILE_SIZE)
    const bounces = d.id === 'armed_wilson' ? 2 : 0
    for (let i = 0; i < count; i++) {
      const firstTarget = i ? targets[i % targets.length] || e : e
      this.shots.push({x:u.x, y:u.y - 10, u, e:firstTarget,
        key:i ? d.attack : key, skill:skill && !i, delay:i * .08, volley:i > 0, age:0,
        bounces, hitSet: bounces ? new Set([firstTarget]) : null})
    }
  }
  projectile(s, dt) {
    if ((s.delay -= dt) > 0) return true
    if (s.e.hp <= 0) {
      s.e = this.find(s.u)
      if (!s.e) return false
    }
    const dx = s.e.x - s.x, dy = s.e.y - 12 - s.y
    const len = Math.hypot(dx, dy), travel = dt * 740
    s.angle = Math.atan2(dy, dx)
    if (!s.age && s.u.def.attack === 'sniper_bullet') {
      this.effect('sprite', s, null, .13, {key:'muzzle_flash', angle:s.angle, size:44})
    }
    s.age += dt
    if (len <= travel) {
      this.impact(s.u, s.e, s.skill, s.bounced ? .48 : s.volley ? .55 : 1)
      if (s.bounces > 0) {
        const nextE = this.enemies
          .filter(a => a.hp > 0 && a !== s.e && (!s.hitSet || !s.hitSet.has(a)) && worldDistance(s.e, a) <= 2.7 * TILE_SIZE)
          .sort((a, b) => worldDistance(s.e, a) - worldDistance(s.e, b))[0]
        if (nextE) {
          s.bounces--
          s.bounced = true
          s.skill = false
          s.hitSet?.add(nextE)
          s.x = s.e.x
          s.y = s.e.y - 12
          s.e = nextE
          return true
        }
      }
      return false
    }
    s.x += dx * travel / len
    s.y += dy * travel / len
    return true
  }
  tower(u, dt) {
    u.age += dt
    u.cd -= dt
    u.flash = Math.max(0, (u.flash || 0) - dt)
    u.selfBuff = Math.max(0, (u.selfBuff || 0) - dt)
    u.auraBoost = Math.max(0, (u.auraBoost || 0) - dt)
    if (u.stun > 0) {
      u.stun = Math.max(0, u.stun - dt)
      if (!u.stun) animate(u, u.motion ? 'walk' : 'idle')
      return
    }
    if (u.motion) {
      const m = u.motion
      m.age += dt
      const p = Math.min(m.age / m.duration, 1)
      u.face = Math.sign(m.end.x - m.x) || u.face
      u.x = m.x + (m.end.x - m.x) * p
      u.y = m.y + (m.end.y - m.y) * p
      if (p === 1) {
        u.motion = null
        animate(u, 'idle')
      }
      return
    }
    if (u.state === 'attack' || u.state === 'skill') {
      if (!u.fired && u.age >= .375 * u.cycle) {
        u.fired = true
        this.release(u, u.state === 'skill')
      }
      if (u.age < u.cycle) return
      animate(u, 'idle')
    }
    const skill = u.mp >= 100
    if (u.cd > 0 && !skill) return
    const target = this.find(u)
    if (!target) return
    u.target = target
    u.face = Math.sign(target.x - u.x) || u.face
    u.fired = false
    u.cd = skill ? 1 : this.stats(u).interval
    u.cycle = Math.min(1, u.cd)
    animate(u, skill ? 'skill' : 'attack')
  }

  monster(e, dt) {
    if (e.curse > 0 && (e.curse -= dt) <= 0) e.vuln = e.slow = 0
    if (e.bloodMarkTime > 0 && (e.bloodMarkTime -= dt) <= 0) e.bloodMark = 0
    if (e.burn > 0) {
      e.burn -= dt
      if ((e.fireCd -= dt) <= 0) {
        e.fireCd = .5
        this.damage(e.caster, e, this.stats(e.caster, true).atk * .25)
      }
      if (e.hp <= 0) return
    }
    if (e.stun > 0) {
      e.stun = Math.max(0, e.stun - dt)
      if (!e.stun) animate(e, 'walk')
    } else {
      e.d += e.speed * dt * (1 - e.slow * (e.boss ? .5 : 1))
      Object.assign(e, path(e.d))
    }
    if (!e.boss) return
    e.roar -= dt
    if (!e.roarTiles && e.roar <= 1.7) {
      const tiles = indices.filter(i => this.at(i))
        .sort((a, b) => worldDistance(e, slot(a)) - worldDistance(e, slot(b))).slice(0, this.wave >= 10 ? 3 : 2)
      if (!tiles.length) {
        e.roar = 4
        return
      }
      e.roarTiles = tiles
      this.notify('보스 포효 임박!', '#ff837b')
    }
    if (e.roar <= 0) {
      for (const index of e.roarTiles) {
        for (const u of this.grid[index]) {
          if (u.def.stunImmune) {
            u.mp = Math.min(100, u.mp + 25)
            this.effect('number', u, '#ff9bd1', .85, {text:'IMMUNE!', crit:false, x:u.x, y:u.y - 36})
            continue
          }
          u.stun = 1.6
          animate(u, 'stun')
        }
      }
      e.roarTiles = null
      e.roar = 9
      this.effect('roar', e, '#ff304f', .62, {size:330})
      this.juice(45, 6)
    }
  }
  step(dt) {
    if (this.result) return
    this.time += dt
    this._paradoxCd = Math.max(0, (this._paradoxCd || 0) - dt)
    this._b2bCd = Math.max(0, (this._b2bCd || 0) - dt)
    this.effects = this.effects.filter(f => (f.age += dt) < f.duration)
    for (const e of [...this.fallen, ...this.enemies]) {
      e.age += dt
      e.flash = Math.max(0, e.flash - dt)
      if (e.joltTime > 0) {
        const decay = Math.max(0, 1 - dt / e.joltTime) ** 2
        e.joltX *= decay
        e.joltY *= decay
        e.joltTime -= dt
      }
    }
    this.fallen = this.fallen.filter(e => e.age < .95)
    if (this.wave) {
      this.waveTime -= dt
      if (this.boss && (this.bossTime -= dt) <= 0) {
        this.result = '보스 제한 시간 초과'
        return
      }
      if (this.remaining && (this.spawnCd -= dt) <= 0) {
        this.spawn()
        this.remaining--
        this.spawnCd = 17 / (14 + this.wave)
        if (this.result) return
      }
    }
    for (const squad of this.grid) for (const u of squad) this.tower(u, dt)
    this.shots = this.shots.filter(s => this.projectile(s, dt))
    for (const e of this.enemies) if (e.hp > 0) this.monster(e, dt)
    this.enemies = this.enemies.filter(e => e.hp > 0)
    if (!this.wave || this.remaining || this.boss) return
    if (!this.endless && this.wave === 20) {
      if (!this.enemies.length) this.result = 'victory'
      return
    }
    if (!this.enemies.length) this.waveTime = Math.min(3, this.waveTime)
    if (this.waveTime <= 0) this.next()
  }
}
