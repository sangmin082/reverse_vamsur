// 스토어 스크린샷 만들기 (6.9형, 1320×2868).
//   npm run build && npx vite preview --port 4173 &   →   node scripts/store_shots.cjs
// docs/screenshots/raw/<언어>/  게임 화면 그대로 (심사용 인앱결제 화면 포함)
// docs/screenshots/store/<로케일>/  문구를 얹은 스토어용
// Playwright 가 필요하다(저장소 의존성에는 넣지 않았다).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const URL = process.env.SHOT_URL || 'http://localhost:4173/';
const VIEW = { width: 440, height: 956 };
const SAVE = {
  souls: 1840, meta: { startMana: 2, regen: 3, hp: 2, damage: 3, souls: 1 },
  unlocked: ['bats', 'brute', 'mage', 'bomber', 'totem'], maxStage: 14, stage: 12, runs: 0,
  noAds: false, sound: false, haptics: false,
};
const CAPTIONS = {
  ko: {
    locale: 'ko',
    battle: ['이번엔 내가\n몬스터 편', '몬스터를 소환해 용사를 사냥하라'],
    late: ['새벽이 오기 전에\n쓰러뜨려라', '3분 한 판, 한 손으로'],
    pact: ['어둠의 계약', '30초마다 셋 중 하나. 매 판이 달라진다'],
    lobby: ['용사도\n점점 강해진다', '기사 · 궁수 · 성직자'],
    upgrade: ['영혼을 모아\n군단을 강화', '한 번 올리면 영원히'],
  },
  en: {
    locale: 'en-US',
    battle: ['This time, you\nare the horde', 'Summon monsters. Hunt the hero.'],
    late: ['Bring the hero\ndown by dawn', 'Three-minute battles, one hand'],
    pact: ['Dark pacts', 'Pick one of three every 30 seconds'],
    lobby: ['The hero grows\nstronger too', 'Knight · Ranger · Priest'],
    upgrade: ['Gather souls,\ngrow stronger', 'Permanent upgrades for your horde'],
  },
};

async function capture(browser, lang) {
  const dir = path.join(ROOT, 'docs/screenshots/raw', lang);
  fs.mkdirSync(dir, { recursive: true });
  const p = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 3 });
  await p.addInitScript((save) => localStorage.setItem('CapacitorStorage.save_v1', JSON.stringify(save)), SAVE);
  await p.goto(`${URL}?lang=${lang}&fakeads=1&fakeiap=1&seed=7`);
  await p.waitForFunction(() => window.__scene && window.__scene.scene.key === 'lobby');
  await p.waitForTimeout(600);
  const shot = (name) => p.screenshot({ path: path.join(dir, `${name}.png`) });
  await shot('lobby');
  await p.evaluate(() => window.__scene.openSettings());
  await p.waitForTimeout(400);
  await shot('settings');
  await p.evaluate(() => window.__scene.scene.start('upgrade'));
  await p.waitForTimeout(600);
  await shot('upgrade');
  // 전투 장면은 영웅이 오래 버티는 뒤쪽 스테이지에서 찍는다
  await p.evaluate(() => {
    history.replaceState(null, '', location.search + '&stage=31');
    window.__scene.scene.start('game');
  });
  await p.waitForFunction(() => window.__scene.scene.key === 'game' && window.__scene.world);
  // 시뮬레이션을 직접 돌린다: 영웅 둘레에 여러 종류를 계속 소환
  const run = (until) => p.evaluate((until) => {
    const sc = window.__scene, w = sc.world;
    // 토템은 둔화 범위 원이 화면을 덮으므로 뺀다
    const ids = sc.cards.map((c) => c.id).filter((id) => id !== 'totem');
    let i = 0;
    while (w.time < until && w.result === 'playing' && !w.pendingPacts) {
      w.step(1 / 60);
      // 촬영용: 영웅이 화면 가운데에서, 찍기 전에 쓰러지지 않게 한다
      w.hero.x = Math.max(220, Math.min(500, w.hero.x));
      w.hero.y = Math.max(380, Math.min(sc.panelY - 330, w.hero.y));
      w.hero.hp = Math.max(w.hero.hp, w.hero.maxHp * (until > 20 ? 0.35 : 0.6));
      i++;
      if (i % 18 === 0) {
        const a = i * 0.37, r = w.blockRadius + 40 + (i % 160);
        w.mana = Math.max(w.mana, 5); // 화면이 붐비도록 마나를 채워 준다
        w.summon(ids[((i / 18) | 0) % ids.length],
          Math.max(40, Math.min(680, w.hero.x + Math.cos(a) * r)),
          Math.max(160, Math.min(sc.panelY - 40, w.hero.y + Math.sin(a) * r)));
      }
    }
    w.events.length = 0;
    return { t: w.time, r: w.result, pact: !!w.pendingPacts };
  }, until);
  const pickPact = async () => {
    const box = await p.locator('canvas').boundingBox();
    const H = await p.evaluate(() => window.__game.scale.gameSize.height / window.__scene.cameras.main.zoom);
    await p.mouse.click(box.x + box.width / 2, box.y + ((Math.round(H * 0.2) + 200) * box.width) / 720);
    await p.waitForTimeout(400);
  };
  const done = {};
  for (const [name, until] of [['battle', 14], ['late', 44]]) {
    for (let k = 0; k < 8; k++) {
      const st = await run(until);
      if (st.pact) {
        await p.waitForTimeout(900);
        if (!done.pact) { await shot('pact'); done.pact = true; }
        await pickPact();
        continue;
      }
      break;
    }
    await p.waitForTimeout(700);
    await shot(name);
  }
  for (let k = 0; k < 6 && !done.pact; k++) {
    const st = await run(200);
    if (st.pact) { await p.waitForTimeout(900); await shot('pact'); done.pact = true; }
  }
  await p.close();
}

