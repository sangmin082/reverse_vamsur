// 게임 아트 생성기: node art/gen.mjs → public/art/*.svg, art/icon.svg
// 규칙은 art/STYLE.md 참고. 외곽선 없이 평면 도형만 쓰고, 오른쪽 절반에 한 단계 어두운 색을 겹친다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'public', 'art');
mkdirSync(OUT, { recursive: true });

// ── 팔레트 ──────────────────────────────────────────────────────────────
const P = {
  night0: '#0B1220', night1: '#121C2E', night2: '#1B2942', night3: '#2A3B5E',
  cream: '#F4EBDD', creamSh: '#D2C5AF',
  dawn: '#FF6A3D', dawnSh: '#D24A22',
  moon: '#FFD166', moonSh: '#E3AB3C',
  mana: '#4CC9F0', manaSh: '#2B9CC6',
  soul: '#7AE3B5', soulSh: '#4DBB8C',
  violet: '#8B7BD8', violetSh: '#6557B0',
  teal: '#2EC4B6', tealSh: '#1F958A',
  red: '#EF476F', redSh: '#C42F56',
  slate: '#7284A8', slateSh: '#55668C',
  steel: '#DCE4F0', steelSh: '#AAB6CB',
  green: '#6BCB77', greenSh: '#49A456',
  skin: '#F3CFA8', skinSh: '#DDB088',
  wood: '#B07A4A',
  boot: '#33425F',
};
const INK = P.night0;

