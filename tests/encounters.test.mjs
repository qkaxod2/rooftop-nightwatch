import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Match, prepare, prepareMonsters, stunEnemy } from '../simulation.js'
import { bossAt } from '../encounters.js'
import { PERIMETER, ENTRY_LEN } from '../arena.js'

const data = name => JSON.parse(readFileSync(new URL(
  '../assets/' + name + '/' + name + '_manifest.json', import.meta.url)))
const units = prepare(data('units'))
const monsters = prepareMonsters(data('monsters'))
const targeter = {def:{globalRange:true}, x:0, y:0, kills:0}
function at(w) {
  const g = new Match(units, undefined, monsters)
  g.clearAllUnits()
  g.wave = w - 1
  g.next()
  g.spawnCd = 100
  return g
}
const drops = g => [g.gold, g.gems, g.tickets, g.rareTickets, g.kills]

test('forecast matches five rotating bosses and the unique final boss', () => {
  const seen = new Set()
  for (let w = 5; w <= 100; w += 5) {
    const g = at(w)
    assert.ok(at(w - 3).warning.includes(g.boss.def.name))
    assert.equal(g.boss.profile, bossAt(w))
    assert.equal(g.boss.profile.kind === 'eclipse', w === 60)
    if (w <= 25) seen.add(g.boss.profile.kind)
    assert.ok(g.warning.includes(g.boss.def.name))
  }
  assert.equal(seen.size, 5)
  assert.equal(bossAt(8), null)
})

test('iron armor needs both effects and stays broken', () => {
  const g = at(10), e = g.boss
  const hit = () => {
    const old = e.hp
    g.damage(targeter, e, 100)
    return old - e.hp
  }
  assert.equal(hit(), 70)
  e.curse = 1
  assert.equal(hit(), 70)
  e.vuln = .1
  assert.equal(hit(), 132)
  e.vuln = e.curse = 0
  assert.equal(hit(), 120)
})

test('two shadow waves redirect fire until marked, then expire without drops', () => {
  const g = at(15), e = g.boss
  const before = drops(g)
  for (const pct of [.36, .35]) {
    g.damage(targeter, e, Math.ceil(e.max * pct))
    g.step(.01)
    const echoes = g.enemies.filter(x => x.minion === 'echo')
    assert.equal(echoes.length, 2)
    assert.equal(g.threat, 2)
    assert.equal(g.find(targeter).minion, 'echo')
    e.bloodMark = 1
    assert.equal(g.find(targeter), e)
    e.bloodMark = 0
    e.burn = 1
    assert.equal(g.find(targeter), e)
    e.burn = 0
    g.damage(targeter, echoes[0], echoes[0].max)
    g.step(7.1)
    assert.equal(g.enemies.length, 1)
  }
  assert.deepEqual(drops(g), before)
})

test('brood larvae detonate locally, stun defuses, and kills never split', () => {
  const g = at(20)
  g.step(4)
  assert.equal(g.threat, 2.5)
  const [a,b,c] = g.enemies.filter(e => e.minion === 'larva')
  const u = g.place(g.byId.blonde_sword)
  const before = drops(g)
  g.damage(targeter, a, a.max)
  assert.equal(g.pendingEnemies.length, 0)
  Object.assign(u.squad, {x:b.x, y:b.y})
  stunEnemy(b, 1)
  b.fuse = .01
  g.monster(b, .02)
  assert.equal(u.stun, 0)
  Object.assign(u.squad, {x:c.x, y:c.y})
  c.fuse = .01
  g.monster(c, .02)
  assert.equal(u.stun, .7)
  assert.deepEqual(drops(g), before)
})

test('beast rush breaks from sustained slow or two heavy stuns, not light stuns', () => {
  for (const slow of [true, false]) {
    const g = at(25), e = g.boss
    e.patternTime = .01
    g.step(.02)
    assert.ok(e.dash > 0 && e.d > e.speed * .02)
    stunEnemy(e, .1)
    assert.equal(e.pressure, 0)
    if (slow) e.slow = .6
    else { stunEnemy(e, 1, true); stunEnemy(e, 1, true) }
    for (let i = 0; i < 60; i++) g.step(1/60)
    assert.ok(e.breakTime > 0 && e.stun > 0)
    g.damage(targeter, e, 100)
    assert.equal(e.max - e.hp, 130)
    assert.equal(e.dash, 0)
  }
})

