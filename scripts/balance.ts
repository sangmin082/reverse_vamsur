// 봇 전략별·스테이지별 승률을 출력한다: npm run balance
import { ARENA, MONSTERS, MonsterId, setScreenHeight } from '../src/config';
import { MetaLevels, NO_META, World } from '../src/sim/world';

type Bot = (n: number) => MonsterId;
const cycle = (...ids: MonsterId[]): Bot => (n) => ids[n % ids.length];

const bots: Record<string, Bot> = {
  '박쥐만': cycle('bats'),
  '거인만': cycle('brute'),
  '술사만': cycle('mage'),
  '기본 3종 혼합': cycle('brute', 'mage', 'bats'),
  '토템+거인+술사': cycle('totem', 'brute', 'mage', 'brute', 'mage'),
  '폭탄+거인': cycle('bomber', 'bomber', 'brute'),
  '5종 혼합': cycle('totem', 'brute', 'mage', 'bomber', 'bats'),
};

/** sloppy: 서툰 사람 흉내. 2.5초에 한 번만, 스킬 없이, 영웅과 먼 아무 곳에나 소환한다. */
function run(bot: Bot, seed: number, stage = 1, meta: MetaLevels = NO_META, sloppy = false) {
  const w = new World({ seed, stage, meta });
  const dt = 1 / 60;
  let n = 0;
  let last = -9;
  while (w.result === 'playing') {
    if (w.pendingPacts) w.choosePact(w.pendingPacts[seed % 3]);
    // 스킬은 몬스터가 영웅 근처에 있을 때 쓴다
    if (!sloppy && w.monsters.length >= 3) {
      w.useSkill('bind');
      w.useSkill('frenzy');
    }
    const id = bot(n);
    if (w.mana >= MONSTERS[id].cost && (!sloppy || w.time - last >= 2.5)) {
      last = w.time;
      // 영웅을 둘러싸도록 각도를 돌려가며 소환 금지 반경 바로 바깥에 배치
      for (let k = 0; k < 8; k++) {
        const a = n * 2.4 + k * 0.8;
        const r = w.blockRadius + 30 + (sloppy ? ((n * 97 + seed * 31 + k * 53) % 300) : 0);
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

function report(name: string, bot: Bot, stage: number, meta: MetaLevels, seeds: number, sloppy = false) {
  let wins = 0, t = 0, lvl = 0, hp = 0, souls = 0;
  for (let s = 1; s <= seeds; s++) {
    const w = run(bot, s, stage, meta, sloppy);
    if (w.result === 'win') { wins++; t += w.time; } else hp += w.hero.hp / w.hero.maxHp;
    lvl += w.hero.level;
    souls += w.soulReward();
  }
  console.log(
    `${name.padEnd(16)} 승률 ${String(Math.round((wins / seeds) * 100)).padStart(3)}%  ` +
    `처치 ${wins ? (t / wins).toFixed(0).padStart(3) : '  -'}s  영웅 Lv ${(lvl / seeds).toFixed(1).padStart(4)}  ` +
    `패배 시 체력 ${wins < seeds ? String(Math.round((hp / (seeds - wins)) * 100)).padStart(2) : ' -'}%  영혼 ${(souls / seeds).toFixed(0)}`,
  );
}

{
  // 화면 높이(가로 720 기준). 16:9 는 1280, 요즘 아이폰은 약 1558. 예: npm run balance -- 1280
  const height = Number(process.argv[2]) || 1558;
  setScreenHeight(height);
  console.log(`화면 높이 ${height} (전장 ${ARENA.w}×${ARENA.h})`);
  const SEEDS = 30;
  console.log('── 스테이지 1, 영구 강화 없음 ──');
  for (const [name, bot] of Object.entries(bots)) report(name, bot, 1, NO_META, SEEDS);
  const maxed: MetaLevels = { startMana: 5, regen: 10, hp: 10, damage: 10, souls: 10 };
  const half: MetaLevels = { startMana: 3, regen: 5, hp: 5, damage: 5, souls: 5 };
  console.log('── 스테이지별: 기본 3종 봇(강화 없음) / 5종 봇(강화 절반) / 5종 봇(강화 최대) ──');
  for (const stage of [1, 2, 3, 5, 8, 10, 13, 16, 20, 25, 30]) {
    report(`스테이지 ${stage} 서툰`, bots['기본 3종 혼합'], stage, NO_META, SEEDS, true);
    report(`스테이지 ${stage} 기본`, bots['기본 3종 혼합'], stage, NO_META, SEEDS);
    report(`스테이지 ${stage} 절반`, bots['5종 혼합'], stage, half, SEEDS);
    report(`스테이지 ${stage} 최대`, bots['5종 혼합'], stage, maxed, SEEDS);
  }
}