const files = {};
let uid = 0;
const svg = (body, w = 128, h = 128) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>\n`;
const add = (name, body, w, h) => (files[name] = svg(body, w, h));

/** 같은 도형을 두 번 그려 오른쪽(x 이후)만 어두운 색으로 덮는다 */
function split(shapes, base, shade, x = 64, w = 128, h = 128) {
  const id = `c${uid++}`;
  return (
    `<clipPath id="${id}"><rect x="${x}" y="0" width="${w}" height="${h}"/></clipPath>` +
    `<g fill="${base}">${shapes}</g><g fill="${shade}" clip-path="url(#${id})">${shapes}</g>`
  );
}
const mirror = (s, w = 128) => `${s}<g transform="translate(${w} 0) scale(-1 1)">${s}</g>`;
const circle = (x, y, r, fill = '') => `<circle cx="${x}" cy="${y}" r="${r}"${fill && ` fill="${fill}"`}/>`;
const ellipse = (x, y, rx, ry, fill = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${fill && ` fill="${fill}"`}/>`;
const rect = (x, y, w, h, r = 0, fill = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${fill && ` fill="${fill}"`}/>`;
const path = (d, fill = '') => `<path d="${d}"${fill && ` fill="${fill}"`}/>`;
const eyes = (y, dx, r, fill = INK, cx = 64) => circle(cx - dx, y, r, fill) + circle(cx + dx, y, r, fill);

// ── 몬스터 ──────────────────────────────────────────────────────────────
function bat(up) {
  const wing = up
    ? 'M48 66 L8 34 L16 58 L6 66 L24 70 L20 84 L46 80 Z'
    : 'M48 70 L12 78 L22 86 L14 100 L30 94 L32 108 L48 84 Z';
  return (
    `<g fill="${P.violetSh}">${mirror(path(wing))}</g>` +
    split(circle(64, 72, 23) + mirror(path('M46 60 L44 38 L60 52 Z')), P.violet, P.violetSh) +
    eyes(70, 9, 5.5, P.cream) + eyes(71, 8, 2.4) +
    `<g fill="${P.cream}">${path('M58 81 L61 88 L64 81 Z')}${path('M64 81 L67 88 L70 81 Z')}</g>`
  );
}
add('m_bats_a', bat(true));
add('m_bats_b', bat(false));

add('m_brute',
  // 팔과 주먹
  `<g fill="${P.creamSh}">${mirror(path('M40 84 L24 92 L28 100 L44 94 Z'))}</g>` +
  split(mirror(circle(22, 100, 11)), P.cream, P.creamSh) +
  // 다리
  `<g fill="${P.creamSh}">${rect(49, 104, 11, 16, 4)}${rect(68, 104, 11, 16, 4)}</g>` +
  // 갈비뼈
  split(rect(43, 80, 42, 28, 10), P.cream, P.creamSh) +
  `<g fill="${INK}">${rect(50, 88, 28, 3, 1.5)}${rect(50, 95, 28, 3, 1.5)}${rect(62.5, 84, 3, 20, 1.5)}</g>` +
  // 머리
  split(rect(28, 12, 72, 58, 26) + rect(44, 60, 40, 20, 7), P.cream, P.creamSh) +
  `<g fill="${INK}">${ellipse(49, 42, 10, 12)}${ellipse(79, 42, 10, 12)}${path('M64 52 L60 60 L68 60 Z')}` +
  `${rect(53, 68, 2.5, 12)}${rect(62.75, 68, 2.5, 12)}${rect(72.5, 68, 2.5, 12)}</g>` +
  circle(50, 44, 3.6, P.red) + circle(80, 44, 3.6, P.red),
);

add('m_mage',
  // 지팡이
  rect(101, 34, 5, 82, 2.5, P.wood) + circle(103.5, 26, 10, P.red) + circle(100.5, 23, 3, P.cream) +
  // 로브
  split(path('M62 10 C40 26 28 62 22 116 L100 116 C96 62 84 26 62 10 Z'), P.teal, P.tealSh, 62) +
  ellipse(62, 58, 21, 19, INK) +
  ellipse(54, 58, 4.5, 5.5, P.moon) + ellipse(70, 58, 4.5, 5.5, P.moon) +
  // 소매
  circle(98, 78, 8, P.tealSh),
);

add('m_bomber',
  // 도화선과 불꽃
  `<path d="M64 46 C64 34 72 34 74 24" fill="none" stroke="${P.creamSh}" stroke-width="5" stroke-linecap="round"/>` +
  path('M76 6 L80 15 L89 18 L80 21 L76 30 L72 21 L63 18 L72 15 Z', P.moon) +
  // 발
  `<g fill="${P.redSh}">${ellipse(50, 112, 11, 7)}${ellipse(78, 112, 11, 7)}</g>` +
  // 뿔
  `<g fill="${P.cream}">${mirror(path('M40 58 L28 32 L54 48 Z'))}</g>` +
  split(circle(64, 78, 33), P.red, P.redSh) +
  // 얼굴
  `<g fill="${P.cream}">${mirror(path('M44 66 L60 73 L60 80 L44 78 Z'))}</g>` +
  eyes(75, 9, 2.6) +
  path('M46 90 Q64 108 82 90 Z', INK) +
  `<g fill="${P.cream}">${path('M52 90 L56 96 L60 90 Z')}${path('M60 90 L64 96 L68 90 Z')}${path('M68 90 L72 96 L76 90 Z')}</g>`,
);

add('m_totem',
  `<g fill="${P.slateSh}">${mirror(path('M40 46 L14 34 L22 52 L16 58 L40 70 Z'))}</g>` +
  split(rect(30, 100, 68, 18, 5) + rect(40, 28, 48, 76, 8) + rect(32, 16, 64, 18, 7), P.slate, P.slateSh) +
  `<g fill="${P.red}">${mirror(path('M46 46 L61 51 L61 58 L46 56 Z'))}</g>` +
  rect(49, 70, 30, 14, 3, INK) +
  `<g fill="${P.cream}">${rect(53, 70, 5, 6)}${rect(61.5, 70, 5, 6)}${rect(70, 70, 5, 6)}</g>` +
  path('M64 88 L70 95 L64 102 L58 95 Z', P.red),
);

// ── 영웅 ────────────────────────────────────────────────────────────────
const legs = `<g fill="${P.boot}">${rect(47, 98, 13, 18, 5)}${rect(68, 98, 13, 18, 5)}</g>`;

add('h_knight',
  legs +
  // 검
  rect(100, 30, 8, 48, 3, P.cream) + path('M100 33 L104 22 L108 33 Z', P.cream) +
  rect(93, 76, 22, 6, 3, P.moon) + rect(101.5, 82, 5, 11, 2, P.boot) +
  // 몸통
  split(rect(43, 64, 42, 38, 12), P.steel, P.steelSh) + rect(43, 88, 42, 6, 0, P.moon) +
  circle(98, 80, 8, P.steelSh) +
  // 방패
  split(path('M14 62 L44 62 L44 86 Q29 104 14 86 Z'), P.mana, P.manaSh, 29) +
  rect(26.5, 67, 5, 24, 1, P.cream) + rect(19, 74, 20, 5, 1, P.cream) +
  // 투구와 깃
  path('M62 20 C56 2 78 0 88 10 C78 10 72 16 72 24 Z', P.moon) +
  split(rect(34, 16, 60, 52, 24), P.steel, P.steelSh) +
  rect(42, 38, 44, 15, 7.5, INK) + eyes(45.5, 9, 3.2, P.cream),
);

add('h_ranger',
  legs +
  // 활
  `<path d="M98 36 Q122 74 98 112" fill="none" stroke="${P.wood}" stroke-width="6" stroke-linecap="round"/>` +
  `<path d="M98 36 L98 112" stroke="${P.cream}" stroke-width="2"/>` +
  // 망토와 몸통
  split(path('M40 66 L88 66 L94 104 L34 104 Z'), P.green, P.greenSh) +
  rect(43, 88, 42, 6, 0, P.wood) + circle(97, 78, 8, P.greenSh) + circle(31, 80, 8, P.green) +
  // 두건
  split(path('M64 8 C36 12 30 44 36 70 L92 70 C98 44 92 12 64 8 Z'), P.green, P.greenSh) +
  split(ellipse(64, 48, 19, 17), P.skin, P.skinSh) + eyes(49, 8, 3.2),
);

add('h_priest',
  // 지팡이
  rect(21, 34, 5, 84, 2.5, P.wood) +
  `<circle cx="23.5" cy="24" r="10" fill="none" stroke="${P.moon}" stroke-width="5"/>` +
  // 로브
  split(path('M46 62 L82 62 L96 116 L32 116 Z'), P.cream, P.creamSh) +
  rect(59.5, 62, 9, 54, 0, P.moon) + circle(30, 80, 8, P.cream) + circle(98, 82, 8, P.creamSh) +
  // 머리와 모자
  split(circle(64, 46, 20), P.skin, P.skinSh) + eyes(48, 8, 3.2) +
  split(path('M42 38 L64 4 L86 38 Z'), P.cream, P.creamSh) + rect(42, 33, 44, 7, 0, P.moon),
);

// ── 효과 ────────────────────────────────────────────────────────────────
add('fx_shadow', `<ellipse cx="64" cy="32" rx="60" ry="26" fill="${INK}" fill-opacity=".4"/>`, 128, 64);
add('fx_gem', split(path('M16 2 L28 16 L16 30 L4 16 Z'), P.moon, P.moonSh, 16, 32, 32), 32, 32);
add('fx_bolt', path('M2 21 L30 12 Q46 21 30 30 Z', P.moon) + circle(32, 21, 5, P.cream), 48, 42);
add('fx_hex',
  `<circle cx="20" cy="20" r="16" fill="none" stroke="${P.teal}" stroke-width="3" stroke-dasharray="8 6"/>` +
  circle(20, 20, 10, P.teal) + circle(20, 20, 4, P.cream), 40, 40);
add('fx_blade', split(path('M20 1 L28 24 L20 39 L12 24 Z'), P.steel, P.steelSh, 20, 40, 40), 40, 40);
add('fx_aura',
  `<circle cx="128" cy="128" r="100" fill="${P.moon}" fill-opacity=".1"/>` +
  `<circle cx="128" cy="128" r="100" fill="none" stroke="${P.moon}" stroke-width="3.5" stroke-opacity=".85" stroke-dasharray="22 12"/>`,
  256, 256);
add('fx_ward',
  `<circle cx="256" cy="256" r="250" fill="none" stroke="${P.cream}" stroke-opacity=".32" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 17"/>`,
  512, 512);
