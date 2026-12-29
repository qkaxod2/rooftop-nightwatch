import { TILE_SIZE, PERSPECTIVE_Y, clampToDeck, memberOffset, roamSpawnPos, path, distance, worldDistance } from './arena.js'

export const AURA_RADIUS = { suit_gunfu: 1.55, whitewing_angel: 1.95, makina_drone: 2.20, jamiel_s: 2.05, trie_cat: 2.05, freya_oracle: 2.15, ludia_fortune: 2.05, zirnitra_mage: 2.15 }
export const ROAM_SPEED = { melee: 225, mid: 195, ranged: 165 }
export const FINAL_WAVE = 60
const EMPTY_ARRAY = Object.freeze([])
const BASE_BUFFS = Object.freeze({ atkMult: 1, spdAdd: 0, mpMult: 1, rangeAdd: 0, mpRegen: 0, critAdd: 0, skillMult: 1 })

export const ranks = ['일반', '희귀', '영웅', '전설', '무장']
export const borders = ['#d2e3f1', '#62c5ff', '#d692ff', '#ffd452', '#ff3d7f']
export const types = {physical:'물리', magic:'마법', debuffer:'디버프', hybrid:'물/마'}
export const ranges = {melee:'근거리', mid:'중거리', ranged:'원거리'}
export const REROLL_COST = 3
export const PICK_COST = 50
export const RARE_PICK_COST = 150
export function bossTickets(wave) {
  return wave <= 10 ? 1 : wave <= 15 ? 2 : wave <= 25 ? 3 : wave <= 35 ? 4 : wave <= 45 ? 5 : 6
}
export function bossRareTickets(wave) {
  return wave <= 15 ? 1 : wave <= 35 ? 2 : 3
}
export const ARMED_FUSIONS = [
  { id: 'armed_soratetsu', parts: [['katana_master', 3], ['hakama_iaido', 1]], gold: 0, gems: 0, inheritFrom: 'hakama_iaido', title: '신기합일',
    awakenDonors: [{ id: 'hakama_iaido', need: 1, gems: 0 }, { id: 'katana_master', need: 3, gems: 3 }],
    awakenHint: '시노 1기(무료·자동각성) 또는 소라테츠×3+3◆' },
  { id: 'armed_rin', parts: [['sniper_elite', 3], ['cloak_rifle', 3]], gold: 180, gems: 6, inheritFrom: '', title: '마탄 자미엘 동화',
    awakenDonors: [{ id: 'sniper_elite', need: 3, gems: 3 }, { id: 'cloak_rifle', need: 3, gems: 3 }],
    awakenHint: '린×3 또는 자미엘×3 + 3◆ (또는 동일 무장)' },
  { id: 'armed_wilson', parts: [['blonde_kunai', 3], ['kunoichi', 3]], gold: 240, gems: 8, inheritFrom: '', title: '천영 키라 동화',
    awakenDonors: [{ id: 'kunoichi', need: 3, gems: 3 }, { id: 'blonde_kunai', need: 3, gems: 3 }],
    awakenHint: '키라×3 또는 윌슨×3 + 3◆ (또는 동일 무장)' },
  { id: 'armed_seoyeon', parts: [['seoyeon_sniper', 1], ['jamiel_s', 1]], gold: 0, gems: 0, inheritFrom: 'seoyeon_sniper', title: '마탄격발-자미엘',
    awakenDonors: [{ id: 'seoyeon_sniper', need: 1, gems: 0 }, { id: 'jamiel_s', need: 1, gems: 3 }],
    awakenHint: '유서연 1기(무료·자동각성) 또는 자미엘S+3◆' }
]
export const BONDS = [
  { id: 'vampire_friends', name: '진조의 벗', relation: '진조 친구', members: [['furcoat_boss', 1], ['redcoat_chain', 1]],
    desc: '엘리리프 약화·기절 적에게 미르칼라 +35%(보관 시 상시 +20%) · 엘리리프 공속 +25% & MP +6' },
  { id: 'blood_thorn_pact', name: '피와 가시의 계약', relation: '계약자', members: [['wolf_rubysword', 1], ['pink_flower', 1]],
    desc: '저주 적에게 하디 타격 시 25% 진홍 폭발 · 바르테스 스킬 시 MP +25 (보관 시 3타마다 저주)' },
  { id: 'back_to_back', name: '백투백 파트너', relation: '파트너', members: [['blonde_sword', 3], ['pistol_girl', 3]],
    desc: '양쪽 공격력 +35% · 공속 +28% · 스킬 시 상대 환영 추격 연계 (보관 상태 발동)' },
  { id: 'blade_lineage', name: '검의 계승', relation: '부녀', members: [['blonde_sword', 3], ['cyansword_hero', 1]],
    desc: '리베르 피해 +22% · 치명 +15% · 스킬 시 MP +25 반환 / 클레이 공격력 +50%' },
  { id: 'paradox_self', name: '패러독스', relation: '동일인물', members: [['blonde_sword', 3], ['batwing_demon', 1]],
    desc: 'C +25% · 클레이 +45% · 스킬 시 상대 암흑/회전 일섬 복제 연계 (보관 상태 발동)' },
  { id: 'echo_partner', name: '잔향의 파트너', relation: '파트너', members: [['batwing_demon', 1], ['pistol_girl', 3]],
    desc: '오티나 탄환에 C 35% 합산 · 오티나 2스킬마다 C 참격 (보관 시 C 스킬에 오티나 더블탭)' },
  { id: 'master_maid', name: '주종의 서약', relation: '주종', members: [['maya_noble', 1], ['niya_maid', 1]],
    desc: '니야 방깎 적에게 마야 +30%·치명 +15%(보관 시 상시 +18%) · 마야 스킬 시 니야 MP +20' },
  { id: 'chrono_reaper', name: '시간과 죽음의 연인', relation: '연인', members: [['kairos_chrono', 1], ['necro_scythe', 1]],
    desc: '카이로스 둔화 적에게 에피스티나 +28% · 카이로스 공속 +22% & 스킬 시 에피스티나 MP +12' },
  { id: 'cat_and_master', name: '고양이와 주인', relation: '주인과 고양이', members: [['freya_oracle', 1], ['trie_cat', 1]],
    desc: '트리에 버프 오라 효율 +40% · 프레이야 공격력 +25% & MP 충전 +20% (보관 상태 발동)' },
  { id: 'knight_order', name: '기사연합', relation: '기사연합', members: [['blonde_sword', 3], ['cyansword_hero', 1], ['rapier_flame', 1], ['maya_noble', 1]],
    desc: '클레이·리베르·플레어·마야 전원 공격력 +20% · 공속 +15% · 치명 +12% (보관 상태 발동)' },
  { id: 'fox_tsundere', name: '여우의 츤데레', relation: '츤데레', members: [['gumiho_fire', 1], ['shun_wraith', 1]],
    desc: '슌 약화·기절 적에게 아마츠키 +32%·화상 +30%(보관 시 +18%) · 아마츠키 스킬 시 슌 MP +18·공속 +20%' },
  { id: 'old_comrades', name: '오랜 전우', relation: '오랜 동료', members: [['makina_drone', 1], ['poncho_recon', 1]],
    desc: '마키나 공격력 +22%·사거리 오라 +0.30 · 헤카테 공속 +30%·치명 +18% (보관 상태 발동)' },
  { id: 'hound_and_beauty', name: '사냥개와 미녀 (자칭)', relation: '사냥개와 미녀', members: [['garm_claw', 1], ['violetta_bar', 1]],
    desc: '비올레타 전맵 공속 오라 +18%→+26% · 가름 공격력 +24% & 광폭 지속 +1.5초 (보관 상태 발동)' },
  { id: 'demon_mother_daughter', name: '심연의 악마 모녀', relation: '악마 모녀', members: [['lilith_queen', 1], ['lilim_clone', 1]],
    desc: '릴리스 기절 적에게 릴림 +38%·치명 +15% · 릴림 자가복제 필요 스킬 15→12회 · 릴리스 MP 충전 +18%' },
  { id: 'astral_party', name: '성좌의 방랑 파티', relation: '파티원들', members: [['ludia_fortune', 1], ['kairos_chrono', 1], ['necro_scythe', 1]],
    desc: '루디아 점괘 주기 5→4스테이지 · 파티 전원 공격력 +16% · 공속 +12% (보관 상태 발동)' },
  { id: 'asgard_calamity', name: '아스가르드의 종말수', relation: '아스가르드의 재앙', members: [['rayon_wolf', 1], ['garm_claw', 1]],
    desc: '레이온 공격력 +35% · 치명 +20% · 가름 공속 +25% · 공격력 +18% (보관 상태 발동)' },
  { id: 'angels_of_death', name: '종언의 쌍익 사신', relation: '죽음의 천사들', members: [['samael_reaper', 1], ['blackwing_angel', 1]],
    desc: '사마엘 저체력 약화 기준 45%→50%·받피증 +25% · 에리얼 처형 기준 35%→42%·공격력 +24%' },
  { id: 'heavenly_emissaries', name: '천계의 삼대 대사자', relation: '하늘의 대사자들', members: [['samael_reaper', 1], ['blackwing_angel', 1], ['whitewing_angel', 1]],
    desc: '사마엘·에리얼·가브리엘 전원 공격력 +25% · 스킬 피해 +22% · 가브리엘 MP 오라 +20%' }
]
export const RECIPES = [
  ['cyansword_hero',  'batwing_demon',  'blonde_sword',   'pistol_girl'],   // 영웅1·일반2 (클레이 패밀리·파트너)
  ['wolf_rubysword',  'furcoat_boss',   'spear_veteran',  'dagger_rider'],  // 영웅1·희귀1·일반1 (진홍·야수·사냥꾼)
  ['gumiho_fire',     'rapier_flame',   'hairpin_needle', 'oni_brawler'],   // 영웅1·희귀2 (화염·동양 비녀·도깨비)
  ['pink_flower',     'mint_butterfly', 'oni_brawler',    'monk_whip'],     // 영웅1·희귀1·일반1 (나비·악마·가시채찍)
  ['necro_scythe',    'dopo_club',      'redcoat_chain',  'poncho_recon'],  // 영웅2·희귀1 (저승사자·혈쇄·명계 헤카테)
  ['blackwing_angel', 'batwing_demon',  'dopo_club',      'suit_gunfu'],    // 영웅2·일반1 (검은날개·저승사자·정장수트)
  ['whitewing_angel', 'spiral_brawler', 'scar_fighter',   'suit_gunfu'],    // 희귀2·일반1 (하늘·빛·오라버퍼)
  ['hakama_iaido',    'hairpin_needle', 'spear_veteran',  'blonde_sword'],  // 희귀2·일반1 (일본풍·무인·검술)
  ['garm_claw',       'furcoat_boss',   'blood_dress',    'dagger_rider'],  // 영웅2·일반1 (물리혈광·마법혈흔·사냥꾼)
  ['makina_drone',    'elysia_draw',    'poncho_recon',   'suit_gunfu'],    // 영웅1·희귀1·일반1 (드론·퀵드로우·전술)
  ['shun_wraith',     'dopo_club',      'spiral_brawler', 'niya_maid'],     // 영웅1·희귀2 (망령군주·강기절·방깎)
  ['seoyeon_sniper',  'samuel_hybrid',  'ryang_glaive',   'pistol_girl'],   // 영웅2·일반1 (보스저격·단죄·청룡)
  ['kairos_chrono',   'maya_noble',     'trie_cat',       'dagger_rider'],  // 영웅1·희귀1·일반1 (시간조작·기사연합·고양이)
  ['freya_oracle',    'rapier_flame',   'trie_cat',       'monk_whip'],     // 영웅1·희귀1·일반1 (여명·화염·고양이)
  ['ludia_fortune',   'rene_blade',     'trie_cat',       'pistol_girl'],   // 영웅1·희귀1·일반1 (점괘·전속전진·오티나)
  ['lilith_queen',    'lilim_clone',    'rayon_wolf',     'batwing_demon'], // 영웅2·희귀1 (악마 모녀·늑대·C)
  ['samael_reaper',   'elysia_draw',    'xiaoyang_dragon','dagger_rider'],  // 영웅1·희귀2 (사신·퀵드로우·샤오양)
  ['zirnitra_mage',   'maya_noble',     'rene_blade',     'xiaoyang_dragon'] // 영웅2·희귀1 (대마도사·마야·르네·샤오양)
].map(([id, ...ingredients]) => ({id, ingredients}))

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
  gumiho_fire: ['평타 소형 폭발 · 스킬 여우불 3발로 화상 폭격.', 'fox_fireball', 'fox_fireball_large'],
  pink_flower: ['저주로 이동 속도를 낮추고 받는 피해를 높인다.', 'curse_butterfly', 'hex_curse_mark'],
  necro_scythe: ['평타 폭발 · 스킬 중심부 1.28배 거대 해골 폭격.', 'necro_skull_orb', 'necro_skull_large'],
  blackwing_angel: ['평타 참격 · 체력 35% 미만 처형 2.2배 · 보스 스킬 +20%.', 'violet_hex_slash'],
  suit_gunfu: ['주변 반경 아군 공속 +10/16/24%. 스킬 시 3초 +15%.', 'sniper_bullet'],
  scar_fighter: ['전방 직선 2.4타일을 관통하는 빛펀치로 기절시킨다.', 'golden_slash'],
  spiral_brawler: ['낙뢰를 내려 주변 적을 오래 강기절시킨다.', 'cyan_slash'],
  blood_dress: ['평타 혈흔(최대 3) → 스킬 시 범위 무관 일제 기폭+디버프.', 'crimson_slash'],
  furcoat_boss: ['스턴 완전 면역(피격 시 MP+25). 스킬 시 6초 자버프.', 'crimson_slash'],
  whitewing_angel: ['주변 반경 아군 딜+24%·MP+35%. 스킬 시 MP+20 충전.', 'golden_slash'],
  hakama_iaido: ['치명 38%. 스킬 3연 발도 확정 치명 · 보스 피해 2배.', 'cyan_slash'],
  garm_claw: ['물리·마법 강화 동시 적용 & 맵 전체 평타. 스킬 시 6초 광폭 자버프.', 'crimson_slash'],
  armed_soratetsu: ['치명 45%. 스킬 3연 발도 확정 치명 · 보스 2.4배 · 강기절.', 'cyan_slash'],
  armed_rin: ['평타 마탄 폭발. 스킬 직선 전열 관통 + 적중마다 연쇄 폭발.', 'sniper_bullet', 'sniper_pierce_beam'],
  armed_wilson: ['평타 비표 2회 도탄. 스킬 5연 도탄 비표 폭풍 + 일제 기절.', 'spinning_kunai_alt'],
  niya_maid: ['평타 방깎 +12% · 스킬 가사정리 광역 방깎 +30% 및 기절.', 'crimson_slash'],
  ryang_glaive: ['청룡 언월도 강기절 · 스킬 보스 피해 1.75배 및 광역 강기절.', 'cyan_slash'],
  makina_drone: ['맵 전체 물리 폭발 & 주변 아군 사거리 +0.55(+0.45) 오라 · 3연 드론 폭격.', 'sniper_bullet'],
  samuel_hybrid: ['물리·마법 강화 동시 적용. 스킬 3연속 단죄 복합 폭격.', 'sniper_bullet'],
  shun_wraith: ['망령군주 소환 · 평타 광역 약화 · 스킬 광역 강기절 및 대형 디버프.', 'necro_skull_orb', 'necro_skull_large'],
  elysia_draw: ['평타 2연발 멀티 퀵드로우 · 스킬 6연속 고치명 난사.', 'sniper_bullet'],
  seoyeon_sniper: ['보스 우선 마법 저격(평타 1.25배) · 스킬 직선 관통 & 보스 1.95배.', 'sniper_bullet', 'sniper_pierce_beam'],
  armed_seoyeon: ['보스 저격(1.35배) · 스킬 전열 관통 2.35배 + 방깎·둔화.', 'sniper_bullet', 'sniper_pierce_beam'],
  jamiel_s: ['공격 없음 · 주변 아군 상시 MP 충전·쿨감 오라 · 스킬 마탄공급(+18 MP).', 'sniper_bullet'],
  maya_noble: ['스턴 완전 면역 · 대검 광역 기절 누킹.', 'violet_hex_slash'],
  kairos_chrono: ['물/마 통합 · 광역 둔화 · 본인 스킬 20회마다 타이머 1초 정지.', 'golden_slash'],
  trie_cat: ['공격 없음 · 주변 아군 공격력·치명·공속 버프 토템 · 스킬 야옹.', 'sniper_bullet'],
  freya_oracle: ['황금창 광역 마법 타격 & 주변 아군 딜·스킬 증폭 오라.', 'golden_slash'],
  rayon_wolf: ['근접 물리 순수딜러 · 스킬로 적을 강하게 밀쳐낸다.', 'crimson_slash'],
  ludia_fortune: ['주변 아군 공+12% 오라 · 5스테이지마다 [점괘] 1회 충전 (루디아 직접 타로 뽑기 · 99% 대길 / 1% 당황 & 3초 닭 대참사!).', 'necro_skull_orb'],
  rene_blade: ['맵 전체 물리 사격 · 스킬 발동 시 5초간 공속 +65% 고속 자버프.', 'sniper_bullet'],
  lilith_queen: ['진홍 마법 광역 타격 · 스킬 발동 시 넓은 범위를 강하게 기절시킨다.', 'violet_hex_slash'],
  lilim_clone: ['근접 물리 딜러 · 스킬 15회 발동마다 본인을 1기 자가복제 소환!', 'crimson_slash'],
  violetta_bar: ['최대 1기 보유 · 합성/조합/스킬 없음 · 배치 시 범위 무관 전맵 아군 공속 +18% 오라!', 'sniper_bullet'],
  samael_reaper: ['사신의 약화 · 체력 45% 미만 딸피 적에게 대폭 받피증(+115%↑) 및 처형 증폭.', 'necro_skull_orb', 'necro_skull_large'],
  xiaoyang_dragon: ['물리·마법 복합 근접 딜러 · 평타/스킬 방깎 · 초절맹룡살격난타!', 'crimson_slash'],
  zirnitra_mage: ['고유 게이지 16초 고정 충전(외부 MP 무효) · 발동 시 4초간 전맵 마딜 ×1.50 · 물/마 ×1.25!', 'fox_fireball', 'fox_fireball_large']
}
const volleys = {pistol_girl:3, poncho_recon:4, kunoichi:5, hairpin_needle:5, gumiho_fire:3, suit_gunfu:2, armed_wilson:5, makina_drone:3, samuel_hybrid:3, elysia_draw:6}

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
  armed_wilson:    { style: 'ult_armed_wilson', color: '#d97aff', core: '#fff4d8', title: '천영비도 · 키라', echoId: 'kunoichi' },
  niya_maid:       { style: 'x_slash',           color: '#ff6b9d', core: '#fff0f6', title: '가사정리' },
  ryang_glaive:    { style: 'dragon_slam',       color: '#4de8ff', core: '#ffffff', title: '천룡추락' },
  makina_drone:    { style: 'ult_makina',        color: '#3be8ff', core: '#e8ffff', title: '전술드론 전개' },
  samuel_hybrid:   { style: 'dual_judge',        color: '#ff5277', core: '#8cf2ff', title: '죄를 세어라' },
  shun_wraith:     { style: 'ult_shun',          color: '#a35cff', core: '#5effc2', title: '망령질주' },
  elysia_draw:     { style: 'quickdraw_fan',     color: '#ffe26a', core: '#ffffff', title: 'DRAW.' },
  seoyeon_sniper:  { style: 'ult_seoyeon',       color: '#8e7aff', core: '#e8e4ff', title: '영혼포착' },
  armed_seoyeon:   { style: 'ult_armed_seoyeon', color: '#b870ff', core: '#7cf2ff', title: '마탄격발-자미엘', echoId: 'jamiel_s' },
  jamiel_s:        { style: 'jamiel_pulse',      color: '#b870ff', core: '#7cf2ff', title: '마탄공급' },
  maya_noble:      { style: 'maya_slam',         color: '#b870ff', core: '#ffe680', title: '이거나 먹으시와요' },
  kairos_chrono:   { style: 'ult_kairos',        color: '#ffae38', core: '#7cf2ff', title: '시간조작' },
  trie_cat:        { style: 'trie_meow',         color: '#7effb2', core: '#fff4b8', title: '야옹' },
  freya_oracle:    { style: 'ult_freya',         color: '#ffd84d', core: '#8aff70', title: '여명의 성창' },
  rayon_wolf:      { style: 'wolf_knockback',    color: '#ff8b3d', core: '#fff2cc', title: '저리 꺼져!' },
  ludia_fortune:   { style: 'ult_ludia',         color: '#64f0d8', core: '#ffe885', title: '아스트랄 포츈' },
  rene_blade:      { style: 'rene_rush',         color: '#4de8ff', core: '#ffffff', title: '전속전진' },
  lilith_queen:    { style: 'ult_lilith',        color: '#e0367c', core: '#ffd6eb', title: '건방지긴' },
  lilim_clone:     { style: 'lilim_pop',         color: '#ff7ad9', core: '#fff0fa', title: '나도 끼어야지!' },
  violetta_bar:    { style: 'violetta_aura',     color: '#ff8ad4', core: '#ffe6f7', title: '스페셜 라운지' },
  samael_reaper:   { style: 'ult_samael',        color: '#52c4ff', core: '#e0f7ff', title: '위스퍼링 페일 라이더' },
  xiaoyang_dragon: { style: 'dragon_flurry',     color: '#ff3b3b', core: '#ffe066', title: '超絶猛龍殺撃乱打', kanjiFont: true },
  zirnitra_mage:   { style: 'ult_zirnitra',      color: '#38e8ff', core: '#ffffff', title: '가르치는건 익숙해' }
}
const pick = list => list[Math.floor(Math.random() * list.length)]
const sumKills = list => list.reduce((n, u) => n + u.kills, 0)

