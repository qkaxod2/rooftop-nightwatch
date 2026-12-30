import { CONTRACTS, risk, readArchive, saveArchive, recordResult } from './campaign.js?v=meter1'
import { TACTICS, DRAFT_COST, DRAFT_WAVES, ENHANCEMENTS } from './tactics.js'
import { STAGE_W, STAGE_H } from './arena.js'
import { Match, FINAL_WAVE, RECIPES, ARMED_FUSIONS, BONDS, REROLL_COST, prepare, prepareMonsters, borders, ranks, types, ranges } from './simulation.js?v=meter1'
import { icons } from './icons.js'
import { loadImage, loadAtlas, encounterSkins, renderer, portrait } from './render.js?v=ba23993'
import { sfx } from './audio.js'

const $ = id => document.getElementById(id)
const stage = $('stage'), board = $('board'), modal = $('modal'), drawer = $('recipe-drawer'), gamblePop = $('gamble-popover'), pickPop = $('pick-popover'), benchPop = $('bench-popover')
const titleItems = [...document.querySelectorAll('.title-item')]
const tracks = { physical: 'phys', magic: 'magic', debuffer: 'debuff' }
const keys = {
  Space: 'summon', KeyS: 'summon', KeyQ: 'lucky', KeyW: 'jackpot', KeyE: 'pick-toggle',
  KeyD: 'damage-log', KeyH: 'hold', KeyG: 'hold-all', KeyV: 'select-all', KeyT: 'fortune-btn',
  KeyB: 'bench-expand', KeyR: 'recipes', KeyF: 'speed', KeyP: 'pause', KeyA: 'auto-merge', KeyZ: 'auto-awaken', KeyX: 'shake-toggle',
  Digit1: 'physical', Digit2: 'magic', Digit3: 'debuffer'
}

const AUTO_MERGE_KEY = 'usual_saviors_auto_merge'
const AUTO_AWAKEN_KEY = 'usual_saviors_auto_awaken'
const SHAKE_KEY = 'usual_saviors_shake'
let autoMerge = false, autoAwaken = false, screenShake = true
let pickTab = 0
try {
  autoMerge = localStorage.getItem(AUTO_MERGE_KEY) === '1'
  autoAwaken = localStorage.getItem(AUTO_AWAKEN_KEY) === '1'
  screenShake = localStorage.getItem(SHAKE_KEY) !== '0'
} catch {}

let data, monsters, heroById, houndDef, game, gfx
let screen = 'title' // 'title' | 'deploying' | 'playing' | 'paused' | 'defeating' | 'result'
let codexTab = 'recipes', highlightRecipeId = '', lastTrackerSig = ''
let titleIndex = 0, titleTime = 0, deployAge = 0
const DEPLOY_DUR = 0.48
let defeatAge = 0, defeatActive = false, defeatIsEndless = false, defeatReason = '', defeatSlamPlayed = false, defeatShatterPlayed = false
const DEFEAT_SLAM_AT = 1.75, DEFEAT_SHATTER_AT = 3.75, DEFEAT_TOTAL = 4.95
let speed = 1, hover = null, press = null, drag = null, selectBox = null, lastTap = null, lastPortrait, ultTimer = null
let benchTierFilter = -1, lastVaultSig = '', hoverBenchZone = false
const benchSlotPortraits = new Map()
const juice = { stopMs: 0, shakePx: 0, shakeAge: 0, shakeDur: .22, lastCritStopAt: 0 }

function resize() {
  document.documentElement.style.setProperty('--stage-scale', Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H))
}
window.addEventListener('resize', resize)
resize()

function setScreen(next) {
  screen = next
  stage.dataset.screen = next
}

function updateSoundUI() {
  const muted = sfx.isMuted()
  $('title-sound').setAttribute('aria-pressed', String(muted))
  put('sound-state', muted ? 'SOUND OFF' : 'SOUND ON')
}

function updateAutoUI() {
  $('auto-merge').setAttribute('aria-pressed', String(autoMerge))
  $('auto-awaken').setAttribute('aria-pressed', String(autoAwaken))
  if (game) {
    game.autoMerge = autoMerge
    game.autoAwaken = autoAwaken
  }
}

function updateShakeUI() {
  $('shake-toggle')?.setAttribute('aria-pressed', String(screenShake))
}

function runAutoSweep() {
  if (!game) return false
  game.autoMerge = autoMerge
  game.autoAwaken = autoAwaken
  const changed = game.sweepAuto()
  if (changed) sfx.merge()
  return changed
}

function roleBadgesHtml(d, activeBonds = []) {
  const b = d.badges || {}
  let out = ''
  if (d.isArmed) out += '<span class="role-tag armed">★무장</span>'
  if (d.heavyStun) out += '<span class="role-tag heavy">⚡강기절</span>'
  else if (d.isStunner) out += '<span class="role-tag stun">⚡기절</span>'
  if (d.isDebuffer) out += `<span class="role-tag debuff">${b.debuffLabel || '▼디버프'}</span>`
  if (d.isBuffer) out += `<span class="role-tag buff">${b.buffLabel || '▲공속버프'}</span>`
  if (d.uniqueCap) out += '<span class="role-tag immune">✦1기한정</span>'
  if (b.extraTags) {
    for (const tag of b.extraTags) out += `<span class="role-tag ${tag.cls}">${tag.label}</span>`
  }
  if (d.stunImmune) out += '<span class="role-tag immune">🛡면역</span>'
  if (d.isHybrid) out += `<span class="role-tag hybrid">${d.globalRange ? '✦물마·전맵' : '✦물/마'}</span>`
  for (const bond of activeBonds) out += `<span class="role-tag bond" title="${bond.desc}">◆${bond.name}</span>`
  return out
}

function setTitleIndex(idx, playSound = false) {
  titleIndex = (idx + titleItems.length) % titleItems.length
  titleItems.forEach((el, i) => el.classList.toggle('active', i === titleIndex))
  if (playSound) sfx.nav()
}

function triggerJuice(stopMs = 40, shakePx = 4.5, crit = false) {
  if (crit) {
    const now = performance.now()
    if (now - juice.lastCritStopAt < 160) return
    juice.lastCritStopAt = now
    sfx.crit()
  }
  if (!screenShake) {
    juice.stopMs = 0
    juice.shakePx = 0
    return
  }
  juice.stopMs = Math.max(stopMs, juice.stopMs)
  juice.shakePx = Math.max(shakePx, juice.shakePx * Math.max(0, 1 - juice.shakeAge / juice.shakeDur))
  juice.shakeAge = 0
}
function shakeOffset() {
  if (!screenShake) return { x: 0, y: 0 }
  const amp = juice.shakePx * Math.max(0, 1 - juice.shakeAge / juice.shakeDur) ** 2
  const axis = () => Math.round((Math.random() * 2 - 1) * amp / 2) * 2
  return amp < 1 ? { x: 0, y: 0 } : { x: axis(), y: axis() }
}
function put(el, value) {
  if (typeof el === 'string') el = $(el)
  if (el.textContent !== String(value)) el.textContent = value
}
function notify(text, color = '#f4ecd8', banner = false) {
  if (banner && text.includes('출현')) sfx.boss()
  const el = $(banner ? 'banner' : 'toast')
  put(el, text)
  el.hidden = false
  el.style.color = color
  clearTimeout(el.timeout)
  el.timeout = setTimeout(() => el.hidden = true, banner ? 1400 : 1600)
}