test('eclipse phase survives overkill and both stones protect until destroyed', () => {
  const g = at(60), e = g.boss
  g.remaining = 0
  g.damage(targeter, e, 2 * e.max)
  g.step(.01)
  assert.equal(e.hp, Math.ceil(e.max / 2))
  assert.equal(e.phase, 2)
  assert.equal(e.stones, 2)
  const half = e.hp
  const before = drops(g)
  for (let i = 0; i < 2; i++) {
    g.damage(targeter, e, 100)
    const stone = g.find(targeter)
    assert.equal(stone.minion, 'stone')
    g.damage(targeter, stone, stone.max)
  }
  assert.deepEqual(drops(g), before)
  assert.equal(e.stones, 0)
  g.damage(targeter, e, 100)
  assert.equal(half - e.hp, 200)
  g.damage(targeter, e, e.max)
  g.step(.01)
  assert.equal(g.result, 'victory')
  assert.equal(g.kills, 1)
})

test('summons queued in the killing frame cannot keep the boss alive', () => {
  const g = at(60), e = g.boss
  g.remaining = 0
  g.damage(targeter, e, e.max)
  g.damage(targeter, e, e.max * 2)
  g.step(.01)
  assert.equal(g.result, 'victory')
  assert.equal(g.enemies.length, 0)
})

test('a single smuggler spawns off the boss schedule without consuming a spawn', () => {
  const g = at(1)
  assert.ok([3,6,9].includes(g.smugglerWave))
  g.wave = g.smugglerWave - 1
  g.next()
  const count = g.remaining
  g.spawnCd = 100
  g.step(5)
  g.step(.1)
  assert.equal(g.remaining, count)
  assert.equal(g.enemies.length, 1)
  assert.ok(g.enemies[0].smuggler)
  assert.equal(g.threat, 0)
})

test('smuggler pays exactly once and never triggers normal kill rewards', () => {
  const g = at(6)
  const e = g.spawn(false, true)
  const before = drops(g)
  g.damage(targeter, e, e.hp)
  const after = drops(g)
  assert.equal(after.filter((v,i) => v !== before[i]).length, 1)
  assert.equal(g.kills, 0)
  g.damage(targeter, e, 100)
  assert.deepEqual(drops(g), after)
})

test('lap or wave escape grants no loot and cannot delay the next wave', () => {
  const g = at(6)
  const before = drops(g)
  const e = g.spawn(false, true)
  e.d = ENTRY_LEN + PERIMETER - 1
  g.step(.02)
  assert.equal(g.enemies.length, 0)
  assert.deepEqual(drops(g), before)
  const second = g.spawn(false, true)
  g.remaining = 0
  g.waveTime = .01
  g.step(.02)
  assert.equal(g.wave, 7)
  assert.equal(second.hp, 0)
  assert.equal(g.enemies.length, 0)
})

test('roar warns before hitting, leaves a safe escape and intensifies in phase two', () => {
  for (const wave of [5, 60]) {
    const g = at(wave), e = g.boss
    if (wave === 60) g.damage(targeter, e, e.max)
    for (let i = 0; i < 5; i++) g.place(g.byId.blonde_sword, {x:360 + i * 140, y:320})
    e.roar = 1.56
    g.monster(e, .02)
    assert.equal(e.roarZones.length, wave === 60 ? 5 : 2)
    const [first, second] = e.roarZones.map(z => g.squads.find(s => s.x === z.x))
    first.y += 120
    assert.equal(second.members[0].stun, 0)
    g.monster(e, 1.55)
    assert.equal(first.members[0].stun, 0)
    assert.equal(second.members[0].stun, 1.6)
    assert.equal(e.roar, wave === 60 ? 5 : 9)
  }
})