export function prepare(data) {
  return data.map((d, i) => {
    const rank = ['common','rare','epic','legendary','armed'].indexOf(d.tier)
    const delay = [1.34,1.28,1.58,1.42,1.26,1.5][i % 6]
    const power = {melee:31, mid:29, ranged:27}[d.rangeType] * [1,2.35,5.4,13.5,22.5][rank]
    const range = {sniper_elite:4.20, spear_veteran:2.55, gumiho_fire:3.55,
      whitewing_angel:3.30, cyansword_hero:1.90, wolf_rubysword:2.55, hakama_iaido:2.55,
      blood_dress:2.60, spiral_brawler:2.25, furcoat_boss:1.75, scar_fighter:1.75,
      garm_claw:12.0, armed_soratetsu:2.75, armed_rin:4.60, armed_wilson:2.75,
      niya_maid:1.75, ryang_glaive:2.45, makina_drone:12.0, samuel_hybrid:2.35,
      shun_wraith:2.70, elysia_draw:3.40, seoyeon_sniper:4.20, armed_seoyeon:4.80,
      jamiel_s:2.05, maya_noble:1.85, kairos_chrono:2.15, trie_cat:2.05, freya_oracle:2.85,
      rayon_wolf:1.70, ludia_fortune:3.25, rene_blade:12.0, lilith_queen:2.65,
      lilim_clone:1.95, violetta_bar:12.0, samael_reaper:3.35, xiaoyang_dragon:1.90, zirnitra_mage:3.10}[d.id]
      || {melee:1.65, mid:2.35, ranged:3.25}[d.rangeType]
    const [description, attack, skill = attack] = abilities[d.id]
    const base = (d.id === 'jamiel_s' || d.id === 'trie_cat' || d.id === 'violetta_bar')
      ? 0
      : (d.id === 'garm_claw' || d.id === 'makina_drone')
      ? Math.round(27 * 13.5 * delay)
      : d.id === 'rene_blade'
      ? Math.round(28 * 5.4 * delay)
      : d.id === 'ludia_fortune'
      ? Math.round(power * delay * 0.72)
      : d.id === 'zirnitra_mage'
      ? Math.round(power * delay * 0.70)
      : Math.round(power * delay * (d.damageType === 'debuffer' ? .78 : 1))
    const meta = SKILL_META[d.id] || { style: 'iaido_line', color: '#7cf2ff', core: '#ffffff', title: '스킬' }
    const heavyStun = d.id === 'oni_brawler' || d.id === 'dopo_club' || d.id === 'spiral_brawler' || d.id === 'armed_soratetsu' || d.id === 'ryang_glaive' || d.id === 'shun_wraith' || d.id === 'lilith_queen'
    const isStunner = (d.rangeType === 'melee' && !['furcoat_boss', 'rayon_wolf', 'lilim_clone', 'xiaoyang_dragon'].includes(d.id)) || d.id === 'redcoat_chain' || d.id === 'spiral_brawler' || d.id === 'armed_soratetsu' || d.id === 'armed_wilson' || d.id === 'ryang_glaive' || d.id === 'shun_wraith' || d.id === 'lilith_queen'
    const isBuffer = ['suit_gunfu', 'whitewing_angel', 'makina_drone', 'jamiel_s', 'trie_cat', 'freya_oracle', 'ludia_fortune', 'violetta_bar', 'zirnitra_mage'].includes(d.id)
    const isDebuffer = (d.damageType === 'debuffer' && !isBuffer) || ['monk_whip', 'blood_dress', 'niya_maid', 'shun_wraith', 'armed_seoyeon', 'kairos_chrono', 'samael_reaper', 'xiaoyang_dragon'].includes(d.id)
    const stunImmune = d.id === 'furcoat_boss' || d.id === 'maya_noble'
    const globalRange = d.id === 'garm_claw' || d.id === 'makina_drone' || d.id === 'rene_blade' || d.id === 'violetta_bar'
    const noAttack = d.id === 'jamiel_s' || d.id === 'trie_cat' || d.id === 'violetta_bar'
    const noSkill = d.id === 'violetta_bar'
    const uniqueCap = d.id === 'violetta_bar'
    const noMerge = d.id === 'violetta_bar'
    const isolatedMp = d.id === 'zirnitra_mage'
    const isHybrid = d.damageType === 'hybrid'
    const isArmed = rank === 4
    const baseMp = d.rangeType === 'melee' ? 21 : d.rangeType === 'mid' ? 19 : 18
    const mpBonus = d.id === 'necro_scythe' ? 2 : 0
    const mpGain = (d.id === 'violetta_bar' || d.id === 'zirnitra_mage') ? 0 : d.id === 'ludia_fortune' ? 18 : baseMp + (i * 3 % 7) + mpBonus
    return {...d, rank, range, delay, base, mpGain, description, attack, skill, meta, heavyStun, isStunner, isDebuffer, isBuffer, stunImmune, globalRange, noAttack, noSkill, uniqueCap, noMerge, isolatedMp, isHybrid, isArmed}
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
    this.squads = []
    this.bench = []
    this.selectedUid = 0
    this.selectedUids = new Set()
    this.holdAll = false
    this._nextUid = 1
    this.enemies = []
    this.fallen = []
    this.effects = []
    this.shots = []
    this.gold = 135
    this.gems = 5
    this.tickets = 0
    this.rareTickets = 0
    this.cost = 20
    this.levels = {physical:0, magic:0, debuffer:0}
    this.time = this.wave = this.remaining = this.kills = 0
    this.timeFreeze = 0
    this.boss = null
    this.endless = false
    this.autoMerge = false
    this.autoAwaken = false
    this.result = ''
    this._paradoxCd = 0
    this._b2bCd = 0
    this._echoCd = 0
    this._echoCount = 0
    this._hadiHits = 0
    this.fortuneWaveProgress = 0
    this.fortuneCharges = 0
    this._ludiaPlaced = false
    this.tarotEvent = null
    this.chickenTime = 0
    this.fortuneBuffTime = 0
    this.fortuneAtkBonus = 0
    this.fortuneSpdBonus = 0
    this.zirnitraMp = 0
    this.magicSurgeTime = 0
    this.magicSurgeCooldown = 0
    this._rosterDirty = true
    this._roster = null
    this._buffCache = new Map()
    const starts = [
      ['blonde_sword', roamSpawnPos(0)],
      ['blonde_sword', roamSpawnPos(0)],
      ['batwing_demon', roamSpawnPos(2)],
      ['katana_master', roamSpawnPos(1)],
      ['spear_veteran', roamSpawnPos(3)]
    ]
    for (const [id, pos] of starts) this.place(this.byId[id], pos, true)
  }

  // ---- Roster/Bond/Buff Caches ----
  markRosterDirty() {
    this._rosterDirty = true
    this._buffCache.clear()
  }
  invalidateBuffs() {
    this._buffCache.clear()
  }
  clearAllUnits() {
    this.squads = []
    this.bench = []
    this.selectedUid = 0
    this.selectedUids = new Set()
    this.markRosterDirty()
  }
  _syncRoster() {
    if (!this._rosterDirty && this._roster) return this._roster
    const allSquads = [...this.squads, ...this.bench]
    const fieldUnits = []
    const allUnits = []
    const countById = new Map()
    const fullSquadIds = new Set()
    const fieldAuraSquads = []
    let hasFieldVioletta = false
    for (const s of this.squads) {
      if (s.members.length > 0) {
        if (s.def.id === 'violetta_bar') hasFieldVioletta = true
        if (AURA_RADIUS[s.def.id]) fieldAuraSquads.push(s)
        if (s.members.length === 3) fullSquadIds.add(s.def.id)
        countById.set(s.def.id, (countById.get(s.def.id) || 0) + s.members.length)
        for (const u of s.members) {
          fieldUnits.push(u)
          allUnits.push(u)
        }
      }
    }
    for (const s of this.bench) {
      if (s.members.length > 0) {
        if (s.members.length === 3) fullSquadIds.add(s.def.id)
        countById.set(s.def.id, (countById.get(s.def.id) || 0) + s.members.length)
        for (const u of s.members) allUnits.push(u)
      }
    }
    const activeBonds = BONDS.filter(b =>
      b.members.every(([id, need]) => need === 3 ? fullSquadIds.has(id) : (countById.get(id) || 0) >= need)
    )
    const activeBondIds = new Set(activeBonds.map(b => b.id))
    const bondsBySquad = new Map()
    for (const s of allSquads) {
      if (!s.members.length) continue
      const uid = s.def.id, n = s.members.length
      const matched = activeBonds.filter(b => b.members.some(([id, need]) => id === uid && n >= need))
      if (matched.length) bondsBySquad.set(s, matched)
    }
    this._roster = {
      allSquads,
      fieldUnits,
      allUnits,
      countById,
      fullSquadIds,
      fieldAuraSquads,
      hasFieldVioletta,
      activeBonds,
      activeBondIds,
      bondsBySquad
    }
    this._rosterDirty = false
    return this._roster
  }

  // ---- Accessors ----
  get units() { return this._syncRoster().fieldUnits }
  allSquads() { return this._syncRoster().allSquads }
  allUnits() { return this._syncRoster().allUnits }
  selectedSquad() {
    if (!this.selectedUid) return null
    return this.allSquads().find(s => s.uid === this.selectedUid) || null
  }
  selectedFieldSquads() {
    return this.squads.filter(s => this.selectedUids.has(s.uid))
  }
  setSelection(uids) {
    const valid = new Set(this.allSquads().map(s => s.uid))
    const list = uids instanceof Set ? [...uids] : Array.isArray(uids) ? uids : (uids ? [uids] : [])
    const next = list.filter(id => valid.has(id))
    this.selectedUids = new Set(next)
    this.selectedUid = next[0] || 0
    return next
  }
  toggleSelectUid(uid) {
    const s = this.squads.find(q => q.uid === uid)
    if (!s) return []
    const fieldSet = new Set(this.squads.map(q => q.uid))
    for (const id of [...this.selectedUids]) {
      if (!fieldSet.has(id)) this.selectedUids.delete(id)
    }
    if (this.selectedUids.has(uid)) this.selectedUids.delete(uid)
    else this.selectedUids.add(uid)
    this.selectedUid = [...this.selectedUids][0] || 0
    return [...this.selectedUids]
  }
  selectAllField() {
    this.selectedUids = new Set(this.squads.map(s => s.uid))
    this.selectedUid = this.squads[0]?.uid || 0
    return this.squads.length
  }
  selectInRect(x1, y1, x2, y2, additive = false) {
    const minX = Math.min(x1, x2) - 16, maxX = Math.max(x1, x2) + 16
    const minY = Math.min(y1, y2) - 16, maxY = Math.max(y1, y2) + 16
    const fieldSet = new Set(this.squads.map(s => s.uid))
    const next = new Set(additive ? [...this.selectedUids].filter(id => fieldSet.has(id)) : [])
    for (const s of this.squads) {
      if (s.x >= minX && s.x <= maxX && s.y >= minY && s.y <= maxY) next.add(s.uid)
    }
    this.selectedUids = next
    this.selectedUid = [...next][0] || 0
    return next.size
  }
  moveSquads(uids, tx, ty) {
    const idSet = uids instanceof Set ? uids : new Set(uids)
    const targets = this.squads.filter(s => idSet.has(s.uid))
    if (!targets.length) return 0
    const center = clampToDeck(tx, ty, 28, 18)
    const n = targets.length
    if (n === 1) {
      const s = targets[0]
      s.holdX = center.x; s.holdY = center.y
      s.holdTime = s.locked ? 0 : 2.6
      s.hasGoal = false
    } else {
      const cols = Math.ceil(Math.sqrt(n))
      const rows = Math.ceil(n / cols)
      const spacingX = 44, spacingY = 34
      targets.forEach((s, idx) => {
        const c = idx % cols, r = Math.floor(idx / cols)
        const ox = (c - (cols - 1) / 2) * spacingX + (r % 2 ? spacingX * 0.18 : 0)
        const oy = (r - (rows - 1) / 2) * spacingY
        const p = clampToDeck(center.x + ox, center.y + oy, 28, 18)
        s.holdX = p.x; s.holdY = p.y
        s.holdTime = s.locked ? 0 : 2.8
        s.hasGoal = false
      })
    }
    this.effect('move_ping', center, '#7cf2ff', .42)
    return n
  }
  toggleHoldSelected() {
    const targets = this.selectedFieldSquads()
    if (!targets.length) return null
    const nextLock = !targets.every(s => s.locked)
    for (const s of targets) {
      s.locked = nextLock
      if (nextLock) {
        const p = clampToDeck(s.x, s.y, 28, 18)
        s.holdX = p.x; s.holdY = p.y; s.holdTime = 0; s.hasGoal = false
        s.vx = s.vy = 0; s.moving = false
      } else {
        s.holdTime = 0
      }
    }
    this.holdAll = this.squads.length > 0 && this.squads.every(s => s.locked)
    this.notify(
      nextLock
        ? (targets.length > 1 ? `위치 고정 · ${targets.length}팀` : `위치 고정 · ${targets[0].def.name}`)
        : (targets.length > 1 ? `자율 이동 해제 · ${targets.length}팀` : `자율 이동 해제 · ${targets[0].def.name}`),
      nextLock ? '#ffd452' : '#7cf2ff'
    )
    return nextLock
  }
  toggleHoldAll() {
    const nextLock = !(this.holdAll || (this.squads.length > 0 && this.squads.every(s => s.locked)))
    this.holdAll = nextLock
    for (const s of this.squads) {
      s.locked = nextLock
      if (nextLock) {
        const p = clampToDeck(s.x, s.y, 28, 18)
        s.holdX = p.x; s.holdY = p.y; s.holdTime = 0; s.hasGoal = false
        s.vx = s.vy = 0; s.moving = false
      } else {
        s.holdTime = 0
      }
    }
    this.notify(nextLock ? `전체 위치 고정 · ${this.squads.length}팀` : '전체 자율 이동 전환', nextLock ? '#ffd452' : '#7cf2ff')
    return nextLock
  }
  squadOf(u) { return u?.squad || null }
  squadAt(x, y, radius = 36) {
    let best = null, bestD = radius
    for (const s of this.squads) {
      const d = Math.hypot(x - s.x, y - (s.y + 4))
      if (d <= bestD) { bestD = d; best = s }
    }
    return best
  }
  benchSquadCount() {
    return this.bench.length
  }
  benchUnitCount() {
    return this.bench.reduce((n, s) => n + s.members.length, 0)
  }
  benchCount() {
    return this.bench.length
  }
  sortBench() {
    this.bench.sort((a, b) =>
      b.def.rank - a.def.rank
      || a.def.name.localeCompare(b.def.name, 'ko')
      || b.members.length - a.members.length
      || (b.members[0]?.stars || 0) - (a.members[0]?.stars || 0)
      || a.uid - b.uid
    )
  }
  benchGroups(tierRank = -1) {
    const map = new Map()
    for (const s of this.bench) {
      if (tierRank >= 0 && s.def.rank !== tierRank) continue
      let g = map.get(s.def.id)
      if (!g) {
        g = {
          id: s.def.id,
          def: s.def,
          rank: s.def.rank,
          squads: [],
          totalUnits: 0,
          maxStars: 0,
          hasMergeable: false,
          bonded: false
        }
        map.set(s.def.id, g)
      }
      g.squads.push(s)
      g.totalUnits += s.members.length
      const lead = s.members[0]
      if (lead?.stars > g.maxStars) g.maxStars = lead.stars
      if (s.def.rank < 3 ? s.members.length === 3 : (lead && !!this.partner(lead))) {
        g.hasMergeable = true
      }
      if (this.bondsForSquad(s).length > 0) g.bonded = true
    }
    return [...map.values()].sort((a, b) =>
      b.rank - a.rank || a.def.name.localeCompare(b.def.name, 'ko')
    )
  }
  ownedGroups(tierRank = -1) {
    const map = new Map()
    const ensure = s => {
      let g = map.get(s.def.id)
      if (!g) {
        g = {
          id: s.def.id,
          def: s.def,
          rank: s.def.rank,
          fieldSquads: [],
          benchSquads: [],
          fieldUnits: 0,
          benchUnits: 0,
          maxStars: 0,
          hasMergeable: false,
          mergeUid: 0,
          bonded: false
        }
        map.set(s.def.id, g)
      }
      return g
    }
    for (const s of this.squads) {
      if (tierRank >= 0 && s.def.rank !== tierRank) continue
      const g = ensure(s)
      g.fieldSquads.push(s)
      g.fieldUnits += s.members.length
      const lead = s.members[0]
      if (lead?.stars > g.maxStars) g.maxStars = lead.stars
      if (this.bondsForSquad(s).length > 0) g.bonded = true
    }
    for (const s of this.bench) {
      if (tierRank >= 0 && s.def.rank !== tierRank) continue
      const g = ensure(s)
      g.benchSquads.push(s)
      g.benchUnits += s.members.length
      const lead = s.members[0]
      if (lead?.stars > g.maxStars) g.maxStars = lead.stars
      if (this.bondsForSquad(s).length > 0) g.bonded = true
    }
    for (const g of map.values()) {
      const m = [...g.benchSquads, ...g.fieldSquads].find(s =>
        s.def.rank < 3 ? s.members.length === 3 : (s.members[0] && !!this.partner(s.members[0]))
      )
      if (m) {
        g.hasMergeable = true
        g.mergeUid = m.uid
      }
    }
    return [...map.values()].sort((a, b) =>
      b.rank - a.rank || a.def.name.localeCompare(b.def.name, 'ko')
    )
  }

  // ---- Positioning & Formation ----
  _pickSpawnPos() {
    for (let k = 0; k < 18; k++) {
      const p = roamSpawnPos(this._nextUid + k)
      if (this.squads.every(s => Math.hypot(s.x - p.x, s.y - p.y) >= 48)) return p
    }
    // Uncapped fallback: sample 24 deck positions and maximize distance to nearest squad
    let best = roamSpawnPos(this._nextUid), bestMin = -1
    for (let k = 0; k < 24; k++) {
      const rx = 250 + Math.random() * 780
      const ry = 205 + Math.random() * 285
      const p = clampToDeck(rx, ry, 28, 18)
      const minD = this.squads.reduce((m, s) => Math.min(m, Math.hypot(s.x - p.x, s.y - p.y)), Infinity)
      if (minD > bestMin) { bestMin = minD; best = p }
    }
    return best
  }
  syncMembers(s, instant = false) {
    const n = s.members.length
    s.members.forEach((u, i) => {
      u.squad = s
      const { dx, dy } = memberOffset(i, n, s.y)
      const tx = s.x + dx, ty = s.y + dy
      if (instant || u.x === undefined || s.onBench) {
        u.x = tx; u.y = ty
      } else {
        u.x += (tx - u.x) * 0.42
        u.y += (ty - u.y) * 0.42
      }
    })
  }
  _makeActor(def, squad, instant = false) {
    const phase = .23 * squad.members.length
    const u = {
      def, squad, face: squad.x < 640 ? -1 : 1,
      state: 'idle', age: phase, cd: phase,
      target: null, mp: 0, kills: 0, stars: 0, flash: 0, stun: 0,
      selfBuff: 0, auraBoost: 0, skillCasts: 0
    }
    squad.members.push(u)
    this.syncMembers(squad, instant)
    this.markRosterDirty()
    return u
  }
  _makeSquad(def, x, y, onBench = false) {
    const p = clampToDeck(x, y, 28, 18)
    const s = {
      uid: this._nextUid++,
      def,
      x: p.x, y: p.y,
      vx: 0, vy: 0,
      holdTime: 0, holdX: p.x, holdY: p.y,
      locked: onBench ? false : !!this.holdAll,
      goalX: p.x, goalY: p.y, hasGoal: false,
      aiCd: Math.random() * 0.25,
      moving: false,
      onBench,
      members: []
    }
    return s
  }
  _removeSquad(s) {
    if (s.onBench) {
      const idx = this.bench.indexOf(s)
      if (idx >= 0) this.bench.splice(idx, 1)
    } else {
      const idx = this.squads.indexOf(s)
      if (idx >= 0) this.squads.splice(idx, 1)
    }
    this.selectedUids?.delete(s.uid)
    if (this.selectedUid === s.uid) this.selectedUid = [...(this.selectedUids || [])][0] || 0
    this.markRosterDirty()
  }

  primaryLudia() {
    const list = this.units.filter(u => u.def.id === 'ludia_fortune')
    if (!list.length) return null
    return list.sort((a, b) => (b.stars - a.stars) || (a.squad.uid - b.squad.uid))[0]
  }
  fortuneWavesNeed() {
    return this.hasBond('astral_party') ? 4 : 5
  }
  drawFortune(forceKind = null) {
    if (!forceKind && (this.fortuneCharges <= 0 || !this.primaryLudia())) return null
    if (this.tarotEvent || this.chickenTime > 0) {
      this.notify('점괘 이벤트가 진행 중입니다!', '#ffe885')
      return null
    }
    if (!forceKind) {
      this.fortuneCharges = 0
      this.fortuneWaveProgress = 0
    }
    const fail = forceKind ? (forceKind === 'fail') : (Math.random() < 0.01)
    if (!fail) {
      const outcomes = [
        {
          cardName: 'THE SUN',
          subName: '태양 · 대길',
          iconKind: 'sun',
          rewardText: '+140G · +3◆ 획득!',
          apply: () => { this.gold += 140; this.gems += 3 }
        },
        {
          cardName: 'WHEEL OF FORTUNE',
          subName: '운명의 수레바퀴 · 대길',
          iconKind: 'wheel',
          rewardText: '14초 전맵 공+30% · 공속+18%!',
          apply: () => { this.fortuneBuffTime = 14.0; this.fortuneAtkBonus = 0.30; this.fortuneSpdBonus = 0.18 }
        },
        {
          cardName: 'THE STAR',
          subName: '별 · 대길',
          iconKind: 'star',
          rewardText: '필드 아군 MP +50 충전!',
          apply: () => {
            for (const u of this.units) {
              if (!u.def.noSkill && !u.def.isolatedMp && u.def.id !== 'ludia_fortune') {
                u.mp = Math.min(100, u.mp + 50)
              }
            }
          }
        },
        {
          cardName: 'THE EMPRESS',
          subName: '여황제 · 대길',
          iconKind: 'empress',
          get rewardText() { return this._text },
          _text: '1성 선택권 +1장 획득!',
          apply() {
            const bonusRare = Math.random() < 0.45
            this._match.tickets += 1
            if (bonusRare) this._match.rareTickets += 1
            this._text = bonusRare ? '1성 선택권 +1장 · 희귀 선택권 +1장!' : '1성 선택권 +1장 획득!'
          }
        },
        {
          cardName: 'TEMPERANCE',
          subName: '절제 · 대길',
          iconKind: 'temperance',
          rewardText: '타이머 2.5초 정지 · +70G!',
          apply: () => { this.timeFreeze = Math.max(this.timeFreeze, 2.5); this.gold += 70 }
        }
      ]
      const chosen = pick(outcomes)
      chosen._match = this
      chosen.apply()
      this.invalidateBuffs()
      this.tarotEvent = {
        kind: 'success', age: 0, dur: 2.55,
        cardName: chosen.cardName, subName: chosen.subName,
        rewardText: chosen.rewardText, iconKind: chosen.iconKind,
        triggered: true
      }
      this.juice(30, 3.5)
      this.notify('점괘 대길 · ' + chosen.rewardText, '#ffe885', true)
      return this.tarotEvent
    }
    this.tarotEvent = {
      kind: 'fail', age: 0, dur: 2.55,
      cardName: 'THE FOOL', subName: 'REVERSED · 대실패!!',
      rewardText: '점괘 대실패! 3초간 전원 닭 변신!!',
      iconKind: 'chicken', triggered: false
    }
    this.notify('점괘 대실패(1%)!! 아군·적군 전원 닭 변신!', '#ff5c7a', true)
    return this.tarotEvent
  }

  // Find partial stack (prefer field first, then bench)
  partialSquad(def) {
    if (def.rank >= 3 || def.noMerge) return null
    const field = this.squads.find(s => s.def.id === def.id && s.members.length < 3)
    if (field) return field
    return this.bench.find(s => s.def.id === def.id && s.members.length < 3) || null
  }
  canAcceptDef() {
    return true
  }

  place(def, posOrOpt = null, instant = false) {
    if (def.uniqueCap && this.countById(def.id) >= 1) {
      return this.allUnits().find(u => u.def.id === def.id) || null
    }
    if (def.id === 'ludia_fortune' && !this._ludiaPlaced) {
      this._ludiaPlaced = true
      this.fortuneWaveProgress = 0
      this.fortuneCharges = 1
      this.notify('루디아 첫 점괘 준비 완료! [점괘] 버튼 클릭', '#64f0d8', true)
    }
    let actor = null
    if (posOrOpt && typeof posOrOpt === 'object' && 'bench' in posOrOpt) {
      if (def.rank < 3 && !def.noMerge) {
        const part = this.bench.find(s => s.def.id === def.id && s.members.length < 3)
        if (part) actor = this._makeActor(def, part, true)
      }
      if (!actor) {
        const s = this._makeSquad(def, 640, 340, true)
        this.bench.push(s)
        this.sortBench()
        actor = this._makeActor(def, s, true)
      }
    } else if (def.rank < 3 && !def.noMerge && posOrOpt && typeof posOrOpt === 'object' && 'x' in posOrOpt) {
      const match = this.squads.find(s => s.def.id === def.id && s.members.length < 3 && Math.hypot(s.x - posOrOpt.x, s.y - posOrOpt.y) < 10)
      if (match) actor = this._makeActor(def, match, instant)
      else {
        const s = this._makeSquad(def, posOrOpt.x, posOrOpt.y, false)
        this.squads.push(s)
        actor = this._makeActor(def, s, instant)
      }
    } else if (!posOrOpt) {
      const part = this.partialSquad(def)
      if (part) actor = this._makeActor(def, part, instant)
      else {
        const p = this._pickSpawnPos()
        const s = this._makeSquad(def, p.x, p.y, false)
        this.squads.push(s)
        actor = this._makeActor(def, s, instant)
      }
    } else {
      const s = this._makeSquad(def, posOrOpt.x, posOrOpt.y, false)
      this.squads.push(s)
      actor = this._makeActor(def, s, instant)
    }
    if (actor && def.isolatedMp) actor.mp = this.zirnitraMp
    this.markRosterDirty()
    return actor
  }

  // ---- Bench <-> Field Operations (Uncapped) ----
  storeSquad(uid = this.selectedUid, silent = false) {
    const s = this.squads.find(x => x.uid === uid)
    if (!s) return null
    this._removeSquad(s)
    s.onBench = true
    s.locked = false
    s.vx = s.vy = 0; s.moving = false; s.holdTime = 0; s.hasGoal = false
    for (const u of s.members) { u.stun = 0; animate(u, 'idle') }
    let landed = s
    if (s.def.rank < 3 && !s.def.noMerge) {
      const partials = this.bench.filter(q => q.def.id === s.def.id && q.members.length < 3)
      for (const dst of partials) {
        if (!s.members.length) break
        const take = Math.min(s.members.length, 3 - dst.members.length)
        const moved = s.members.splice(-take)
        for (const u of moved) { u.squad = dst; u.stun = 0; animate(u, 'idle') }
        dst.members.push(...moved)
        this.syncMembers(dst, true)
        landed = dst
      }
    }
    if (s.members.length) {
      this.bench.push(s)
      this.syncMembers(s, true)
      landed = s
    }
    this.sortBench()
    this.markRosterDirty()
    if (!silent) {
      this.selectedUid = landed.uid
      this.notify('보관 완료 · ' + landed.def.name, '#7cf2ff')
    }
    return landed
  }

  storeAll(tierRank = -1) {
    const targets = this.squads.filter(s => tierRank < 0 || s.def.rank === tierRank)
    if (!targets.length) return 0
    const count = targets.length
    for (const s of [...targets]) this.storeSquad(s.uid, true)
    if (!this.allSquads().some(s => s.uid === this.selectedUid)) {
      this.selectedUid = this.bench[0]?.uid || 0
    }
    const label = tierRank >= 0 ? ranks[tierRank] + ' ' : ''
    this.notify(`${label}일괄 보관 · ${count}팀`, '#7cf2ff')
    return count
  }

  storeByDef(defId) {
    const targets = this.squads.filter(s => s.def.id === defId)
    if (!targets.length) return 0
    const count = targets.length
    let landed = null
    for (const s of [...targets]) landed = this.storeSquad(s.uid, true) || landed
    if (landed) this.selectedUid = landed.uid
    const name = this.byId[defId]?.name || defId
    this.notify(`${name} 일괄 보관 · ${count}팀`, '#7cf2ff')
    return count
  }

  deploySquad(uid, x = null, y = null, targetFieldUid = 0, silent = false) {
    const idx = this.bench.findIndex(q => q.uid === uid)
    if (idx < 0) return null
    const s = this.bench[idx]
    if (targetFieldUid) {
      const dst = this.squads.find(q => q.uid === targetFieldUid)
      if (dst) {
        if (dst.def.rank === 4 && s.def.id !== dst.def.id) {
          const af = ARMED_FUSIONS.find(x => x.id === dst.def.id)
          const opt = af?.awakenDonors?.find(d => d.id === s.def.id && s.members.length >= d.need)
          if (opt) return this.awakenFromSquad(dst.members[0], s, opt.need, opt.gems || 0)
        }
        if (dst.def.id === s.def.id && !s.def.noMerge) {
          if (s.def.rank >= 3) return this.awaken(dst.members[0], s.members[0])
          if (dst.members.length < 3) {
            const take = Math.min(s.members.length, 3 - dst.members.length)
            const moved = s.members.splice(-take)
            for (const u of moved) { u.squad = dst; u.stun = 0; animate(u, 'idle') }
            dst.members.push(...moved)
            this.syncMembers(dst, false)
            if (!s.members.length) this._removeSquad(s)
            this.markRosterDirty()
            this.selectedUid = dst.uid
            return dst
          }
        }
      }
    }
    const p = (x !== null && y !== null) ? clampToDeck(x, y, 28, 18) : this._pickSpawnPos()
    this.bench.splice(idx, 1)
    s.onBench = false
    s.locked = !!this.holdAll
    s.x = p.x; s.y = p.y
    s.holdX = p.x; s.holdY = p.y
    s.holdTime = s.locked ? 0 : (x !== null && y !== null) ? 2.0 : 0.4
    s.vx = s.vy = 0; s.moving = false
    this.squads.push(s)
    this.syncMembers(s, true)
    this.markRosterDirty()
    if (!silent) {
      this.selectedUid = s.uid
      this.notify('출격 배치 · ' + s.def.name, '#69ffcc')
    }
    return s
  }

  deployAll(tierRank = -1) {
    const targets = this.bench.filter(s => tierRank < 0 || s.def.rank === tierRank)
    if (!targets.length) return 0
    const count = targets.length
    for (const s of [...targets]) this.deploySquad(s.uid, null, null, 0, true)
    if (!this.allSquads().some(s => s.uid === this.selectedUid)) {
      this.selectedUid = this.squads[0]?.uid || 0
    }
    const label = tierRank >= 0 ? ranks[tierRank] + ' ' : ''
    this.notify(`${label}일괄 출격 · ${count}팀`, '#69ffcc')
    return count
  }

  deployByDef(defId) {
    const targets = this.bench.filter(s => s.def.id === defId)
    if (!targets.length) return 0
    const count = targets.length
    let deployed = null
    for (const s of [...targets]) deployed = this.deploySquad(s.uid, null, null, 0, true) || deployed
    if (deployed) this.selectedUid = deployed.uid
    const name = this.byId[defId]?.name || defId
    this.notify(`${name} 일괄 출격 · ${count}팀`, '#69ffcc')
    return count
  }

  dragFieldSquad(uid, x, y, targetFieldUid = 0) {
    const s = this.squads.find(q => q.uid === uid)
    if (!s) return null
    if (targetFieldUid && targetFieldUid !== uid) {
      const dst = this.squads.find(q => q.uid === targetFieldUid)
      if (dst) {
        if (dst.def.rank === 4 && s.def.id !== dst.def.id) {
          const af = ARMED_FUSIONS.find(x => x.id === dst.def.id)
          const opt = af?.awakenDonors?.find(d => d.id === s.def.id && s.members.length >= d.need)
          if (opt) return this.awakenFromSquad(dst.members[0], s, opt.need, opt.gems || 0)
        }
        if (s.def.id === dst.def.id && !s.def.noMerge) {
          if (s.def.rank >= 3) return this.awaken(dst.members[0], s.members[0])
          if (dst.members.length === 3) return this.merge(dst.uid)
          const take = Math.min(s.members.length, 3 - dst.members.length)
          const moved = s.members.splice(-take)
          for (const u of moved) u.squad = dst
          dst.members.push(...moved)
          this.syncMembers(dst, false)
          if (!s.members.length) this._removeSquad(s)
          else this.syncMembers(s, false)
          this.markRosterDirty()
          this.selectedUid = dst.uid
          return dst
        }
      }
    }
    const p = clampToDeck(x, y, 28, 18)
    s.holdX = p.x; s.holdY = p.y
    s.holdTime = s.locked ? 0 : 2.6
    s.hasGoal = false
    this.invalidateBuffs()
    this.setSelection([s.uid])
    return s
  }

  random(rank) {
    const pool = this.data.filter(d => d.rank === rank && !(d.uniqueCap && this.countById(d.id) >= 1))
    if (!pool.length) return pick(this.data.filter(d => d.rank === rank))
    if (Math.random() < 0.18) {
      const wanted = new Set()
      for (const s of this.allSquads()) {
        if (s.members.length === 2 && s.def.rank === rank) wanted.add(s.def.id)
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

  buffsAt(squad) {
    if (!squad || squad.onBench) return BASE_BUFFS
    const cached = this._buffCache.get(squad)
    if (cached) return cached
    const r = this._syncRoster()
    let waldoSpd = 0, gabAtk = 0, gabMp = 0, makRange = 0, jamMpRegen = 0, jamSpd = 0, jamMp = 0
    let trieAtk = 0, trieCrit = 0, trieSpd = 0, freyaAtk = 0, freyaSkill = 0
    let ludiaAtk = 0, zirAtk = 0
    const hasOldComrades = r.activeBondIds.has('old_comrades')
    const hasCatMaster = r.activeBondIds.has('cat_and_master')
    const hasHeavenly = r.activeBondIds.has('heavenly_emissaries')
    const vioSpd = (r.hasFieldVioletta && squad.def.id !== 'violetta_bar')
      ? (r.activeBondIds.has('hound_and_beauty') ? 0.26 : 0.18) : 0
    const fortAtk = this.fortuneBuffTime > 0 ? this.fortuneAtkBonus : 0
    const fortSpd = this.fortuneBuffTime > 0 ? this.fortuneSpdBonus : 0
    const isMagUnit = squad.def.damageType === 'magic' || squad.def.damageType === 'hybrid'
    for (const bs of r.fieldAuraSquads) {
      if (bs === squad || !bs.members.length) continue
      const lead = bs.members[0]
      const rad = AURA_RADIUS[lead.def.id]
      if (!rad || worldDistance(bs, squad) > rad * TILE_SIZE) continue
      if (lead.def.id === 'suit_gunfu') {
        const val = [0, 0.10, 0.16, 0.24][bs.members.length] + (lead.auraBoost > 0 ? 0.15 : 0)
        if (val > waldoSpd) waldoSpd = val
      } else if (lead.def.id === 'whitewing_angel') {
        const atk = 0.24 + 0.08 * lead.stars + 0.015 * this.levels.debuffer + (lead.auraBoost > 0 ? 0.15 : 0)
        const mp = 0.35 + 0.10 * lead.stars + (hasHeavenly ? 0.20 : 0)
        if (atk > gabAtk) gabAtk = atk
        if (mp > gabMp) gabMp = mp
      } else if (lead.def.id === 'makina_drone') {
        const rng = 0.55 + 0.15 * lead.stars + (lead.auraBoost > 0 ? 0.45 : 0) + (hasOldComrades ? 0.30 : 0)
        if (rng > makRange) makRange = rng
      } else if (lead.def.id === 'jamiel_s') {
        const stackMult = [0, 1.0, 1.35, 1.75][bs.members.length]
        const jRegen = (3.6 * stackMult + 0.35 * this.levels.debuffer) * (lead.auraBoost > 0 ? 1.5 : 1)
        const jSpd = [0, 0.08, 0.13, 0.18][bs.members.length] + (lead.auraBoost > 0 ? 0.10 : 0)
        const jMp = [0, 0.18, 0.28, 0.38][bs.members.length]
        if (jRegen > jamMpRegen) jamMpRegen = jRegen
        if (jSpd > jamSpd) jamSpd = jSpd
        if (jMp > jamMp) jamMp = jMp
      } else if (lead.def.id === 'trie_cat') {
        const mult = [0, 1.0, 1.35, 1.75][bs.members.length] * (hasCatMaster ? 1.40 : 1.0) * (lead.auraBoost > 0 ? 1.45 : 1.0)
        const tAtk = 0.14 * mult + 0.01 * this.levels.debuffer
        const tCrit = 0.08 * mult
        const tSpd = 0.06 * mult
        if (tAtk > trieAtk) trieAtk = tAtk
        if (tCrit > trieCrit) trieCrit = tCrit
        if (tSpd > trieSpd) trieSpd = tSpd
      } else if (lead.def.id === 'freya_oracle') {
        const fAtk = 0.18 + 0.06 * lead.stars + (lead.auraBoost > 0 ? 0.14 : 0)
        const fSkill = 0.16 + 0.06 * lead.stars + (lead.auraBoost > 0 ? 0.14 : 0)
        if (fAtk > freyaAtk) freyaAtk = fAtk
        if (fSkill > freyaSkill) freyaSkill = fSkill
      } else if (lead.def.id === 'ludia_fortune') {
        const lAtk = 0.12 + 0.04 * lead.stars + (lead.auraBoost > 0 ? 0.06 : 0)
        if (lAtk > ludiaAtk) ludiaAtk = lAtk
      } else if (lead.def.id === 'zirnitra_mage' && isMagUnit) {
        const zAtk = 0.08 + 0.03 * lead.stars
        if (zAtk > zirAtk) zirAtk = zAtk
      }
    }
    const res = {
      atkMult: 1 + gabAtk + trieAtk + freyaAtk + ludiaAtk + zirAtk + fortAtk,
      spdAdd: waldoSpd + jamSpd + trieSpd + vioSpd + fortSpd,
      mpMult: 1 + gabMp + jamMp,
      rangeAdd: makRange,
      mpRegen: jamMpRegen,
      critAdd: trieCrit,
      skillMult: 1 + freyaSkill
    }
    this._buffCache.set(squad, res)
    return res
  }
  effectiveRange(u) {
    if (!u || u.def.globalRange) return u?.def.range || 0
    const add = (u.squad && !u.squad.onBench) ? this.buffsAt(u.squad).rangeAdd : 0
    return u.def.range + add
  }

  refund(u) { return [10,22,48,105,210][u.def.rank] + u.stars * 60 }

  // ---- Unified Bond Synergies & Protection (Field + Bench!) ----
  isBondMemberMet(id, need) {
    const r = this._syncRoster()
    if (need === 3) return r.fullSquadIds.has(id)
    return (r.countById.get(id) || 0) >= need
  }
  activeBonds() {
    return this._syncRoster().activeBonds
  }
  hasBond(bondId) {
    return this._syncRoster().activeBondIds.has(bondId)
  }
  bondsForSquad(s) {
    if (!s || !s.members.length) return EMPTY_ARRAY
    return this._syncRoster().bondsBySquad.get(s) || EMPTY_ARRAY
  }
  partnerSquadsFor(s) {
    if (!s || !s.members.length) return []
    const uid = s.def.id, out = []
    for (const b of this.bondsForSquad(s)) {
      for (const [mid, need] of b.members) {
        if (mid === uid) continue
        for (const q of this.allSquads()) {
          if (q.def.id === mid && q.members.length >= need) out.push({ squad: q, kind: 'bond' })
        }
      }
    }
    for (const f of ARMED_FUSIONS) {
      const part = f.parts.find(([pid]) => pid === uid)
      if (!part || s.members.length < part[1]) continue
      for (const [pid, need] of f.parts) {
        if (pid === uid) continue
        for (const q of this.allSquads()) {
          if (q.def.id === pid && q.members.length >= need) out.push({ squad: q, kind: 'armed' })
        }
      }
    }
    return out
  }
  isProtectedSquad(s) {
    if (!s || s.members.length !== 3 || s.def.rank >= 3) return false
    if (this.bondsForSquad(s).length > 0) return true
    const uid = s.def.id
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
    this.invalidateBuffs()
    this.notify((track === 'debuffer' ? '전술' : types[track]) + ' 강화 Lv.' + this.levels[track], '#69ffcc')
  }
  stats(u, skill = false) {
    const type = u.def.damageType, id = u.def.id
    const s = u.squad
    const squadLen = s?.members.length || 1
    const buffs = this.buffsAt(s)
    const selfAtk = u.selfBuff > 0 ? (id === 'garm_claw' ? 1.40 : id === 'rene_blade' ? 1.25 : 1.55) : 1
    const selfSpd = u.selfBuff > 0 ? (id === 'garm_claw' ? 0.50 : id === 'rene_blade' ? 0.65 : 0.45) : 0
    let bondAtk = 1, bondSpd = 0, bondSkill = 1
    if (id === 'redcoat_chain' && this.hasBond('vampire_friends')) {
      const mField = this.units.some(x => x.def.id === 'furcoat_boss' && x.selfBuff > 0)
      const mBench = this.bench.some(q => q?.def.id === 'furcoat_boss')
      if (mField) bondSpd += 0.25
      else if (mBench) bondSpd += 0.15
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
    if (id === 'kairos_chrono' && this.hasBond('chrono_reaper')) {
      bondSpd += 0.22
    }
    if (id === 'freya_oracle' && this.hasBond('cat_and_master')) {
      bondAtk *= 1.25
    }
    if (this.hasBond('knight_order') && ((id === 'blonde_sword' && squadLen === 3) || id === 'cyansword_hero' || id === 'rapier_flame' || id === 'maya_noble')) {
      bondAtk *= 1.20
      bondSpd += 0.15
    }
    if (id === 'shun_wraith' && this.hasBond('fox_tsundere')) {
      bondSpd += 0.20
    }
    if (this.hasBond('old_comrades')) {
      if (id === 'makina_drone') bondAtk *= 1.22
      else if (id === 'poncho_recon') bondSpd += 0.30
    }
    if (this.hasBond('hound_and_beauty') && id === 'garm_claw') {
      bondAtk *= 1.24
    }
    if (this.hasBond('astral_party') && ['ludia_fortune', 'kairos_chrono', 'necro_scythe'].includes(id)) {
      bondAtk *= 1.16
      bondSpd += 0.12
    }
    if (this.hasBond('asgard_calamity')) {
      if (id === 'rayon_wolf') bondAtk *= 1.35
      else if (id === 'garm_claw') { bondAtk *= 1.18; bondSpd += 0.25 }
    }
    if (this.hasBond('angels_of_death') && id === 'blackwing_angel') {
      bondAtk *= 1.24
    }
    if (this.hasBond('heavenly_emissaries') && ['samael_reaper', 'blackwing_angel', 'whitewing_angel'].includes(id)) {
      bondAtk *= 1.25
      bondSkill *= 1.22
    }
    const baseMult = type === 'hybrid'
      ? 1 + 0.15 * (this.levels.physical + this.levels.magic)
      : 1 + (type === 'debuffer' ? .15 : .2) * this.levels[type]
    const skillAmp = skill
      ? (type === 'magic' ? (1 + 0.145 * this.levels.magic)
        : type === 'hybrid' ? (1 + 0.08 * (this.levels.physical + this.levels.magic))
        : type === 'physical' ? (1 + 0.102 * this.levels.physical)
        : (1 + 0.12 * this.levels.debuffer)) * (1 + .25 * u.stars) * (buffs.skillMult || 1) * bondSkill
      : 1
    const atk = Math.round(u.def.base * baseMult * skillAmp * (1 + 1.20 * u.stars) * buffs.atkMult * selfAtk * bondAtk)
    const interval = u.def.delay / (1 + .1 * this.levels.debuffer + .15 * u.stars + buffs.spdAdd + selfSpd + bondSpd)
    return {atk, interval, dps:Math.round(atk / interval)}
  }
  effect(kind, pos, color, duration, extra = {}) {
    this.effects.push({kind, x:pos.x, y:pos.y, age:0, duration, color, ...extra})
  }

  // ---- Economy & Squad Actions ----
  summon(gems = 0) {
    if (!gems && this.gold < this.cost) return this.notify('골드가 부족합니다')
    if (this.gems < gems) return this.notify('보석이 부족합니다')
    const r = Math.random()
    const rank = gems === 5 ? (r < .25 ? 3 : 2) : gems === 2 ? (r < .28 ? 2 : 1)
      : r < .60 ? 0 : r < .88 ? 1 : r < .982 ? 2 : 3
    const def = this.random(rank)
    const result = this.place(def, null)
    const sq = result.squad
    const count = sq.members.length
    const where = sq.onBench ? ' (보관함 자동 수납)' : ''
    const suffix = count === 3 ? ' (x3 합성 가능!)' : count === 2 ? ' (x2 분대 합류!)' : ' 소환!'
    if (def.rank === 3) {
      this.effect('ult_dim', {x:0, y:0}, def.meta.color, .26)
      if (!sq.onBench) this.effect('lightning', {x:sq.x, y:sq.y}, def.meta.color, .85)
      this.juice(45, 6)
      this.onUlt(def, '전설 강림')
      this.notify('『' + def.name + '』 강림!' + where, borders[3], true)
    } else {
      if (!sq.onBench) this.effect('pillar', {x:sq.x, y:sq.y}, borders[def.rank], .52)
      this.notify(ranks[def.rank] + ' · ' + def.name + suffix + where, borders[def.rank])
    }
    if (gems) this.gems -= gems
    else {
      this.gold -= this.cost
      this.cost = Math.min(48, this.cost + 1)
    }
    return result
  }

  sell(uid = this.selectedUid) {
    const s = this.allSquads().find(q => q.uid === uid)
    if (!s) return
    const u = s.members.pop()
    if (!u) return
    this.gold += this.refund(u)
    if (!s.members.length) this._removeSquad(s)
    else { this.syncMembers(s, false); this.markRosterDirty() }
    this.notify('판매 완료  +' + this.refund(u) + 'G', '#ffd168')
  }

  awakenOption(hero, checkCost = true) {
    if (!hero || hero.def.rank < 3) return null
    const allUnits = this.allUnits()
    const dupUnits = allUnits
      .filter(u => u !== hero && u.def.id === hero.def.id)
      .sort((a, b) => (b.squad.onBench - a.squad.onBench) || ((a.stars || 0) - (b.stars || 0)))
    if (dupUnits.length) return { kind: 'unit', donor: dupUnits[0], gems: 0 }
    if (hero.def.rank === 4) {
      const af = ARMED_FUSIONS.find(x => x.id === hero.def.id)
      const allSq = this.allSquads()
      for (const opt of af?.awakenDonors || []) {
        const matches = allSq
          .filter(s => s !== hero.squad && s.def.id === opt.id && s.members.length >= opt.need)
          .sort((a, b) => (b.onBench - a.onBench) || (a.members.length - b.members.length))
        if (matches.length && (!checkCost || this.gems >= (opt.gems || 0))) {
          return { kind: 'squad', squad: matches[0], need: opt.need, gems: opt.gems || 0 }
        }
      }
    }
    return null
  }

  partner(hero) {
    return this.awakenOption(hero, true)
  }

  awakenFromSquad(hero, squad, need, gems = 0) {
    if (!hero || !squad || squad.members.length < need) return null
    if (this.gems < gems) {
      this.notify('보석이 부족합니다 (' + gems + '◆ 필요)')
      return null
    }
    this.gems -= gems
    const removed = squad.members.splice(-need)
    let extraStars = 0, extraKills = 0
    for (const ru of removed) {
      extraKills += ru.kills
      extraStars = Math.max(extraStars, ru.stars || 0)
    }
    if (!squad.members.length) this._removeSquad(squad)
    else this.syncMembers(squad, false)
    return this.awaken(hero, null, extraStars, extraKills)
  }

  awaken(hero, donor, extraStars = 0, extraKills = 0) {
    if (donor) {
      const ds = donor.squad
      const idx = ds.members.indexOf(donor)
      if (idx >= 0) ds.members.splice(idx, 1)
      hero.kills += donor.kills
      if (!ds.members.length) this._removeSquad(ds)
      else this.syncMembers(ds, false)
    }
    hero.kills += extraKills
    hero.stars += 1 + (donor?.stars || 0) + extraStars
    this.markRosterDirty()
    const hs = hero.squad
    const label = '★' + hero.stars + (hero.def.rank === 4 ? ' 무장 각성' : ' 전설 각성')
    this.effect('ult_dim', {x:0, y:0}, hero.def.meta.color, .28)
    if (!hs.onBench) this.effect('lightning', {x:hs.x, y:hs.y}, hero.def.meta.color, .92)
    this.juice(45, 6)
    this.onUlt(hero.def, label)
    this.notify('★' + hero.stars + ' 각성 · ' + hero.def.name, borders[hero.def.rank], true)
    this.selectedUid = hs.uid
    return hero
  }

  merge(uid = this.selectedUid) {
    const s = this.allSquads().find(q => q.uid === uid)
    if (!s || !s.members.length) return
    const lead = s.members[0]
    if (lead.def.noMerge) return
    if (lead.def.rank >= 3) {
      const opt = this.awakenOption(lead, false)
      if (!opt) return
      if (opt.kind === 'unit') return this.awaken(lead, opt.donor)
      return this.awakenFromSquad(lead, opt.squad, opt.need, opt.gems)
    }
    if (s.members.length !== 3) return
    const wasBench = s.onBench
    const px = s.x, py = s.y
    const kills = sumKills(s.members)
    this._removeSquad(s)
    const def = this.random(lead.def.rank + 1)
    let u = null
    const part = this.partialSquad(def)
    if (part) {
      u = this._makeActor(def, part, false)
    } else if (wasBench) {
      u = this.place(def, { bench: true }, true)
    } else {
      u = this.place(def, { x: px, y: py }, true)
    }
    if (!u) return
    u.kills = kills
    this.selectedUid = u.squad.uid
    if (!u.squad.onBench) this.effect('pillar', {x:u.squad.x, y:u.squad.y}, borders[def.rank], .76)
    this.juice(40, 4)
    this.notify('합성 성공 · ' + def.name, borders[def.rank])
    return u
  }

  reroll(uid = this.selectedUid) {
    const s = this.allSquads().find(q => q.uid === uid)
    const u = s?.members[0]
    if (!u || u.def.rank !== 3) return
    if (this.gems < REROLL_COST) return this.notify('보석이 부족합니다 (' + REROLL_COST + '◆ 필요)')
    const pool = this.data.filter(d => d.rank === 3 && d.id !== u.def.id)
    if (!pool.length) return
    const prevName = u.def.name
    const nextDef = pick(pool)
    this.gems -= REROLL_COST
    u.def = nextDef
    s.def = nextDef
    this.markRosterDirty()
    u.mp = 0; u.selfBuff = 0; u.auraBoost = 0; u.cd = 0.2; u.target = null; u.state = 'idle'; u.age = 0; u.flash = 0.12
    this.effect('ult_dim', {x:0, y:0}, nextDef.meta.color, .24)
    if (!s.onBench) this.effect('lightning', {x:s.x, y:s.y}, nextDef.meta.color, .82)
    this.juice(40, 5)
    this.onUlt(nextDef, '전설 변환')
    this.notify('전설 변환 · ' + prevName + ' → ' + nextDef.name, borders[3], true)
    return u
  }

  buyCommon(id) {
    const def = this.byId[id]
    if (!def || def.rank !== 0) return
    if (def.uniqueCap && this.countById(def.id) >= 1) {
      this.notify('비올레타는 최대 1기만 보유할 수 있습니다 (판매 후 재획득)', '#ff8ad4')
      return null
    }
    const useTicket = this.tickets > 0
    if (!useTicket && this.gold < PICK_COST) return this.notify('골드가 부족합니다 (' + PICK_COST + 'G 필요)')
    if (useTicket) this.tickets--
    else this.gold -= PICK_COST
    const u = this.place(def, null)
    const sq = u.squad
    if (!sq.onBench) this.effect('pillar', {x:sq.x, y:sq.y}, borders[0], .52)
    const count = sq.members.length
    const where = sq.onBench ? ' (보관함)' : ''
    const suffix = count === 3 ? ' (x3 합성 가능!)' : count === 2 ? ' (x2 분대 합류!)' : ''
    this.notify((useTicket ? '티켓 사용 · ' : '지정 구매 · ') + def.name + suffix + where, useTicket ? '#ffd452' : '#7cf2ff')
    return u
  }

  buyRare(id) {
    const def = this.byId[id]
    if (!def || def.rank !== 1) return
    const useTicket = this.rareTickets > 0
    if (!useTicket && this.gold < RARE_PICK_COST) return this.notify('골드가 부족합니다 (' + RARE_PICK_COST + 'G 필요)')
    if (useTicket) this.rareTickets--
    else this.gold -= RARE_PICK_COST
    const u = this.place(def, null)
    const sq = u.squad
    if (!sq.onBench) this.effect('pillar', {x:sq.x, y:sq.y}, borders[1], .62)
    const count = sq.members.length
    const where = sq.onBench ? ' (보관함)' : ''
    const suffix = count === 3 ? ' (x3 합성 가능!)' : count === 2 ? ' (x2 분대 합류!)' : ''
    this.notify((useTicket ? '희귀 선택권 · ' : '희귀 구매 · ') + def.name + suffix + where, useTicket ? '#ffd452' : borders[1])
    return u
  }

  sweepAuto() {
    let changed = false
    for (let guard = 0; guard < 16; guard++) {
      let did = false
      if (this.autoAwaken) {
        // First auto-awaken Armed heroes with FREE donors only (duplicate Armed, 시노→소라테츠, 유서연→무장 유서연)
        const armedSquads = this.allSquads()
          .filter(s => s.def.rank === 4 && s.members.length > 0)
          .sort((a, b) => (a.onBench - b.onBench) || ((b.members[0].stars || 0) - (a.members[0].stars || 0)))
        for (const sq of armedSquads) {
          const keep = sq.members[0]
          const opt = this.awakenOption(keep, true)
          if (opt && (opt.gems || 0) === 0) {
            if (opt.kind === 'unit') this.awaken(keep, opt.donor)
            else this.awakenFromSquad(keep, opt.squad, opt.need, 0)
            did = changed = true
            break
          }
        }
      }
      if (!did && this.autoAwaken) {
        const highSquads = this.allSquads().filter(s => s.def.rank === 3)
        outer: for (let a = 0; a < highSquads.length; a++) {
          for (let b = a + 1; b < highSquads.length; b++) {
            const sa = highSquads[a], sb = highSquads[b]
            if (sa.def.id === sb.def.id) {
              const ua = sa.members[0], ub = sb.members[0]
              // Prefer keeping field squad, or higher stars
              const keep = (!sa.onBench && sb.onBench) ? ua
                : (sa.onBench && !sb.onBench) ? ub
                : (ub.stars > ua.stars ? ub : ua)
              const donor = keep === ua ? ub : ua
              this.awaken(keep, donor)
              did = changed = true
              break outer
            }
          }
        }
      }
      if (!did && this.autoMerge) {
        // NEVER auto-merge bench squads — bench preserves ingredients & synergies!
        const fullSq = this.squads.find(s => s.members.length === 3 && s.def.rank < 3 && !s.def.noMerge && !this.isProtectedSquad(s))
        if (fullSq) {
          this.merge(fullSq.uid)
          did = changed = true
        }
      }
      if (!did) break
    }
    return changed
  }

  // ---- Unified Armed Fusions & Legendary Recipes (Field + Bench!) ----
  countById(id) {
    return this._syncRoster().countById.get(id) || 0
  }
  armedPartsFor(id) {
    const f = ARMED_FUSIONS.find(x => x.id === id)
    if (!f) return null
    const all = this.allSquads()
    return f.parts.map(([pid, need]) => {
      const matches = all.filter(s => s.def.id === pid && s.members.length >= need)
      if (!matches.length) return undefined
      if (pid === f.inheritFrom) return matches.sort((a, b) => (b.members[0].stars || 0) - (a.members[0].stars || 0))[0]
      // Consume bench stacks first, then smallest matching stack
      return matches.sort((a, b) => (b.onBench - a.onBench) || (a.members.length - b.members.length))[0]
    })
  }
  canFuseArmed(id, checkCost = true) {
    const f = ARMED_FUSIONS.find(x => x.id === id)
    const parts = this.armedPartsFor(id)
    if (!f || !parts || !parts.every(Boolean)) return false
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
    const parts = this.armedPartsFor(id)
    this.gold -= f.gold
    this.gems -= f.gems
    let inheritedStars = 0, totalKills = 0, spawnPos = null
    f.parts.forEach(([pid, need], idx) => {
      const sq = parts[idx]
      if (!spawnPos && !sq.onBench) spawnPos = { x: sq.x, y: sq.y }
      const removed = sq.members.splice(-need)
      for (const ru of removed) {
        totalKills += ru.kills
        if (pid === f.inheritFrom) inheritedStars = Math.max(inheritedStars, ru.stars || 0)
      }
      if (!sq.members.length) this._removeSquad(sq)
      else this.syncMembers(sq, false)
    })
    const existing = this.allUnits().find(u => u.def.id === id)
    if (existing) {
      this.selectedUid = existing.squad.uid
      return this.awaken(existing, null, inheritedStars, totalKills)
    }
    const hero = this.place(this.byId[id], spawnPos || this._pickSpawnPos(), true)
    hero.kills = totalKills
    hero.stars = inheritedStars
    this.selectedUid = hero.squad.uid
    this.effect('ult_dim', {x:0, y:0}, borders[4], .32)
    if (!hero.squad.onBench) this.effect('lightning', {x:hero.squad.x, y:hero.squad.y}, hero.def.meta.color, 1.0)
    this.juice(50, 7)
    this.onUlt(hero.def, f.title)
    this.notify('『' + hero.def.name + '』 무장 합체!', borders[4], true)
    return hero
  }

  ingredientsFor(id) {
    const recipe = RECIPES.find(r => r.id === id)
    const all = this.allSquads()
    return recipe?.ingredients.map(key => {
      const matches = all.filter(s => s.def.id === key)
      if (!matches.length) return undefined
      // Prefer bench ingredient first, then smallest stack
      return matches.sort((a, b) => (b.onBench - a.onBench) || (a.members.length - b.members.length))[0]
    })
  }
  canCraft(id) {
    const parts = this.ingredientsFor(id)
    return !!(parts && parts.every(Boolean))
  }
  craftableRecipes() { return RECIPES.filter(r => this.canCraft(r.id)) }
  craft(id) {
    if (!this.canCraft(id)) return
    const parts = this.ingredientsFor(id)
    let spawnPos = null
    const consumed = parts.map(sq => {
      if (!spawnPos && !sq.onBench) spawnPos = { x: sq.x, y: sq.y }
      const u = sq.members.pop()
      if (!sq.members.length) this._removeSquad(sq)
      else this.syncMembers(sq, false)
      return u
    })
    const hero = this.place(this.byId[id], spawnPos || this._pickSpawnPos(), true)
    hero.kills = sumKills(consumed)
    this.selectedUid = hero.squad.uid
    this.effect('ult_dim', {x:0, y:0}, hero.def.meta.color, .28)
    if (!hero.squad.onBench) this.effect('lightning', {x:hero.squad.x, y:hero.squad.y}, hero.def.meta.color, .95)
    this.juice(45, 6)
    this.onUlt(hero.def, '전설 강림')
    this.notify('『' + hero.def.name + '』 강림!', borders[3], true)
    return hero
  }

  // ---- Wave & Combat ----
  next() {
    this.wave++
    if (this.wave > 1) {
      this.gold += 18 + Math.round(this.wave * 3.8)
      if (this.countById('ludia_fortune') > 0 && this.fortuneCharges < 1) {
        const need = this.fortuneWavesNeed()
        this.fortuneWaveProgress = Math.min(need, this.fortuneWaveProgress + 1)
        if (this.fortuneWaveProgress >= need) {
          this.fortuneCharges = 1
          this.notify('루디아 점괘 준비 완료! [점괘] 버튼 클릭', '#64f0d8', true)
        }
      }
    }
    this.remaining = 14 + Math.min(20, this.wave) + Math.floor(Math.max(0, this.wave - 20) / 2)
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
    const rawHp = boss
      ? (w <= 20 ? 8600 * 2.85 ** ((w - 5) / 5)
        : w <= 40 ? 199082 * 2.42 ** ((w - 20) / 5)
        : 199082 * (2.42 ** 4) * 2.08 ** ((w - 40) / 5))
      : (w <= 20 ? 185 * 1.245 ** (w - 1)
        : w <= 40 ? 11896 * 1.185 ** (w - 20)
        : 11896 * (1.185 ** 20) * 1.135 ** (w - 40)) * def.hpMult
    const hp = Math.round(rawHp)
    const baseTilesPerSec = 1.23 + Math.min(.22, w * .015)
    const speed = boss ? 118 : baseTilesPerSec * TILE_SIZE * def.speedMult
    const e = {def, boss, ...path(0), d:0, speed, hp, max:hp, state:'walk', age:Math.random(),
      stun:0, slow:0, vuln:0, burn:0, curse:0, bloodMark:0, bloodMarkTime:0, flash:0, joltX:0, joltY:0, roar:3.2, roarZones:null}
    this.enemies.push(e)
    if (this.enemies.length > 60) this.result = '몬스터 한도 초과'
    return e
  }
  magicSurgeMult(def) {
    if (!(this.magicSurgeTime > 0) || !def) return 1.0
    return def.damageType === 'hybrid' ? 1.25 : def.damageType === 'magic' ? 1.50 : 1.0
  }
  calcCritChance(u, e, { skill = false, baseCrit = null } = {}) {
    const d = u.def, id = d.id
    const physCritBonus = (d.damageType === 'physical' || d.damageType === 'hybrid')
      ? Math.min(0.24, 0.012 * this.levels.physical) : 0
    const magSkillCritBonus = (skill && d.damageType === 'magic')
      ? Math.min(0.16, 0.008 * this.levels.magic) : 0
    const base = baseCrit !== null ? baseCrit
      : id === 'armed_soratetsu' ? (skill ? 1.0 : .45)
      : id === 'hakama_iaido' ? (skill ? 1.0 : .38)
      : id === 'armed_seoyeon' ? (skill ? .38 : .28)
      : id === 'garm_claw' ? (u.selfBuff > 0 ? .37 : .15)
      : id === 'katana_master' ? .34
      : id === 'elysia_draw' || id === 'seoyeon_sniper' ? (skill ? .30 : .22)
      : id === 'armed_rin' ? .28 : id === 'armed_wilson' ? .26 : id === 'ryang_glaive' ? .24 : id === 'sniper_elite' ? .20
      : (u.selfBuff > 0 ? .32 : .12)
    const lineageCrit = id === 'cyansword_hero' && this.hasBond('blade_lineage') ? 0.15 : 0
    const maidCrit = id === 'maya_noble' && this.hasBond('master_maid') && e?.vuln > 0 ? 0.15 : 0
    const knightCrit = (this.hasBond('knight_order') && ((id === 'blonde_sword' && u.squad?.members.length === 3) || id === 'cyansword_hero' || id === 'rapier_flame' || id === 'maya_noble')) ? 0.12 : 0
    const comradeCrit = (id === 'poncho_recon' && this.hasBond('old_comrades')) ? 0.18 : 0
    const asgardCrit = (id === 'rayon_wolf' && this.hasBond('asgard_calamity')) ? 0.20 : 0
    const motherCrit = (id === 'lilim_clone' && e?.stun > 0 && this.hasBond('demon_mother_daughter')) ? 0.15 : 0
    const auraCrit = this.buffsAt(u.squad).critAdd || 0
    return Math.min(1.0, base + lineageCrit + maidCrit + knightCrit + comradeCrit + asgardCrit + motherCrit + auraCrit + physCritBonus + magSkillCritBonus)
  }
  resolveHitDamage({ source, target, amount, kind = 'basic', canCrit = false, baseCrit = null, heavy = false }) {
    if (!source || !target || target.hp <= 0) return 0
    const surge = kind === 'derived' ? 1.0 : this.magicSurgeMult(source.def)
    const finalAmt = amount * surge
    const isSkill = kind === 'skill' || kind === 'dot'
    const crit = canCrit ? (Math.random() < this.calcCritChance(source, target, { skill: kind === 'skill', baseCrit })) : false
    this.damage(source, target, finalAmt, crit, heavy, isSkill)
    return finalAmt
  }
  damage(u, e, amount, crit = false, heavy = false, isSkill = false) {
    if (e.hp <= 0) return
    const isPhys = u.def.damageType === 'physical' || u.def.damageType === 'hybrid'
    const isMagSkill = isSkill && u.def.damageType === 'magic'
    const critMult = 1.8 + (isPhys ? 0.045 * this.levels.physical : isMagSkill ? 0.025 * this.levels.magic : 0)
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
    const bossGold = 120 + (this.wave >= 25 ? (this.wave - 20) * 5 : 0)
    const mobGold = this.wave >= 41 ? 8 + Math.min(2, Math.floor((this.wave - 41) / 10))
      : this.wave >= 21 ? 6 + Math.floor((this.wave - 21) / 10)
      : (this.wave >= 11 ? 5 : 4)
    this.gold += e.boss ? bossGold : mobGold
    const gems = e.boss ? (this.wave >= 45 ? 9 : this.wave >= 25 ? 7 : 5) : (this.kills % 12 === 0 || Math.random() < .035 ? 1 : 0)
    if (gems) {
      this.gems += gems
      this.effect('loot', e, '#68f9ff', 1.25, {text:'+' + gems})
    }
    animate(e, 'death')
    this.fallen.push(e)
    if (e.boss) {
      this.boss = null
      const tix = bossTickets(this.wave)
      const rareTix = bossRareTickets(this.wave)
      this.tickets += tix
      this.rareTickets += rareTix
      this.juice(45, 6)
      this.notify('보스 처치!  +' + bossGold + 'G  +' + gems + '◆  +1성 ' + tix + '장  +희귀 ' + rareTix + '장', '#ffe284', true)
    }
  }
  impact(u, target, skill, scale = 1) {
    const d = u.def, id = d.id
    const melee = d.rangeType === 'melee'
    const heavy = id === 'oni_brawler' || id === 'dopo_club' || id === 'spiral_brawler' || id === 'armed_soratetsu' || id === 'ryang_glaive' || id === 'shun_wraith'
    const pierce = ['sniper_elite', 'spear_veteran', 'hairpin_needle', 'scar_fighter', 'armed_rin', 'seoyeon_sniper', 'armed_seoyeon'].includes(id)
    const extraSplash = skill && id === 'necro_scythe' ? 0.35
      : skill && id === 'makina_drone' ? 0.45
      : skill && id === 'shun_wraith' ? 0.40
      : skill && (id === 'maya_noble' || id === 'freya_oracle' || id === 'lilith_queen') ? 0.30
      : skill && id === 'kairos_chrono' ? 0.25 : 0
    const starAoEMult = skill ? 1 + .15 * u.stars : 1
    const magBasicSplash = id === 'necro_scythe' ? .78 : id === 'blackwing_angel' ? .80
      : ['shun_wraith', 'makina_drone', 'armed_seoyeon', 'lilith_queen'].includes(id) ? .75
      : ['gumiho_fire', 'rapier_flame', 'spiral_brawler', 'freya_oracle', 'zirnitra_mage', 'ludia_fortune'].includes(id) ? .65
      : ['seoyeon_sniper', 'samuel_hybrid', 'kairos_chrono', 'samael_reaper'].includes(id) ? .55 : 0
    let radius = (skill ? (1.12 + Math.min(3.5, d.rank) * .31 + extraSplash) * starAoEMult
      : melee ? .92 : magBasicSplash ? magBasicSplash : id === 'armed_rin' ? .85 : id === 'garm_claw' && u.selfBuff > 0 ? .85 : pierce ? .45 : 0) * TILE_SIZE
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
      } else if (meta.style === 'ult_armed_rin' || meta.style === 'ult_seoyeon' || meta.style === 'ult_armed_seoyeon') {
        const beamDur = meta.style === 'ult_armed_seoyeon' ? .60 : meta.style === 'ult_seoyeon' ? .52 : .55
        this.effect(meta.style, u, meta.color, beamDur, {tx:target.x, ty:target.y - 12, core:meta.core, angle})
      } else {
        const dur = meta.style === 'ult_necro' || meta.style === 'ult_shun' ? .95 : d.rank >= 3 ? .85 : .42
        this.effect(meta.style, target, meta.color, dur, {angle, size:radius, core:meta.core, ox:u.x, oy:u.y - 14})
      }
    }
    const dx = target.x - u.x, dy = (target.y - u.y) / PERSPECTIVE_Y
    const length = Math.hypot(dx, dy) || 1
    const effR = this.effectiveRange(u)
    const pierceRange = id === 'scar_fighter' ? 2.55 : id === 'armed_seoyeon' ? effR + 1.5
      : id === 'armed_rin' || id === 'seoyeon_sniper' ? effR + 1.2 : effR + 0.8
    const pierceWidth = id === 'armed_seoyeon' ? 52 : id === 'armed_rin' ? 48
      : id === 'seoyeon_sniper' ? 44 : id === 'scar_fighter' ? 42 : 38
    const vampBond = id === 'furcoat_boss' && this.hasBond('vampire_friends')
    const eleOnBench = vampBond && !this.squads.some(q => q.def.id === 'redcoat_chain') && this.bench.some(q => q?.def.id === 'redcoat_chain')
    const pactBond = id === 'wolf_rubysword' && this.hasBond('blood_thorn_pact')
    const bartesOnBench = pactBond && !this.squads.some(q => q.def.id === 'pink_flower') && this.bench.some(q => q?.def.id === 'pink_flower')
    if (bartesOnBench && !skill) {
      this._hadiHits = (this._hadiHits || 0) + 1
      if (this._hadiHits >= 3) {
        this._hadiHits = 0
        target.slow = Math.max(target.slow, 0.25)
        target.vuln = Math.max(target.vuln, 0.20)
        target.curse = Math.max(target.curse, 3.0)
      }
    }
    const maidBond = id === 'maya_noble' && this.hasBond('master_maid')
    const niyaOnBench = maidBond && !this.squads.some(q => q.def.id === 'niya_maid') && this.bench.some(q => q?.def.id === 'niya_maid')
    const chronoBond = id === 'necro_scythe' && this.hasBond('chrono_reaper')
    const foxBond = id === 'gumiho_fire' && this.hasBond('fox_tsundere')
    const shunOnBench = foxBond && !this.squads.some(q => q.def.id === 'shun_wraith') && this.bench.some(q => q?.def.id === 'shun_wraith')
    const echoC = id === 'pistol_girl' && this.hasBond('echo_partner') ? this.allUnits().find(x => x.def.id === 'batwing_demon') : null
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
      if (skill && id === 'armed_seoyeon' && inLine) {
        this.effect('muzzle_blast', e, '#b870ff', .38, {core: '#7cf2ff'})
      }
      if (d.damageType === 'debuffer' && !d.isBuffer) {
        const mult = (1 + .1 * this.levels.debuffer) * (skill ? 2 : 1) * (id === 'pink_flower' ? 1.25 : 1)
        const slowCap = id === 'pink_flower' ? .75 : .72
        const vulnCap = id === 'pink_flower' ? 1.65 : 1.5
        e.slow = Math.min(slowCap, e.slow + .13 * mult)
        e.vuln = Math.min(vulnCap, e.vuln + .18 * mult)
        e.curse = 4
      }
      if (id === 'niya_maid') {
        if (skill) {
          e.vuln = Math.min(1.15, e.vuln + .30 * (1 + .10 * this.levels.debuffer))
          e.curse = Math.max(e.curse, 5)
        } else {
          e.vuln = Math.min(.85, e.vuln + .12 * (1 + .08 * this.levels.debuffer))
          e.curse = Math.max(e.curse, 4)
        }
      }
      if (id === 'shun_wraith') {
        if (skill) {
          e.slow = Math.min(.75, e.slow + .30)
          e.vuln = Math.min(1.55, e.vuln + .32)
          e.curse = Math.max(e.curse, 5)
        } else {
          e.slow = Math.min(.60, e.slow + .10)
          e.vuln = Math.min(1.10, e.vuln + .10)
          e.curse = Math.max(e.curse, 3.5)
        }
      }
      if (id === 'kairos_chrono') {
        if (skill) {
          e.slow = Math.min(.78, e.slow + .32)
          e.vuln = Math.min(1.40, e.vuln + .18)
          e.curse = Math.max(e.curse, 5)
        } else {
          e.slow = Math.min(.62, e.slow + .12)
          e.curse = Math.max(e.curse, 3.5)
        }
      }
      if (id === 'armed_seoyeon') {
        if (skill) {
          e.slow = Math.max(e.slow, .55)
          e.vuln = Math.min(1.65, e.vuln + .35)
          e.curse = Math.max(e.curse, 5)
        } else {
          e.slow = Math.min(.55, e.slow + .12)
          e.vuln = Math.min(1.20, e.vuln + .12)
          e.curse = Math.max(e.curse, 4)
        }
      }
      if (id === 'xiaoyang_dragon') {
        if (skill) {
          e.vuln = Math.min(1.45, e.vuln + .32 * (1 + .08 * this.levels.debuffer))
          e.curse = Math.max(e.curse, 5.5)
        } else {
          e.vuln = Math.min(1.05, e.vuln + .12 * (1 + .06 * this.levels.debuffer))
          e.curse = Math.max(e.curse, 4)
        }
      }
      let samaelExecMult = 1.0
      if (id === 'samael_reaper') {
        const angelsBond = this.hasBond('angels_of_death')
        if (skill) {
          e.vuln = Math.min(1.85, e.vuln + .35)
          e.curse = Math.max(e.curse, 5.5)
        } else {
          e.vuln = Math.min(1.50, e.vuln + .14)
          e.curse = Math.max(e.curse, 4.5)
        }
        const lowThr = angelsBond ? 0.50 : 0.45
        if (e.hp / e.max <= lowThr) {
          e.vuln = Math.min(2.35, Math.max(e.vuln + (angelsBond ? 0.90 : 0.65), 1.15))
          e.curse = Math.max(e.curse, 6.0)
          samaelExecMult = skill ? 1.40 : 1.18
          if (skill && e.hp > 0) this.effect('execute_mark', e, '#52c4ff', .55)
        }
      }
      if (id === 'rayon_wolf' && !e.boss) {
        e.d = Math.max(0, e.d - (skill ? 28 : 10))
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
      if ((heavy && (skill || (id !== 'spiral_brawler' && id !== 'armed_soratetsu' && id !== 'shun_wraith' && id !== 'lilith_queen' && Math.random() < .19)))
        || (skill && ((melee && !['furcoat_boss', 'rayon_wolf', 'lilim_clone', 'xiaoyang_dragon'].includes(id)) || id === 'redcoat_chain' || id === 'armed_wilson' || id === 'lilith_queen'))) {
        const dur = id === 'ryang_glaive' || id === 'shun_wraith' ? 1.35
          : id === 'lilith_queen' ? 1.45
          : id === 'spiral_brawler' ? 1.20 : id === 'armed_soratetsu' ? 1.05 : heavy ? 1.45
          : id === 'maya_noble' ? .95
          : id === 'armed_wilson' ? .85 : id === 'scar_fighter' ? .70 : .66
        e.stun = Math.max(e.stun, dur * (e.boss ? .42 : 1))
        animate(e, 'stun')
      }
      if (skill && ['gumiho_fire','rapier_flame'].includes(id)) {
        e.burn = 3
        e.caster = u
        e.fireCd = .5
      }
      const angelsThr = this.hasBond('angels_of_death') ? .42 : .35
      const isExecute = skill && id === 'blackwing_angel' && e.hp < e.max * angelsThr
      const execute = isExecute ? 2.2 : (skill && id === 'blackwing_angel' && e.boss ? 1.2 : 1)
      if (isExecute && e.hp > 0) this.effect('execute_mark', e, '#f5476c', .58)
      const necroCenter = (skill && id === 'necro_scythe' && e === target) ? 1.28 : 1.0
      const bossMult = e.boss ? (
        id === 'armed_soratetsu' && skill ? 2.4
        : id === 'armed_seoyeon' ? (skill ? 2.35 : 1.35)
        : id === 'hakama_iaido' && skill ? 2.0
        : id === 'seoyeon_sniper' ? (skill ? 1.95 : 1.25)
        : id === 'ryang_glaive' && skill ? 1.75
        : 1.0
      ) : 1.0
      const mayaNuke = (skill && id === 'maya_noble') ? 1.20 : (skill && id === 'rayon_wolf') ? 1.28 : (skill && id === 'lilith_queen') ? 1.22 : 1.0
      const vampMult = vampBond ? ((e.vuln > 0 || e.stun > 0) ? 1.35 : (eleOnBench ? 1.20 : 1.0)) : 1.0
      const maidMult = maidBond ? (e.vuln > 0 ? 1.30 : (niyaOnBench ? 1.18 : 1.0)) : 1.0
      const chronoMult = (chronoBond && e.slow > 0) ? 1.28 : 1.0
      const foxMult = foxBond ? ((e.vuln > 0 || e.slow > 0 || e.stun > 0) ? 1.32 : (shunOnBench ? 1.18 : 1.0)) : 1.0
      const motherMult = (id === 'lilim_clone' && e.stun > 0 && this.hasBond('demon_mother_daughter')) ? 1.38 : 1.0
      const hitDmg = power * (e === target || skill ? 1 : .62) * execute * bossMult * mayaNuke * vampMult * maidMult * chronoMult * foxMult * motherMult * samaelExecMult * necroCenter
      const appliedDmg = this.resolveHitDamage({ source: u, target: e, amount: hitDmg, kind: skill ? 'skill' : 'basic', canCrit: true, heavy: heavy || skill })
      if (pactBond && (e.vuln > 0 || e.slow > 0) && e.hp > 0) {
        if (e === target) this.effect('blood_detonate', e, '#ff2f5e', .34, {core: '#ffe0f1'})
        this.resolveHitDamage({ source: u, target: e, amount: appliedDmg * 0.25, kind: 'derived', canCrit: false, heavy: false })
      }
      if (echoC && e.hp > 0 && e === target) {
        this.resolveHitDamage({ source: echoC, target: e, amount: this.stats(echoC, false).atk * 0.35, kind: 'proc', canCrit: false, heavy: false })
      }
    }
  }
  find(u) {
    let chosen = null
    const center = u.squad || u
    const maxD = u.def.globalRange ? Infinity : this.effectiveRange(u) * TILE_SIZE
    for (const e of this.enemies) {
      if (e.hp <= 0 || worldDistance(center, e) > maxD) continue
      if (e.boss) return e
      if (!chosen || e.d > chosen.d) chosen = e
    }
    return chosen
  }
  release(u, skill) {
    const sq = u.squad
    if (u.def.noAttack) {
      if (!skill) return
      const d = u.def
      u.mp = 0
      u.flash = .06
      const isTrie = d.id === 'trie_cat'
      u.auraBoost = isTrie ? 4.0 : 3.5
      this.invalidateBuffs()
      this.effect('cast_sigil', {x:sq.x, y:sq.y}, d.meta.color, .48, {
        style: d.meta.style,
        rank: d.rank,
        label: d.meta.title
      })
      const rad = (isTrie ? AURA_RADIUS.trie_cat : AURA_RADIUS.jamiel_s) * TILE_SIZE
      this.effect(isTrie ? 'trie_meow' : 'jamiel_pulse', {x:sq.x, y:sq.y}, d.meta.color, .65, {size: rad, core: d.meta.core})
      const bonusMp = isTrie ? 10 : Math.min(28, 18 + this.levels.debuffer)
      for (const asq of this.squads) {
        if (asq === sq || worldDistance(sq, asq) > rad) continue
        for (const ally of asq.members) {
          if (!ally.def.noAttack && !ally.def.isolatedMp && !(ally.selfBuff > 0)) {
            ally.mp = Math.min(100, ally.mp + bonusMp)
          }
        }
      }
      return
    }
    const e = u.target?.hp > 0 ? u.target : this.find(u)
    if (!e) return
    const d = u.def, key = skill ? d.skill : d.attack
    if (skill) {
      u.mp = 0
      u.flash = .06
      const isHigh = d.rank >= 3
      const showCutin = isHigh || d.id === 'xiaoyang_dragon'
      if (isHigh) {
        this.juice(d.rank === 4 ? 50 : 45, d.rank === 4 ? 6.5 : 5.5)
        this.effect('ult_dim', {x:0, y:0}, d.meta.color, d.rank === 4 ? .30 : .26)
      }
      if (showCutin) {
        this.onUlt(d, d.meta.title)
      }
      this.effect('cast_sigil', {x:sq.x, y:sq.y}, d.meta.color, (isHigh || d.meta.kanjiFont) ? .76 : .40, {
        style: d.meta.style,
        rank: d.rank,
        label: (d.rank >= 2 || d.meta.kanjiFont) ? d.meta.title : '',
        kanjiFont: !!d.meta.kanjiFont
      })
      if (d.id === 'cyansword_hero' && this.hasBond('blade_lineage')) {
        u.mp = 25
      }
      if (d.id === 'pink_flower' && this.hasBond('blood_thorn_pact')) {
        for (const ally of this.units) {
          if (ally.def.id === 'wolf_rubysword') ally.mp = Math.min(100, ally.mp + 25)
        }
      }
      if (d.id === 'maya_noble' && this.hasBond('master_maid')) {
        for (const ally of this.units) {
          if (ally.def.id === 'niya_maid') ally.mp = Math.min(100, ally.mp + 20)
        }
      }
      if (d.id === 'kairos_chrono') {
        u.skillCasts = (u.skillCasts || 0) + 1
        if (u.skillCasts % 20 === 0) {
          this.timeFreeze += 1.0
          this.effect('time_freeze', {x:sq.x, y:sq.y}, '#7cf2ff', .90, {core: '#ffae38'})
          this.notify('시간조작 발동! 타이머 1초 정지', '#7cf2ff', true)
        }
        if (this.hasBond('chrono_reaper')) {
          for (const ally of this.units) {
            if (ally.def.id === 'necro_scythe') ally.mp = Math.min(100, ally.mp + 12)
          }
        }
      }
      if (d.id === 'gumiho_fire' && this.hasBond('fox_tsundere')) {
        for (const ally of this.units) {
          if (ally.def.id === 'shun_wraith') ally.mp = Math.min(100, ally.mp + 18)
        }
      }
      if (d.id === 'freya_oracle') {
        u.auraBoost = 4.5
        this.invalidateBuffs()
      }
      if (d.id === 'ludia_fortune') {
        u.auraBoost = 4.0
        this.invalidateBuffs()
      }
      if (d.id === 'rene_blade') {
        u.selfBuff = 5.0
        this.effect('rene_rush', {x:sq.x, y:sq.y}, d.meta.color, .52, {core: d.meta.core})
      }
      if (d.id === 'lilim_clone') {
        u.skillCasts = (u.skillCasts || 0) + 1
        const need = this.hasBond('demon_mother_daughter') ? 12 : 15
        if (u.skillCasts % need === 0 && this.countById('lilim_clone') < 12) {
          const cp = clampToDeck(sq.x + (Math.random() * 56 - 28), sq.y + (Math.random() * 36 - 18), 28, 18)
          this.place(this.byId.lilim_clone, cp, false)
          this.effect('pillar', cp, '#ff7ad9', .64)
          this.notify('릴림 자가복제! "나도 끼어야지!"', '#ff7ad9', true)
        }
      }
      if (d.id === 'zirnitra_mage') {
        if (this.magicSurgeCooldown <= 0) {
          this.zirnitraMp = 0
          for (const z of this.units) if (z.def.id === 'zirnitra_mage') z.mp = 0
          this.magicSurgeTime = 4.0
          this.magicSurgeCooldown = 16.0
          this.effect('zirnitra_surge', {x:sq.x, y:sq.y}, '#38e8ff', 1.0, {core: '#ffffff'})
          this.notify('지르니트라 마력 해방! 4초간 마딜 ×1.50 · 물/마 ×1.25!', '#38e8ff', true)
        }
      }
      // ---- Bidirectional Bond Triggers (Field + Bench, shared cooldown, zero recursion!) ----
      if (d.id === 'blonde_sword') {
        if (this.hasBond('paradox_self') && this._paradoxCd <= 0) {
          this._paradoxCd = 1.8
          const cUnit = this.allUnits().find(x => x.def.id === 'batwing_demon')
          if (cUnit) {
            this.effect('dark_cleave', e, '#b474ff', .48, {core: '#f1e3ff'})
            const cDmg = this.stats(cUnit, true).atk * 1.80
            for (const foe of this.enemies) {
              if (foe.hp > 0 && worldDistance(e, foe) <= 1.25 * TILE_SIZE) this.resolveHitDamage({ source: cUnit, target: foe, amount: cDmg, kind: 'proc', canCrit: false, heavy: true })
            }
          }
        }
        // Reverse trigger when Otina is stored on the bench!
        if (this.hasBond('back_to_back') && this._b2bCd <= 0 && !this.squads.some(q => q.def.id === 'pistol_girl')) {
          const otina = this.allUnits().find(x => x.def.id === 'pistol_girl')
          if (otina) {
            this._b2bCd = 1.6
            this.effect('muzzle_blast', e, '#7cf2ff', .38, {core: '#ffffff'})
            const oDmg = this.stats(otina, true).atk * 1.40
            for (const foe of this.enemies) {
              if (foe.hp > 0 && worldDistance(e, foe) <= 1.05 * TILE_SIZE) this.resolveHitDamage({ source: otina, target: foe, amount: oDmg, kind: 'proc', canCrit: false, heavy: true })
            }
          }
        }
      }
      if (d.id === 'batwing_demon') {
        // Reverse trigger when Clay is stored on the bench!
        if (this.hasBond('paradox_self') && this._paradoxCd <= 0 && !this.squads.some(q => q.def.id === 'blonde_sword')) {
          const clay = this.allUnits().find(x => x.def.id === 'blonde_sword')
          if (clay) {
            this._paradoxCd = 1.8
            this.effect('iaido_line', e, '#a8e6ff', .42, {core: '#ffffff', angle: Math.atan2(e.y - u.y, e.x - u.x)})
            const kDmg = this.stats(clay, true).atk * 1.60
            for (const foe of this.enemies) {
              if (foe.hp > 0 && worldDistance(e, foe) <= 1.15 * TILE_SIZE) {
                foe.stun = Math.max(foe.stun, .45 * (foe.boss ? .42 : 1))
                animate(foe, 'stun')
                this.resolveHitDamage({ source: clay, target: foe, amount: kDmg, kind: 'proc', canCrit: false, heavy: true })
              }
            }
          }
        }
        // Reverse trigger when Otina is stored on the bench!
        if (this.hasBond('echo_partner') && this._echoCd <= 0 && !this.squads.some(q => q.def.id === 'pistol_girl')) {
          const otina = this.allUnits().find(x => x.def.id === 'pistol_girl')
          if (otina) {
            this._echoCd = 1.6
            this.effect('muzzle_blast', e, '#7cf2ff', .38, {core: '#b474ff'})
            const oDmg = this.stats(otina, true).atk * 1.40
            for (const foe of this.enemies) {
              if (foe.hp > 0 && worldDistance(e, foe) <= 1.05 * TILE_SIZE) this.resolveHitDamage({ source: otina, target: foe, amount: oDmg, kind: 'proc', canCrit: false, heavy: true })
            }
          }
        }
      }
      if (d.id === 'pistol_girl') {
        if (this.hasBond('back_to_back') && this._b2bCd <= 0) {
          this._b2bCd = 1.6
          const clay = this.allUnits().find(x => x.def.id === 'blonde_sword')
          if (clay) {
            this.effect('iaido_line', e, '#a8e6ff', .40, {core: '#ffffff', angle: Math.atan2(e.y - u.y, e.x - u.x)})
            const kDmg = this.stats(clay, true).atk * 1.60
            for (const foe of this.enemies) {
              if (foe.hp > 0 && worldDistance(e, foe) <= 1.15 * TILE_SIZE) {
                foe.stun = Math.max(foe.stun, .45 * (foe.boss ? .42 : 1))
                animate(foe, 'stun')
                this.resolveHitDamage({ source: clay, target: foe, amount: kDmg, kind: 'proc', canCrit: false, heavy: true })
              }
            }
          }
        }
        if (this.hasBond('echo_partner')) {
          this._echoCount = (this._echoCount || 0) + 1
          if (this._echoCount >= 2 && this._echoCd <= 0) {
            this._echoCount = 0
            this._echoCd = 1.2
            const cUnit = this.allUnits().find(x => x.def.id === 'batwing_demon')
            if (cUnit) {
              this.effect('dark_cleave', e, '#b474ff', .50, {core: '#7cf2ff'})
              const cDmg = this.stats(cUnit, true).atk * 2.0
              for (const foe of this.enemies) {
                if (foe.hp > 0 && worldDistance(e, foe) <= 1.35 * TILE_SIZE) this.resolveHitDamage({ source: cUnit, target: foe, amount: cDmg, kind: 'proc', canCrit: false, heavy: true })
              }
            }
          }
        }
      }
      if (d.id === 'suit_gunfu') {
        u.auraBoost = 3.0
        this.invalidateBuffs()
        this.effect('merc_aura', {x:sq.x, y:sq.y}, d.meta.color, .55, {size: 118, core: d.meta.core})
      } else if (d.id === 'makina_drone') {
        u.auraBoost = 5.0
        this.invalidateBuffs()
        this.effect('merc_aura', {x:sq.x, y:sq.y}, d.meta.color, .55, {size: AURA_RADIUS.makina_drone * TILE_SIZE, core: d.meta.core})
      } else if (d.id === 'whitewing_angel') {
        u.auraBoost = 4.0
        this.invalidateBuffs()
        const rad = AURA_RADIUS.whitewing_angel * TILE_SIZE
        for (const asq of this.squads) {
          if (asq === sq || worldDistance(sq, asq) > rad) continue
          for (const ally of asq.members) {
            if (!ally.def.noSkill && !ally.def.isolatedMp && !(ally.selfBuff > 0)) ally.mp = Math.min(100, ally.mp + 20)
          }
        }
      } else if (d.id === 'furcoat_boss') {
        u.selfBuff = 6.0
        this.effect('vampire_awaken', {x:sq.x, y:sq.y}, d.meta.color, .55, {size: 120, core: d.meta.core})
        return this.impact(u, e, true, 0.72)
      } else if (d.id === 'garm_claw') {
        u.selfBuff = this.hasBond('hound_and_beauty') ? 7.5 : 6.0
        this.effect('vampire_awaken', {x:sq.x, y:sq.y}, d.meta.color, .60, {size: 132, core: d.meta.core})
        return this.impact(u, e, true, 1.0)
      } else if (d.id === 'blood_dress') {
        const marked = this.enemies.filter(a => a.hp > 0 && a.bloodMark > 0)
        if (marked.length) {
          const baseAtk = this.stats(u, true).atk
          const splashed = new Set()
          for (const m of marked) {
            const stacks = m.bloodMark
            const dmg = baseAtk * [0, 0.98, 1.35, 1.72][stacks] * (2.35 + .35 * d.rank)
            this.effect('blood_detonate', m, d.meta.color, .52, {size: 0.85 * TILE_SIZE, core: d.meta.core})
            m.slow = Math.max(m.slow, .35)
            m.vuln = Math.min(1.5, m.vuln + .28)
            m.curse = 4
            m.bloodMark = 0
            m.bloodMarkTime = 0
            this.resolveHitDamage({ source: u, target: m, amount: dmg, kind: 'skill', canCrit: true, baseCrit: 0.18, heavy: true })
            for (const other of this.enemies) {
              if (other === m || other.hp <= 0 || splashed.has(other)) continue
              if (worldDistance(m, other) <= 0.85 * TILE_SIZE) {
                splashed.add(other)
                other.slow = Math.max(other.slow, .35)
                other.vuln = Math.min(1.5, other.vuln + .28)
                other.curse = 4
                this.resolveHitDamage({ source: u, target: other, amount: dmg * 0.5, kind: 'skill', canCrit: false, heavy: false })
              }
            }
          }
          return
        }
      }
    } else if (!(u.selfBuff > 0) && !d.isolatedMp) {
      const buffs = this.buffsAt(sq)
      let bonusMp = 0
      if (d.id === 'redcoat_chain' && this.hasBond('vampire_friends')) {
        if (this.units.some(x => x.def.id === 'furcoat_boss' && x.selfBuff > 0)) bonusMp = 6
        else if (this.bench.some(q => q?.def.id === 'furcoat_boss')) bonusMp = 4
      }
      const arcaneMp = d.damageType === 'magic' ? Math.min(9, 0.35 * this.levels.magic)
        : d.damageType === 'hybrid' ? Math.min(4.5, 0.18 * this.levels.magic) : 0
      const freyaMpMult = (d.id === 'freya_oracle' && this.hasBond('cat_and_master')) ? 1.20 : 1.0
      const lilithMpMult = (d.id === 'lilith_queen' && this.hasBond('demon_mother_daughter')) ? 1.18 : 1.0
      u.mp = Math.min(100, u.mp + (d.mpGain + 5 * u.stars + bonusMp + arcaneMp) * buffs.mpMult * freyaMpMult * lilithMpMult)
    }
    if (key.endsWith('_slash')) return this.impact(u, e, skill)
    const count = skill ? (volleys[d.id] || 1) : (d.id === 'elysia_draw' ? 2 : 1)
    const effR = this.effectiveRange(u)
    const targets = this.enemies.filter(a => a.hp > 0 && (d.globalRange || worldDistance(sq, a) <= effR * TILE_SIZE))
    const bounces = d.id === 'armed_wilson' ? 2 : 0
    const stagger = d.id === 'elysia_draw' ? (skill ? .055 : .07) : .08
    for (let i = 0; i < count; i++) {
      let firstTarget = e
      if (i) {
        if (d.id === 'elysia_draw' && targets.length > 1) {
          const alt = targets.filter(t => t !== e)
          firstTarget = alt[(i - 1) % alt.length] || targets[i % targets.length] || e
        } else {
          firstTarget = targets[i % targets.length] || e
        }
      }
      this.shots.push({x:u.x, y:u.y - 10, u, e:firstTarget,
        key:i ? d.attack : key, skill:skill && !i, delay:i * stagger, volley:i > 0, age:0,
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

  // ---- Free-Roaming Squad AI + Soft Boids Separation ----
  updateSquadAI(s, dt) {
    const anyActive = s.members.some(u => u.stun <= 0)
    if (!anyActive) { s.vx = s.vy = 0; s.moving = false; return }
    const speed = ROAM_SPEED[s.def.rangeType] || 180
    let goalX = s.x, goalY = s.y, wantMove = false

    if (s.locked) {
      goalX = s.holdX; goalY = s.holdY
      wantMove = Math.hypot(goalX - s.x, goalY - s.y) > 4
    } else if (s.holdTime > 0) {
      s.holdTime = Math.max(0, s.holdTime - dt)
      goalX = s.holdX; goalY = s.holdY
      wantMove = Math.hypot(goalX - s.x, goalY - s.y) > 4
    } else if (s.def.id === 'violetta_bar') {
      s.vx = s.vy = 0; s.moving = false
      return
    } else if (s.def.isBuffer) {
      if ((s.aiCd -= dt) <= 0) {
        s.aiCd = 0.45
        const allies = this.squads.filter(q => q !== s && !q.def.isBuffer)
        if (allies.length) {
          const cx = allies.reduce((n, q) => n + q.x, 0) / allies.length
          const cy = allies.reduce((n, q) => n + q.y, 0) / allies.length
          if (Math.hypot(cx - s.x, cy - s.y) > 36) {
            const p = clampToDeck(cx, cy, 28, 18)
            s.goalX = p.x; s.goalY = p.y; s.hasGoal = true
          } else {
            s.hasGoal = false
          }
        }
      }
      if (s.hasGoal) {
        goalX = s.goalX; goalY = s.goalY
        wantMove = Math.hypot(goalX - s.x, goalY - s.y) > 10
        if (!wantMove) s.hasGoal = false
      }
    } else if (!s.def.globalRange && this.enemies.length > 0) {
      const lead = s.members[0]
      if (!this.find(lead)) {
        // Target Boss first, else leading enemy once it enters the rooftop lane (avoid entrance spawn-camping)
        let target = this.enemies.find(e => e.hp > 0 && e.boss && e.d >= 120)
        if (!target) {
          for (const e of this.enemies) {
            if (e.hp > 0 && e.d >= 120 && (!target || e.d > target.d)) target = e
          }
        }
        if (target) {
          const pred = path(target.d + target.speed * 0.25 * (1 - target.slow * (target.boss ? .5 : 1)))
          const p = clampToDeck(pred.x, pred.y, 28, 18)
          goalX = p.x; goalY = p.y
          wantMove = Math.hypot(goalX - s.x, goalY - s.y) > 8
        }
      }
    }

    let vx = 0, vy = 0
    if (wantMove) {
      const dx = goalX - s.x, dy = goalY - s.y
      const dist = Math.hypot(dx, dy) || 1
      const stepSpd = Math.min(speed, dist / Math.max(dt, 1e-3))
      vx += (dx / dist) * stepSpd
      vy += (dy / dist) * stepSpd
    }

    // Adaptive soft Boids separation (skip for stationary locked squads so allies cannot push them)
    let sx = 0, sy = 0
    if (!(s.locked && !wantMove)) {
      const squadN = this.squads.length
      const sepR = Math.max(26, Math.min(48, 52 - Math.max(0, squadN - 10) * 1.4))
      const sepPush = Math.max(70, 135 - Math.max(0, squadN - 14) * 3)
      for (const o of this.squads) {
        if (o === s) continue
        const dx = s.x - o.x, dy = s.y - o.y
        const d = Math.hypot(dx, dy)
        if (d > 0.01 && d < sepR) {
          const push = ((sepR - d) / sepR) * (s.holdTime > 0 ? Math.min(45, sepPush * 0.4) : sepPush)
          sx += (dx / d) * push
          sy += (dy / d) * push
        } else if (d <= 0.01) {
          sx += (s.uid > o.uid ? 1 : -1) * 45
        }
      }
    }
    vx += sx; vy += sy
    const mag = Math.hypot(vx, vy)
    if (mag > speed) { vx = (vx / mag) * speed; vy = (vy / mag) * speed }

    if (mag > 4) {
      const p = clampToDeck(s.x + vx * dt, s.y + vy * dt, 28, 18)
      const actualMove = Math.hypot(p.x - s.x, p.y - s.y)
      s.x = p.x; s.y = p.y
      s.moving = actualMove > 0.15
      if (s.moving && Math.abs(vx) > 8) {
        const f = Math.sign(vx)
        for (const u of s.members) {
          if (u.state !== 'attack' && u.state !== 'skill' && u.stun <= 0) u.face = f
        }
      }
    } else {
      s.moving = false
    }
    this.syncMembers(s, false)
  }

  tower(u, dt) {
    u.age += dt
    u.cd -= dt
    u.flash = Math.max(0, (u.flash || 0) - dt)
    u.selfBuff = Math.max(0, (u.selfBuff || 0) - dt)
    const prevAura = u.auraBoost || 0
    if (prevAura > 0) {
      u.auraBoost = Math.max(0, prevAura - dt)
      if (u.auraBoost === 0) this.invalidateBuffs()
    }
    if (u.stun > 0) {
      u.stun = Math.max(0, u.stun - dt)
      if (!u.stun) animate(u, u.squad.moving ? 'walk' : 'idle')
      return
    }
    if (u.state === 'attack' || u.state === 'skill') {
      if (!u.fired && u.age >= .375 * u.cycle) {
        u.fired = true
        this.release(u, u.state === 'skill')
      }
      if (u.age < u.cycle) return
      animate(u, u.squad.moving ? 'walk' : 'idle')
    }
    if (u.def.noAttack) {
      if (!u.def.noSkill && this.enemies.length > 0) {
        const buffs = this.buffsAt(u.squad)
        u.mp = Math.min(100, u.mp + (18 + 2.0 * this.levels.debuffer) * buffs.mpMult * dt)
        if (u.mp >= 100) {
          u.target = null
          u.fired = false
          u.cd = 1
          u.cycle = 1
          animate(u, 'skill')
          return
        }
      }
      if (u.def.noSkill) u.mp = 0
      const desired = u.squad.moving ? 'walk' : 'idle'
      if (u.state !== desired) animate(u, desired)
      return
    }
    if (this.enemies.length > 0 && !(u.selfBuff > 0) && !u.def.isolatedMp) {
      const buffs = this.buffsAt(u.squad)
      if (buffs.mpRegen > 0) u.mp = Math.min(100, u.mp + buffs.mpRegen * dt)
    }
    const skill = u.def.isolatedMp ? (this.zirnitraMp >= 100 && this.magicSurgeCooldown <= 0) : (u.mp >= 100)
    const target = this.find(u)
    if (!target) {
      const desired = u.squad.moving ? 'walk' : 'idle'
      if (u.state !== desired) animate(u, desired)
      return
    }
    if (u.cd > 0 && !skill) {
      const desired = u.squad.moving ? 'walk' : 'idle'
      if (u.state !== desired) animate(u, desired)
      return
    }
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
        const burnMult = (e.caster?.def.id === 'gumiho_fire' && this.hasBond('fox_tsundere')) ? 1.30 : 1.0
        this.resolveHitDamage({ source: e.caster, target: e, amount: this.stats(e.caster, true).atk * .30 * burnMult, kind: 'dot', canCrit: false, heavy: false })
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
    if (!e.roarZones && e.roar <= 1.55) {
      const targets = [...this.squads]
        .sort((a, b) => worldDistance(e, a) - worldDistance(e, b))
        .slice(0, this.wave >= 10 ? 3 : 2)
      if (!targets.length) {
        e.roar = 4
        return
      }
      e.roarZones = targets.map(s => ({ x: s.x, y: s.y, r: 96 }))
      this.notify('보스 포효 임박! 드래그해 피하세요!', '#ff837b')
    }
    if (e.roar <= 0) {
      for (const s of this.squads) {
        if (!e.roarZones.some(z => worldDistance(s, z) <= z.r)) continue
        for (const u of s.members) {
          if (u.def.stunImmune) {
            u.mp = Math.min(100, u.mp + 25)
            this.effect('number', u, '#ff9bd1', .85, {text:'IMMUNE!', crit:false, x:u.x, y:u.y - 36})
            continue
          }
          u.stun = 1.6
          animate(u, 'stun')
        }
      }
      e.roarZones = null
      e.roar = 9
      this.effect('roar', e, '#ff304f', .62, {size:330})
      this.juice(45, 6)
    }
  }
  stepTarotCutin(dt) {
    if (!this.tarotEvent) return false
    this.tarotEvent.age += dt
    if (this.tarotEvent.kind === 'fail' && !this.tarotEvent.triggered && this.tarotEvent.age >= 1.95) {
      this.tarotEvent.triggered = true
      this.chickenTime = 3.0
      this.juice(35, 5)
    }
    if (this.tarotEvent.age >= this.tarotEvent.dur) {
      this.tarotEvent = null
    }
    return true
  }
  step(dt) {
    if (this.result) return
    if (this.tarotEvent) {
      this.stepTarotCutin(dt)
      return
    }
    this.time += dt
    if (this.chickenTime > 0) {
      this.chickenTime = Math.max(0, this.chickenTime - dt)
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
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.stun > 0) continue
        e.d += e.speed * dt * (1 - e.slow * (e.boss ? .5 : 1))
        Object.assign(e, path(e.d))
      }
      for (const s of this.squads) {
        for (const u of s.members) u.age += dt
      }
      return
    }
    const combatFlow = this.wave > 0 && !(this.timeFreeze > 0)
    if (combatFlow) {
      const hadFortune = this.fortuneBuffTime > 0
      this.fortuneBuffTime = Math.max(0, this.fortuneBuffTime - dt)
      if (hadFortune && this.fortuneBuffTime === 0) this.invalidateBuffs()
      this.magicSurgeTime = Math.max(0, this.magicSurgeTime - dt)
      this.magicSurgeCooldown = Math.max(0, this.magicSurgeCooldown - dt)
      const fieldZirs = this.units.filter(u => u.def.id === 'zirnitra_mage')
      if (fieldZirs.length > 0) {
        this.zirnitraMp = Math.min(100, this.zirnitraMp + 6.25 * dt)
        for (const z of fieldZirs) z.mp = this.zirnitraMp
      }
    }
    this.invalidateBuffs()
    this._paradoxCd = Math.max(0, this._paradoxCd - dt)
    this._b2bCd = Math.max(0, this._b2bCd - dt)
    this._echoCd = Math.max(0, this._echoCd - dt)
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
      const frozen = this.timeFreeze > 0
      if (frozen) this.timeFreeze = Math.max(0, this.timeFreeze - dt)
      else this.waveTime -= dt
      if (this.boss && !frozen && (this.bossTime -= dt) <= 0) {
        this.result = '보스 제한 시간 초과'
        return
      }
      if (this.remaining && (this.spawnCd -= dt) <= 0) {
        this.spawn()
        this.remaining--
        this.spawnCd = 17 / (14 + Math.min(20, this.wave) + Math.floor(Math.max(0, this.wave - 20) / 2))
        if (this.result) return
      }
    }
    for (const s of this.squads) this.updateSquadAI(s, dt)
    this.invalidateBuffs()
    for (const s of this.squads) for (const u of s.members) this.tower(u, dt)
    this.shots = this.shots.filter(s => this.projectile(s, dt))
    for (const e of this.enemies) if (e.hp > 0) this.monster(e, dt)
    this.enemies = this.enemies.filter(e => e.hp > 0)
    if (!this.wave || this.remaining || this.boss) return
    if (!this.endless && this.wave === FINAL_WAVE) {
      if (!this.enemies.length) this.result = 'victory'
      return
    }
    if (!this.enemies.length) this.waveTime = Math.min(3, this.waveTime)
    if (this.waveTime <= 0) this.next()
  }
}