function setGambleOpen(open) {
  if (open) { setPickOpen(false); setBenchOpen(false) }
  gamblePop.hidden = !open
  if (open && window.innerWidth > 900) {
    const sb = stage.getBoundingClientRect()
    const bb = $('gamble-toggle').getBoundingClientRect()
    const scale = sb.width / STAGE_W || 1
    gamblePop.style.left = Math.round((bb.left - sb.left) / scale) + 'px'
    gamblePop.style.right = 'auto'
  }
  $('gamble-toggle').setAttribute('aria-expanded', String(open))
}
function setPickOpen(open) {
  if (open) {
    gamblePop.hidden = true
    $('gamble-toggle').setAttribute('aria-expanded', 'false')
    setBenchOpen(false)
    drawPickShop()
  }
  pickPop.hidden = !open
  $('pick-toggle').setAttribute('aria-expanded', String(open))
}
function setBenchOpen(open) {
  if (open) {
    gamblePop.hidden = true
    $('gamble-toggle').setAttribute('aria-expanded', 'false')
    pickPop.hidden = true
    $('pick-toggle').setAttribute('aria-expanded', 'false')
    if (!drawer.hidden) closeCodex()
    benchPop.hidden = false
    $('bench-expand').setAttribute('aria-expanded', 'true')
    put('bench-expand', '접기▼')
    drawVault(true)
  } else {
    benchPop.hidden = true
    $('bench-expand').setAttribute('aria-expanded', 'false')
    put('bench-expand', '펼치기▲')
  }
}
function drawPickShop() {
  if (!data || !game) return
  const tabCommon = $('pick-tab-common')
  const tabRare = $('pick-tab-rare')
  tabCommon.classList.toggle('active', pickTab === 0)
  tabCommon.setAttribute('aria-selected', String(pickTab === 0))
  tabCommon.classList.toggle('has-tix', game.tickets > 0)
  put(tabCommon, game.tickets > 0 ? `1성 (${game.tickets})` : '1성 일반')

  tabRare.classList.toggle('active', pickTab === 1)
  tabRare.setAttribute('aria-selected', String(pickTab === 1))
  tabRare.classList.toggle('has-tix', game.rareTickets > 0)
  put(tabRare, game.rareTickets > 0 ? `희귀 ★${game.rareTickets}` : '2성 희귀')

  const grid = $('pick-grid')
  const units = data.filter(x => x.rank === pickTab)
  grid.dataset.tier = String(pickTab)
  if (grid.dataset.renderedTier !== String(pickTab) || grid.children.length !== units.length) {
    grid.dataset.renderedTier = String(pickTab)
    grid.replaceChildren()
    for (const d of units) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.dataset.id = d.id
      btn.innerHTML = `<canvas width="38" height="38"></canvas><span class="p-name">${d.name}</span><span class="p-tag"></span>`
      portrait(btn.querySelector('canvas'), d)
      btn.onclick = () => {
        if (screen !== 'playing' || !game) return
        const u = pickTab === 0 ? game.buyCommon(d.id) : game.buyRare(d.id)
        if (u) {
          sfx.summon()
          if (!runAutoSweep()) select(u.squad.uid)
          else if (!game.selectedSquad()) select(game.squads[0]?.uid || 0)
          const stillCan = pickTab === 0
            ? (game.tickets > 0 || game.gold >= game.pickCost(0))
            : (game.rareTickets > 0 || game.gold >= game.pickCost(1))
          if (!stillCan && game.tickets === 0 && game.rareTickets === 0) setPickOpen(false)
          else drawPickShop()
          refresh()
        }
      }
      grid.append(btn)
    }
  }
  const tixCount = pickTab === 0 ? game.tickets : game.rareTickets
  const cost = pickTab === 0 ? game.pickCost(0) : game.pickCost(1)
  const hasTicket = tixCount > 0
  const status = $('pick-status')
  put(status, hasTicket ? `${pickTab === 0 ? '1성' : '희귀'} 선택권 ${tixCount}장 (무료!)` : `${cost}G`)
  status.classList.toggle('free', hasTicket)

  const neededArmed = new Set()
  for (const f of ARMED_FUSIONS) {
    for (const [pid, need] of f.parts) {
      if (game.byId[pid]?.rank === pickTab && !game.allSquads().some(s => s.def.id === pid && s.members.length >= need)) {
        if (game.allUnits().some(u => u.def.id === f.id) || f.parts.some(([op]) => op !== pid && game.countById(op) > 0)) {
          neededArmed.add(pid)
        }
      }
    }
  }
  const missingForNear = new Set()
  for (const r of RECIPES) {
    const owned = r.ingredients.filter(id => game.countById(id) > 0)
    if (owned.length === 2) {
      const miss = r.ingredients.find(id => game.countById(id) === 0)
      if (miss) missingForNear.add(miss)
    }
  }
  const canAfford = hasTicket || game.gold >= cost
  for (const btn of grid.children) {
    const d = game.byId[btn.dataset.id]
    const ownedCount = game.countById(d.id)
    const capped = Boolean(d.uniqueCap && ownedCount >= 1)
    const needArmed = !capped && neededArmed.has(d.id)
    const needRecipe = !capped && !needArmed && missingForNear.has(d.id)
    const cls = 'pick-item' + (capped ? ' owned-cap' : (needArmed || needRecipe) ? ' needed' : ownedCount >= 2 ? ' pair' : '') + ((!canAfford && !capped) ? ' poor' : '')
    if (btn.className !== cls) btn.className = cls
    const tag = capped ? '보유(1/1)' : needArmed ? '★무장!' : needRecipe ? '★조합!' : ownedCount >= 2 ? 'x2' : ownedCount === 1 ? 'x1' : (pickTab === 0 ? '1성' : '희귀')
    put(btn.querySelector('.p-tag'), tag)
    const shouldDisable = capped || !canAfford
    if (btn.disabled !== shouldDisable) btn.disabled = shouldDisable
  }
}
function select(uid = 0) {
  if (!game) return
  game.setSelection(uid ? [uid] : [])
}
function benchDropZoneAtClient(clientX, clientY) {
  const el = document.elementFromPoint(clientX, clientY)
  if (!el) return false
  if (el.closest?.('#bench-bar')) return true
  if (!benchPop.hidden && el.closest?.('#bench-popover')) return true
  return false
}
function clearBenchDropHover() {
  $('bench-bar').classList.remove('drop-hover')
  benchPop.classList.remove('drop-hover')
  hoverBenchZone = false
}
function makeBenchSlotButton(g) {
  const btn = document.createElement('button')
  btn.type = 'button'
  btn.className = 'bench-slot'
  btn.dataset.id = g.id
  btn.innerHTML = '<canvas width="34" height="34"></canvas><span class="b-bond" hidden></span><span class="b-merge" hidden></span><span class="b-badge" hidden></span>'
  btn.onpointerdown = e => {
    if (screen !== 'playing' || !game || !e.isPrimary || e.button !== 0) return
    const uid = Number(btn.dataset.uid)
    if (!uid) return
    e.preventDefault()
    sfx.unlock()
    setGambleOpen(false)
    setPickOpen(false)
    press = { source: 'bench', uid, defId: g.id, clientX: e.clientX, clientY: e.clientY }
  }
  return btn
}
function drawBench() {
  if (!game) return
  const fieldCount = game.squads.length
  const unitCount = game.benchUnitCount()
  put('field-cap', `출격 ${fieldCount}팀`)
  put('bench-cap', `보관 ${unitCount}명`)
  const tierPrefix = benchTierFilter >= 0 ? ranks[benchTierFilter] + ' ' : ''
  const hasFieldInTier = game.squads.some(s => benchTierFilter < 0 || s.def.rank === benchTierFilter)
  const hasBenchInTier = game.bench.some(s => benchTierFilter < 0 || s.def.rank === benchTierFilter)
  const storeAllBtn = $('store-all')
  const deployAllBtn = $('deploy-all')
  storeAllBtn.disabled = !hasFieldInTier
  put(storeAllBtn, tierPrefix + '일괄보관')
  deployAllBtn.disabled = !hasBenchInTier
  put(deployAllBtn, tierPrefix + '일괄출격')

  // Update tier filter tabs with active state + live presence
  const tierCounts = [0, 0, 0, 0, 0]
  for (const s of game.bench) tierCounts[s.def.rank] += s.members.length
  for (const tab of $('bench-filters').children) {
    const t = Number(tab.dataset.tier)
    const active = t === benchTierFilter
    tab.classList.toggle('active', active)
    tab.setAttribute('aria-selected', String(active))
    tab.classList.toggle('has-items', t >= 0 ? tierCounts[t] > 0 : unitCount > 0)
    const baseLabel = t < 0 ? '전체' : ranks[t]
    const n = t < 0 ? unitCount : tierCounts[t]
    put(tab, n > 0 ? `${baseLabel} ${n}` : baseLabel)
  }

  // Reconcile grouped character slots IN PLACE (never replaceChildren during 75ms refresh!)
  const box = $('bench-slots')
  const groups = game.benchGroups(benchTierFilter)
  let emptyEl = box.querySelector('.bench-empty-msg')
  if (!groups.length) {
    for (const el of [...box.querySelectorAll('.bench-slot')]) {
      benchSlotPortraits.delete(el.dataset.id)
      el.remove()
    }
    if (!emptyEl) {
      emptyEl = document.createElement('span')
      emptyEl.className = 'bench-empty-msg'
      box.append(emptyEl)
    }
    put(emptyEl, benchTierFilter >= 0 ? `${ranks[benchTierFilter]} 보관 유닛 없음` : '드래그 또는 [일괄보관]으로 수납 (무제한)')
  } else {
    if (emptyEl) emptyEl.remove()
    const keepIds = new Set(groups.map(g => g.id))
    const existing = new Map()
    for (const el of [...box.querySelectorAll('.bench-slot')]) {
      if (!keepIds.has(el.dataset.id)) {
        benchSlotPortraits.delete(el.dataset.id)
        el.remove()
      } else {
        existing.set(el.dataset.id, el)
      }
    }
    groups.forEach((g, idx) => {
      let btn = existing.get(g.id)
      if (!btn) btn = makeBenchSlotButton(g)
      const firstUid = g.squads[0].uid
      btn.dataset.uid = String(firstUid)
      const cv = btn.querySelector('canvas')
      if (benchSlotPortraits.get(g.id) !== g.def) {
        portrait(cv, g.def)
        benchSlotPortraits.set(g.id, g.def)
      }
      btn.style.setProperty('--tier', borders[g.rank])
      const isSel = g.squads.some(s => s.uid === game.selectedUid)
      const cls = 'bench-slot' + (isSel ? ' selected' : '') + (g.bonded ? ' bonded' : '')
      if (btn.className !== cls) btn.className = cls
      const badgeEl = btn.querySelector('.b-badge')
      const label = g.maxStars ? '★' + g.maxStars : g.totalUnits > 1 ? 'x' + g.totalUnits : ''
      badgeEl.hidden = !label
      if (label) put(badgeEl, label)
      btn.querySelector('.b-bond').hidden = !g.bonded
      btn.querySelector('.b-merge').hidden = !g.hasMergeable
      btn.title = `${g.def.name} (${ranks[g.rank]} · ${g.totalUnits}명/${g.squads.length}팀) · 클릭 선택 / 더블클릭 출격 / 드래그 배치`
      if (box.children[idx] !== btn) box.insertBefore(btn, box.children[idx] || null)
    })
  }
  if (!benchPop.hidden) drawVault(false)
}
function drawVault(force = false) {
  if (!game || benchPop.hidden) return
  const sigParts = [
    game.selectedUid,
    game.squads.map(s => `${s.uid}:${s.def.id}:${s.members.length}:${s.members[0]?.stars || 0}`).join(','),
    game.bench.map(s => `${s.uid}:${s.def.id}:${s.members.length}:${s.members[0]?.stars || 0}:${game.bondsForSquad(s).length ? 1 : 0}`).join('|'),
    game.gold, game.gems
  ]
  const sig = sigParts.join(';')
  if (!force && sig === lastVaultSig) return
  lastVaultSig = sig

  const totalUnits = game.benchUnitCount()
  const totalSquads = game.bench.length
  put('vault-summary', `보관 ${totalUnits}명 (${totalSquads}팀) · 전장 ${game.squads.length}팀`)
  $('vault-store-all').disabled = game.squads.length === 0
  $('vault-deploy-all').disabled = totalSquads === 0

  const container = $('vault-tiers')
  container.replaceChildren()
  let renderedAny = false
  for (const t of [4, 3, 2, 1, 0]) {
    const groups = game.ownedGroups(t)
    if (!groups.length) continue
    renderedAny = true
    const bUnits = groups.reduce((n, g) => n + g.benchUnits, 0)
    const bSquads = groups.reduce((n, g) => n + g.benchSquads.length, 0)
    const fUnits = groups.reduce((n, g) => n + g.fieldUnits, 0)
    const fSquads = groups.reduce((n, g) => n + g.fieldSquads.length, 0)
    const sec = document.createElement('section')
    sec.className = 'vault-tier-sec'
    sec.style.setProperty('--tier', borders[t])
    const head = document.createElement('div')
    head.className = 'vault-tier-head'
    head.innerHTML = `<div class="vault-tier-label"><strong>${ranks[t]}</strong><span>보관 ${bUnits}명(${bSquads}팀) · 전장 ${fUnits}명(${fSquads}팀)</span></div>
      <div class="vault-tier-btns">
        <button type="button" class="vt-store" ${fSquads === 0 ? 'disabled' : ''}>등급 일괄보관</button>
        <button type="button" class="vt-deploy" ${bSquads === 0 ? 'disabled' : ''}>등급 일괄출격</button>
      </div>`
    head.querySelector('.vt-store').onclick = () => {
      if (screen !== 'playing' || !game) return
      if (game.storeAll(t)) { sfx.nav(); refresh() }
    }
    head.querySelector('.vt-deploy').onclick = () => {
      if (screen !== 'playing' || !game) return
      if (game.deployAll(t)) { sfx.nav(); refresh() }
    }
    sec.append(head)
    const grid = document.createElement('div')
    grid.className = 'vault-grid'
    for (const g of groups) {
      const card = document.createElement('div')
      const allSq = [...g.benchSquads, ...g.fieldSquads]
      const isSel = allSq.some(s => s.uid === game.selectedUid)
      card.className = 'vault-card' + (isSel ? ' selected' : '') + (g.bonded ? ' bonded' : '')
      const starText = g.maxStars ? `★${g.maxStars}` : ''
      card.innerHTML = `<canvas width="38" height="38"></canvas>
        <div class="vault-card-info">
          <span class="vault-card-name">${g.def.name}${starText ? ' ' + starText : ''}</span>
          <span class="vault-card-sub"><span class="v-field">전장 ${g.fieldUnits}</span><span class="v-bench">보관 ${g.benchUnits}</span>${g.bonded ? '<span class="v-bond">◆인연</span>' : ''}</span>
        </div>
        <div class="vault-card-btns">
          <button type="button" class="vc-store" ${g.fieldSquads.length === 0 ? 'disabled' : ''}>일괄보관</button>
          <button type="button" class="vc-deploy" ${g.benchSquads.length === 0 ? 'disabled' : ''}>일괄출격</button>
          ${g.benchSquads.length > 1 ? '<button type="button" class="vc-one">1팀</button>' : ''}
          ${g.mergeUid ? `<button type="button" class="vc-merge">${g.rank >= 3 ? '각성' : '합성'}</button>` : ''}
        </div>`
      portrait(card.querySelector('canvas'), g.def)
      card.onclick = e => {
        if (e.target.closest('button')) return
        sfx.nav()
        select((g.benchSquads[0] || g.fieldSquads[0]).uid)
        refresh()
      }
      card.querySelector('.vc-store').onclick = () => {
        if (screen !== 'playing' || !game) return
        if (game.storeByDef(g.id)) { sfx.nav(); refresh() }
      }
      card.querySelector('.vc-deploy').onclick = () => {
        if (screen !== 'playing' || !game) return
        if (game.deployByDef(g.id)) { sfx.nav(); refresh() }
      }
      const oneBtn = card.querySelector('.vc-one')
      if (oneBtn && g.benchSquads[0]) {
        oneBtn.onclick = () => {
          if (screen !== 'playing' || !game) return
          const dep = game.deploySquad(g.benchSquads[0].uid)
          if (dep) { sfx.nav(); select(dep.uid); refresh() }
        }
      }
      const mBtn = card.querySelector('.vc-merge')
      if (mBtn && g.mergeUid) {
        mBtn.onclick = () => {
          if (screen !== 'playing' || !game) return
          const res = game.merge(g.mergeUid)
          if (res) { sfx.merge(); runAutoSweep(); refresh() }
        }
      }
      grid.append(card)
    }
    sec.append(grid)
    container.append(sec)
  }
  if (!renderedAny) {
    const empty = document.createElement('div')
    empty.className = 'vault-empty'
    empty.textContent = '전장과 보관함이 비어 있습니다.'
    container.append(empty)
  }
}
function updateUnitDock(craftable) {
  const dock = $('unit-dock')
  const selField = game.selectedFieldSquads()
  const holdBtn = $('hold')
  const storeBtn = $('store')
  if (selField.length > 1) {
    dock.classList.remove('empty')
    if (lastPortrait !== 'multi') {
      portrait($('portrait'), selField[0].def)
      lastPortrait = 'multi'
      dock.style.setProperty('--tier', '#7cf2ff')
    }
    const totalUnits = selField.reduce((n, s) => n + s.members.length, 0)
    const totalAtk = selField.reduce((n, s) => n + game.stats(s.members[0]).atk * s.members.length, 0)
    const totalDps = selField.reduce((n, s) => n + game.stats(s.members[0]).dps * s.members.length, 0)
    const allLocked = selField.every(s => s.locked)
    put('name', `다중 선택`)
    put('tier', `${selField.length}팀`)
    put('stack-badge', `${totalUnits}명`)
    put('atk', totalAtk)
    put('dps', totalDps)
    put('type', '우클릭·드래그 이동')
    put('reach', '')
    const roleHtml = allLocked ? '<span class="role-tag heavy">고정중</span>' : '<span class="role-tag bond">그룹</span>'
    if ($('role-tags').innerHTML !== roleHtml) $('role-tags').innerHTML = roleHtml
    put($('sell').querySelector('b'), 0)
    $('merge').disabled = true
    $('sell').disabled = true
    holdBtn.disabled = false
    holdBtn.setAttribute('aria-pressed', String(allLocked))
    put(holdBtn.querySelector('.micro'), allLocked ? '고정중' : '홀드')
    storeBtn.disabled = false
    storeBtn.classList.remove('bench-mode')
    put(storeBtn.querySelector('.micro'), '보관')
    storeBtn.title = `선택된 ${selField.length}팀 모두 보관함 수납`
    $('reroll').hidden = true
    $('craft-quick').hidden = true
    return
  }
  const sq = game.selectedSquad()
  const u = sq?.members[0] || null
  dock.classList.toggle('empty', !u)
  if (!u) {
    if (lastPortrait !== null) {
      portrait($('portrait'), null)
      lastPortrait = null
      dock.style.setProperty('--tier', '#59607a')
    }
    put('name', '유닛 선택')
    put('tier', '')
    put('stack-badge', '')
    put('atk', '-')
    put('dps', '-')
    put('type', '')
    put('reach', '')
    $('role-tags').innerHTML = ''
    put($('sell').querySelector('b'), 0)
    $('merge').disabled = true
    $('sell').disabled = true
    holdBtn.disabled = true
    holdBtn.setAttribute('aria-pressed', 'false')
    put(holdBtn.querySelector('.micro'), '홀드')
    storeBtn.disabled = true
    storeBtn.classList.remove('bench-mode')
    put(storeBtn.querySelector('.micro'), '보관')
    $('reroll').hidden = true
    $('craft-quick').hidden = true
    return
  }
  const d = u.def, n = sq.members.length
  const sqBonds = game.bondsForSquad(sq)
  const roleHtml = roleBadgesHtml(d, sqBonds) + (sq.onBench ? '<span class="role-tag bond">보관중</span>' : sq.locked ? '<span class="role-tag heavy">고정중</span>' : '')
  if (lastPortrait !== d) {
    portrait($('portrait'), d)
    lastPortrait = d
    dock.style.setProperty('--tier', borders[d.rank])
    put('name', d.name)
    put('type', types[d.damageType])
  }
  if ($('role-tags').innerHTML !== roleHtml) $('role-tags').innerHTML = roleHtml
  put('tier', ranks[d.rank] + (u.stars ? ' ★' + u.stars : ''))
  put('stack-badge', n === 3 ? 'x3' : n > 1 ? 'x' + n : '')
  if (d.noAttack) {
    put('reach', d.id === 'violetta_bar' ? '전맵 오라' : '오라 ' + d.range.toFixed(1))
    put('atk', '-')
    put('dps', d.id === 'violetta_bar' ? '공속 버퍼' : '버퍼')
  } else {
    const effR = game.effectiveRange(u)
    put('reach', d.globalRange ? '전체 맵' : ranges[d.rangeType] + ' ' + effR.toFixed(1) + (effR > d.range + 0.01 ? '+' : ''))
    const stats = game.stats(u)
    put('atk', n === 1 ? stats.atk : stats.atk * n)
    put('dps', stats.dps * n)
  }
  put($('sell').querySelector('b'), game.refund(u))
  $('sell').disabled = false
  holdBtn.disabled = !!sq.onBench
  holdBtn.setAttribute('aria-pressed', String(!sq.onBench && !!sq.locked))
  put(holdBtn.querySelector('.micro'), (!sq.onBench && sq.locked) ? '고정중' : '홀드')
  storeBtn.disabled = false
  storeBtn.classList.toggle('bench-mode', sq.onBench)
  put(storeBtn.querySelector('.micro'), sq.onBench ? '출격' : '보관')
  storeBtn.title = sq.onBench ? '전장으로 출격' : '보관함으로 수납 (조합·시너지 유지)'
  const highTier = d.rank >= 3
  const awakenOpt = highTier ? game.awakenOption(u, false) : null
  const canAwaken = Boolean(awakenOpt && game.gems >= (awakenOpt.gems || 0))
  const militia = game.militiaActive(sq)
  $('merge').disabled = militia || d.noMerge || (highTier ? !canAwaken : n < 3)
  put($('merge').querySelector('.micro'), militia ? '결사대' : d.noMerge ? '1기한정' : highTier ? (awakenOpt?.gems ? `각성 ${awakenOpt.gems}◆` : '각성') : '합성')
  const armedMeta = d.rank === 4 ? ARMED_FUSIONS.find(f => f.id === d.id) : null
  $('merge').title = militia ? '말단 결사대 · 보관함에서 합성 가능' : d.rank === 4
    ? `무장 각성 · 별당 공격력 +120% · 공속 +15% (${armedMeta?.awakenHint || '동일 무장'})`
    : highTier
      ? '동일 전설 유닛으로 각성 · 별당 공격력 +120% · 공속 +15% · 스킬 강화'
      : '같은 유닛 3명으로 합성'
  $('reroll').hidden = d.rank !== 3
  $('reroll').disabled = d.rank !== 3 || game.gems < REROLL_COST
  $('reroll').classList.toggle('poor', game.gems < REROLL_COST)
  const armed = ARMED_FUSIONS.find(f => f.parts.some(([pid]) => pid === d.id) && game.canFuseArmed(f.id, false))
  const recipe = !armed && craftable.find(r => r.ingredients.includes(d.id))
  const quick = $('craft-quick')
  if (armed) {
    quick.hidden = false
    quick.classList.add('armed')
    quick.dataset.mode = 'armed'
    quick.dataset.id = armed.id
    const ready = game.canFuseArmed(armed.id, true)
    quick.disabled = !ready
    put(quick, armed.gems ? `무장 ${armed.gems}◆` : '무장!')
  } else if (recipe) {
    quick.hidden = false
    quick.classList.remove('armed')
    quick.dataset.mode = 'recipe'
    quick.dataset.id = recipe.id
    quick.disabled = false
    put(quick, '전설!')
  } else {
    quick.hidden = true
    quick.classList.remove('armed')
    quick.dataset.mode = ''
    quick.dataset.id = ''
  }
}
function triggerUltCutin(def, skillLabel) {
  const el = $('ult-cutin')
  const isKanji = Boolean(def.meta?.kanjiFont)
  el.style.setProperty('--ult-color', def.meta?.color || '#f8c957')
  el.classList.toggle('kanji-mode', isKanji)
  $('ult-skill').classList.toggle('kanji-ult', isKanji)
  portrait($('ult-portrait'), def)
  put('ult-unit', '★ ' + def.name)
  put('ult-skill', skillLabel || def.meta?.title || '필살기')
  el.hidden = false
  el.style.animation = 'none'
  void el.offsetWidth
  el.style.animation = ''
  clearTimeout(ultTimer)
  ultTimer = setTimeout(() => { el.hidden = true }, isKanji ? 1350 : 900)
}