async function compose(browser, lang) {
  const c = CAPTIONS[lang];
  const out = path.join(ROOT, 'docs/screenshots/store', c.locale);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  // 게임 페이지를 열어 글꼴을 그대로 쓴다
  const p = await browser.newPage({ viewport: { width: 1320, height: 2868 }, deviceScaleFactor: 1 });
  await p.goto(`${URL}?lang=${lang}`);
  await p.waitForFunction(() => window.__scene && window.__scene.scene.key === 'lobby');
  const order = ['battle', 'late', 'pact', 'lobby', 'upgrade'];
  for (let i = 0; i < order.length; i++) {
    const name = order[i];
    const img = fs.readFileSync(path.join(ROOT, 'docs/screenshots/raw', lang, `${name}.png`)).toString('base64');
    const [head, sub] = c[name];
    await p.evaluate(({ img, head, sub, accent, size }) => {
      document.body.innerHTML = `
        <div style="position:fixed;inset:0;background:#0B1220;overflow:hidden">
          <div style="position:absolute;left:96px;top:140px;width:1128px">
            <div style="font-family:'Black Han Sans','Noto Sans KR';font-size:${size}px;line-height:1.14;
              color:#F4EBDD;white-space:pre-line">${head}</div>
            <div style="width:120px;height:12px;background:${accent};margin-top:36px"></div>
            <div style="font-family:'Noto Sans KR';font-weight:700;font-size:52px;color:#8C9AB5;margin-top:36px">${sub}</div>
          </div>
          <img src="data:image/png;base64,${img}" style="position:absolute;left:150px;top:700px;width:1020px;
            border-radius:56px;border:6px solid #2A3B5E;box-sizing:border-box">
        </div>`;
    }, { img, head, sub, accent: i === 0 ? '#FF6A3D' : '#FFD166', size: lang === 'ko' ? 132 : 112 });
    await p.waitForFunction(() => document.querySelector('img').complete);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, `0${i + 1}_${name}.png`) });
  }
  await p.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const lang of Object.keys(CAPTIONS)) {
    await capture(browser, lang);
    await compose(browser, lang);
  }
  await browser.close();
})();
