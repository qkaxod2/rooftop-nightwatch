// Single source of truth for all 57 heroes' declarative gameplay, visual & UI specs.
// Adding future heroes that reuse existing mechanics only requires adding an entry here.

export const UNIT_REGISTRY = {
  "blonde_kunai": {
    "description": "회전 단검으로 주변 적을 기절시킨다.",
    "attack": "spinning_kunai",
    "meta": {
      "style": "x_slash",
      "color": "#f4ecd8",
      "core": "#ffffff",
      "title": "윌슨난무"
    },
    "scale": 1.05,
    "flags": {
      "isStunner": true
    }
  },
  "dagger_rider": {
    "description": "단검을 던져 적 무리를 기절시킨다.",
    "attack": "spinning_kunai_alt",
    "meta": {
      "style": "x_slash",
      "color": "#ff4d6d",
      "core": "#ffd0da",
      "title": "사냥꾼 사냥"
    },
    "scale": 0.99,
    "flags": {
      "isStunner": true
    }
  },
  "cloak_rifle": {
    "description": "폭발탄으로 주변 적에게 피해를 준다.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "muzzle_blast",
      "color": "#ff9b39",
      "core": "#fff1b8",
      "title": "마탄폭발"
    },
    "scale": 0.81
  },
  "monk_whip": {
    "description": "채찍에 맞은 적의 이동 속도가 45% 감소한다.",
    "attack": "golden_slash",
    "meta": {
      "style": "whip_arc",
      "color": "#ffd452",
      "core": "#fff7cc",
      "title": "낙인새기기"
    },
    "scale": 1,
    "flags": {
      "isDebuffer": true
    },
    "badges": {
      "debuffLabel": "▼둔화"
    }
  },
  "pistol_girl": {
    "description": "폭발탄에 이어 두 발을 더 쏜다.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "muzzle_blast",
      "color": "#7cf2ff",
      "core": "#ffffff",
      "title": "착탄, 더블탭."
    },
    "scale": 0.86,
    "volley": 3
  },
  "blonde_sword": {
    "description": "회전 베기로 범위 안의 적을 기절시킨다.",
    "attack": "golden_slash",
    "meta": {
      "style": "iaido_line",
      "color": "#a8e6ff",
      "core": "#ffffff",
      "title": "회전일섬"
    },
    "scale": 0.84,
    "flags": {
      "isStunner": true
    }
  },
  "oni_brawler": {
    "description": "강한 주먹으로 주변 적을 오래 기절시킨다.",
    "attack": "crimson_slash",
    "meta": {
      "style": "ground_slam",
      "color": "#ff9b39",
      "core": "#fff0a8",
      "title": "도깨비 주먹!!!"
    },
    "scale": 0.85,
    "flags": {
      "heavyStun": true,
      "isStunner": true,
      "heavy": true
    }
  },
  "kunoichi": {
    "description": "다섯 개의 표창을 연속으로 던진다.",
    "attack": "spinning_kunai_alt",
    "meta": {
      "style": "x_slash",
      "color": "#c98aff",
      "core": "#f6e8ff",
      "title": "오연비표"
    },
    "scale": 0.92,
    "volley": 5
  },
  "katana_master": {
    "description": "치명타 확률 34%. 발도로 적을 기절시킨다.",
    "attack": "cyan_slash",
    "meta": {
      "style": "iaido_line",
      "color": "#7cf2ff",
      "core": "#ffffff",
      "title": "아마츠치류-아침구름"
    },
    "scale": 1.01,
    "flags": {
      "isStunner": true
    },
    "combat": {
      "baseCrit": 0.34
    }
  },
  "hairpin_needle": {
    "description": "관통하는 비녀에 이어 네 발을 더 쏜다.",
    "attack": "hairpin_needle",
    "meta": {
      "style": "rail_beam",
      "color": "#ffe07d",
      "core": "#ffffff",
      "title": "비침폭우"
    },
    "scale": 0.92,
    "volley": 5,
    "flags": {
      "pierce": true
    }
  },
  "spear_veteran": {
    "description": "긴 창으로 일직선의 적을 관통한다.",
    "attack": "golden_slash",
    "meta": {
      "style": "iaido_line",
      "color": "#ffd452",
      "core": "#fffbe0",
      "title": "수리발톱"
    },
    "scale": 0.97,
    "range": 2.55,
    "flags": {
      "pierce": true
    }
  },
  "poncho_recon": {
    "description": "폭발탄에 이어 세 발을 더 쏜다.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "muzzle_blast",
      "color": "#9ef0c8",
      "core": "#ffffff",
      "title": "ALL CLEAR"
    },
    "scale": 0.84,
    "volley": 4
  },
  "sniper_elite": {
    "description": "직선상의 적을 모두 꿰뚫는 저격탄을 쏜다.",
    "attack": "sniper_bullet",
    "skill": "sniper_pierce_beam",
    "meta": {
      "style": "rail_beam",
      "color": "#7cf2ff",
      "core": "#ffffff",
      "title": "꿰뚫어줘, 자미엘."
    },
    "scale": 0.92,
    "range": 4.2,
    "flags": {
      "pierce": true
    },
    "combat": {
      "baseCrit": 0.2
    }
  },
  "dopo_club": {
    "description": "철쇄봉으로 주변 적을 오래 기절시킨다.",
    "attack": "golden_slash",
    "meta": {
      "style": "ground_slam",
      "color": "#ffb833",
      "core": "#fff5c2",
      "title": "분쇄"
    },
    "scale": 1.06,
    "flags": {
      "heavyStun": true,
      "isStunner": true,
      "heavy": true
    }
  },
  "redcoat_chain": {
    "description": "사슬로 적을 약화시키고 기절시킨다.",
    "attack": "chain_hook",
    "meta": {
      "style": "chain_bind",
      "color": "#f5476c",
      "core": "#ffd6e0",
      "title": "혈쇄봉인"
    },
    "scale": 0.84,
    "flags": {
      "isStunner": true,
      "isDebuffer": true
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "mint_butterfly": {
    "description": "독나비가 적을 느리게 하고 받는 피해를 높인다.",
    "attack": "curse_butterfly",
    "skill": "hex_curse_mark",
    "meta": {
      "style": "toxic_swarm",
      "color": "#5cf2b8",
      "core": "#e6fff5",
      "title": "화려하게 빛나는 나비처럼"
    },
    "scale": 0.84,
    "flags": {
      "isDebuffer": true
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "batwing_demon": {
    "description": "마력의 검으로 주변 적을 기절시킨다.",
    "attack": "violet_hex_slash",
    "meta": {
      "style": "dark_cleave",
      "color": "#b474ff",
      "core": "#f1e3ff",
      "title": "파프닐 스탬프"
    },
    "scale": 0.88,
    "flags": {
      "isStunner": true
    }
  },
  "rapier_flame": {
    "description": "화염을 터뜨려 3초간 화상을 입힌다.",
    "attack": "hellfire_fireball",
    "meta": {
      "style": "flame_vortex",
      "color": "#ff6438",
      "core": "#fff0b3",
      "title": "블루밍 플레어"
    },
    "scale": 0.84,
    "combat": {
      "magBasicSplash": 0.65
    }
  },
  "cyansword_hero": {
    "description": "청광 참격으로 적 무리를 기절시킨다.",
    "attack": "cyan_slash",
    "meta": {
      "style": "ult_cyansword",
      "color": "#42ecff",
      "core": "#e8fcff",
      "title": "섬멸해라, 발뭉"
    },
    "scale": 1.11,
    "range": 1.9,
    "flags": {
      "isStunner": true
    }
  },
  "wolf_rubysword": {
    "description": "루비 폭풍으로 넓은 범위를 벤다.",
    "attack": "crimson_slash",
    "meta": {
      "style": "ult_ruby",
      "color": "#ff2f5e",
      "core": "#ffd6e2",
      "title": "적마광참"
    },
    "scale": 0.9,
    "range": 2.55
  },
  "gumiho_fire": {
    "description": "평타 소형 폭발 · 스킬 여우불 3발로 화상 폭격.",
    "attack": "fox_fireball",
    "skill": "fox_fireball_large",
    "meta": {
      "style": "ult_foxfire",
      "color": "#ff7b29",
      "core": "#fff1ad",
      "title": "구미 요화진"
    },
    "scale": 0.84,
    "range": 3.55,
    "volley": 3,
    "combat": {
      "magBasicSplash": 0.65
    }
  },
  "pink_flower": {
    "description": "저주로 이동 속도를 낮추고 받는 피해를 높인다.",
    "attack": "curse_butterfly",
    "skill": "hex_curse_mark",
    "meta": {
      "style": "ult_lotus",
      "color": "#ff66b8",
      "core": "#ffe0f1",
      "title": "몽마의 화원"
    },
    "scale": 0.9,
    "flags": {
      "isDebuffer": true
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "necro_scythe": {
    "description": "평타 폭발 · 스킬 중심부 1.28배 거대 해골 폭격.",
    "attack": "necro_skull_orb",
    "skill": "necro_skull_large",
    "meta": {
      "style": "ult_necro",
      "color": "#b870ff",
      "core": "#f0dbff",
      "title": "사령추락"
    },
    "scale": 0.98,
    "portraitCrop": [
      542,
      290,
      64
    ],
    "mpBonus": 2,
    "combat": {
      "extraSplash": 0.35,
      "magBasicSplash": 0.78
    }
  },
  "blackwing_angel": {
    "description": "평타 참격 · 체력 35% 미만 처형 2.2배 · 보스 스킬 +20%.",
    "attack": "violet_hex_slash",
    "meta": {
      "style": "ult_reaper",
      "color": "#f5476c",
      "core": "#ffe6ed",
      "title": "고하나니 죽음이 도래하노라"
    },
    "scale": 1.04,
    "portraitCrop": [
      150,
      406,
      84
    ],
    "combat": {
      "magBasicSplash": 0.8
    }
  },
  "suit_gunfu": {
    "description": "주변 반경 아군 공속 +10/16/24%. 스킬 시 3초 +15%.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "merc_aura",
      "color": "#7cf2ff",
      "core": "#e6ffff",
      "title": "용병지휘"
    },
    "scale": 1.06,
    "auraRadius": 1.55,
    "volley": 2,
    "flags": {
      "isBuffer": true
    },
    "badges": {
      "buffLabel": "▲공속버프"
    }
  },
  "scar_fighter": {
    "description": "전방 직선 2.4타일을 관통하는 빛펀치로 기절시킨다.",
    "attack": "golden_slash",
    "meta": {
      "style": "shining_punch",
      "color": "#ffe066",
      "core": "#ffffff",
      "title": "샤이닝 펀치"
    },
    "scale": 0.98,
    "range": 1.75,
    "flags": {
      "isStunner": true,
      "pierce": true
    },
    "combat": {
      "pierceWidth": 42,
      "stunDur": 0.7
    }
  },
  "spiral_brawler": {
    "description": "낙뢰를 내려 주변 적을 오래 강기절시킨다.",
    "attack": "cyan_slash",
    "meta": {
      "style": "thunder_strike",
      "color": "#8ad8ff",
      "core": "#ffffff",
      "title": "콜 아스트라페"
    },
    "scale": 1.04,
    "range": 2.25,
    "flags": {
      "heavyStun": true,
      "isStunner": true,
      "heavy": true
    },
    "combat": {
      "magBasicSplash": 0.65,
      "stunDur": 1.2
    }
  },
  "blood_dress": {
    "description": "평타 혈흔(최대 3) → 스킬 시 범위 무관 일제 기폭+디버프.",
    "attack": "crimson_slash",
    "meta": {
      "style": "blood_detonate",
      "color": "#ff244c",
      "core": "#ffd0da",
      "title": "사랑해사랑해사랑해사랑해"
    },
    "scale": 0.89,
    "range": 2.6,
    "flags": {
      "isDebuffer": true
    },
    "combat": {
      "skillBaseCrit": 0.18
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "furcoat_boss": {
    "description": "스턴 완전 면역(피격 시 MP+25). 스킬 시 6초 자버프.",
    "attack": "crimson_slash",
    "meta": {
      "style": "vampire_awaken",
      "color": "#ff3b77",
      "core": "#ffe0eb",
      "title": "진조재림"
    },
    "scale": 0.9,
    "range": 1.75,
    "flags": {
      "stunImmune": true
    }
  },
  "whitewing_angel": {
    "description": "주변 반경 아군 딜+24%·MP+35%. 스킬 시 MP+20 충전.",
    "attack": "golden_slash",
    "meta": {
      "style": "ult_gabriel",
      "color": "#ffe994",
      "core": "#ffffff",
      "title": "하늘의 자비"
    },
    "scale": 1.16,
    "portraitCrop": [
      40,
      44,
      48
    ],
    "range": 3.3,
    "auraRadius": 1.95,
    "flags": {
      "isBuffer": true
    },
    "badges": {
      "buffLabel": "▲딜·가속"
    }
  },
  "hakama_iaido": {
    "description": "치명 38%. 스킬 3연 발도 확정 치명 · 보스 피해 2배.",
    "attack": "cyan_slash",
    "meta": {
      "style": "ult_shino",
      "color": "#d8f4ff",
      "core": "#ffffff",
      "title": "생자필멸/청천"
    },
    "scale": 0.98,
    "range": 2.55,
    "combat": {
      "skillRadiusMult": 0.52,
      "baseCrit": 0.38,
      "skillBaseCrit": 1,
      "bossMultSkill": 2
    }
  },
  "garm_claw": {
    "description": "물리·마법 강화 동시 적용 & 맵 전체 평타. 스킬 시 6초 광폭 자버프.",
    "attack": "crimson_slash",
    "meta": {
      "style": "ult_garm",
      "color": "#ff1e42",
      "core": "#ffd0da",
      "title": "혈광 폭주"
    },
    "scale": 1.06,
    "range": 12,
    "baseSpec": {
      "kind": "fixed",
      "power": 364.5
    },
    "flags": {
      "globalRange": true
    },
    "combat": {
      "baseCrit": 0.15,
      "selfBuffAtk": 1.4,
      "selfBuffSpd": 0.5,
      "selfBuffCrit": 0.37
    }
  },
  "armed_soratetsu": {
    "description": "치명 45%. 스킬 3연 발도 확정 치명 · 보스 2.4배 · 강기절.",
    "attack": "cyan_slash",
    "meta": {
      "style": "ult_armed_sora",
      "color": "#42f5ff",
      "core": "#fff0fb",
      "title": "淸天"
    },
    "scale": 1.08,
    "portraitCrop": [
      36,
      22,
      54
    ],
    "range": 2.75,
    "flags": {
      "heavyStun": true,
      "isStunner": true,
      "heavy": true
    },
    "combat": {
      "skillRadiusMult": 0.78,
      "baseCrit": 0.45,
      "skillBaseCrit": 1,
      "bossMultSkill": 2.4,
      "stunDur": 1.05
    }
  },
  "armed_rin": {
    "description": "평타 마탄 폭발. 스킬 직선 전열 관통 + 적중마다 연쇄 폭발.",
    "attack": "sniper_bullet",
    "skill": "sniper_pierce_beam",
    "meta": {
      "style": "ult_armed_rin",
      "color": "#ff9b39",
      "core": "#7cf2ff",
      "title": "종언마탄 · 자미엘",
      "echoId": "cloak_rifle"
    },
    "scale": 0.92,
    "range": 4.6,
    "flags": {
      "pierce": true
    },
    "combat": {
      "pierceWidth": 48,
      "baseCrit": 0.28
    }
  },
  "armed_wilson": {
    "description": "평타 비표 2회 도탄. 스킬 5연 도탄 비표 폭풍 + 일제 기절.",
    "attack": "spinning_kunai_alt",
    "meta": {
      "style": "ult_armed_wilson",
      "color": "#d97aff",
      "core": "#fff4d8",
      "title": "천영비도 · 키라",
      "echoId": "kunoichi"
    },
    "scale": 1.05,
    "range": 2.75,
    "volley": 5,
    "flags": {
      "isStunner": true
    },
    "combat": {
      "baseCrit": 0.26,
      "stunDur": 0.85
    }
  },
  "niya_maid": {
    "description": "평타 방깎 +12% · 스킬 가사정리 광역 방깎 +30% 및 기절.",
    "attack": "crimson_slash",
    "meta": {
      "style": "x_slash",
      "color": "#ff6b9d",
      "core": "#fff0f6",
      "title": "가사정리"
    },
    "scale": 0.92,
    "range": 1.75,
    "flags": {
      "isStunner": true,
      "isDebuffer": true
    },
    "badges": {
      "debuffLabel": "▼방깎"
    }
  },
  "ryang_glaive": {
    "description": "청룡 언월도 강기절 · 스킬 보스 피해 1.75배 및 광역 강기절.",
    "attack": "cyan_slash",
    "meta": {
      "style": "dragon_slam",
      "color": "#4de8ff",
      "core": "#ffffff",
      "title": "천룡추락"
    },
    "scale": 1.26,
    "range": 2.45,
    "flags": {
      "heavyStun": true,
      "isStunner": true,
      "heavy": true
    },
    "combat": {
      "baseCrit": 0.24,
      "bossMultSkill": 1.75,
      "stunDur": 1.35
    }
  },
  "makina_drone": {
    "description": "맵 전체 물리 폭발 & 주변 아군 사거리 +0.55(+0.45) 오라 · 3연 드론 폭격.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "ult_makina",
      "color": "#3be8ff",
      "core": "#e8ffff",
      "title": "전술드론 전개"
    },
    "scale": 0.93,
    "range": 12,
    "auraRadius": 2.2,
    "volley": 3,
    "baseSpec": {
      "kind": "fixed",
      "power": 364.5
    },
    "flags": {
      "isBuffer": true,
      "globalRange": true
    },
    "combat": {
      "extraSplash": 0.45,
      "magBasicSplash": 0.75
    },
    "badges": {
      "buffLabel": "▲사거리·전맵"
    }
  },
  "samuel_hybrid": {
    "description": "물리·마법 강화 동시 적용. 스킬 3연속 단죄 복합 폭격.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "dual_judge",
      "color": "#ff5277",
      "core": "#8cf2ff",
      "title": "죄를 세어라"
    },
    "scale": 1,
    "range": 2.35,
    "volley": 3,
    "combat": {
      "magBasicSplash": 0.55
    }
  },
  "shun_wraith": {
    "description": "망령군주 소환 · 평타 광역 약화 · 스킬 광역 강기절 및 대형 디버프.",
    "attack": "necro_skull_orb",
    "skill": "necro_skull_large",
    "meta": {
      "style": "ult_shun",
      "color": "#a35cff",
      "core": "#5effc2",
      "title": "망령질주"
    },
    "scale": 0.99,
    "range": 2.7,
    "flags": {
      "heavyStun": true,
      "isStunner": true,
      "isDebuffer": true,
      "heavy": true
    },
    "combat": {
      "extraSplash": 0.4,
      "magBasicSplash": 0.75,
      "stunDur": 1.35
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "elysia_draw": {
    "description": "평타 2연발 멀티 퀵드로우 · 스킬 6연속 고치명 난사.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "quickdraw_fan",
      "color": "#ffe26a",
      "core": "#ffffff",
      "title": "DRAW."
    },
    "scale": 0.89,
    "range": 3.4,
    "volley": 6,
    "combat": {
      "baseCrit": 0.22,
      "skillBaseCrit": 0.3
    }
  },
  "armed_seoyeon": {
    "description": "보스 저격(1.35배) · 스킬 전열 관통 2.35배 + 방깎·둔화.",
    "attack": "sniper_bullet",
    "skill": "sniper_pierce_beam",
    "meta": {
      "style": "ult_armed_seoyeon",
      "color": "#b870ff",
      "core": "#7cf2ff",
      "title": "마탄격발-자미엘",
      "echoId": "jamiel_s"
    },
    "scale": 0.79,
    "range": 4.8,
    "flags": {
      "isDebuffer": true,
      "pierce": true
    },
    "combat": {
      "magBasicSplash": 0.75,
      "pierceWidth": 52,
      "baseCrit": 0.28,
      "skillBaseCrit": 0.38,
      "bossMultBasic": 1.35,
      "bossMultSkill": 2.35
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "seoyeon_sniper": {
    "description": "보스 우선 마법 저격(평타 1.25배) · 스킬 직선 관통 & 보스 1.95배.",
    "attack": "sniper_bullet",
    "skill": "sniper_pierce_beam",
    "meta": {
      "style": "ult_seoyeon",
      "color": "#8e7aff",
      "core": "#e8e4ff",
      "title": "영혼포착"
    },
    "scale": 0.84,
    "range": 4.2,
    "flags": {
      "pierce": true
    },
    "combat": {
      "magBasicSplash": 0.55,
      "pierceWidth": 44,
      "baseCrit": 0.22,
      "skillBaseCrit": 0.3,
      "bossMultBasic": 1.25,
      "bossMultSkill": 1.95
    }
  },
  "jamiel_s": {
    "description": "공격 없음 · 주변 아군 상시 MP 충전·쿨감 오라 · 스킬 마탄공급(+18 MP).",
    "attack": "sniper_bullet",
    "meta": {
      "style": "jamiel_pulse",
      "color": "#b870ff",
      "core": "#7cf2ff",
      "title": "마탄공급"
    },
    "scale": 0.74,
    "range": 2.05,
    "auraRadius": 2.05,
    "baseSpec": {
      "kind": "zero"
    },
    "flags": {
      "isBuffer": true,
      "noAttack": true
    },
    "badges": {
      "buffLabel": "▲쿨감·MP"
    }
  },
  "maya_noble": {
    "description": "스턴 완전 면역 · 대검 광역 기절 누킹.",
    "attack": "violet_hex_slash",
    "meta": {
      "style": "maya_slam",
      "color": "#b870ff",
      "core": "#ffe680",
      "title": "이거나 먹으시와요"
    },
    "scale": 1.1,
    "range": 1.85,
    "flags": {
      "isStunner": true,
      "stunImmune": true
    },
    "combat": {
      "extraSplash": 0.3,
      "skillNukeMult": 1.2,
      "stunDur": 0.95
    }
  },
  "kairos_chrono": {
    "description": "물/마 통합 · 광역 둔화 · 본인 스킬 20회마다 타이머 1초 정지.",
    "attack": "golden_slash",
    "meta": {
      "style": "ult_kairos",
      "color": "#ffae38",
      "core": "#7cf2ff",
      "title": "시간조작"
    },
    "scale": 1.04,
    "range": 2.15,
    "flags": {
      "isDebuffer": true
    },
    "combat": {
      "extraSplash": 0.25,
      "magBasicSplash": 0.55
    },
    "badges": {
      "debuffLabel": "▼디버프"
    }
  },
  "trie_cat": {
    "description": "공격 없음 · 주변 아군 공격력·치명·공속 버프 토템 · 스킬 야옹.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "trie_meow",
      "color": "#7effb2",
      "core": "#fff4b8",
      "title": "야옹"
    },
    "scale": 0.81,
    "range": 2.05,
    "auraRadius": 2.05,
    "baseSpec": {
      "kind": "zero"
    },
    "flags": {
      "isBuffer": true,
      "noAttack": true
    },
    "badges": {
      "buffLabel": "▲공·치명"
    }
  },
  "freya_oracle": {
    "description": "황금창 광역 마법 타격 & 주변 아군 딜·스킬 증폭 오라.",
    "attack": "golden_slash",
    "meta": {
      "style": "ult_freya",
      "color": "#ffd84d",
      "core": "#8aff70",
      "title": "여명의 성창"
    },
    "scale": 1.19,
    "range": 2.85,
    "auraRadius": 2.15,
    "flags": {
      "isBuffer": true
    },
    "combat": {
      "extraSplash": 0.3,
      "magBasicSplash": 0.65
    },
    "badges": {
      "buffLabel": "▲스킬·딜"
    }
  },
  "rayon_wolf": {
    "description": "근접 물리 순수딜러 · 스킬로 적을 강하게 밀쳐낸다.",
    "attack": "crimson_slash",
    "meta": {
      "style": "wolf_knockback",
      "color": "#ff8b3d",
      "core": "#fff2cc",
      "title": "저리 꺼져!"
    },
    "scale": 0.88,
    "range": 1.7,
    "combat": {
      "skillNukeMult": 1.28
    }
  },
  "ludia_fortune": {
    "description": "주변 아군 공+12% 오라 · 5스테이지마다 [점괘] 1회 충전 (루디아 직접 타로 뽑기 · 99% 대길 / 1% 당황 & 3초 닭 대참사!).",
    "attack": "necro_skull_orb",
    "meta": {
      "style": "ult_ludia",
      "color": "#64f0d8",
      "core": "#ffe885",
      "title": "아스트랄 포츈"
    },
    "scale": 0.78,
    "range": 3.25,
    "auraRadius": 2.05,
    "baseSpec": {
      "kind": "mult",
      "mult": 0.72
    },
    "mpGainOverride": 18,
    "flags": {
      "isBuffer": true
    },
    "combat": {
      "magBasicSplash": 0.65
    },
    "badges": {
      "buffLabel": "▲점괘·오라"
    }
  },
  "rene_blade": {
    "description": "맵 전체 물리 사격 · 스킬 발동 시 5초간 공속 +65% 고속 자버프.",
    "attack": "sniper_bullet",
    "meta": {
      "style": "rene_rush",
      "color": "#4de8ff",
      "core": "#ffffff",
      "title": "전속전진"
    },
    "scale": 0.8,
    "range": 12,
    "baseSpec": {
      "kind": "fixed",
      "power": 151.20000000000002
    },
    "flags": {
      "globalRange": true
    },
    "combat": {
      "selfBuffAtk": 1.25,
      "selfBuffSpd": 0.65
    },
    "badges": {
      "extraTags": [
        {
          "cls": "buff",
          "label": "✦전맵·가속"
        }
      ]
    }
  },
  "lilith_queen": {
    "description": "진홍 마법 광역 타격 · 스킬 발동 시 넓은 범위를 강하게 기절시킨다.",
    "attack": "violet_hex_slash",
    "meta": {
      "style": "ult_lilith",
      "color": "#e0367c",
      "core": "#ffd6eb",
      "title": "건방지긴"
    },
    "scale": 0.84,
    "range": 2.65,
    "flags": {
      "heavyStun": true,
      "isStunner": true
    },
    "combat": {
      "extraSplash": 0.3,
      "magBasicSplash": 0.75,
      "skillNukeMult": 1.22,
      "stunDur": 1.45
    }
  },
  "lilim_clone": {
    "description": "근접 물리 딜러 · 스킬 15회 발동마다 본인을 1기 자가복제 소환!",
    "attack": "crimson_slash",
    "meta": {
      "style": "lilim_pop",
      "color": "#ff7ad9",
      "core": "#fff0fa",
      "title": "나도 끼어야지!"
    },
    "scale": 0.74,
    "range": 1.95
  },
  "violetta_bar": {
    "description": "최대 1기 보유 · 합성/조합/스킬 없음 · 배치 시 범위 무관 전맵 아군 공속 +18% 오라!",
    "attack": "sniper_bullet",
    "meta": {
      "style": "violetta_aura",
      "color": "#ff8ad4",
      "core": "#ffe6f7",
      "title": "스페셜 라운지"
    },
    "scale": 0.82,
    "range": 12,
    "baseSpec": {
      "kind": "zero"
    },
    "mpGainOverride": 0,
    "flags": {
      "isBuffer": true,
      "globalRange": true,
      "noAttack": true,
      "noSkill": true,
      "uniqueCap": true,
      "noMerge": true
    },
    "badges": {
      "buffLabel": "▲전맵공속"
    }
  },
  "samael_reaper": {
    "description": "사신의 약화 · 체력 45% 미만 딸피 적에게 대폭 받피증(+115%↑) 및 처형 증폭.",
    "attack": "necro_skull_orb",
    "skill": "necro_skull_large",
    "meta": {
      "style": "ult_samael",
      "color": "#52c4ff",
      "core": "#e0f7ff",
      "title": "위스퍼링 페일 라이더"
    },
    "scale": 0.92,
    "range": 3.35,
    "flags": {
      "isDebuffer": true
    },
    "combat": {
      "magBasicSplash": 0.55
    },
    "badges": {
      "debuffLabel": "▼딸피약화"
    }
  },
  "xiaoyang_dragon": {
    "description": "물리·마법 복합 근접 딜러 · 평타/스킬 방깎 · 초절맹룡살격난타!",
    "attack": "crimson_slash",
    "meta": {
      "style": "dragon_flurry",
      "color": "#ff3b3b",
      "core": "#ffe066",
      "title": "超絶猛龍殺撃乱打",
      "kanjiFont": true
    },
    "scale": 0.8,
    "range": 1.9,
    "flags": {
      "isDebuffer": true
    },
    "badges": {
      "debuffLabel": "▼방깎"
    }
  },
  "zirnitra_mage": {
    "description": "고유 게이지 16초 고정 충전(외부 MP 무효) · 발동 시 4초간 전맵 마딜 ×1.50 · 물/마 ×1.25!",
    "attack": "fox_fireball",
    "skill": "fox_fireball_large",
    "meta": {
      "style": "ult_zirnitra",
      "color": "#38e8ff",
      "core": "#ffffff",
      "title": "가르치는건 익숙해"
    },
    "scale": 0.85,
    "range": 3.1,
    "auraRadius": 2.15,
    "baseSpec": {
      "kind": "mult",
      "mult": 0.7
    },
    "mpGainOverride": 0,
    "flags": {
      "isBuffer": true,
      "isolatedMp": true
    },
    "combat": {
      "magBasicSplash": 0.65
    },
    "badges": {
      "buffLabel": "▲마딜1.5x"
    }
  }
}

export const AURA_RADIUS = Object.fromEntries(
  Object.entries(UNIT_REGISTRY).filter(([, v]) => v.auraRadius !== undefined).map(([k, v]) => [k, v.auraRadius])
)

export const UNIT_SCALE = Object.fromEntries(
  Object.entries(UNIT_REGISTRY).map(([k, v]) => [k, v.scale])
)

export const PORTRAIT_CROPS = Object.fromEntries(
  Object.entries(UNIT_REGISTRY).filter(([, v]) => v.portraitCrop).map(([k, v]) => [k, v.portraitCrop])
)

export const SKILL_META = Object.fromEntries(
  Object.entries(UNIT_REGISTRY).map(([k, v]) => [k, v.meta])
)