function updateTracker() {
  const box = $('recipe-tracker')
  if (screen !== 'playing' || !game) {
    if (lastTrackerSig !== '') {
      box.replaceChildren()
      lastTrackerSig = ''
      highlightRecipeId = ''
    }
    return
  }
  const armedItems = ARMED_FUSIONS.map(f => {
    const metParts = f.parts.map(([pid, need]) => game.allSquads().some(s => s.def.id === pid && s.members.length >= need))
    const present = f.parts.filter(([pid]) => game.countById(pid) > 0).length
    const met = metParts.filter(Boolean).length
    const can = game.canFuseArmed(f.id, true)
    const partsReady = game.canFuseArmed(f.id, false)
    const info = can ? '무장 합체!' : partsReady ? `${f.gold}G·${f.gems}◆` : `${met}/2 준비`
    return { id: f.id, name: game.byId[f.id].name, owned: met + present, can, partsReady, info, isArmed: true }
  }).filter(x => x.partsReady || x.owned >= 3)

  const recipeItems = RECIPES.map(r => {
    const ownedList = r.ingredients.map(k => game.countById(k) > 0)
    const owned = ownedList.filter(Boolean).length
    const missingIdx = ownedList.indexOf(false)
    const missingId = missingIdx >= 0 ? r.ingredients[missingIdx] : ''
    const missingName = missingId ? game.byId[missingId].name : ''
    const can = game.canCraft(r.id)
    const info = can ? '즉시 조합!' : `2/3 · ${missingName}`
    return { id: r.id, name: game.byId[r.id].name, owned, can, partsReady: can, info, isArmed: false }
  }).filter(x => x.owned >= 2)

  const items = [...armedItems, ...recipeItems]
    .sort((a, b) => (b.can - a.can) || (b.isArmed - a.isArmed) || (b.owned - a.owned))
    .slice(0, 3)

  const sig = items.map(x => `${x.id}:${x.owned}:${x.can ? 1 : 0}:${x.info}`).join('|')
  if (sig === lastTrackerSig) return
  lastTrackerSig = sig
  box.replaceChildren()
  if (!items.some(x => x.id === highlightRecipeId)) highlightRecipeId = ''

  for (const item of items) {
    const btn = document.createElement('button')
    btn.className = 'tracker-pill ' + (item.isArmed ? 'armed ' : '') + (item.can ? 'ready' : 'near')
    btn.innerHTML = `<span class="t-name">${item.can ? '★ ' : ''}${item.name}</span>
      <span class="t-info">${item.info}</span>`
    btn.onpointerenter = () => { highlightRecipeId = item.id }
    btn.onpointerleave = () => { if (highlightRecipeId === item.id) highlightRecipeId = '' }
    btn.onclick = () => {
      if (item.can) item.isArmed ? fuseArmed(item.id) : craft(item.id)
      else { sfx.nav(); openCodex(item.isArmed ? 'bonds' : 'recipes') }
    }
    box.append(btn)
  }
}

