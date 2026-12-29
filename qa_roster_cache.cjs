const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

async function main() {
  const repo = __dirname
  const sim = await import(pathToFileURL(path.join(repo, 'simulation.js')).href)
  const manifest = JSON.parse(fs.readFileSync(path.join(repo, 'assets/units/units_manifest.json'), 'utf8'))
  const mManifest = JSON.parse(fs.readFileSync(path.join(repo, 'assets/monsters/monsters_manifest.json'), 'utf8'))
  const data = sim.prepare(manifest)
  const monsters = sim.prepareMonsters(mManifest)

  const g = new sim.Match(data, () => {}, monsters)

  function bruteVerify(label) {
    const allSq = [...g.squads, ...g.bench]
    const allU = allSq.flatMap(s => s.members)
    const fieldU = g.squads.flatMap(s => s.members)

    assert.equal(g.allSquads().length, allSq.length, `[${label}] allSquads length mismatch`)
    assert.equal(g.allUnits().length, allU.length, `[${label}] allUnits length mismatch`)
    assert.equal(g.units.length, fieldU.length, `[${label}] units length mismatch`)

    // countById
    for (const d of data) {
      const expected = allSq.reduce((n, s) => n + (s.def.id === d.id ? s.members.length : 0), 0)
      assert.equal(g.countById(d.id), expected, `[${label}] countById(${d.id}) mismatch`)
    }

    // isBondMemberMet + activeBonds + hasBond
    const bruteMet = (id, need) => need === 3
      ? allSq.some(s => s.def.id === id && s.members.length === 3)
      : allSq.reduce((n, s) => n + (s.def.id === id ? s.members.length : 0), 0) >= need
    const expectedBonds = sim.BONDS.filter(b => b.members.every(([id, need]) => bruteMet(id, need)))
    const expectedIds = expectedBonds.map(b => b.id).sort()
    const actualIds = g.activeBonds().map(b => b.id).sort()
    assert.deepEqual(actualIds, expectedIds, `[${label}] activeBonds mismatch`)
    for (const b of sim.BONDS) {
      assert.equal(g.hasBond(b.id), expectedIds.includes(b.id), `[${label}] hasBond(${b.id}) mismatch`)
    }

    // bondsForSquad
    for (const s of allSq) {
      const expSq = expectedBonds.filter(b => b.members.some(([id, need]) => id === s.def.id && s.members.length >= need)).map(b => b.id).sort()
      const actSq = g.bondsForSquad(s).map(b => b.id).sort()
      assert.deepEqual(actSq, expSq, `[${label}] bondsForSquad(${s.def.id}) mismatch`)
    }
  }

  bruteVerify('init')

  // Edge case: 3-stack single-squad rule (field 2 + bench 1 must NOT satisfy blade_lineage)
  g.clearAllUnits()
  bruteVerify('clearAllUnits')
  g.place(g.byId.blonde_sword, { x: 400, y: 300 }, true)
  g.place(g.byId.blonde_sword, { x: 400, y: 300 }, true) // stack 2 on field
  g.place(g.byId.blonde_sword, { bench: true }, true) // stack 1 on bench
  g.place(g.byId.cyansword_hero, { x: 600, y: 300 }, true)
  assert.equal(g.countById('blonde_sword'), 3, 'Total blonde_sword count should be 3')
  assert.equal(g.hasBond('blade_lineage'), false, 'Field 2 + Bench 1 MUST NOT trigger blade_lineage!')
  bruteVerify('split_2_1_bond')

  // Single bench squad of 3 MUST trigger blade_lineage
  const fieldClay = g.squads.find(s => s.def.id === 'blonde_sword')
  g.storeSquad(fieldClay.uid, true) // merges into bench squad of 3!
  assert.equal(g.bench.some(s => s.def.id === 'blonde_sword' && s.members.length === 3), true)
  assert.equal(g.hasBond('blade_lineage'), true, 'Bench single squad x3 MUST trigger blade_lineage!')
  bruteVerify('bench_3_stack_bond')

  // Test deploy, store, dragFieldSquad, sell, merge
  const benchClay = g.bench.find(s => s.def.id === 'blonde_sword')
  g.deploySquad(benchClay.uid, 500, 300, 0, true)
  bruteVerify('deploySquad')
  g.dragFieldSquad(benchClay.uid, 520, 320, 0)
  bruteVerify('dragFieldSquad')
  g.sell(benchClay.uid)
  assert.equal(g.hasBond('blade_lineage'), false, 'Selling down to 2 MUST deactivate blade_lineage!')
  bruteVerify('sell')

  // Craft & fuseArmed & reroll & awaken
  g.gold = 9999; g.gems = 99
  g.place(g.byId.batwing_demon, { x: 320, y: 320 }, true)
  g.place(g.byId.blonde_sword, { x: 400, y: 320 }, true)
  g.place(g.byId.pistol_girl, { x: 480, y: 320 }, true)
  g.craft('cyansword_hero')
  bruteVerify('craft')

  const leg = g.squads.find(s => s.def.rank === 3)
  assert.ok(leg, 'Should have a legendary')
  g.reroll(leg.uid)
  bruteVerify('reroll')

  const leg2 = g.place(g.byId[leg.def.id], { bench: true }, true)
  g.awaken(leg.members[0], leg2)
  assert.equal(leg.members[0].stars, 1)
  bruteVerify('awaken')

  // Fuse armed_soratetsu (katana_master x3 + hakama_iaido x1)
  g.clearAllUnits()
  g.place(g.byId.katana_master, { x: 400, y: 300 }, true)
  g.place(g.byId.katana_master, { x: 400, y: 300 }, true)
  g.place(g.byId.katana_master, { x: 400, y: 300 }, true)
  g.place(g.byId.hakama_iaido, { x: 520, y: 300 }, true)
  g.fuseArmed('armed_soratetsu')
  assert.equal(g.countById('armed_soratetsu'), 1)
  bruteVerify('fuseArmed')

  // Awaken from squad (free shino donor)
  const sora = g.units.find(u => u.def.id === 'armed_soratetsu')
  const shinoDonor = g.place(g.byId.hakama_iaido, { bench: true }, true)
  g.awakenFromSquad(sora, shinoDonor.squad, 1, 0)
  assert.equal(sora.stars, 1)
  bruteVerify('awakenFromSquad')

  // Merge 3 common
  const c1 = g.place(g.byId.blonde_kunai, { x: 320, y: 260 }, true)
  g.place(g.byId.blonde_kunai, { x: 320, y: 260 }, true)
  g.place(g.byId.blonde_kunai, { x: 320, y: 260 }, true)
  g.merge(c1.squad.uid)
  bruteVerify('merge')

  // Store all / deploy all
  g.storeAll(-1)
  bruteVerify('storeAll')
  g.deployAll(-1)
  bruteVerify('deployAll')

  // Buff cache invalidation tests: aura radius move + auraBoost expire + upgrade + Violetta
  g.clearAllUnits()
  const gab = g.place(g.byId.whitewing_angel, { x: 400, y: 300 }, true)
  const testU = g.place(g.byId.sniper_elite, { x: 450, y: 300 }, true) // inside 1.95 tile aura
  const bIn = g.buffsAt(testU.squad)
  assert.ok(bIn.atkMult > 1.2, 'Expected Gabriel atk aura inside radius')

  // Move outside radius via coordinate change + step()
  testU.squad.x = 950; testU.squad.y = 300
  g.step(1 / 60)
  const bOut = g.buffsAt(testU.squad)
  assert.equal(bOut.atkMult, 1, 'Expected buff cache cleared after squad movement out of aura')

  // Upgrade debuffer level must invalidate cached buffs
  testU.squad.x = 450; testU.squad.y = 300
  g.invalidateBuffs()
  const beforeLv = g.buffsAt(testU.squad).atkMult
  g.gold = 9999
  g.upgrade('debuffer')
  const afterLv = g.buffsAt(testU.squad).atkMult
  assert.ok(afterLv > beforeLv, 'Expected debuffer upgrade to invalidate buff cache')

  // AuraBoost expire must invalidate cached buffs
  gab.auraBoost = 0.01
  g.invalidateBuffs()
  const boosted = g.buffsAt(testU.squad).atkMult
  g.tower(gab, 0.05) // drops auraBoost to 0 -> must invalidate
  const unboosted = g.buffsAt(testU.squad).atkMult
  assert.ok(boosted > unboosted, 'Expected auraBoost expiration to invalidate buff cache')

  // Violetta global speed aura + hound_and_beauty bond
  g.place(g.byId.violetta_bar, { x: 900, y: 400 }, true)
  assert.ok(Math.abs(g.buffsAt(testU.squad).spdAdd - 0.18) < 1e-6, 'Expected Violetta +0.18 spdAdd')
  g.place(g.byId.garm_claw, { bench: true }, true)
  assert.ok(Math.abs(g.buffsAt(testU.squad).spdAdd - 0.26) < 1e-6, 'Expected Violetta + Garm bond +0.26 spdAdd')
  bruteVerify('violetta_bond')

  // Fortune buff apply & expire
  g.fortuneBuffTime = 0.01
  g.fortuneAtkBonus = 0.30
  g.fortuneSpdBonus = 0.18
  g.invalidateBuffs()
  const fOn = g.buffsAt(testU.squad).spdAdd
  g.wave = 1
  g.step(0.05) // expires fortuneBuffTime
  const fOff = g.buffsAt(testU.squad).spdAdd
  assert.ok(Math.abs((fOn - fOff) - 0.18) < 1e-6, 'Expected fortune buff expiry to invalidate buff cache')

  // Lilim clone during combat tick
  const lilim = g.place(g.byId.lilim_clone, { x: 600, y: 300 }, true)
  lilim.skillCasts = 14
  const e = g.spawn(false)
  e.x = 640; e.y = 300
  lilim.target = e
  const beforeLilim = g.countById('lilim_clone')
  g.release(lilim, true)
  assert.equal(g.countById('lilim_clone'), beforeLilim + 1, 'Lilim clone should update cached countById')
  bruteVerify('lilim_clone')

  console.log('ALL QA_ROSTER_CACHE ASSERTIONS PASSED!')
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