add('fx_sigil',
  `<g fill="none" stroke="${P.violet}"><circle cx="80" cy="80" r="70" stroke-width="5"/>` +
  `<circle cx="80" cy="80" r="52" stroke-width="2.5" stroke-dasharray="10 8"/>` +
  `<path d="M80 22 L130 109 L30 109 Z" stroke-width="2.5"/></g>`,
  160, 160);
add('fx_bind',
  `<circle cx="64" cy="64" r="52" fill="none" stroke="${P.mana}" stroke-width="8" stroke-linecap="round" stroke-dasharray="20 14"/>`);
{
  const star = (n, r1, r2, rot = 0) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2 + rot;
      const r = i % 2 ? r2 : r1;
      d += `${i ? 'L' : 'M'}${(80 + Math.cos(a) * r).toFixed(1)} ${(80 + Math.sin(a) * r).toFixed(1)} `;
    }
    return d + 'Z';
  };
  add('fx_boom', path(star(8, 76, 44), P.dawn) + path(star(8, 52, 28, Math.PI / 8), P.moon) + circle(80, 80, 16, P.cream), 160, 160);
}
add('fx_dot', circle(8, 8, 7, '#fff'), 16, 16);

// ── 아이콘 ──────────────────────────────────────────────────────────────
add('ic_soul',
  split(path('M36 4 C30 18 50 26 50 42 A18 18 0 0 1 14 42 C14 30 24 26 24 14 C30 16 34 10 36 4 Z'), P.soul, P.soulSh, 32, 64, 64) +
  circle(26, 42, 3, INK) + circle(38, 42, 3, INK), 64, 64);
