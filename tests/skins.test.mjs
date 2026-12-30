import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { encounterSkins, encounterKey } from '../render.js'
import { bossAt } from '../encounters.js'

test('special actors map to their designated sprites without replacing ordinary enemies', () => {
  const skins = encounterSkins({})
  for (const [wave, key] of [[5,'lord'], [10,'iron'], [15,'shade'], [20,'brood'], [25,'beast'], [60,'eclipse']]) {
    assert.equal(encounterKey({boss:true, profile:bossAt(wave)}), key)
    assert.equal(Boolean(skins[key]), wave !== 5)
  }
  assert.equal(encounterKey({minion:'echo'}), 'shade')
  assert.equal(encounterKey({minion:'larva'}), 'larva')
  assert.equal(encounterKey({smuggler:true}), 'smuggler')
  assert.equal(encounterKey({elite:true}), 'elite')
  assert.equal(encounterKey({fragment:true}), undefined)
  assert.equal(encounterKey({}), undefined)
})

test('every animation fits the shared PNG and uses its own row', () => {
  const png = readFileSync(new URL('../assets/monsters/encounters.png', import.meta.url))
  const rows = new Set()
  for (const key of ['iron','shade','brood','beast','eclipse','smuggler','elite','larva']) {
    const skin = encounterSkins(png)[key]
    for (const state of ['walk','stun','death']) {
      const {row,frame_count} = skin.states[state]
      assert.equal(skin.frameWidth * frame_count, png.readUInt32BE(16))
      assert.ok((row + 1) * skin.frameHeight <= png.readUInt32BE(20))
      rows.add(row)
    }
  }
  assert.equal(rows.size, 24)
})
