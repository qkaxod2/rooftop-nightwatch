import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Match, prepare, prepareMonsters } from '../simulation.js'
import { TACTICS, drawTactics, DRAFT_COST } from '../tactics.js'

const manifest = name => JSON.parse(readFileSync(new URL(
  '../assets/' + name + '/' + name + '_manifest.json', import.meta.url)))
const units = prepare(manifest('units'))
const monsters = prepareMonsters(manifest('monsters'))

function fresh(...ids) {
  const g = new Match(units, undefined, monsters)
  g.clearAllUnits()
  for (const id of ids) g.perks.add(id)
  return g
}

function reward() {
  const g = fresh()
  g.wave = 9
  g.next()
  g.remaining = 0
  g.damage({def:{}, x:0, y:0, kills:0}, g.boss, g.boss.max * 2)
  return g
}

test('draft waits for last split even after the wave timer expires, then pauses', () => {
  const g = reward()
  const slime = g.makeEnemy(monsters.find(m => m.id === 'void_slime'), false, 0, 10, 50)
  g.enemies.push(slime)
  g.waveTime = 0
  g.damage({def:{}, x:0, y:0, kills:0}, slime, 50)
  g.step(.01)
  assert.equal(g.wave, 10)
  assert.equal(g.draft, null)
  for (const child of g.enemies) child.hp = 0
  g.step(.01)
  const before = g.time
  g.step(10)
  g.next()
  assert.equal(g.time, before)
  assert.equal(g.wave, 10)
  assert.equal(g.draft.choices.length, 3)
  assert.equal(g.chooseTactic('invalid'), false)
  const id = g.draft.choices[0].id
  assert.ok(g.chooseTactic(id))
  assert.equal(g.chooseTactic(id), false)
  assert.equal(g.wave, 11)
  assert.equal(g.perks.size, 1)
  assert.equal(fresh().perks.size, 0)
})

test('reroll is affordable once and refuses stale cards', () => {
  const g = reward()
  g.step(.01)
  const old = g.draft.choices
  g.gems = 0
  assert.equal(g.rerollDraft(), false)
  g.gems = 5
  assert.ok(g.rerollDraft())
  assert.equal(g.rerollDraft(), false)
  assert.equal(g.gems, 5 - DRAFT_COST)
  for (const card of old) assert.equal(g.chooseTactic(card.id), false)
})

test('five consecutive special picks still leave three fresh cards on reroll', () => {
  assert.equal(new Set(TACTICS.map(c => c.id)).size, 21)
  const owned = new Set()
  for (let i = 0; i < 5; i++) {
    const original = drawTactics(owned)
    const choices = drawTactics(owned, original)
    assert.equal(new Set([...original, ...choices]).size, 6)
    assert.ok(choices.every(card => !owned.has(card.id)))
    assert.equal(choices.filter(card => card.group === '편성').length, 1)
    owned.add(choices.find(card => card.group === '편성').id)
  }
})

test('militia protects only full field squads against manual and automatic merges', () => {
  const g = fresh('militia')
  const def = g.byId.blonde_sword
  const lead = g.place(def)
  const base = g.stats(lead)
  g.place(def)
  g.place(def)
  const uid = lead.squad.uid
  g.autoMerge = true
  assert.ok(g.stats(lead).atk > 2 * base.atk)
  assert.ok(g.stats(lead).interval < base.interval)
  assert.equal(g.merge(uid), undefined)
  assert.equal(g.sweepAuto(), false)
  assert.equal(g.ownedGroups()[0].hasMergeable, false)
  g.storeSquad(uid)
  assert.equal(g.ownedGroups()[0].mergeUid, uid)
  assert.ok(g.merge(uid))
})

test('seal refreshes cached bonds and never grants a two-member bond', () => {
  const g = fresh()
  g.place(g.byId.ludia_fortune)
  g.place(g.byId.kairos_chrono)
  assert.equal(g.hasBond('astral_party'), false)
  g.draft = {choices:TACTICS.filter(c => c.id === 'seal')}
  assert.ok(g.chooseTactic('seal'))
  assert.ok(g.hasBond('astral_party'))
  assert.equal(g.hasBond('chrono_reaper'), false)
  assert.equal(g.countById('necro_scythe'), 0)
})

