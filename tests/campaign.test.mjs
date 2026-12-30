import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match,prepare,prepareMonsters} from '../simulation.js'
import {CONTRACTS, risk, archive, recordResult, readArchive, saveArchive} from '../campaign.js'
import {TACTICS, ENHANCEMENTS} from '../tactics.js'
const read=n=>JSON.parse(readFileSync(new URL('../assets/'+n+'/'+n+'_manifest.json',import.meta.url)))
const units=prepare(read('units')), monsters=prepareMonsters(read('monsters'))
const all=CONTRACTS.map(c=>c.id)
const cards=['seal','hunt','income','training','overtime']
function match(wave, ids=[]) {
  const g=new Match(units,undefined,monsters)
  g.contracts=new Set(ids)
  g.wave=wave-1
  if (wave>60) {
    g.endless=true
    g.perks=new Set(cards)
  }
  g.next()
  return g
}
function kill(g,e) {
  g.damage(g.units[0],e,e.max * 5)
  if (e.hp>0) g.damage(g.units[0],e,e.max * 5)
}
function draft(wave=70) {
  const g=match(wave)
  for(const boss of g.bosses) kill(g,boss)
  g.remaining=0
  g.step(.01)
  assert.equal(g.draft.choices.length,3)
  return g
}

test('contracts alter play, not the next run',()=>{
  const g=match(5,all), base=match(5)
  assert.equal(risk(g.contracts),20)
  assert.equal(g.boss.max,Math.round(base.boss.max*1.2))
  assert.equal(g.capacity,45)
  assert.equal(g.bossLimit,35)
  assert.equal(g.cost,23)
  assert.equal(g.price('magic'),35)
  assert.equal(base.capacity,60)
  assert.equal(base.cost,20)
  assert.equal(base.bossLimit,45)
  assert.equal([...Array(20)].filter((_,i)=>g.anomalyFor(i+1)).length,5)
  assert.equal(g.anomalyFor(4).kind,'swarm')
  assert.equal(base.anomalyFor(4),null)
})

test('contract limit triggers grace and leaves 45 safe',()=>{
  const g=match(2,['limit'])
  g.clearAllUnits()
  g.spawnCd=10
  for(let i=0;i<45;i++)g.spawn()
  g.step(.1)
  assert.equal(g.overLimit,0)
  g.spawn()
  for(let i=0;i<180;i++)g.step(1/60)
  assert.equal(g.result,'몬스터 한도 초과')
})

test('double bosses rotate distinct profiles and share an unchanged deadline',()=>{
  for(let w=65;w<=140;w+=5){
    const g=match(w)
    assert.equal(g.bosses.length,2)
    assert.notEqual(g.boss.profile.kind,g.bosses[1].profile.kind)
    g.bossTime=.5
    kill(g,g.boss)
    assert.ok(g.boss)
    assert.equal(g.bosses.length,1)
    g.step(.51)
    assert.equal(g.result,'보스 제한 시간 초과')
  }
  assert.equal(match(60).bosses.length,1)
  assert.equal(match(60,['pair']).bosses.length,2)
  assert.ok(match(62).warning.split('\n').length>=2)
})

test('killing secondary first grants just one reward after both bosses fall',()=>{
  const g=match(15,['pair'])
  const [a,b]=g.bosses
  const gold=g.gold
  kill(g,b)
  assert.equal(g.boss,a)
  assert.equal(g.gold,gold)
  assert.equal(g.tickets,0)
  kill(g,a)
  assert.equal(g.boss,null)
  assert.equal(g.gold,gold+120)
  assert.equal(g.tickets,2)
})

test('upgrades and replacements enforce five slots, consume no extra draft',()=>{
  const g=draft()
  const before=g.gold
  assert.equal(g.upgradeTactic('not-owned'),false)
  assert.equal(g.upgradeTactic('income'),true)
  assert.equal(g.wave,71)
  assert.equal(g.gold-before,18+Math.round(71*3.8)+60)
  assert.equal(g.perks.size,5)
  assert.equal(g.upgradeTactic('income'),false)
  assert.ok(TACTICS.every(t=>ENHANCEMENTS[t.id]))
  const h=draft(80)
  h.enhanced.add('hunt')
  const id=h.draft.choices[0].id
  assert.equal(h.chooseTactic(id),false)
  assert.equal(h.upgradeTactic('hunt'),false)
  assert.ok(h.chooseTactic(id,'hunt'))
  assert.equal(h.perks.size,5)
  assert.ok(!h.enhanced.has('hunt')&&h.perks.has(id))
  assert.equal(h.wave,81)
  const k=draft(90)
  assert.ok(k.finishDraft())
  assert.deepEqual([...k.perks],cards)
})

test('clear archive, fastest clear, best squad, mastery and endless records persist',()=>{
  const a=archive()
  const g=match(60,['limit'])
  g.combatSeconds=1111
  g.units[0].stars=2
  g.result='victory'
  recordResult(a,g)
  recordResult(a,g)
  assert.equal(a.wins,1)
  assert.equal(a.risk,4)
  assert.equal(a.heroes[g.units[0].def.id].stars,2)
  assert.equal(a.heroes[g.units[0].def.id].cleared,true)
  const saved=JSON.stringify(a.best)
  g.clearAllUnits()
  const h=match(60)
  h.result='victory'
  h.combatSeconds=500
  recordResult(a,h)
  assert.equal(a.fastest,500)
  assert.equal(JSON.stringify(a.best),saved)
  const loss=match(85,all)
  loss.result='보스 제한 시간 초과'
  recordResult(a,loss)
  assert.equal(a.wave,85)
  assert.equal(a.risk,4)
  assert.equal(a.wins,2)
  const storage={setItem(k,v){this[k]=v},getItem(k){return this[k]}}
  assert.ok(saveArchive(a,storage))
  assert.deepEqual(readArchive(storage),a)
  assert.deepEqual(readArchive({getItem(){return '{'}}),archive())
  assert.equal(saveArchive(a,{setItem(){throw Error()}}),false)
})

test('full 20-risk run continues through W80, including phase changes and drafts',()=>{
  const g=match(1,all)
  const events=[]
  for(let i=0;i<100000&&g.wave<81;i++){
    g.step(1/60)
    for(const e of g.enemies) if(e.hp>0)kill(g,e)
    if(g.draft){
      events.push(g.wave)
      if (g.endless)g.upgradeTactic([...g.perks][events.length-6])
      else g.chooseTactic(g.draft.choices[0].id)
    }
    if(g.result) {
      assert.equal(g.result,'victory')
      assert.equal(g.wave,60)
      g.result=''
      g.endless=true
      g.next()
    }
  }
  assert.deepEqual(events,[10,20,30,40,50,70,80])
  assert.equal(g.wave,81)
  assert.equal(g.enhanced.size,2)
})
