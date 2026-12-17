// 모든 밸런스 수치는 이 파일에 모아 둔다. `npm run balance`로 봇 시뮬레이션 결과를 확인하며 조정한다.

export const ARENA = { x: 0, y: 110, w: 720, h: 850 };
export const SCREEN = { w: 720, h: 1280 };

export type MonsterId = 'bats' | 'brute' | 'mage';

export interface MonsterDef {
  id: MonsterId;
  name: string;
  desc: string;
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
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  bats: {
    id: 'bats', name: '박쥐 떼', desc: '빠르고 약함 ×5',
    cost: 2, count: 5, hp: 7, speed: 175, damage: 2, radius: 8, color: 0x9b6bff,
    xp: 1, attackCooldown: 0.6,
  },
  brute: {
    id: 'brute', name: '해골 거인', desc: '느리고 단단함',
    cost: 5, count: 1, hp: 100, speed: 84, damage: 13, radius: 20, color: 0xd8d2c0,
    xp: 4, attackCooldown: 0.8,
  },
  mage: {
    id: 'mage', name: '저주술사', desc: '원거리 공격',
    cost: 3, count: 1, hp: 28, speed: 95, damage: 8, radius: 12, color: 0x4fd1a5,
    xp: 3, attackCooldown: 1,
    ranged: { range: 280, cooldown: 1.3, shotSpeed: 340 },
  },
};

export const MONSTER_ORDER: MonsterId[] = ['bats', 'brute', 'mage'];

export const BALANCE = {
  /** 한 판 길이(초). 이 시간 안에 영웅을 못 잡으면 패배 */
  duration: 180,
  /** 밤이 깊어질수록 마나가 빨리 찬다 (regen → regenEnd). 영웅의 성장에 맞서는 장치 */
  mana: { max: 10, start: 4, regen: 0.8, regenEnd: 2.5 },
  /** 영웅 주변 이 반경 안에는 소환할 수 없다 */
  summonBlockRadius: 190,
  monsterCap: 220,
  hero: {
    hp: 210,
    speed: 140,
    radius: 16,
    pickupRadius: 70,
    xpBase: 6,
    xpGrow: 6,
    bolt: { damage: 12, cooldown: 0.6, speed: 540, range: 420 },
    aura: { baseRadius: 70, radiusPerLevel: 12, dpsPerLevel: 7 },
    blade: { orbit: 62, damage: 11, hitCooldown: 0.45, spin: 3.6 },
  },
};
