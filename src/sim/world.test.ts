import { describe, expect, it } from 'vitest';
import { ARENA, BALANCE, MONSTERS } from '../config';
import { World } from './world';

const run = (w: World, seconds: number) => {
  for (let i = 0; i < seconds * 60 && w.result === 'playing'; i++) w.step(1 / 60);
};

describe('World', () => {
  it('마나가 부족하면 소환을 거부한다', () => {
    const w = new World(1);
    w.mana = 1;
    expect(w.summon('brute', ARENA.x + 50, ARENA.y + 50)).toBe(false);
    expect(w.monsters.length).toBe(0);
    expect(w.mana).toBe(1);
  });

  it('영웅 근처에는 소환할 수 없다', () => {
    const w = new World(1);
    expect(w.summon('bats', w.hero.x + 50, w.hero.y)).toBe(false);
    expect(w.summon('bats', w.hero.x + BALANCE.summonBlockRadius + 20, w.hero.y)).toBe(true);
    expect(w.monsters.length).toBe(MONSTERS.bats.count);
    expect(w.mana).toBe(BALANCE.mana.start - MONSTERS.bats.cost);
  });

  it('아무것도 소환하지 않으면 시간이 다 되어 패배한다', () => {
    const w = new World(1);
    run(w, BALANCE.duration + 1);
    expect(w.result).toBe('lose');
    expect(w.hero.hp).toBe(BALANCE.hero.hp);
  });

  it('몬스터가 죽으면 영웅이 경험치를 얻어 성장한다', () => {
    const w = new World(3);
    for (let t = 0; t < 40; t++) {
      w.mana = BALANCE.mana.max;
      w.summon('bats', w.hero.x < ARENA.w / 2 ? w.hero.x + 220 : w.hero.x - 220, w.hero.y);
      run(w, 1);
    }
    expect(w.stats.killedByHero).toBeGreaterThan(0);
    expect(w.hero.level).toBeGreaterThan(1);
  });

  it('영웅의 체력이 0이 되면 승리한다', () => {
    const w = new World(1);
    w.hero.hp = 1;
    w.mana = BALANCE.mana.max;
    w.summon('mage', w.hero.x + 220, w.hero.y);
    w.summon('mage', w.hero.x - 220, w.hero.y);
    w.summon('mage', w.hero.x, w.hero.y + 220);
    run(w, 20);
    expect(w.result).toBe('win');
  });
});
