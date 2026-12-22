import { describe, expect, it } from 'vitest';
import { ARENA, BALANCE, MONSTERS } from '../config';
import { NO_META, World } from './world';

const run = (w: World, seconds: number) => {
  for (let i = 0; i < seconds * 60 && w.result === 'playing'; i++) {
    if (w.pendingPacts) w.choosePact(w.pendingPacts[0]);
    w.step(1 / 60);
  }
};

describe('World', () => {
  it('마나가 부족하면 소환을 거부한다', () => {
    const w = new World({ seed: 1 });
    w.mana = 1;
    expect(w.summon('brute', ARENA.x + 50, ARENA.y + 50)).toBe(false);
    expect(w.monsters.length).toBe(0);
    expect(w.mana).toBe(1);
  });

  it('영웅 근처에는 소환할 수 없다', () => {
    const w = new World({ seed: 1 });
    expect(w.summon('bats', w.hero.x + 50, w.hero.y)).toBe(false);
    expect(w.summon('bats', w.hero.x + BALANCE.summonBlockRadius + 20, w.hero.y)).toBe(true);
    expect(w.monsters.length).toBe(MONSTERS.bats.count);
    expect(w.mana).toBe(BALANCE.mana.start - MONSTERS.bats.cost);
  });

  it('아무것도 소환하지 않으면 시간이 다 되어 패배하고, 한 번만 연장할 수 있다', () => {
    const w = new World({ seed: 1 });
    run(w, BALANCE.duration + 1);
    expect(w.result).toBe('lose');
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(w.extendTime()).toBe(true);
    expect(w.result).toBe('playing');
    run(w, BALANCE.extension + 1);
    expect(w.result).toBe('lose');
    expect(w.extendTime()).toBe(false);
  });

  it('몬스터가 죽으면 영웅이 경험치를 얻어 성장한다', () => {
    // 초반 스테이지는 영웅이 일부러 약하므로 보정이 끝난 스테이지에서 확인한다
    const w = new World({ seed: 3, stage: 31 });
    for (let t = 0; t < 40; t++) {
      w.mana = BALANCE.mana.max;
      w.summon('bats', w.hero.x < ARENA.w / 2 ? w.hero.x + 220 : w.hero.x - 220, w.hero.y);
      run(w, 1);
    }
    expect(w.stats.lost).toBeGreaterThan(0);
    expect(w.hero.level).toBeGreaterThan(1);
  });

  it('영웅의 체력이 0이 되면 승리하고 영혼 보상이 늘어난다', () => {
    const w = new World({ seed: 1 });
    w.hero.hp = 1;
    w.mana = BALANCE.mana.max;
    w.summon('mage', w.hero.x + 220, w.hero.y);
    w.summon('mage', w.hero.x - 220, w.hero.y);
    w.summon('mage', w.hero.x, w.hero.y + 220);
    run(w, 20);
    expect(w.result).toBe('win');
    expect(w.soulReward()).toBeGreaterThanOrEqual(BALANCE.souls.winBase);
  });

  it('일정 시간마다 계약 3개를 제시하고, 고를 때까지 멈춘다', () => {
    const w = new World({ seed: 5 });
    for (let i = 0; i < (BALANCE.pactInterval + 1) * 60; i++) w.step(1 / 60);
    expect(w.pendingPacts).toHaveLength(3);
    expect(new Set(w.pendingPacts).size).toBe(3);
    const frozen = w.time;
    w.step(1);
    expect(w.time).toBe(frozen);
    w.pendingPacts = ['manaMax', 'damage', 'speed'];
    w.choosePact('manaMax');
    expect(w.pendingPacts).toBeNull();
    expect(w.manaMax).toBe(BALANCE.mana.max + 2);
  });

  it('속박은 영웅을 느리게 하고 재사용 대기가 있다', () => {
    const w = new World({ seed: 1 });
    expect(w.useSkill('bind')).toBe(true);
    expect(w.useSkill('bind')).toBe(false);
    w.summon('brute', w.hero.x + 220, w.hero.y);
    w.step(1 / 60);
    expect(w.hero.slowed).toBe(true);
  });

  it('폭탄 임프는 터지면 경험치를 남기지 않는다', () => {
    const w = new World({ seed: 2 });
    w.mana = BALANCE.mana.max;
    w.hero.auraLevel = 0;
    w.hero.boltTimer = 999;
    w.summon('bomber', w.hero.x + 200, w.hero.y);
    const before = w.hero.hp;
    for (let i = 0; i < 600 && w.monsters.length > 0; i++) {
      w.hero.boltTimer = 999;
      w.step(1 / 60);
    }
    expect(w.hero.hp).toBeLessThan(before);
    expect(w.gems.length).toBe(0);
  });

  it('스테이지가 오르면 영웅이 강해지고, 영구 강화는 시작 마나를 늘린다', () => {
    expect(new World({ stage: 4 }).hero.maxHp).toBeGreaterThan(new World({ stage: 1 }).hero.maxHp);
    const w = new World({ meta: { ...NO_META, startMana: 3 } });
    expect(w.mana).toBe(BALANCE.mana.start + 3);
  });
});