function refresh() {
  const count = game.threat
  const notice = $('wave-notice')
  put(notice, game.warning)
  notice.classList.toggle('overflow', game.overLimit > 0)
  $('tactic-log').hidden = !game.perks.size && !game.contracts.size
  put('tactic-log', (game.contracts.size ? '위험 ' + risk(game.contracts) + ' · ' : '') + '지령 ' + game.perks.size + '/' + DRAFT_WAVES.length)
  put('gold', game.gold)
  put('gems', game.gems)
  put('used', game.units.length)
  put('cost', game.cost)
  put('wave', String(game.wave || 1).padStart(2, '0'))
  put('limit', game.endless ? '/∞' : '/' + FINAL_WAVE)
  put('count', count)
  put('capacity', '/' + game.capacity)
  const fill = $('fill')
  fill.style.width = Math.min(100, count / game.capacity * 100) + '%'
  fill.style.backgroundColor = count > game.capacity * .75 ? '#ff2c54' : count > game.capacity * .5 ? '#ff6f8c' : '#f5476c'
  fill.classList.toggle('danger-pulse', count > game.capacity * .75)
  $('start').hidden = !!game.wave
  const timerBox = $('timer-box')
  timerBox.hidden = !game.wave
  if (game.wave) {
    const isFinal = !game.boss && !game.endless && game.wave === FINAL_WAVE
    const totalSec = game.boss ? game.bossLimit : 24
    const leftSec = Math.max(0, game.boss ? game.bossTime : game.waveTime)
    const sec = Math.ceil(leftSec)
    const isFrozen = (game.timeFreeze || 0) > 0 || Boolean(game.tarotEvent)
    put('timer-tag', isFrozen ? 'FREEZE' : isFinal ? 'FINAL' : game.boss ? 'BOSS' : 'NEXT')
    put('timer', isFinal ? 'WAVE' : sec + 's')
    const pct = isFinal ? 100 : Math.min(100, (leftSec / totalSec) * 100)
    $('timer-fill').style.width = pct + '%'
    timerBox.classList.toggle('freeze', isFrozen)
    timerBox.classList.toggle('boss', !!game.boss)
    timerBox.classList.toggle('urgent', !game.boss && !isFinal && !isFrozen && sec <= 5)
    timerBox.classList.toggle('danger-pulse', !!game.boss && !isFrozen && sec <= 10)
  }
  put($('speed').querySelector('b'), 'x' + speed)
  for (const [key, short] of Object.entries(tracks)) {
    put(short + '-lv', 'Lv.' + game.levels[key])
    put(key + '-cost', game.price(key))
    $(key).classList.toggle('poor', game.gold < game.price(key))
  }
  $('summon').classList.toggle('poor', game.gold < game.cost)
  $('lucky').classList.toggle('poor', game.gems < 2)
  $('jackpot').classList.toggle('poor', game.gems < 5)
  const hasAnyTicket = game.tickets > 0 || game.rareTickets > 0
  $('pick-toggle').classList.toggle('has-ticket', hasAnyTicket)
  $('pick-toggle').classList.toggle('poor', !hasAnyTicket && game.gold < game.pickCost(0))
  const pickLabel = (game.tickets > 0 && game.rareTickets > 0)
    ? `1성${game.tickets}·희${game.rareTickets}`
    : game.tickets > 0 ? `무료 x${game.tickets}`
    : game.rareTickets > 0 ? `희귀 x${game.rareTickets}`
    : `${game.pickCost(0)}G`
  put('pick-cost', pickLabel)
  if (!pickPop.hidden) drawPickShop()
  const available = game.craftableRecipes()
  const armedReady = game.fusableArmed(true)
  const readyCount = available.length + armedReady.length
  $('recipe-badge').hidden = !readyCount
  put('recipe-badge', readyCount + '!')
  $('recipes').classList.toggle('ready', readyCount > 0)
  const allHeld = !!game.holdAll || (game.squads.length > 0 && game.squads.every(s => s.locked))
  $('hold-all').setAttribute('aria-pressed', String(allHeld))
  $('select-all').disabled = game.squads.length === 0
  const hasLudia = screen === 'playing' && game.countById('ludia_fortune') > 0
  const fBtn = $('fortune-btn')
  if (fBtn) {
    fBtn.hidden = !hasLudia
    if (hasLudia) {
      const onField = Boolean(game.primaryLudia())
      const charges = game.fortuneCharges || 0
      const need = game.fortuneWavesNeed()
      const prog = game.fortuneWaveProgress || 0
      fBtn.classList.toggle('ready', onField && charges > 0)
      fBtn.disabled = !onField || charges <= 0 || Boolean(game.tarotEvent) || (game.chickenTime || 0) > 0
      const label = !onField ? '배치필요' : charges > 0 ? '발동!' : `${prog}/${need}층`
      put('fortune-count', label)
    }
  }
  updateTracker()
  drawBench()
  updateUnitDock(available)
}

function cancelDrag() {
  press = drag = selectBox = lastTap = null
  hover = null
  clearBenchDropHover()
  board.style.cursor = 'default'
}
function craft(id) {
  if (game.craft(id)) {
    sfx.merge()
    runAutoSweep()
    closeCodex()
    refresh()
  }
}
function fuseArmed(id) {
  if (game.fuseArmed(id)) {
    sfx.merge()
    runAutoSweep()
    closeCodex()
    refresh()
  }
}

function drawRecipes() {
  $('cards').replaceChildren()
  for (const { id, ingredients } of RECIPES) {
    const d = game.byId[id]
    const card = document.createElement('article')
    card.className = 'recipe'
    card.innerHTML = `<canvas width="48" height="48"></canvas>
      <h3>${d.name}<small>${types[d.damageType]} · ${d.meta.title}</small></h3>
      <button></button><p>${d.description}</p><div class="ingredients"></div>`
    portrait(card.querySelector('canvas'), d)
    let owned = 0
    for (const key of ingredients) {
      const unit = game.byId[key], has = game.countById(key) > 0
      if (has) owned++
      const chip = document.createElement('div')
      chip.className = 'chip' + (has ? ' owned' : '')
      chip.style.setProperty('--tier', borders[unit.rank])
      chip.innerHTML = `<canvas width="34" height="34"></canvas>
        <b>${ranks[unit.rank]}${has ? ' <em>✓</em>' : ''}</b><span>${unit.name}</span>`
      portrait(chip.querySelector('canvas'), unit)
      card.querySelector('.ingredients').append(chip)
    }
    const button = card.querySelector('button')
    button.disabled = screen === 'title' || !game.canCraft(id)
    button.textContent = screen === 'title' ? '조합 전용' : !button.disabled ? '조합 소환!' : owned === 3 ? '빈 칸 필요' : owned + '/3'
    button.onclick = () => craft(id)
    $('cards').append(card)
  }
}

function drawRoster() {
  const grid = $('roster-grid')
  grid.replaceChildren()
  const sorted = [...data].sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name, 'ko'))
  for (const d of sorted) {
    const card = document.createElement('article')
    card.className = 'roster-card'
    card.style.setProperty('--tier', borders[d.rank])
    card.innerHTML = `<canvas width="48" height="48"></canvas>
      <h3>${d.name}</h3>
      <div class="r-meta"><span>${ranks[d.rank]} · ${types[d.damageType]} · ${ranges[d.rangeType]}</span>${roleBadgesHtml(d)}</div>
      <p><b class="r-skill${d.meta.kanjiFont ? ' kanji-ult' : ''}">[${d.meta.title}]</b> ${d.description}</p>`
    portrait(card.querySelector('canvas'), d)
    grid.append(card)
  }
}

function drawBonds() {
  const box = $('bonds-grid')
  box.replaceChildren()
  const hArmed = document.createElement('div')
  hArmed.className = 'bond-section-label armed'
  hArmed.textContent = `★ 무장 각성 합체 (${ARMED_FUSIONS.length}) — 파트너가 무기로 동화되어 최상위 1칸 무장 유닛으로 승급`
  box.append(hArmed)

  for (const f of ARMED_FUSIONS) {
    const d = game.byId[f.id]
    const card = document.createElement('article')
    card.className = 'recipe armed-card'
    const costLabel = f.gems ? `${f.gold}G · ${f.gems}◆` : '촉매 무료 · ★계승'
    card.innerHTML = `<canvas width="48" height="48"></canvas>
      <h3>${d.name}<small>${costLabel} · ${d.meta.title}</small></h3>
      <button></button><p>${d.description} <span class="awaken-hint">각성: ${f.awakenHint}</span></p><div class="ingredients"></div>`
    portrait(card.querySelector('canvas'), d)
    let metCount = 0
    for (const [pid, need] of f.parts) {
      const unit = game.byId[pid]
      const has = screen !== 'title' && game.allSquads().some(s => s.def.id === pid && s.members.length >= need)
      if (has) metCount++
      const chip = document.createElement('div')
      chip.className = 'chip' + (has ? ' owned' : '')
      chip.style.setProperty('--tier', borders[unit.rank])
      chip.innerHTML = `<canvas width="34" height="34"></canvas>
        <b>${ranks[unit.rank]} ${need > 1 ? 'x' + need : '1기'}${has ? ' <em>✓</em>' : ''}</b><span>${unit.name}</span>`
      portrait(chip.querySelector('canvas'), unit)
      card.querySelector('.ingredients').append(chip)
    }
    const button = card.querySelector('button')
    const canAll = screen !== 'title' && game.canFuseArmed(f.id, true)
    const partsOk = screen !== 'title' && game.canFuseArmed(f.id, false)
    button.disabled = !canAll
    button.textContent = screen === 'title' ? '합체 전용' : canAll ? '무장 합체!' : partsOk ? `${f.gold}G·${f.gems}◆ 필요` : `${metCount}/2`
    button.onclick = () => fuseArmed(f.id)
    box.append(card)
  }

  const hBond = document.createElement('div')
  hBond.className = 'bond-section-label'
  hBond.textContent = `◆ 인연 시너지 (${BONDS.length}) — 전장·보관함 통합 자동 발동 (일반 유닛은 x3 분대 유지 시 활성)`
  box.append(hBond)

  const activeIds = new Set(screen === 'title' ? [] : game.activeBonds().map(b => b.id))
  for (const b of BONDS) {
    const isOn = activeIds.has(b.id)
    const card = document.createElement('article')
    card.className = 'bond-card' + (isOn ? ' active' : '')
    card.innerHTML = `<div class="bond-head">
        <h3>${b.name}<small>${b.relation}</small></h3>
        <span class="bond-state">${isOn ? '발동 중' : '대기'}</span>
      </div>
      <div class="bond-pair"></div>
      <p>${b.desc}</p>`
    const pairBox = card.querySelector('.bond-pair')
    for (const [mid, need] of b.members) {
      const unit = game.byId[mid]
      const has = screen !== 'title' && game.isBondMemberMet(mid, need)
      const chip = document.createElement('div')
      chip.className = 'chip' + (has ? ' owned' : '')
      chip.style.setProperty('--tier', borders[unit.rank])
      chip.innerHTML = `<canvas width="34" height="34"></canvas>
        <b>${ranks[unit.rank]} ${need === 3 ? 'x3 분대' : '배치'}${has ? ' <em>✓</em>' : isOn ? ' <em>인장</em>' : ''}</b><span>${unit.name}</span>`
      portrait(chip.querySelector('canvas'), unit)
      pairBox.append(chip)
    }
    box.append(card)
  }
}