const crystal = () =>
  split(path('M32 4 L52 24 L32 60 L12 24 Z'), P.mana, P.manaSh, 32, 64, 64) +
  `<path d="M32 4 L52 24 L32 30 L12 24 Z" fill="#fff" fill-opacity=".35"/>`;
add('ic_mana', crystal(), 64, 64);
add('ic_regen',
  `<g transform="translate(-8 4) scale(.9)">${crystal()}</g>` +
  `<g fill="${P.cream}">${rect(46, 10, 5, 19, 1)}${rect(39, 17, 19, 5, 1)}</g>`, 64, 64);
add('ic_bind',
  `<g fill="none" stroke-width="7"><rect x="26" y="20" width="32" height="24" rx="12" stroke="${P.manaSh}"/>` +
  `<rect x="6" y="20" width="32" height="24" rx="12" stroke="${P.mana}"/></g>`, 64, 64);
add('ic_frenzy',
  `<g fill="${P.red}">${path('M14 10 L26 8 L20 54 L10 56 Z')}${path('M30 6 L42 4 L36 58 L24 60 Z')}${path('M46 10 L56 8 L52 52 L42 54 Z')}</g>`, 64, 64);
add('ic_pact',
  split(path('M40 4 L74 40 L40 76 L6 40 Z'), P.violet, P.violetSh, 40, 80, 80) +
  path('M40 20 L46 34 L60 40 L46 46 L40 60 L34 46 L20 40 L34 34 Z', P.cream), 80, 80);
{
  let rays = '';
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    rays += `<path d="M${(24 + Math.cos(a) * 17).toFixed(1)} ${(34 + Math.sin(a) * 17).toFixed(1)} L${(24 + Math.cos(a) * 23).toFixed(1)} ${(34 + Math.sin(a) * 23).toFixed(1)}"/>`;
  }
  add('ic_dawn',
    path('M12 34 A12 12 0 0 1 36 34 Z', P.dawn) +
    `<g stroke="${P.dawn}" stroke-width="3.5" stroke-linecap="round">${rays}</g>` +
    rect(4, 37, 40, 4, 2, P.cream), 48, 48);
}

// ── 배경 ────────────────────────────────────────────────────────────────
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

{
  const r = rng(7);
  const W = 720, H = 1200;
  const MARK = '#1E2D49';
  let s = rect(0, 0, W, H, 0, P.night1);
  // 풀
  let grass = '';
  for (let i = 0; i < 70; i++) {
    const x = (r() * W) | 0, y = (r() * H) | 0;
    grass += `<path d="M${x - 6} ${y - 9} L${x} ${y} L${x + 6} ${y - 9}"/>`;
  }
  s += `<g fill="none" stroke="${MARK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${grass}</g>`;
  // 돌
  for (let i = 0; i < 16; i++) s += ellipse((r() * W) | 0, (r() * H) | 0, 9 + ((r() * 8) | 0), 6 + ((r() * 3) | 0), MARK);
  // 묘비
  for (let i = 0; i < 7; i++) {
    const x = 40 + ((r() * (W - 80)) | 0), y = 60 + ((r() * (H - 120)) | 0);
    s += path(`M${x - 13} ${y} L${x - 13} ${y - 24} A13 13 0 0 1 ${x + 13} ${y - 24} L${x + 13} ${y} Z`, MARK) +
      rect(x - 1.5, y - 28, 3, 16, 0, P.night1) + rect(x - 6, y - 23, 12, 3, 0, P.night1);
  }
  add('bg_field', s, W, H);
}

