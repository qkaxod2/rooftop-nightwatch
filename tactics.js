// Cards are unique for the duration of a run. The id is also the simulation flag.
export const TACTICS = [
  ['seal', '편성', '가짜 인연 인장', '세 종류 이상이 필요한 인연마다 부족한 멤버 한 종류를 대신한다.'],
  ['militia', '편성', '말단 결사대', '전장 일반·희귀 3인 분대의 공격력 3배, 공격속도 +50%. 합성하려면 보관함으로 이동.'],
  ['reserve', '편성', '예비군 교리', '보관함의 서로 다른 영웅 등급 유닛 한 종류마다 전원 공격력 +6%. 최대 5종.'],
  ['crown', '편성', '고독한 왕좌', '옥상에 전설 등급 유닛이 딱 한 명이면 그 전설의 공격력 2배.'],
  ['brink', '편성', '최후의 저항', '수용 한도가 45 이상 차면 전체 공격속도 +50%.'],
  ['pact', '편성', '결속의 대가', '발동한 인연에 속한 분대의 공격력 +45%. 나머지 분대는 공격력 −10%.'],
  ['focus', '편성', '일점 돌파', '보스가 살아 있는 동안 보스에게 주는 피해 +60%, 일반 적에게 주는 피해 −20%.'],
  ['physical', '화력', '철갑 탄두', '물리 유닛 공격력 +25%. 복합 유닛은 +12.5%.'],
  ['magic', '화력', '비전 증폭기', '마법 유닛 공격력 +25%. 복합 유닛은 +12.5%.'],
  ['skill', '화력', '과충전', '전체 스킬 공격력 +25%.'],
  ['critical', '화력', '정밀 조준', '치명타가 가능한 공격의 치명타 확률 +10%p.'],
  ['haste', '화력', '속사 훈련', '전체 공격속도 +15%.'],
  ['hunt', '화력', '거수 사냥', '보스와 황금 체력바 정예에게 주는 피해 +30%.'],
  ['bind', '화력', '포박 사격', '둔화 또는 기절 중인 적에게 주는 피해 +30%.'],
  ['curse', '화력', '흑월의 낙인', '저주 또는 방어력 감소 상태인 적에게 주는 피해 +30%.'],
  ['overtime', '지원', '시간 차입', '다음 보스부터 처치 제한시간을 8초 연장.'],
  ['discount', '보급', '밀거래', '일반·희귀 지정 구매 가격 20% 할인. 선택권은 먼저 사용.'],
  ['income', '보급', '야간 수당', '매 웨이브 시작 시 골드 35 추가 지급.'],
  ['supply', '보급', '비상 보급', '보스 처치 시 희귀 선택권 1장 추가 지급.'],
  ['training', '보급', '공동 훈련', '물리·마법·전술 강화 비용 20% 할인.'],
  ['bounty', '보급', '회수 작전', '일반 적 처치 시 골드 2 추가 지급. 분열체 제외.']
].map(([id, group, name, desc]) => ({ id, group, name, desc }))

export const DRAFT_COST = 1
export const DRAFT_WAVES = [10, 20, 30, 40, 50]

export function drawTactics(owned, previous = [], random = Math.random) {
  const pool = TACTICS.filter(card => !owned.has(card.id) && !previous.includes(card))
  function take(special) {
    const eligible = pool.filter(card => (card.group === '편성') === special)
    const card = eligible[Math.floor(random() * eligible.length)]
    pool.splice(pool.indexOf(card), 1)
    return card
  }
  const choices = [take(false), take(false)]
  choices.splice(Math.floor(random() * 3), 0, take(true))
  return choices
}

// One enhancement per slot. Replacing a card also removes its enhancement.
export const ENHANCEMENTS = {
  seal:'활성 인연 분대 공격력 +20%', militia:'공격력 4배', reserve:'종류당 +9%',
  crown:'공격력 2.5배', brink:'공속 +75%', pact:'인연 공격력 +65%', focus:'보스 피해 +90%',
  physical:'물리 +40% · 복합 +20%', magic:'마법 +40% · 복합 +20%', skill:'스킬 +40%',
  critical:'치명 확률 +16%p', haste:'공속 +25%', hunt:'피해 +50%', bind:'피해 +50%', curse:'피해 +50%',
  overtime:'제한시간 +12초', discount:'지정 구매 30% 할인', income:'매 웨이브 +60G',
  supply:'희귀 선택권 2장 추가', training:'강화 30% 할인', bounty:'처치당 +4G'
}
