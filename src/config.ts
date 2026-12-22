// 모든 밸런스 수치는 이 파일에 모아 둔다. `npm run balance`로 봇 시뮬레이션 결과를 확인하며 조정한다.

/** 화면·전장 크기. 기기 화면비에 맞춰 main.ts 가 시작할 때 높이를 늘린다. */
export const SCREEN = { w: 720, h: 1280 };
export const ARENA = { x: 0, y: 110, w: 720, h: 820 };
export const TOP_BAR = 110;
export const BOTTOM_PANEL = 350;

export function setScreenHeight(h: number) {
  SCREEN.h = h;
  ARENA.h = h - TOP_BAR - BOTTOM_PANEL;
}

export type MonsterId = 'bats' | 'brute' | 'mage' | 'bomber' | 'totem';

export interface MonsterDef {
  id: MonsterId;
  cost: number;
  /** 한 번 소환할 때 나오는 마릿수 */
  count: number;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  color: number;
  /** 죽을 때 떨어뜨리는 경험치 (영웅이 주우면 성장한다) */
  xp: number;
  /** 근접 공격 간격(초) */
  attackCooldown: number;
  ranged?: { range: number; cooldown: number; shotSpeed: number };
  /** 닿으면 터지고 사라진다. 터진 몬스터는 경험치를 남기지 않는다 */
  explodes?: boolean;
  /** 움직이지 않고, 반경 안의 영웅을 느리게 한다 */
  slowAura?: { radius: number; factor: number };
  /** 영혼으로 해금해야 쓸 수 있다 */
  unlockCost?: number;
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  bats: {
    id: 'bats', cost: 2, count: 6, hp: 7, speed: 175, damage: 2, radius: 8, color: 0x8b7bd8,
    xp: 1, attackCooldown: 0.6,
  },
  brute: {
    id: 'brute', cost: 5, count: 1, hp: 100, speed: 84, damage: 13, radius: 20, color: 0xf4ebdd,
    xp: 4, attackCooldown: 0.8,
  },
  mage: {
    id: 'mage', cost: 3, count: 1, hp: 28, speed: 95, damage: 8, radius: 12, color: 0x2ec4b6,
    xp: 3, attackCooldown: 1,
    ranged: { range: 280, cooldown: 1.3, shotSpeed: 340 },
  },
  bomber: {
    id: 'bomber', cost: 3, count: 1, hp: 16, speed: 165, damage: 22, radius: 11, color: 0xef476f,
    xp: 2, attackCooldown: 1, explodes: true, unlockCost: 120,
  },
  totem: {
    id: 'totem', cost: 4, count: 1, hp: 80, speed: 0, damage: 0, radius: 16, color: 0x7284a8,
    xp: 3, attackCooldown: 1, slowAura: { radius: 210, factor: 0.68 }, unlockCost: 260,
  },
};

export const MONSTER_ORDER: MonsterId[] = ['bats', 'brute', 'mage', 'bomber', 'totem'];

export type HeroId = 'knight' | 'ranger' | 'priest';

export interface HeroDef {
  id: HeroId;
  color: number;
  hpMult: number;
  speedMult: number;
  boltCooldownMult: number;
  boltRange: number;
  regen: number;
  startAura: number;
  startBolts: number;
}

export const HEROES: Record<HeroId, HeroDef> = {
  knight: { id: 'knight', color: 0xffd23f, hpMult: 1, speedMult: 1, boltCooldownMult: 1, boltRange: 420, regen: 0, startAura: 1, startBolts: 1 },
  ranger: { id: 'ranger', color: 0x7be07b, hpMult: 0.75, speedMult: 1.1, boltCooldownMult: 1.15, boltRange: 520, regen: 0, startAura: 0, startBolts: 2 },
  priest: { id: 'priest', color: 0x9fd8ff, hpMult: 1.08, speedMult: 0.93, boltCooldownMult: 1.05, boltRange: 400, regen: 1.2, startAura: 2, startBolts: 1 },
};

const HERO_CYCLE: HeroId[] = ['knight', 'ranger', 'priest'];
/** 스테이지 n(1부터)에 나오는 영웅 */
export const heroForStage = (stage: number): HeroDef => HEROES[HERO_CYCLE[(stage - 1) % HERO_CYCLE.length]];

