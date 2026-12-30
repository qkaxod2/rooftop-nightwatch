import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Match, prepare, prepareMonsters, anomalyAt, stunEnemy } from '../simulation.js'

const manifest = name => JSON.parse(readFileSync(new URL(
  '../assets/' + name + '/' + name + '_manifest.json', import.meta.url)))
const units = prepare(manifest('units'))
const monsters = prepareMonsters(manifest('monsters'))
function match(wave = 1) {
  const g = new Match(units, undefined, monsters)
  g.wave = wave - 1
  g.next()
  return g
}
const enemy = (g, id) => g.makeEnemy(monsters.find(m => m.id === id), false, 0, 100, 1000)
const attacker = damageType => ({def:{damageType}, x:0, y:0, kills:0})

test('hound trades health for speed', () => {
  const h = monsters.find(m => m.id === 'goblin_raider')
  assert.ok(h.hpMult < 1 && h.speedMult > 1)
})

test('physical resistance breaks under either debuff', () => {
  const g = match()
  const e = enemy(g, 'skeleton_soldier')
  const u = attacker('physical')
  g.damage(u, e, 100)
  assert.equal(e.hp, 925)
  e.curse = 1
  g.damage(u, e, 100)
  assert.equal(e.hp, 825)
  e.curse = 0
  e.vuln = .2
  g.damage(u, e, 100)
  assert.equal(e.hp, 705)
})

test('a stun grounds the wraith for the rest of its life', () => {
  const g = match()
  const e = enemy(g, 'necro_wraith')
  e.slow = .4
  g.monster(e, 1)
  assert.equal(e.d, 80)
  g.damage(attacker('magic'), e, 100)
  assert.equal(e.hp, 925)
  stunEnemy(e, .5)
  g.monster(e, .5)
  g.monster(e, 1)
  assert.equal(e.d, 140)
  g.damage(attacker('magic'), e, 100)
  assert.equal(e.hp, 825)
})

test('brute resists ordinary stun only', () => {
  const e = enemy(match(), 'orc_brute')
  stunEnemy(e, 1)
  assert.equal(e.stun, .6)
  stunEnemy(e, 1, true)
  assert.equal(e.stun, 1)
})

test('fragments split once, preserve threat and never duplicate loot', () => {
  const g = match()
  g.spawnCd = 10
  const e = enemy(g, 'void_slime')
  g.enemies.push(e)
  const u = attacker('physical')
  g.damage(u, e, 1000)
  const loot = [g.gold, g.gems, g.kills, u.kills]
  g.step(1/60)
  assert.equal(g.enemies.length, 2)
  assert.equal(g.threat, 1)
  for (const child of g.enemies) g.damage(u, child, 1000)
  g.step(1/60)
  assert.equal(g.threat, 0)
  assert.deepEqual([g.gold, g.gems, g.kills, u.kills], loot)
})

test('continuous overflow resets upon recovery and pauses with freeze', () => {
  const g = match()
  g.squads = []
  g.spawnCd = 10
  for (let i = 0; i < 61; i++) g.spawn()
  const tick = n => { for (let i = 0; i < n; i++) g.step(1/60) }
  tick(179)
  assert.ok(!g.result && g.overLimit > 2.9)
  g.enemies.pop()
  tick(1)
  assert.equal(g.overLimit, 0)
  g.spawn()
  g.timeFreeze = 1
  tick(30)
  assert.equal(g.overLimit, 0)
  g.timeFreeze = 0
  tick(179)
  assert.ok(!g.result)
  tick(1)
  assert.equal(g.result, '몬스터 한도 초과')
})

test('two-wave preview, spawn modifiers and boss exclusion', () => {
  assert.match(match(6).warning, /W8.*대군/)
  assert.equal(match(8).remaining, 28)
  assert.ok(match(14).spawn().elite === false)
  const escort = match(14)
  escort.remaining = 25
  assert.ok(escort.spawn().elite)
  const rush = match(22)
  const boosted = rush.spawn()
  rush.anomaly = null
  assert.equal(boosted.speed, rush.spawn().speed * 1.3)
  for (let i = 5; i <= 300; i += 5) assert.equal(anomalyAt(i), null)
})

test('full 60-wave spawn cycle with synthetic lethal damage', () => {
  const g = match()
  const u = attacker('magic')
  const drafts = []
  for (let i = 0; i < 60*30*60 && !g.result; i++) {
    g.step(1/60)
    if (g.draft) {
      drafts.push(g.wave)
      assert.ok(g.chooseTactic(g.draft.choices[0].id))
    }
    for (const e of g.enemies) g.damage(u, e, e.max * 2)
  }
  assert.deepEqual(drafts, [10, 20, 30, 40, 50])
  assert.equal(g.perks.size, 5)
  assert.equal(g.wave, 60)
  assert.equal(g.result, 'victory')
})

test('boss preview yields to current anomaly and overflow', () => {
  const g = match(2)
  assert.match(g.warning, /W5.*포효/)
  assert.match(match(8).warning, /진행 중.*대군/)
  g.overLimit = .5
  assert.match(g.warning, /2.5초/)
})