function switchCodexTab(tab) {
  codexTab = tab
  const isRecipes = tab === 'recipes', isBonds = tab === 'bonds', isRoster = tab === 'roster'
  $('tab-recipes').classList.toggle('active', isRecipes)
  $('tab-recipes').setAttribute('aria-selected', String(isRecipes))
  $('tab-bonds').classList.toggle('active', isBonds)
  $('tab-bonds').setAttribute('aria-selected', String(isBonds))
  $('tab-roster').classList.toggle('active', isRoster)
  $('tab-roster').setAttribute('aria-selected', String(isRoster))
  $('cards').hidden = !isRecipes
  $('bonds-grid').hidden = !isBonds
  $('roster-grid').hidden = !isRoster
  put('codex-hint', isRecipes ? '전설별 지정 재료 · 각 1명 소모 (전장·보관함 통합)'
    : isBonds ? `무장 합체 ${ARMED_FUSIONS.length}종 & 전장 인연 시너지 ${BONDS.length}종`
    : `총 ${data.length}명의 영웅 명단 (무장→전설→일반)`)
  if (isRecipes) drawRecipes()
  else if (isBonds) drawBonds()
  else drawRoster()
}

function openCodex(tab = 'recipes') {
  setGambleOpen(false)
  setPickOpen(false)
  setBenchOpen(false)
  cancelDrag()
  drawer.hidden = $('shade').hidden = false
  $('recipes').setAttribute('aria-expanded', 'true')
  switchCodexTab(tab)
}

function closeCodex() {
  drawer.hidden = $('shade').hidden = true
  $('recipes').setAttribute('aria-expanded', 'false')
}

const archiveDialog = $('archive')
const records = readArchive()
let storageFailed = false

function saveResult() {
  if (game.recorded || !game.result) return
  recordResult(records, game)
  storageFailed = !saveArchive(records)
}

function timeLabel(seconds) {
  return Math.floor(seconds / 60) + '분 ' + String(seconds % 60).padStart(2, '0') + '초'
}

// Stored values are rendered as text, never as markup.
function entryNode(parent, tag, text, cls = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  parent.append(node)
  return node
}

const damagePanel = $('damage-panel')
const damageRange = $('damage-range')
let damageFrozen = false, lastDamageUpdate = 0, listedWave = 0
const damageNumber = new Intl.NumberFormat('ko-KR')
function formatDamage(n) {
  if (n < 1000000) return damageNumber.format(n)
  for (const [scale, label] of [[1e12,'조'],[1e8,'억'],[1e4,'만']]) {
    if (n >= scale) return Number((n / scale).toFixed(2)) + label
  }
}
function addDamageButton(parent, snapshot = null) {
  const [top] = snapshot || game.damageRanking()
  const name = top && game.byId[top.id]?.name
  const btn = entryNode(parent, 'button', name
    ? '딜 MVP　' + name + ' · ' + formatDamage(top.total) + '　› 딜량표' : '딜량표 보기', 'damage-result')
  btn.onclick = () => openDamage(snapshot)
}
function openDamage(snapshot = null) {
  damageFrozen = false
  listedWave = 0
  damageRange.replaceChildren()
  entryNode(damageRange,'option','전체 누적').value = 'all'
  if (!snapshot) entryNode(damageRange,'option','현재 웨이브').value = 'now'
  damageRange.hidden = !!snapshot
  $('damage-freeze').hidden = screen !== 'playing'
  drawDamage(snapshot)
  damagePanel.showModal()
  $('damage-scroll').scrollTop = 0
}
function drawDamage(snapshot = null) {
  const live = screen === 'playing'
  if (!snapshot) {
    while (listedWave < game.wave) {
      listedWave++
      entryNode(damageRange,'option','WAVE ' + listedWave).value = listedWave
    }
    damageRange.options[1].textContent = '현재 웨이브 · ' + (game.wave || 1)
  }
  const scope = damageRange.value
  const rows = snapshot || game.damageRanking(scope === 'all' ? null : scope === 'now' ? game.wave : Number(scope))
  const total = rows.reduce((n, r) => n + r.total, 0)
  put('damage-freeze', damageFrozen ? '전투 재개' : '전투 정지')
  const label = live ? (damageFrozen ? '일시 정지' : game.wave ? '실시간' : '출격 대기') : snapshot ? '작전 기록' : '작전 통계'
  put('damage-summary', label + '　·　총 피해 ' + damageNumber.format(total))
  const body = $('damage-rows')
  body.replaceChildren()
  if (!rows.length) entryNode(entryNode(body,'tr',''),'td','아직 기록된 피해가 없습니다.','damage-empty').colSpan = 4
  rows.forEach(({id, total:n, boss}, i) => {
    const tr = entryNode(body,'tr','')
    const name = entryNode(tr,'th', (i+1) + '　' + (game.byId[id]?.name || id))
    name.scope = 'row'
    name.style.setProperty('--share', 100 * n / rows[0].total + '%')
    entryNode(tr,'td',formatDamage(n)).title = damageNumber.format(n)
    entryNode(tr,'td',(100 * n / total).toFixed(1) + '%')
    entryNode(tr,'td',boss ? formatDamage(boss) : '—').title = damageNumber.format(boss)
  })
}
damageRange.onchange = () => drawDamage()
$('damage-freeze').onclick = () => {
  damageFrozen = !damageFrozen
  simAccum = 0
  drawDamage()
}
$('damage-close').onclick = () => damagePanel.close()

function showArchive() {
  const box = $('archive-body')
  box.replaceChildren()
  const stats = entryNode(box, 'div', '', 'record-stats')
  for (const [label,value] of [['최고 웨이브',records.wave], ['방어 성공',records.wins + '회'],
    ['최고 위험도',records.wins ? records.risk : '—'], ['최단 전투',records.fastest ? timeLabel(records.fastest) : '—']]) {
    const el = entryNode(stats,'div',label)
    entryNode(el,'strong',value)
  }
  entryNode(box,'p',storageFailed ? '저장소 접근 불가 · 이번 탭에서만 유지됩니다.' :
    '이 브라우저에 저장 · 전투 시간은 배속에 관계없이 게임 시간 기준')
  const names = (defs, ids) => defs.filter(d => ids.includes(d.id)).map(d => d.name).join(' · ') || '없음'
  function snapshot(item, label) {
    const block = entryNode(box, 'details', '')
    entryNode(block, 'summary', label + '　W' + item.wave + ' · 위험 ' + item.score + ' · ' + timeLabel(item.seconds))
    if (item.damage?.length) addDamageButton(block, item.damage)
    entryNode(block,'p','처치 ' + item.kills + '　계약 ' + names(CONTRACTS, item.contracts))
    entryNode(block,'p','지령　' + item.perks.map(id => (TACTICS.find(c=>c.id===id)?.name || id) + (item.enhanced.includes(id) ? '⁺' : '')).join(' · '))
    entryNode(block,'p','인연　' + names(BONDS, item.bonds))
    for (const bench of [false,true]) {
      const list = item.roster.filter(r => !!r[3] === bench).map(([id,n,stars]) =>
        (game.byId[id]?.name || id) + (n > 1 ? ' ×' + n : '') + (stars ? ' ★' + stars : ''))
      entryNode(block,'p',(bench ? '보관　' : '출격　') + (list.join(' · ') || '없음'))
    }
  }
  if (records.best) snapshot(records.best,'최고 기록')
  if (!records.history.length) entryNode(box,'p','첫 작전을 마치면 이곳에 편성과 전술 지령이 기록됩니다.')
  else entryNode(box,'h3','최근 작전')
  for (const item of records.history) snapshot(item, item.win ? '방어 성공' : item.endless ? '무한 종료' : '방어 실패')
  const heroes = entryNode(box,'details','')
  entryNode(heroes,'summary','영웅 출격 클리어 · 최고 각성　' + data.filter(d=>records.heroes[d.id]?.cleared).length + '/' + data.length)
  const grid = entryNode(heroes,'div','','roster-log')
  for (const d of data) {
    const rec = records.heroes[d.id]
    entryNode(grid,'span',(rec?.cleared ? '✓ ' : '') + d.name + (rec?.stars ? ' ★' + rec.stars : ''),rec?.cleared ? 'earned' : '')
  }
  const bonds = entryNode(box,'details','')
  entryNode(bonds,'summary','인연 달성　' + records.bonds.length + '/' + BONDS.length)
  for (const b of BONDS) {
    const active = records.bonds.includes(b.id)
    entryNode(bonds,'p',(active ? '✓ ' : '○ ') + b.name, active ? 'earned' : '')
  }
  archiveDialog.showModal()
  archiveDialog.scrollTop = 0
}
$('title-archive').onclick = showArchive
$('archive-close').onclick = () => archiveDialog.close()
const contractDialog = $('contracts')
function selectContracts() {
  if (!records.wins) return startDeploy()
  sfx.unlock()
  const selected = new Set()
  const list = $('clauses')
  list.replaceChildren()
  const update = () => put('risk-total', risk(selected) + ' / 20')
  for (const clause of CONTRACTS) {
    const button = entryNode(list,'button','')
    entryNode(button,'strong',clause.name + '　+' + clause.points)
    entryNode(button,'span',clause.desc)
    button.setAttribute('aria-pressed','false')
    button.onclick = () => {
      if (!selected.delete(clause.id)) selected.add(clause.id)
      button.setAttribute('aria-pressed',String(selected.has(clause.id)))
      update()
    }
  }
  update()
  $('contract-play').onclick = () => {
    contractDialog.close()
    startDeploy(selected)
  }
  contractDialog.showModal()
}
$('contract-back').onclick = () => contractDialog.close()

function initMatch(contracts = new Set()) {
  lastPortrait = undefined
  lastTrackerSig = ''
  highlightRecipeId = ''
  clearTimeout(ultTimer)
  $('ult-cutin').hidden = true
  game = new Match(data, notify, monsters, triggerJuice, triggerUltCutin)
  game.contracts = new Set(contracts)
  put($('title-play').querySelector('.ko'), records.wins ? '출격 준비' : '출격 시작')
  updateAutoUI()
  const initialSq = game.squads.find(s => s.def.id === 'blonde_sword') || game.squads[0]
  select(initialSq?.uid || 0)
  speed = 1
  closeCodex()
  setGambleOpen(false)
  setPickOpen(false)
  setBenchOpen(false)
  benchTierFilter = -1
  pickTab = 0
  lastVaultSig = ''
  cancelDrag()
  juice.stopMs = juice.shakePx = juice.lastCritStopAt = 0
  simAccum = 0
  defeatAge = 0
  defeatActive = false
  defeatIsEndless = false
  defeatReason = ''
  defeatSlamPlayed = false
  defeatShatterPlayed = false
  delete stage.dataset.defeat
  modal.classList.remove('defeat-modal', 'endless-modal')
  gfx?.resetDefeat()
  $('toast').hidden = $('banner').hidden = true
  $('start').disabled = false
  refresh()
}

function startDeploy(contracts = new Set()) {
  if (screen !== 'title') return
  sfx.unlock()
  sfx.play()
  closeCodex()
  initMatch(contracts)
  deployAge = 0
  simAccum = 0
  setScreen('deploying')
}

function restartMatch() {
  sfx.play()
  initMatch(game.contracts)
  setScreen('playing')
}

function returnToTitle() {
  sfx.back()
  if (modal.open) modal.close()
  initMatch()
  simAccum = 0
  setScreen('title')
}

function show(title, html, options, targetScreen = screen) {
  modal.classList.remove('defeat-modal', 'endless-modal')
  closeCodex()
  setGambleOpen(false)
  setPickOpen(false)
  setBenchOpen(false)
  if (targetScreen !== screen) setScreen(targetScreen)
  put('heading', title)
  $('message').innerHTML = html
  if (targetScreen === 'result' || title === '일시 정지') addDamageButton($('message'))
  $('options').replaceChildren()
  for (const [label, action, closeFirst = true] of options) {
    const btn = document.createElement('button')
    btn.textContent = label
    btn.onclick = () => {
      if (closeFirst && modal.open) modal.close()
      action?.()
      refresh()
    }
    $('options').append(btn)
  }
  if (!modal.open) modal.showModal()
  $('options').lastElementChild.focus()
}

