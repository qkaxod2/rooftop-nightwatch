const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

async function main() {
  const repo = __dirname
  const sim = await import(pathToFileURL(path.join(repo, 'simulation.js')).href)
  const render = await import(pathToFileURL(path.join(repo, 'render.js')).href)
  const reg = await import(pathToFileURL(path.join(repo, 'unitRegistry.js')).href)
  const arena = await import(pathToFileURL(path.join(repo, 'arena.js')).href)

  // 1. Manifest slimming checks
  const uPath = path.join(repo, 'assets/units/units_manifest.json')
  const mPath = path.join(repo, 'assets/monsters/monsters_manifest.json')
  const uBytes = fs.statSync(uPath).size
  const mBytes = fs.statSync(mPath).size
  const uMan = JSON.parse(fs.readFileSync(uPath, 'utf8'))
  const mMan = JSON.parse(fs.readFileSync(mPath, 'utf8'))
  assert.equal(uMan.length, 57, 'Expected 57 heroes')
  assert.equal(mMan.length, 6, 'Expected 6 monsters')
  assert.ok(uBytes < 90000, `units_manifest.json should be < 90KB, got ${uBytes}`)
  assert.ok(mBytes < 8000, `monsters_manifest.json should be < 8KB, got ${mBytes}`)
  for (const u of uMan) {
    assert.equal('description' in u, false, `${u.id} should not carry dead description`)
    for (const [k, s] of Object.entries(u.states)) {
      assert.equal('frames' in s, false, `${u.id}.${k} should not carry dead frames`)
    }
  }
  for (const m of mMan) {
    for (const [k, s] of Object.entries(m.states)) {
      assert.equal('frames' in s, false, `${m.id}.${k} should not carry dead frames`)
    }
  }

  // 2. Unit registry completeness
  assert.equal(Object.keys(reg.UNIT_REGISTRY).length, 57, 'UNIT_REGISTRY must have 57 heroes')
  assert.deepEqual(sim.AURA_RADIUS, reg.AURA_RADIUS)
  assert.deepEqual(render.UNIT_SCALE, reg.UNIT_SCALE)

  // 3. Dead legacy exports removed
  for (const dead of ['tileQuad', 'tileAt', 'formationSlot', 'inDeck']) {
    assert.equal(dead in arena, false, `arena.js dead export ${dead} should be removed`)
  }
  assert.equal('mergeHit' in render, false, 'render.js dead export mergeHit should be removed')

  // 4. Static hygiene checks
  const renderSrc = fs.readFileSync(path.join(repo, 'render.js'), 'utf8')
  assert.equal(renderSrc.includes('d.white'), false, 'render.js must not allocate d.white canvases')
  assert.equal(renderSrc.includes('echoDef.white'), false, 'render.js echoSprite must not reference echoDef.white')
  assert.equal(renderSrc.includes('[0,2],[0,2]'), false, 'outline duplicate [0,2] should be removed')

  const iconsSrc = fs.readFileSync(path.join(repo, 'icons.js'), 'utf8')
  assert.equal(iconsSrc.includes('..WWWc....'), false, 'icons.js lowercase c typo should be fixed')

  const htmlSrc = fs.readFileSync(path.join(repo, 'index.html'), 'utf8')
  assert.equal(htmlSrc.includes('id="loading-overlay"'), true, 'loading overlay must exist in index.html')
  assert.equal(htmlSrc.includes('physical-cost">30<'), true, 'initial physical cost should be 30G')
  assert.equal(htmlSrc.includes('magic-cost">30<'), true, 'initial magic cost should be 30G')
  assert.equal(htmlSrc.includes('debuffer-cost">30<'), true, 'initial debuffer cost should be 30G')

  const readmeSrc = fs.readFileSync(path.join(repo, 'README.md'), 'utf8')
  assert.equal(readmeSrc.includes('60개의 웨이브'), true, 'README should reflect 60 waves')

  const gameSrc = fs.readFileSync(path.join(repo, 'game.js'), 'utf8')
  assert.ok(gameSrc.includes("const isLocalQA = location.hostname === 'localhost' || location.hostname === '127.0.0.1'"), 'QA hooks must be gated to local hosts')
  assert.ok(gameSrc.includes('let last = 0, lastHud = 0, simAccum = 0'), 'simAccum must be hoisted outside frame()')
  assert.ok(gameSrc.lastIndexOf('requestAnimationFrame(frame)') > gameSrc.lastIndexOf('window.__rtdBatch8QA'), 'rAF must remain outside QA block')

  // 5. Chicken mode stun & fallen fade invariants
  const data = sim.prepare(uMan)
  const monsters = sim.prepareMonsters(mMan)
  const g = new sim.Match(data, () => {}, monsters)
  g.wave = 1; g.waveTime = 20
  const mobFree = g.spawn(false); mobFree.d = 150; mobFree.stun = 0
  const mobStun = g.spawn(false); mobStun.d = 150; mobStun.stun = 2.0
  const dying = g.spawn(false); dying.hp = 0; dying.age = 0.2; dying.flash = 0.05
  g.enemies = g.enemies.filter(e => e !== dying)
  g.fallen.push(dying)
  g.chickenTime = 3.0
  g.step(0.5)
  assert.equal(g.waveTime, 20, 'waveTime must stay frozen during chicken mode')
  assert.ok(mobFree.d > 150, 'non-stunned mob must keep moving during chicken mode')
  assert.equal(mobStun.d, 150, 'stunned mob MUST NOT move during chicken mode')
  assert.equal(mobStun.stun, 2.0, 'stun timer should stay frozen during chicken mode')
  assert.equal(dying.age, 0.7, 'fallen death fade must keep advancing during chicken mode')
  assert.equal(dying.flash, 0, 'hit flash must decay during chicken mode')
  g.step(0.4)
  assert.equal(g.fallen.length, 0, 'expired fallen actors must be pruned during chicken mode')

  // 6. Optional baseline equivalence check if $TEMP/units_baseline.json exists
  const basePath = process.argv[2]
  if (basePath && fs.existsSync(basePath)) {
    const base = JSON.parse(fs.readFileSync(basePath, 'utf8'))
    const fields = ['id', 'rank', 'range', 'delay', 'base', 'mpGain', 'description', 'attack', 'skill', 'meta', 'heavyStun', 'isStunner', 'isDebuffer', 'isBuffer', 'stunImmune', 'globalRange', 'noAttack', 'noSkill', 'uniqueCap', 'noMerge', 'isolatedMp', 'isHybrid', 'isArmed']
    assert.equal(data.length, base.units.length, 'Unit count changed')
    const badgeFromReg = d => {
      const b = d.badges || {}
      let out = ''
      if (d.isArmed) out += '<span class="role-tag armed">★무장</span>'
      if (d.heavyStun) out += '<span class="role-tag heavy">⚡강기절</span>'
      else if (d.isStunner) out += '<span class="role-tag stun">⚡기절</span>'
      if (d.isDebuffer) out += `<span class="role-tag debuff">${b.debuffLabel || '▼디버프'}</span>`
      if (d.isBuffer) out += `<span class="role-tag buff">${b.buffLabel || '▲공속버프'}</span>`
      if (d.uniqueCap) out += '<span class="role-tag immune">✦1기한정</span>'
      if (b.extraTags) for (const tag of b.extraTags) out += `<span class="role-tag ${tag.cls}">${tag.label}</span>`
      if (d.stunImmune) out += '<span class="role-tag immune">🛡면역</span>'
      if (d.isHybrid) out += `<span class="role-tag hybrid">${d.globalRange ? '✦물마·전맵' : '✦물/마'}</span>`
      return out
    }
    for (let i = 0; i < data.length; i++) {
      const d = data[i], exp = base.units[i]
      for (const k of fields) {
        assert.deepEqual(d[k], exp[k], `Baseline mismatch on ${d.id}.${k}`)
      }
      assert.equal(badgeFromReg(d), base.badges[d.id], `Badge mismatch on ${d.id}`)
    }
    assert.deepEqual(sim.AURA_RADIUS, base.AURA_RADIUS, 'AURA_RADIUS baseline mismatch')
    assert.deepEqual(render.UNIT_SCALE, base.UNIT_SCALE, 'UNIT_SCALE baseline mismatch')
    console.log('57/57 HERO BASELINE EQUIVALENCE: 100% BIT-FOR-BIT MATCH!')
  }

  console.log('ALL QA_PHASE1_HYGIENE ASSERTIONS PASSED!', {
    unitsManifestBytes: uBytes,
    monstersManifestBytes: mBytes
  })
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