{
  const r = rng(21);
  const W = 720, H = 1600;
  let s = rect(0, 0, W, H, 0, P.night0);
  for (let i = 0; i < 60; i++) {
    const big = r() < 0.15;
    s += `<circle cx="${(r() * W) | 0}" cy="${(r() * 1300) | 0}" r="${big ? 2.6 : 1.4}" fill="${P.cream}" fill-opacity="${big ? 0.8 : 0.4}"/>`;
  }
  // 먼 산 뒤로 새벽빛이 한 줄 비친다
  const far = 'M0 1452 L110 1410 L210 1440 L330 1396 L450 1436 L560 1404 L720 1446';
  s += `<path d="${far}" fill="none" stroke="${P.dawn}" stroke-width="5" stroke-linejoin="round"/>`;
  s += path(`${far} L720 1600 L0 1600 Z`, '#14203A');
  s += path('M0 1486 C160 1452 320 1464 440 1488 C560 1510 640 1494 720 1478 L720 1600 L0 1600 Z', P.night2);
  s += path('M0 1540 C200 1516 420 1520 720 1546 L720 1600 L0 1600 Z', '#101A2D');
  add('bg_lobby', s, W, H);
}

for (const [name, body] of Object.entries(files)) writeFileSync(join(OUT, `${name}.svg`), body);

// ── 앱 아이콘 (1024) ────────────────────────────────────────────────────
// 후보 셋을 art/icons/ 에 만들고, ICON 으로 고른 것을 art/icon.svg 로 쓴다.
const ICON = 'jaws';
const inner = (name) => files[name].replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const icon = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${body}</svg>\n`;
const knightHead = () =>
  path('M62 20 C56 2 78 0 88 10 C78 10 72 16 72 24 Z', P.moon) +
  split(rect(34, 16, 60, 52, 24), P.steel, P.steelSh) +
  rect(42, 38, 44, 15, 7.5, INK) + eyes(45.5, 9, 3.2, P.cream);
const teeth = (y, dir) => {
  let d = '';
  for (let i = 0; i < 5; i++) {
    const x = i * 204.8;
    d += path(`M${x + 14} ${y} L${x + 102.4} ${y + dir * 190} L${x + 190.8} ${y} Z`);
  }
  return `<g fill="${P.cream}">${d}</g>`;
};
const icons = {
  // 몬스터의 입 안에 든 용사
  jaws: icon(
    rect(0, 0, 1024, 1024, 0, P.dawn) + circle(512, 512, 330, P.dawnSh) +
    `<g transform="translate(-16 184) scale(8.25)">${knightHead()}</g>` +
    teeth(70, 1) + teeth(954, -1) + rect(0, 0, 1024, 84, 0, P.night0) + rect(0, 940, 1024, 84, 0, P.night0)),
  // 해골 거인 얼굴
  skull: icon(
    rect(0, 0, 1024, 1024, 0, P.night0) +
    `<g transform="translate(-320 -52) scale(13)">` +
    split(rect(28, 12, 72, 58, 26) + rect(44, 60, 40, 20, 7), P.cream, P.creamSh) +
    `<g fill="${INK}">${ellipse(49, 42, 10, 12)}${ellipse(79, 42, 10, 12)}${path('M64 52 L60 60 L68 60 Z')}` +
    `${rect(53, 68, 2.5, 12)}${rect(62.75, 68, 2.5, 12)}${rect(72.5, 68, 2.5, 12)}</g>` +
    circle(50, 44, 3.6, P.red) + circle(80, 44, 3.6, P.red) + `</g>`),
  // 달을 등진 용사와 둘러싼 박쥐
  moon: icon(
    rect(0, 0, 1024, 1024, 0, P.night0) + circle(512, 500, 350, P.moon) +
    path('M0 860 C260 790 700 800 1024 880 L1024 1024 L0 1024 Z', P.night2) +
    `<g transform="translate(160 232) scale(5.5)">${inner('h_knight')}</g>` +
    `<g transform="translate(20 60) scale(2.6)">${inner('m_bats_a')}</g>` +
    `<g transform="translate(700 110) scale(2.2)">${inner('m_bats_b')}</g>` +
    `<g transform="translate(730 640) scale(2.4)">${inner('m_bats_a')}</g>`),
};
mkdirSync(join(HERE, 'icons'), { recursive: true });
for (const [name, body] of Object.entries(icons)) writeFileSync(join(HERE, 'icons', `${name}.svg`), body);
writeFileSync(join(HERE, 'icon.svg'), icons[ICON]);

console.log(`${Object.keys(files).length} files → public/art, icon → art/icon.svg`);