function startDefeatSequence() {
  if (defeatActive) return
  saveResult()
  closeCodex()
  setGambleOpen(false)
  setPickOpen(false)
  setBenchOpen(false)
  cancelDrag()
  hover = null
  clearTimeout(ultTimer)
  $('ult-cutin').hidden = true
  $('toast').hidden = $('banner').hidden = true
  defeatAge = 0
  defeatActive = true
  defeatIsEndless = Boolean(game.endless)
  defeatReason = game.result || '몬스터 한도 초과'
  defeatSlamPlayed = false
  defeatShatterPlayed = false
  stage.dataset.defeat = '1'
  gfx?.resetDefeat()
  if (defeatIsEndless) sfx.endlessEnd()
  else sfx.defeatBreach()
  setScreen('defeating')
  simAccum = 0
  refresh()
}

function finish() {
  saveResult()
  const won = game.result === 'victory'
  if (won) {
    const options = [['타이틀로', returnToTitle], ['다시 시작', restartMatch], ['무한 모드', () => {
      game.result = ''
      game.endless = true
      game.recorded = false
      setScreen('playing')
      game.next()
    }]]
    show('방어 성공!', FINAL_WAVE + ' 웨이브를 모두 막았습니다!'
      + '<p>위험도 ' + risk(game.contracts) + ' · ' + timeLabel(Math.ceil(game.combatSeconds)) + ' · 처치 ' + game.kills + '</p>'
      + '<p>야경 위험도 계약 해금 · 무한 모드는 65웨이브부터 더블 보스, 70웨이브부터 지령 강화·교체</p>'
      + (storageFailed ? '<p>기록을 저장할 수 없어 이 탭에서만 유지됩니다.</p>' : ''), options, 'result')
    return
  }
  const highCount = [...game.squads, ...game.bench].filter(s => s.def.rank >= 3).length
  const reasonText = game.result || defeatReason || '몬스터 한도 초과'
  if (defeatIsEndless) {
    const waveStr = String(game.wave || 61).padStart(2, '0')
    const html = `<div class="defeat-summary">
      <div class="defeat-badge">ENDLESS RECORD · WAVE ${waveStr}</div>
      <p class="defeat-reason">무한 작전 완수 · ${reasonText}</p>
      <div class="defeat-stats">
        <div><span>최종 WAVE</span><strong>${waveStr}</strong></div>
        <div><span>총 처치</span><strong>${game.kills}</strong></div>
        <div><span>전설·무장</span><strong>${highCount}</strong></div>
      </div>
    </div>`
    show('OPERATION END // 작전 종료', html, [
      ['타이틀로', returnToTitle],
      ['다시 시작', restartMatch]
    ], 'result')
    modal.classList.add('defeat-modal', 'endless-modal')
    return
  }
  const isBoss = defeatReason.includes('보스') || (game.result && game.result.includes('보스'))
  const badgeText = isBoss ? 'BOSS TIME OVER' : `LIMIT ${game.capacity}/${game.capacity}`
  const html = `<div class="defeat-summary">
    <div class="defeat-badge">${badgeText}</div>
    <p class="defeat-reason">${reasonText}</p>
    <div class="defeat-stats">
      <div><span>WAVE</span><strong>${String(game.wave || 1).padStart(2, '0')}</strong></div>
      <div><span>처치</span><strong>${game.kills}</strong></div>
      <div><span>전설·무장</span><strong>${highCount}</strong></div>
    </div>
  </div>`
  show(isBoss ? 'DEFEAT // 보스 토벌 실패' : 'DEFEAT // 방어선 붕괴', html, [
    ['타이틀로', returnToTitle],
    ['다시 시작', restartMatch]
  ], 'result')
  modal.classList.add('defeat-modal')
}

function help(fromScreen = 'paused') {
  const backLabel = fromScreen === 'title' ? '닫기' : '돌아가기'
  const backAction = fromScreen === 'title'
    ? () => { sfx.back(); setScreen('title') }
    : () => pause()
  show('게임 방법', `<p><b>60 웨이브 방어</b><br>수용 한도를 3초간 초과하거나 보스를 제한시간 안에 처치하지 못하면 패배합니다. 보스 포효 원형 경고(붉은 원)가 뜨면 분대를 드래그해 피하세요. 맞으면 1.6초간 기절합니다.</p>
    <p><b>보스 · 밀수꾼</b><br>상단 예고에 맞춰 출격 분대를 바꾸세요. 표식·화상이 있으면 환영 본체를 추적하며, 적월 개기에는 사거리 안의 수호석을 먼저 공격합니다. 황금 밀수꾼은 한 바퀴를 돌면 사라집니다. 놓쳐도 수용 한도와 보상에 불이익이 없습니다.</p>
    <p><b>전술 지령</b><br>10·20·30·40·50 웨이브를 정리하면 전투가 멈춥니다. 지령 3개 중 하나를 선택하세요. 보석 1개로 매번 한 차례 다시 뽑을 수 있습니다. 전장 왼쪽 상단의 지령 버튼으로 보유 효과를 확인하세요.</p>
    <p><b>자율 이동 · 무제한 보관함 · 일괄보관</b><br>출격 분대와 보관함 모두 인원 제한이 없습니다. 하단 보관함은 등급별·캐릭터별로 자동 정리되며, [일괄보관]과 [펼치기(B)]로 등급별 대량 보관/출격이 가능합니다. 보관함 유닛도 조합식·무장 합체·인연 시너지가 100% 유지되며 자동 합성에서 보호됩니다.</p>
    <p><b>다중 선택 · 그룹 이동 · 위치 홀드</b><br>빈 바닥을 드래그해 박스 선택하거나 <b>전체선택(V / Ctrl+A)</b>·<b>Shift+클릭</b>으로 여러 팀을 묶어 <b>우클릭</b> 또는 <b>드래그</b>로 한 번에 이동하세요. <b>홀드(H)</b>는 선택 유닛 위치 고정, <b>전체홀드(G)</b>는 전장 전체 고정입니다.</p>
    <p><b>소환 · 도박 · 지정 구매</b><br>일반 60% · 희귀 28% · 영웅 10.2% · 전설 1.8%<br>보석 2개(Q) 희귀~영웅 · 보석 5개(W) 영웅~전설<br>전설 변환(3◆): 각성 ★ 유지한 채 다른 전설로 변경<br>선택 구매(E): 1성(50G) · 2성 희귀(150G) · 보스 처치 시 무료 선택권 지급</p>
    <p>Space/S 소환　V 전체선택　H 홀드　G 전체홀드　X 흔들림<br>Q/W 도박　E 선택구매　B 보관함　R 도감　F 속도　P 정지　D 딜량표</p>`,
    [[backLabel, backAction]], fromScreen)
}

function toggleScreenShake() {
  screenShake = !screenShake
  try { localStorage.setItem(SHAKE_KEY, screenShake ? '1' : '0') } catch {}
  if (!screenShake) {
    juice.shakePx = 0
    juice.stopMs = 0
  }
  updateShakeUI()
  sfx.nav()
  notify('화면 흔들림 ' + (screenShake ? 'ON' : 'OFF'), screenShake ? '#7cf2ff' : '#a9a4bf')
}

function pause() {
  if (screen !== 'playing' && screen !== 'paused') return
  simAccum = 0
  show('일시 정지', 'WAVE ' + (game.wave || 1) + ' · 처치 ' + game.kills, [
    ['타이틀로', returnToTitle],
    ['흔들림: ' + (screenShake ? 'ON' : 'OFF'), () => { toggleScreenShake(); pause() }],
    ['게임 방법', () => help('paused')],
    ['다시 시작', restartMatch],
    ['계속하기', () => { sfx.play(); setScreen('playing') }]
  ], 'paused')
}

modal.oncancel = event => {
  if (screen === 'result') {
    event.preventDefault()
    return
  }
  sfx.back()
  if (screen === 'paused') setScreen('playing')
}

// Title Menu wiring
titleItems.forEach((el, idx) => {
  el.onpointerenter = () => {
    if (titleIndex !== idx) setTitleIndex(idx, true)
  }
})
$('title-play').onclick = selectContracts
$('title-codex').onclick = () => {
  sfx.unlock()
  sfx.nav()
  openCodex('roster')
}
$('title-guide').onclick = () => {
  sfx.unlock()
  sfx.nav()
  help('title')
}
$('title-sound').onclick = () => {
  sfx.toggleMute()
  updateSoundUI()
}

// Codex drawer wiring
$('tab-recipes').onclick = () => { sfx.nav(); switchCodexTab('recipes') }
$('tab-bonds').onclick = () => { sfx.nav(); switchCodexTab('bonds') }
$('tab-roster').onclick = () => { sfx.nav(); switchCodexTab('roster') }
$('recipes').onclick = () => {
  if (drawer.hidden) {
    sfx.nav()
    const goArmed = game && game.fusableArmed(true).length > 0 && !game.craftableRecipes().length
    openCodex(goArmed ? 'bonds' : 'recipes')
  }
  else { sfx.back(); closeCodex() }
}
$('close-recipes').onclick = $('shade').onclick = () => {
  sfx.back()
  closeCodex()
}
$('craft-quick').onclick = () => {
  const btn = $('craft-quick')
  if (btn.dataset.mode === 'armed') fuseArmed(btn.dataset.id)
  else craft(btn.dataset.id)
}
$('gamble-toggle').onclick = () => {
  if (!drawer.hidden) closeCodex()
  sfx.nav()
  setGambleOpen(gamblePop.hidden)
}
$('pick-toggle').onclick = () => {
  if (!drawer.hidden) closeCodex()
  sfx.nav()
  setPickOpen(pickPop.hidden)
}
$('pause').onclick = () => { sfx.nav(); pause() }

function command(id, action, keepGamble = false) {
  $(id).onclick = () => {
    if (screen !== 'playing') return
    if (!drawer.hidden) closeCodex()
    if (!keepGamble) {
      setGambleOpen(false)
      setPickOpen(false)
    }
    cancelDrag()
    action()
    refresh()
  }
}
const tacticDialog = $('tactics')
tacticDialog.oncancel = event => {
  if (game.draft) event.preventDefault()
}

function openTactics() {
  simAccum = 0
  cancelDrag()
  closeCodex()
  setBenchOpen(false)
  setPickOpen(false)
  setGambleOpen(false)
  drawTacticsDialog()
  tacticDialog.showModal()
}

