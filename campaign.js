export const CONTRACTS = [
  ['armor', 3, '두꺼운 어둠', '적 체력 +20%'],
  ['clock', 3, '짧은 밤', '보스 제한시간 −10초'],
  ['limit', 4, '좁은 옥상', '수용 한도 60 → 45'],
  ['tax', 3, '보급 차단', '골드 소환·강화 비용 +15%'],
  ['rift', 3, '균열 확산', '20웨이브마다 변칙 3회 추가'],
  ['pair', 4, '쌍월', '15·30·45·60웨이브 보스 2기']
].map(([id, points, name, desc]) => ({id, points, name, desc}))

export function risk(ids) {
  return CONTRACTS.reduce((n,c) => n + (ids.has(c.id) ? c.points : 0), 0)
}

const KEY = 'usual_saviors_campaign_v1'
export function archive() {
  return {wave:0, wins:0, risk:0, best:null, fastest:0, history:[], heroes:{}, bonds:[]}
}
export function readArchive(storage) {
  try {
    const raw = JSON.parse((storage || localStorage).getItem(KEY))
    if (raw && Array.isArray(raw.history) && Array.isArray(raw.bonds) && raw.heroes && typeof raw.heroes === 'object') {
      return {...archive(), ...raw}
    }
  } catch {}
  return archive()
}
export function saveArchive(records, storage) {
  try {
    (storage || localStorage).setItem(KEY, JSON.stringify(records))
    return true
  } catch { return false }
}

export function recordResult(records, match) {
  if (!match.result || match.recorded) return
  match.recorded = true
  const win = match.result === 'victory'
  const entry = {
    wave:match.wave, win, endless:match.endless, score:risk(match.contracts),
    damage:match.damageRanking(),
    seconds:Math.ceil(match.combatSeconds), kills:match.kills,
    contracts:[...match.contracts], perks:[...match.perks], enhanced:[...match.enhanced],
    bonds:match.activeBonds().map(b => b.id),
    roster:match.allSquads().map(s => [s.def.id, s.members.length, Math.max(0,...s.members.map(u=>u.stars)), s.onBench])
  }
  records.wave = Math.max(records.wave, entry.wave)
  records.history = [entry, ...records.history].slice(0, 10)
  if (win) {
    records.wins++
    records.risk = Math.max(records.risk, entry.score)
    records.fastest = Math.min(records.fastest || Infinity, entry.seconds)
    if (!records.best || records.best.score < entry.score ||
      (records.best.score === entry.score && records.best.seconds > entry.seconds)) records.best = entry
  }
  records.bonds = [...new Set([...records.bonds, ...match.seenBonds, ...entry.bonds])]
  for (const [id, , stars] of entry.roster) match.peakStars[id] = Math.max(match.peakStars[id] || 0, stars)
  for (const [id, stars] of Object.entries(match.peakStars)) {
    const hero = records.heroes[id] ??= {stars:0, cleared:false}
    hero.stars = Math.max(hero.stars, stars)
    if (win && match.units.some(u => u.def.id === id)) hero.cleared = true
  }
}