export type SkillId = 'bind' | 'frenzy';
export const SKILLS: Record<SkillId, { cooldown: number; duration: number; color: number }> = {
  /** 영웅의 이동 속도를 크게 낮춘다 */
  bind: { cooldown: 22, duration: 4, color: 0x4cc9f0 },
  /** 모든 몬스터가 빨라지고 더 자주 공격한다 */
  frenzy: { cooldown: 32, duration: 5, color: 0xef476f },
};
export const SKILL_ORDER: SkillId[] = ['bind', 'frenzy'];

export const BALANCE = {
  /** 한 판 길이(초). 이 시간 안에 영웅을 못 잡으면 패배 */
  duration: 180,
  /** 광고 보상 등으로 늘려 주는 시간(초) */
  extension: 30,
  /** 밤이 깊어질수록 마나가 빨리 찬다 (regen → regenEnd). 영웅의 성장에 맞서는 장치 */
  mana: { max: 12, start: 6, regen: 1.3, regenEnd: 3.4 },
  /** 영웅 주변 이 반경 안에는 소환할 수 없다 */
  summonBlockRadius: 190,
  monsterCap: 220,
  /** 이 간격(초)마다 어둠의 계약 3개 중 하나를 고른다 */
  pactInterval: 30,
  bindSlow: 0.45,
  frenzy: { speed: 1.4, attackRate: 1.5 },
  /**
   * 스테이지 난이도. 1스테이지는 영웅이 약하고 느리게 자라며, easeStages 에 걸쳐 천천히 기준치(1)에 이른다.
   * 그 뒤로는 스테이지마다 조금씩 강해진다.
   */
  stage: {
    easeStages: 30,
    startHp: 0.5, startDamage: 0.2, startXpNeed: 3,
    /** 초반 스테이지의 마나 회복 배율 */
    startMana: 3.5,
    hpPerStage: 0.04, damagePerStage: 0.02,
  },
  hero: {
    hp: 320,
    speed: 140,
    radius: 16,
    pickupRadius: 70,
    xpBase: 6,
    xpGrow: 6,
    bolt: { damage: 12, cooldown: 0.6, speed: 540 },
    aura: { baseRadius: 70, radiusPerLevel: 12, dpsPerLevel: 7 },
    blade: { orbit: 62, damage: 11, hitCooldown: 0.45, spin: 3.6 },
  },
  souls: { perDamage: 0.12, winBase: 40, winPerStage: 12 },
};

// ── 영구 강화 (영혼으로 구매) ─────────────────────────────────────────────
export type MetaId = 'startMana' | 'regen' | 'hp' | 'damage' | 'souls';
export const META: Record<MetaId, { max: number; baseCost: number; per: number }> = {
  startMana: { max: 5, baseCost: 40, per: 1 },
  regen: { max: 10, baseCost: 60, per: 0.05 },
  hp: { max: 10, baseCost: 50, per: 0.08 },
  damage: { max: 10, baseCost: 50, per: 0.06 },
  souls: { max: 10, baseCost: 70, per: 0.1 },
};
export const META_ORDER: MetaId[] = ['startMana', 'regen', 'hp', 'damage', 'souls'];
/** 스테이지 n(1부터)의 영웅 보정: 체력·공격력 배율과 레벨업에 필요한 경험치 배율 */
export function stageTuning(stage: number) {
  const s = BALANCE.stage;
  const n = Math.max(0, stage - 1);
  // 1.5제곱: 앞쪽 스테이지일수록 더 천천히 어려워진다
  const k = Math.min(1, n / s.easeStages) ** 1.5;
  const late = Math.max(0, n - s.easeStages);
  const lerp = (a: number, b: number) => a + (b - a) * k;
  return {
    hp: lerp(s.startHp, 1) * (1 + s.hpPerStage * late),
    damage: lerp(s.startDamage, 1) * (1 + s.damagePerStage * late),
    xpNeed: lerp(s.startXpNeed, 1),
    mana: lerp(s.startMana, 1),
  };
}

export const metaCost = (id: MetaId, level: number) => Math.round(META[id].baseCost * 1.45 ** level);