function drawTacticsDialog() {
  const draft = game.draft
  const remodel = draft && game.endless && game.perks.size === 5
  const owned = [...game.perks].map(id => TACTICS.find(card => card.id === id))
  put('tactic-meta', 'WAVE ' + game.wave + '  /  ' + (draft ? '방어 성공' : '일시 정지'))
  put('tactic-title', remodel ? '지령 개편 · 교체할 카드를 선택하거나 보유 지령 강화' : draft ? '전술 지령 선택' : '보유 전술 지령')
  const choices = $('tactic-choices')
  let replacement = null
  function resume() {
    tacticDialog.close()
    sfx.play()
    refresh()
  }
  $('tactic-keep').hidden = !remodel
  $('tactic-keep').onclick = () => { if (remodel && game.finishDraft()) resume() }
  choices.replaceChildren()
  choices.hidden = !draft
  for (const card of draft?.choices ?? []) {
    const btn = document.createElement('button')
    btn.dataset.group = card.group
    btn.innerHTML = `<small>${card.group}</small><strong>${card.name}</strong><span>${card.desc}</span>`
    btn.onclick = () => {
      if (remodel) {
        replacement = replacement === card ? null : card
        for (const b of choices.children) b.setAttribute('aria-pressed', String(b === btn && !!replacement))
        drawOwned()
        return
      }
      if (game.chooseTactic(card.id)) resume()
    }
    choices.append(btn)
  }
  const list = $('tactic-owned')
  function drawOwned() {
    list.replaceChildren()
    if (game.contracts.size) entryNode(list, 'p', '위험 ' + risk(game.contracts) + ' · ' +
      CONTRACTS.filter(c => game.contracts.has(c.id)).map(c => c.desc).join(' / '))
    for (const card of owned) {
      const item = entryNode(list, 'div', '')
      const enhanced = game.enhanced.has(card.id)
      entryNode(item, 'b', card.name + (enhanced ? ' ⁺' : ''))
      entryNode(item, 'span', card.desc + (enhanced ? '　강화 적용 · ' + ENHANCEMENTS[card.id] : ''))
      if (!remodel) continue
      if (replacement) {
        entryNode(item, 'button', replacement.name + ' 교체').onclick = () => {
          if (game.chooseTactic(replacement.id, card.id)) resume()
        }
      } else if (!enhanced) {
        entryNode(item, 'button', '강화 · ' + ENHANCEMENTS[card.id]).onclick = () => {
          if (game.upgradeTactic(card.id)) resume()
        }
      }
    }
  }
  drawOwned()
  const action = $('tactic-action')
  action.disabled = !!draft && (draft.rerolled || game.gems < DRAFT_COST)
  put(action, !draft ? '계속하기' : draft.rerolled ? '다시 뽑기 완료' : '다시 뽑기  ◆ ' + DRAFT_COST)
  put('tactic-info', remodel ? '교체 시 기존 강화 소멸 · 보유 ◆ ' + game.gems : draft ? '하나를 선택하면 다음 웨이브 시작 · 보유 ◆ ' + game.gems
    : '이번 작전에서만 유효 · ' + owned.length + '/' + DRAFT_WAVES.length)
  action.onclick = () => {
    if (!game.draft) return tacticDialog.close()
    if (!game.rerollDraft()) return
    sfx.nav()
    drawTacticsDialog()
    $('tactic-title').focus()
    refresh()
  }
}
command('damage-log', () => openDamage())
command('tactic-log', openTactics)

command('start', () => {
  if (!game.wave) {
    sfx.play()
    game.next()
  }
})
command('speed', () => {
  sfx.nav()
  speed = speed % 3 + 1
})
command('auto-merge', () => {
  autoMerge = !autoMerge
  try { localStorage.setItem(AUTO_MERGE_KEY, autoMerge ? '1' : '0') } catch {}
  updateAutoUI()
  sfx.nav()
  if (autoMerge) runAutoSweep()
})
command('auto-awaken', () => {
  autoAwaken = !autoAwaken
  try { localStorage.setItem(AUTO_AWAKEN_KEY, autoAwaken ? '1' : '0') } catch {}
  updateAutoUI()
  sfx.nav()
  if (autoAwaken) runAutoSweep()
})
command('shake-toggle', () => {
  toggleScreenShake()
})
command('fortune-btn', () => {
  const ev = game.drawFortune()
  if (ev) {
    if (ev.kind === 'fail') sfx.tarotFail()
    else sfx.tarotSuccess()
  }
})
$('pick-tab-common').onclick = () => {
  if (pickTab === 0) return
  pickTab = 0
  sfx.nav()
  drawPickShop()
}
$('pick-tab-rare').onclick = () => {
  if (pickTab === 1) return
  pickTab = 1
  sfx.nav()
  drawPickShop()
}
command('merge', () => {
  const fused = game.merge()
  if (fused) {
    sfx.merge()
    runAutoSweep()
  }
})
$('bench-expand').onclick = () => {
  if (screen !== 'playing') return
  if (!drawer.hidden) closeCodex()
  sfx.nav()
  setBenchOpen(benchPop.hidden)
}
$('vault-close').onclick = () => {
  sfx.back()
  setBenchOpen(false)
}
$('store-all').onclick = () => {
  if (screen !== 'playing' || !game) return
  if (game.storeAll(benchTierFilter)) { sfx.nav(); refresh() }
}
$('deploy-all').onclick = () => {
  if (screen !== 'playing' || !game) return
  if (game.deployAll(benchTierFilter)) { sfx.nav(); refresh() }
}
$('vault-store-all').onclick = () => {
  if (screen !== 'playing' || !game) return
  if (game.storeAll(-1)) { sfx.nav(); refresh() }
}
$('vault-deploy-all').onclick = () => {
  if (screen !== 'playing' || !game) return
  if (game.deployAll(-1)) { sfx.nav(); refresh() }
}
for (const tab of $('bench-filters').children) {
  tab.onclick = () => {
    sfx.nav()
    benchTierFilter = Number(tab.dataset.tier)
    drawBench()
  }
}
command('select-all', () => {
  const n = game.selectAllField()
  if (n) { sfx.nav(); notify(`전체 선택 · ${n}팀`, '#7cf2ff') }
})
command('hold-all', () => {
  if (game.toggleHoldAll() !== null) sfx.nav()
})
command('hold', () => {
  if (game.toggleHoldSelected() !== null) sfx.nav()
})
command('store', () => {
  const selField = game.selectedFieldSquads()
  if (selField.length > 1) {
    let landed = null
    for (const s of [...selField]) landed = game.storeSquad(s.uid, true) || landed
    sfx.nav()
    notify(`선택 보관 · ${selField.length}팀`, '#7cf2ff')
    select(landed?.uid || 0)
    return
  }
  const sq = game.selectedSquad()
  if (!sq) return
  if (sq.onBench) {
    const dep = game.deploySquad(sq.uid)
    if (dep) { sfx.nav(); select(dep.uid) }
  } else {
    const st = game.storeSquad(sq.uid)
    if (st) { sfx.nav(); select(st.uid) }
  }
})
command('sell', () => {
  sfx.back()
  game.sell()
})
command('reroll', () => {
  const u = game.reroll()
  if (u) {
    sfx.merge()
    runAutoSweep()
    if (u.squad) select(u.squad.uid)
  }
})
for (const key of Object.keys(tracks)) {
  command(key, () => {
    const before = game.levels[key]
    game.upgrade(key)
    if (game.levels[key] > before) sfx.nav()
  })
}
command('summon', () => {
  const placed = game.summon(0)
  if (placed) {
    sfx.summon()
    if (!runAutoSweep()) select(placed.squad.uid)
    else if (!game.selectedSquad()) select(game.squads[0]?.uid || 0)
  }
})
for (const [id, gems] of [['lucky', 2], ['jackpot', 5]]) {
  command(id, () => {
    const placed = game.summon(gems)
    if (placed) {
      sfx.summon()
      if (!runAutoSweep()) select(placed.squad.uid)
      else if (!game.selectedSquad()) select(game.squads[0]?.uid || 0)
    }
    setGambleOpen(false)
  }, true)
}

document.addEventListener('keydown', e => {
  if (damagePanel.open) {
    if (e.code === 'KeyD' && !e.repeat && !e.ctrlKey && !e.metaKey) damagePanel.close()
    return
  }
  if (!game || tacticDialog.open || archiveDialog.open || contractDialog.open) return
  if (e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyA' && screen === 'playing' && !modal.open && drawer.hidden) {
    e.preventDefault()
    if (!e.repeat) $('select-all').click()
    return
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyM' && !e.repeat) {
    sfx.toggleMute()
    updateSoundUI()
    return
  }
  if (modal.open) {
    if (!e.repeat && e.code === 'KeyP' && screen === 'paused') {
      modal.close()
      setScreen('playing')
    }
    return
  }
  if (e.code === 'Escape') {
    if (!drawer.hidden) {
      sfx.back()
      closeCodex()
    } else if (!gamblePop.hidden) {
      sfx.back()
      setGambleOpen(false)
    } else if (!pickPop.hidden) {
      sfx.back()
      setPickOpen(false)
    } else if (!benchPop.hidden) {
      sfx.back()
      setBenchOpen(false)
    } else if (game.selectedUids.size > 1) {
      select(0)
      refresh()
    }
    return
  }
  if (screen === 'title') {
    if (!drawer.hidden) return
    if (e.repeat) return
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault()
      setTitleIndex(titleIndex - 1, true)
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault()
      setTitleIndex(titleIndex + 1, true)
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault()
      titleItems[titleIndex].click()
    }
    return
  }
  if (screen === 'defeating') {
    if (!e.repeat && defeatAge >= 0.80 && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
      e.preventDefault()
      defeatAge = DEFEAT_TOTAL
      finish()
    }
    return
  }
  if (screen !== 'playing' || !keys[e.code]) return
  e.preventDefault()
  if (!e.repeat && (drawer.hidden || e.code === 'KeyR' || e.code === 'KeyP')) $(keys[e.code]).click()
})

function pointer(e) {
  const bounds = board.getBoundingClientRect()
  const x = (e.clientX - bounds.left) * STAGE_W / bounds.width
  const y = (e.clientY - bounds.top) * STAGE_H / bounds.height
  return { x, y, squad: game ? game.squadAt(x, y, 38) : null }
}
board.oncontextmenu = e => e.preventDefault()
board.onpointerdown = e => {
  if (screen === 'defeating' && defeatAge >= 0.80 && e.isPrimary) {
    defeatAge = DEFEAT_TOTAL
    finish()
    return
  }
  if (screen !== 'playing' || !game || !e.isPrimary) return
  sfx.unlock()
  const p = pointer(e)
  if (e.button === 2) {
    e.preventDefault()
    setGambleOpen(false)
    setPickOpen(false)
    if (game.selectedFieldSquads().length > 0) {
      game.moveSquads([...game.selectedUids], p.x, p.y)
      sfx.nav()
      refresh()
    }
    return
  }
  if (e.button !== 0) return
  setGambleOpen(false)
  setPickOpen(false)
  press = { source: 'field', uid: p.squad?.uid || 0, x: p.x, y: p.y, shift: e.shiftKey, clientX: e.clientX, clientY: e.clientY }
}
window.addEventListener('pointermove', e => {
  if (screen !== 'playing' || !game || !e.isPrimary) return
  const p = pointer(e)
  hover = p.squad
  const moved = press && Math.hypot(press.clientX - e.clientX, press.clientY - e.clientY) > 8
  if (press && press.source === 'field' && !press.uid && (selectBox || moved)) {
    selectBox = { x1: press.x, y1: press.y, x2: p.x, y2: p.y }
  } else if (press && press.uid && (drag || moved)) {
    const uids = (press.source === 'field' && game.selectedUids.size > 1 && game.selectedUids.has(press.uid))
      ? [...game.selectedUids] : [press.uid]
    drag = { source: press.source, uid: press.uid, uids, x: p.x, y: p.y }
  }
  if (drag && drag.source === 'field') {
    const inZone = benchDropZoneAtClient(e.clientX, e.clientY)
    if (inZone !== hoverBenchZone) {
      clearBenchDropHover()
      if (inZone) {
        hoverBenchZone = true
        $('bench-bar').classList.add('drop-hover')
        if (!benchPop.hidden) benchPop.classList.add('drop-hover')
      }
    }
  }
  board.style.cursor = drag ? 'grabbing' : selectBox ? 'crosshair' : p.squad ? 'grab' : 'default'
})
window.addEventListener('pointercancel', cancelDrag)
board.onpointerleave = () => { if (!drag) hover = null }
window.addEventListener('pointerup', e => {
  if (screen !== 'playing' || !press || !e.isPrimary) return
  const p = pointer(e)
  const dropOnBench = benchDropZoneAtClient(e.clientX, e.clientY)
  const now = performance.now()
  if (selectBox) {
    const n = game.selectInRect(selectBox.x1, selectBox.y1, selectBox.x2, selectBox.y2, press.shift)
    if (n) sfx.nav()
    cancelDrag()
  } else if (drag) {
    if (drag.source === 'field') {
      if (dropOnBench) {
        if (drag.uids?.length > 1) {
          for (const id of drag.uids) game.storeSquad(id, true)
          notify(`선택 보관 · ${drag.uids.length}팀`, '#7cf2ff')
        } else {
          game.storeSquad(drag.uid)
        }
        sfx.nav()
        runAutoSweep()
      } else if (drag.uids?.length > 1) {
        game.moveSquads(drag.uids, p.x, p.y)
        sfx.nav()
      } else {
        const hitSq = game.squadAt(p.x, p.y, 38)
        const targetUid = hitSq && hitSq.uid !== drag.uid ? hitSq.uid : 0
        game.dragFieldSquad(drag.uid, p.x, p.y, targetUid)
        runAutoSweep()
      }
    } else if (drag.source === 'bench') {
      if (!dropOnBench) {
        const hitSq = game.squadAt(p.x, p.y, 38)
        const dep = game.deploySquad(drag.uid, p.x, p.y, hitSq?.uid || 0)
        if (dep) sfx.nav()
        runAutoSweep()
      }
    }
    cancelDrag()
  } else if (press.source === 'bench') {
    const sq = game.bench.find(q => q.uid === press.uid)
    if (sq) {
      if (sq.uid === lastTap?.uid && now - lastTap.time < 380) {
        const dep = game.deploySquad(sq.uid)
        if (dep) { sfx.nav(); select(dep.uid) }
        lastTap = null
      } else {
        select(sq.uid)
        lastTap = { uid: sq.uid, time: now }
      }
    }
    press = null
  } else {
    const hitSq = game.squadAt(p.x, p.y, 38)
    if (hitSq && hitSq.uid === press.uid) {
      if (press.shift) {
        game.toggleSelectUid(hitSq.uid)
        sfx.nav()
        lastTap = null
      } else {
        const canDoubleFuse = (hitSq.members.length === 3 && !game.isProtectedSquad(hitSq))
          || (hitSq.def.rank >= 3 && game.partner(hitSq.members[0]))
        if (hitSq.uid === lastTap?.uid && now - lastTap.time < 380 && canDoubleFuse) {
          const fused = game.merge(hitSq.uid)
          if (fused) { sfx.merge(); runAutoSweep() }
          lastTap = null
        } else {
          select(hitSq.uid)
          lastTap = { uid: hitSq.uid, time: now }
        }
      }
    } else {
      select(0)
      lastTap = null
    }
    press = null
  }
  refresh()
})