test('reserve counts distinct bench types and crown only field legends', () => {
  const g = fresh('crown','reserve')
  const lead = g.place(g.byId.cyansword_hero)
  const alone = g.stats(lead).atk
  const other = g.place(g.byId.wolf_rubysword, {bench:true})
  assert.equal(g.stats(lead).atk, alone)
  g.deploySquad(other.squad.uid)
  const base = g.stats(lead).atk
  assert.ok(base < alone)
  const epic = units.find(d => d.rank === 2 && !d.uniqueCap)
  g.place(epic, {bench:true})
  const boosted = g.stats(lead).atk
  assert.ok(boosted > base)
  g.place(epic, {bench:true})
  assert.equal(g.stats(lead).atk, boosted)
})

test('discounts affect actual charges, tickets stay free, bonus income starts immediately', () => {
  const g = fresh('discount', 'training', 'income')
  g.gold = 500
  g.tickets = 1
  g.rareTickets = 0
  g.buyCommon('blonde_sword')
  assert.equal(g.gold, 500)
  g.buyCommon('blonde_sword')
  g.buyRare(units.find(d => d.rank === 1).id)
  assert.equal(g.gold, 340)
  g.upgrade('magic')
  assert.equal(g.gold, 316)
  g.next()
  assert.equal(g.gold, 351)
})

test('time, focus fire, elite and status damage act on the correct targets', () => {
  const g = fresh('overtime','focus','hunt','bind','curse')
  g.wave = 14
  g.next()
  assert.equal(g.bossTime, 53)
  const u = {def:{}, x:0, y:0, kills:0}
  g.damage(u, g.boss, 100)
  assert.equal(g.boss.max - g.boss.hp, 208)
  const mob = g.spawn()
  mob.elite = false
  g.damage(u, mob, 100)
  assert.equal(mob.max - mob.hp, 80)
  mob.elite = true
  mob.stun = mob.slow = mob.curse = 1
  g.damage(u, mob, 100)
  assert.equal(mob.max - mob.hp, 80 + Math.round(80 * 1.3 ** 3))
})

test('attack, skill, haste, critical and brink bonuses use the stated conditions', () => {
  for (const type of ['magic', 'physical']) {
    const g = fresh()
    const u = g.place(units.find(d => d.damageType === type && d.base > 0))
    const base = g.stats(u)
    const skill = g.stats(u, true)
    const chance = g.calcCritChance(u)
    for (const id of [type, 'skill', 'haste', 'brink', 'critical']) g.perks.add(id)
    assert.equal(g.stats(u).atk, Math.round(base.atk * 1.25))
    assert.ok(Math.abs(g.stats(u, true).atk - skill.atk * 1.25 ** 2) < 2)
    assert.equal(g.calcCritChance(u), Math.min(1, chance + .1))
    const faster = g.stats(u).interval
    assert.ok(faster < base.interval)
    g.enemies = Array.from({length:45}, () => ({}))
    assert.ok(g.stats(u).interval < faster)
    g.enemies[0].fragment = true
    assert.equal(g.stats(u).interval, faster)
  }
})

test('pact changes with the active roster', () => {
  const g = fresh()
  const u = g.place(g.byId.furcoat_boss)
  const base = g.stats(u).atk
  g.perks.add('pact')
  assert.ok(g.stats(u).atk < base)
  g.place(g.byId.redcoat_chain, {bench:true})
  assert.ok(g.stats(u).atk > base)
})

test('supply and bounty award only the intended drops', () => {
  function loot(...ids) {
    const g = fresh(...ids)
    g.wave = 4
    g.next()
    const u = {def:{}, x:0, y:0, kills:0}
    g.damage(u, g.boss, g.boss.max)
    const bossGold = g.gold
    const mob = g.spawn()
    g.damage(u, mob, mob.max * 2)
    return [bossGold, g.gold - bossGold, g.rareTickets]
  }
  const [boss, mob, tickets] = loot()
  assert.deepEqual(loot('supply','bounty'), [boss, mob + 2, tickets + 1])
})
