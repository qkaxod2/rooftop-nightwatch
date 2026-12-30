import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Match, prepare, prepareMonsters } from '../simulation.js'
import { archive, recordResult } from '../campaign.js'

const manifest = id => JSON.parse(readFileSync(new URL('../assets/'+id+'/'+id+'_manifest.json', import.meta.url)))
const heroes = prepare(manifest('units'))
const mobs = prepareMonsters(manifest('monsters'))
function start(wave = 1) {
  const g = new Match(heroes, undefined, mobs)
  g.wave = wave - 1
  g.next()
  return g
}
function target(g, hp = 1000, id = 'goblin_raider') {
  return g.makeEnemy(mobs.find(m => m.id === id), false, 0, 100, hp)
}

test('physical resistance, crit, overkill, repeated hit and identical units', () => {
  const g = start()
  const u = {def:heroes.find(d => d.damageType === 'physical'), x:1,y:1}
  const e = target(g, 150, 'skeleton_soldier')
  g.damage(u, e, 100, true)
  assert.equal(g.damageRanking()[0].total,135)
  g.damage({...u}, e, 900)
  g.damage(u, e, 100)
  assert.deepEqual(g.damageRanking(), [{id:u.def.id,total:150,boss:0}])
})

test('proc and derived hits use their sources, wave totals stay separate after sale', () => {
  const g = start(), e = target(g)
  const a = g.units[0], b = g.units.find(u=>u.def.id !== a.def.id)
  g.resolveHitDamage({source:a,target:e,amount:12,kind:'derived'})
  g.next()
  g.resolveHitDamage({source:b,target:e,amount:35,kind:'proc'})
  g.clearAllUnits()
  assert.deepEqual(g.damageRanking().map(r=>r.id),[b.def.id,a.def.id])
  assert.equal(g.damageRanking(1)[0].total,12)
  assert.equal(g.damageRanking(2)[0].total,35)
  assert.deepEqual(g.damageRanking(3),[])
  assert.deepEqual(start().damageRanking(),[])
})

test('burn credits the caster at ignition after conversion, timed expiry has no credit', () => {
  const g = start(), e = target(g)
  Object.assign(e,{caster:g.units[0],burn:1,fireCd:0,burnCredit:'gumiho_fire'})
  g.monster(e,.1)
  assert.ok(e.hp < 1000)
  assert.deepEqual(g.damageRanking(), [{id:'gumiho_fire',total:1000-e.hp,boss:0}])
  g.monster(Object.assign(target(g),{minion:'echo',life:.01}),.1)
  assert.equal(g.damageRanking()[0].total,1000-e.hp)
})

test('boss totals reflect phase gate and shield but exclude summoned stones', () => {
  const g = start(60), u = g.units[0], e = g.boss
  g.damage(u,e,e.max*10)
  assert.equal(g.damageRanking()[0].boss,Math.floor(e.max/2))
  g.damage(u,e,100)
  assert.equal(g.damageRanking()[0].boss,e.max-e.hp)
  g.damage(u,g.pendingEnemies[0],80)
  const [row] = g.damageRanking()
  assert.equal(row.total-row.boss,80)
})

test('paired bosses both count, archived damage stays frozen in endless mode', () => {
  const g = start(1), records = archive()
  g.wave=14
  g.contracts.add('pair')
  g.next()
  assert.equal(g.bosses.length,2)
  for(const boss of g.bosses) g.damage(g.units[0],boss,100)
  assert.equal(g.damageRanking()[0].boss,200)
  g.result='victory'
  recordResult(records,g)
  g.damage(g.units[0],target(g),77)
  assert.equal(records.history[0].damage[0].total,200)
  assert.equal(g.damageRanking()[0].total,277)
})