let last = 0, lastHud = 0, simAccum = 0
function frame(now) {
  const rawDtMs = now - (last || now)
  last = now
  if (!document.hidden) {
    const dtSec = Math.min(rawDtMs, 100) / 1000
    if (screen === 'title') {
      simAccum = 0
      titleTime += dtSec
      gfx.paintTitle(titleTime, heroById, houndDef)
    } else if (screen === 'deploying') {
      simAccum = 0
      titleTime += dtSec
      deployAge += dtSec
      const progress = Math.min(1, deployAge / DEPLOY_DUR)
      gfx.paintDeploy(titleTime, progress, game, heroById, houndDef)
      if (progress >= 1) {
        setScreen('playing')
        refresh()
      }
    } else if (screen === 'playing' && !modal.open && !tacticDialog.open && !(damagePanel.open && damageFrozen)) {
      if (game.tarotEvent) {
        simAccum = 0
        juice.stopMs = Math.max(0, juice.stopMs - rawDtMs)
        juice.shakeAge += rawDtMs / 1000
        game.stepTarotCutin(dtSec)
      } else {
        const activeMs = Math.max(0, rawDtMs - juice.stopMs)
        juice.stopMs = Math.max(0, juice.stopMs - rawDtMs)
        juice.shakeAge += rawDtMs / 1000
        if (!juice.stopMs) {
          simAccum = Math.min(simAccum + Math.min(activeMs, 100) * speed / 1000, (1 / 60) * 10)
          let steps = 0
          while (simAccum > 1e-6 && !juice.stopMs && !game.result && !game.draft && steps < 10) {
            const dt = Math.min(1 / 60, simAccum)
            game.step(dt)
            simAccum -= dt
            steps++
          }
          if (simAccum < 1e-6) simAccum = 0
        }
      }
      gfx.paint(game, hover, drag, shakeOffset(), highlightRecipeId, selectBox)
      if (damagePanel.open) {
        if (game.draft || game.result) damagePanel.close()
        else if (now - lastDamageUpdate >= 250) {
          drawDamage()
          lastDamageUpdate = now
        }
      }
      if (game.draft) openTactics()
      if (now - lastHud > 75 || game.result || game.draft) {
        refresh()
        lastHud = now
      }
      if (game.result) {
        if (game.result === 'victory') finish()
        else startDefeatSequence()
      }
    } else if (screen === 'defeating') {
      defeatAge += dtSec
      if (!defeatSlamPlayed && defeatAge >= DEFEAT_SLAM_AT) {
        defeatSlamPlayed = true
        if (defeatIsEndless) sfx.endlessBanner()
        else sfx.defeatSlam()
      }
      if (!defeatShatterPlayed && defeatAge >= DEFEAT_SHATTER_AT) {
        defeatShatterPlayed = true
        if (defeatIsEndless) sfx.endlessSweep()
        else sfx.defeatShatter()
      }
      gfx.paintDefeat(game, defeatAge, defeatReason, defeatIsEndless, screenShake)
      if (defeatAge >= DEFEAT_TOTAL) finish()
    } else if (screen === 'result' && defeatActive) {
      defeatAge += dtSec
      gfx.paintDefeat(game, Math.max(DEFEAT_TOTAL, defeatAge), defeatReason, defeatIsEndless, screenShake)
    }
  }
  requestAnimationFrame(frame)
}

async function manifest(path) {
  const res = await fetch('assets/' + path + '/' + path + '_manifest.json')
  if (!res.ok) throw new Error(path + ' ' + res.status)
  return res.json()
}
async function init() {
  const loadingOverlay = $('loading-overlay')
  const loadingBar = $('loading-bar')
  const loadingText = $('loading-text')
  let loaded = 0
  let total = 71
  const tickLoad = () => {
    loaded++
    const pct = Math.min(100, Math.round((loaded / total) * 100))
    if (loadingBar) loadingBar.style.width = pct + '%'
    if (loadingText) loadingText.textContent = `ASSETS ${String(loaded).padStart(2, '0')}/${String(total).padStart(2, '0')}`
  }
  const track = p => p.then(v => { tickLoad(); return v })
  const [heroes, enemies, atlas, world, tarotSuccImg, tarotFailImg] = await Promise.all([
    track(manifest('units')), track(manifest('monsters')), track(manifest('vfx')),
    track(loadImage('assets/world/battlefield.png')),
    track(loadImage('assets/vfx/ludia_tarot_success.png')),
    track(loadImage('assets/vfx/ludia_tarot_fail.png')),
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))])
  ])
  data = prepare(heroes)
  monsters = prepareMonsters(enemies)
  heroById = Object.fromEntries(data.map(d => [d.id, d]))
  houndDef = monsters.find(m => m.id === 'goblin_raider')
  total = 8 + data.length + monsters.length
  await Promise.all([
    ...[...data, ...monsters].map(d => track(loadAtlas(d))),
    track(loadImage('assets/monsters/encounters.png')).then(img => { atlas.encounters = encounterSkins(img) }),
    track(loadImage(atlas.atlasUrl)).then(img => { atlas.image = img })
  ])
  icons(atlas)
  gfx = renderer(board, world, atlas, { success: tarotSuccImg, fail: tarotFailImg })
  updateSoundUI()
  updateShakeUI()
  initMatch()
  setScreen('title')
  if (loadingOverlay) loadingOverlay.hidden = true
  stage.inert = false
  const isLocalQA = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (isLocalQA) {
    window.__rtdDefeatQA = {
      trigger(reason = '몬스터 한도 초과', endless = false, waveOverride = null) {
        if (screen !== 'playing') return
        if (endless) {
          game.endless = true
          if (waveOverride != null) game.wave = waveOverride
        }
        game.result = reason
        startDefeatSequence()
      },
      seek(sec) {
        if (!defeatActive) return
        defeatAge = sec
        gfx.paintDefeat(game, defeatAge, defeatReason, defeatIsEndless, screenShake)
        if (sec >= DEFEAT_TOTAL && screen === 'defeating') finish()
      },
      getScreen() {
        return screen
      }
    }
    window.__rtdFeatureQA = {
      getGame() { return game },
      getShake() { return screenShake },
      setAutoAwaken(on) {
        autoAwaken = Boolean(on)
        try { localStorage.setItem(AUTO_AWAKEN_KEY, autoAwaken ? '1' : '0') } catch {}
        updateAutoUI()
        if (autoAwaken) runAutoSweep()
      },
      triggerJuiceTest() {
        triggerJuice(40, 8, false)
        return shakeOffset()
      },
      spawnUnit(id, count = 1, bench = false) {
        const def = game.byId[id]
        let last = null
        for (let i = 0; i < count; i++) last = game.place(def, bench ? { bench: true } : null)
        runAutoSweep()
        refresh()
        return last?.squad?.uid || 0
      },
      getUnits() {
        return game.allUnits().map(u => ({ id: u.def.id, name: u.def.name, rank: u.def.rank, stars: u.stars, uid: u.squad.uid }))
      },
      awakenSelected(uid) {
        select(uid)
        const res = game.merge(uid)
        refresh()
        return Boolean(res)
      },
      grantBossClear(wave = 20) {
        game.wave = wave
        const t = game.spawn(true)
        game.damage(game.units[0], t, t.max * 3)
        if (t.hp > 0) game.damage(game.units[0], t, t.max * 3)
        refresh()
        return { tickets: game.tickets, rareTickets: game.rareTickets }
      },
      openCodexBonds() {
        openCodex('bonds')
      },
      openPickTab(tab) {
        pickTab = tab
        setPickOpen(true)
        drawPickShop()
        refresh()
      }
    }
    window.__rtdBatch8QA = {
      getGame() { return game },
      triggerFortune(kind = 'success') {
        const ev = game.drawFortune(kind)
        if (ev) {
          if (ev.kind === 'fail') sfx.tarotFail()
          else sfx.tarotSuccess()
        }
        refresh()
        return ev
      },
      seekTarot(age) {
        if (!game.tarotEvent) return false
        game.tarotEvent.age = age
        if (game.tarotEvent.kind === 'fail' && !game.tarotEvent.triggered && age >= 1.95) {
          game.tarotEvent.triggered = true
          game.chickenTime = 3.0
        }
        gfx.paint(game, hover, drag, { x: 0, y: 0 }, highlightRecipeId, selectBox)
        return true
      },
      setChicken(sec = 3.0) {
        game.tarotEvent = null
        game.chickenTime = sec
        gfx.paint(game, hover, drag, { x: 0, y: 0 }, highlightRecipeId, selectBox)
        return game.chickenTime
      },
      clearAllUnits() {
        game.clearAllUnits()
        refresh()
      },
      placeAt(id, x, y, stars = 0) {
        const def = game.byId[id]
        if (!def) return null
        const u = game.place(def, { x, y }, true)
        if (u && stars) { u.stars = stars; game.invalidateBuffs() }
        refresh()
        return u?.squad?.uid || null
      },
      castSkill(id) {
        const u = game.units.find(x => x.def.id === id)
        if (!u) return false
        if (!game.enemies.length) {
          const e = game.spawn(false)
          e.x = u.x + 60; e.y = u.y
        }
        u.target = game.enemies[0]
        game.release(u, true)
        refresh()
        return true
      },
      paintNow() {
        gfx.paint(game, hover, drag, { x: 0, y: 0 }, highlightRecipeId, selectBox)
      },
      openCodexBonds() {
        openCodex('bonds')
      },
      openCodexRoster() {
        openCodex('roster')
      }
    }
  }
  requestAnimationFrame(frame)
}
init().catch(error => {
  console.error(error)
  if ($('loading-text')) $('loading-text').textContent = 'LOAD FAILED'
  put('toast', '에셋 로드 실패 · HTTP 서버에서 실행하세요')
  $('toast').hidden = false
})
