// 봇 전략별 승률을 출력한다: npm run balance
import { ARENA, BALANCE, MONSTERS, MonsterId } from '../src/config';
import { World } from '../src/sim/world';

type Bot = (w: World, n: number) => MonsterId;

const bots: Record<string, Bot> = {
  '박쥐만 연타': () => 'bats',
  '거인만': () => 'brute',
  '술사만': () => 'mage',
  '혼합(거인→술사→박쥐)': (_w, n) => (['brute', 'mage', 'bats'] as MonsterId[])[n % 3],
  '거인+술사': (_w, n) => (['brute', 'mage'] as MonsterId[])[n % 2],
};

function run(bot: Bot, seed: number) {
  const w = new World(seed);
  const dt = 1 / 60;
  let n = 0;
  while (w.result === 'playing') {
    const id = bot(w, n);
    if (w.mana >= MONSTERS[id].cost) {
      // 영웅을 둘러싸도록 각도를 돌려가며 소환 금지 반경 바로 바깥에 배치
      for (let k = 0; k < 8; k++) {
        const a = n * 2.4 + k * 0.8;
        const r = BALANCE.summonBlockRadius + 30;
        const x = w.hero.x + Math.cos(a) * r;
        const y = w.hero.y + Math.sin(a) * r;
        const inside = x > ARENA.x + 20 && x < ARENA.x + ARENA.w - 20 && y > ARENA.y + 20 && y < ARENA.y + ARENA.h - 20;
        if (inside && w.summon(id, x, y)) break;
      }
      n++;
    }
    w.step(dt);
    w.events.length = 0;
  }
  return w;
}

const SEEDS = 30;
for (const [name, bot] of Object.entries(bots)) {
  let wins = 0, t = 0, lvl = 0, hp = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const w = run(bot, s);
    if (w.result === 'win') { wins++; t += w.time; } else hp += w.hero.hp / w.hero.maxHp;
    lvl += w.hero.level;
  }
  console.log(
    `${name.padEnd(22)} 승률 ${String(Math.round((wins / SEEDS) * 100)).padStart(3)}%  ` +
    `평균 처치시간 ${wins ? (t / wins).toFixed(0) : '-'}s  영웅 평균 레벨 ${(lvl / SEEDS).toFixed(1)}  ` +
    `패배 시 남은 체력 ${wins < SEEDS ? Math.round((hp / (SEEDS - wins)) * 100) : '-'}%`,
  );
}
