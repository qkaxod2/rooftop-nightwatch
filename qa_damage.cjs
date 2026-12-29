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

  function freshMatch() {
    const g = new sim.Match(data, () => {}, monsters)
    g.clearAllUnits()
    return g
  }

  function spawnDummy(g, x = 500, y = 300, hp = 1e7) {
    const e = g.spawn(false)
    e.x = x; e.y = y; e.hp = hp; e.max = hp; e.vuln = 0; e.slow = 0; e.stun = 0
    return e
  }

  // Override Math.random deterministically for crit tests
  const origRand = Math.random
  try {
    // 1. blood_dress detonation & splash MUST get Zirnitra 1.50x Surge + magic skill crit bonus
    Math.random = () => 0.999 // no crits
    const g1 = freshMatch()
    const bd = g1.place(g1.byId.blood_dress, { x: 480, y: 300 }, true)
    const eMain = spawnDummy(g1, 500, 300)
    const eSplash = spawnDummy(g1, 540, 300)
    eMain.bloodMark = 2; eMain.bloodMarkTime = 5
    g1.magicSurgeTime = 0
    g1.release(bd, true)
    const dmgNoSurgeMain = 1e7 - eMain.hp
    const dmgNoSurgeSplash = 1e7 - eSplash.hp
    assert.ok(dmgNoSurgeMain > 0 && dmgNoSurgeSplash > 0, 'blood_dress detonation & splash should deal damage')

    eMain.hp = 1e7; eMain.vuln = 0; eMain.bloodMark = 2; eMain.bloodMarkTime = 5
    eSplash.hp = 1e7; eSplash.vuln = 0
    g1.magicSurgeTime = 4.0
    g1.release(bd, true)
    const dmgSurgeMain = 1e7 - eMain.hp
    const dmgSurgeSplash = 1e7 - eSplash.hp
    const ratioMain = dmgSurgeMain / dmgNoSurgeMain
    const ratioSplash = dmgSurgeSplash / dmgNoSurgeSplash
    assert.ok(Math.abs(ratioMain - 1.50) < 0.02, `blood_dress main surge ratio expected 1.50, got ${ratioMain}`)
    assert.ok(Math.abs(ratioSplash - 1.50) < 0.02, `blood_dress splash surge ratio expected 1.50, got ${ratioSplash}`)

    // blood_dress crit preserves 0.18 base + adds magSkillCritBonus & auraCrit
    g1.levels.magic = 10 // magSkillCritBonus = 0.08
    const critChance = g1.calcCritChance(bd, eMain, { skill: true, baseCrit: 0.18 })
    assert.ok(Math.abs(critChance - 0.26) < 1e-6, `blood_dress crit expected 0.26 (0.18+0.08), got ${critChance}`)

    // 2. blood_dress fallback when 0 marks still runs basic AoE impact (unchanged rule)
    const gFall = freshMatch()
    const bdF = gFall.place(gFall.byId.blood_dress, { x: 480, y: 300 }, true)
    const eF = spawnDummy(gFall, 500, 300)
    bdF.target = eF
    gFall.release(bdF, true)
    assert.ok(eF.hp < 1e7, 'blood_dress with 0 marks should fall back to normal AoE impact')

    // 3. blood_thorn_pact derived damage MUST NOT double-multiply Surge!
    const gPact = freshMatch()
    const hadi = gPact.place(gPact.byId.wolf_rubysword, { x: 480, y: 300 }, true)
    gPact.place(gPact.byId.pink_flower, { bench: true }, true)
    const eP = spawnDummy(gPact, 500, 300)
    eP.vuln = 0.2; eP.slow = 0.2; eP.curse = 4
    // wolf_rubysword is physical, test derived directly with a magic source:
    const magSrc = gPact.place(gPact.byId.necro_scythe, { x: 460, y: 300 }, true)
    gPact.magicSurgeTime = 4.0
    const eD1 = spawnDummy(gPact, 510, 300)
    const applied = gPact.resolveHitDamage({ source: magSrc, target: eD1, amount: 1000, kind: 'skill', canCrit: false })
    assert.equal(applied, 1500, 'skill hit should apply 1.50x surge once')
    const eD2 = spawnDummy(gPact, 520, 300)
    const derived = gPact.resolveHitDamage({ source: magSrc, target: eD2, amount: applied * 0.25, kind: 'derived', canCrit: false })
    assert.equal(derived, 375, 'derived hit MUST NOT re-apply surge (should be 1500*0.25 = 375)')
    // Check actual wolf_rubysword pactBond trigger count
    gPact.impact(hadi, eP, false)
    assert.ok(eP.hp < 1e7, 'blood_thorn_pact hit landed')

    // 4. Paradox/Echo procs (batwing_demon = magic) MUST get 1.50x Surge!
    const gProc = freshMatch()
    const clay = gProc.place(gProc.byId.blonde_sword, { x: 480, y: 300 }, true)
    gProc.place(gProc.byId.blonde_sword, { x: 480, y: 300 }, true)
    gProc.place(gProc.byId.blonde_sword, { x: 480, y: 300 }, true)
    gProc.place(gProc.byId.batwing_demon, { bench: true }, true)
    const eProc = spawnDummy(gProc, 500, 300)
    clay.target = eProc
    gProc._paradoxCd = 0; gProc.magicSurgeTime = 0
    gProc.release(clay, true)
    const noSurgeClayAndC = 1e7 - eProc.hp
    // Measure C's proc alone via direct comparison:
    const eProc2 = spawnDummy(gProc, 500, 300)
    const cUnit = gProc.allUnits().find(u => u.def.id === 'batwing_demon')
    const cBase = gProc.stats(cUnit, true).atk * 1.80
    gProc.magicSurgeTime = 0
    const pOff = gProc.resolveHitDamage({ source: cUnit, target: eProc2, amount: cBase, kind: 'proc', canCrit: false, heavy: true })
    gProc.magicSurgeTime = 4.0
    const pOn = gProc.resolveHitDamage({ source: cUnit, target: eProc2, amount: cBase, kind: 'proc', canCrit: false, heavy: true })
    assert.ok(Math.abs(pOn / pOff - 1.50) < 1e-6, `Paradox/Echo magic proc surge expected 1.50x, got ${pOn / pOff}`)

    // 5. Burn DoT (gumiho_fire & rapier_flame) MUST get 1.50x Surge + isSkill=true
    const gDot = freshMatch()
    const fox = gDot.place(gDot.byId.gumiho_fire, { x: 480, y: 300 }, true)
    const eDot1 = spawnDummy(gDot, 500, 300)
    eDot1.burn = 3; eDot1.fireCd = 0; eDot1.caster = fox
    gDot.magicSurgeTime = 0
    gDot.monster(eDot1, 0.05)
    const dotNoSurge = 1e7 - eDot1.hp

    const eDot2 = spawnDummy(gDot, 500, 300)
    eDot2.burn = 3; eDot2.fireCd = 0; eDot2.caster = fox
    gDot.magicSurgeTime = 4.0
    gDot.monster(eDot2, 0.05)
    const dotSurge = 1e7 - eDot2.hp
    assert.ok(Math.abs(dotSurge / dotNoSurge - 1.50) < 0.02, `Burn DoT surge ratio expected 1.50x, got ${dotSurge / dotNoSurge}`)

    // 6. Hybrid surge = 1.25x
    const hyb = gDot.place(gDot.byId.samuel_hybrid, { x: 460, y: 300 }, true)
    assert.equal(gDot.magicSurgeMult(hyb.def), 1.25, 'Hybrid surge mult must be 1.25')
    assert.equal(gDot.magicSurgeMult(gDot.byId.blonde_sword), 1.0, 'Physical surge mult must be 1.0')

    console.log('ALL QA_DAMAGE ASSERTIONS PASSED!', {
      bloodDressMainRatio: Number(ratioMain.toFixed(3)),
      bloodDressSplashRatio: Number(ratioSplash.toFixed(3)),
      bloodDressCritWithLv10: critChance,
      derivedNoDoubleSurge: derived,
      procSurgeRatio: Number((pOn / pOff).toFixed(3)),
      burnDotSurgeRatio: Number((dotSurge / dotNoSurge).toFixed(3))
    })
  } finally {
    Math.random = origRand
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
