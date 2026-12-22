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

// ── 캐릭터 공통 ─────────────────────────────────────────────────────────
// 캐릭터는 오른쪽을 본다(게임에서 좌우 반전). 몬스터는 뾰족하고 구부정하게, 용사는 둥글고 곧게 그린다.
// 음영은 직선으로 가르지 않고, 실루엣을 왼쪽 위로 밀어 뺀 초승달 모양으로 오른쪽 아래에 넣는다.
function cel(d, base, shade, dx = -6, dy = -6) {
  const id = `m${uid++}`;
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128">` +
    `<path d="${d}" fill="#fff"/><path d="${d}" fill="#000" transform="translate(${dx} ${dy})"/></mask>` +
    `<path d="${d}" fill="${base}"/><path d="${d}" fill="${shade}" mask="url(#${id})"/>`
  );
}
const stroke = (d, color, w, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const flipX = (s, w = 128) => `<g transform="translate(${w} 0) scale(-1 1)">${s}</g>`;

// ── 몬스터 ──────────────────────────────────────────────────────────────
function bat(up) {
  const wing = up
    ? 'M46 66 C36 44 22 36 2 36 C8 44 9 50 7 58 C14 54 19 57 20 64 C27 59 32 62 33 69 C39 65 43 68 46 76 Z'
    : 'M46 70 C34 70 20 80 8 102 C15 97 21 97 23 102 C27 94 33 93 36 98 C39 90 43 86 47 82 Z';
  const finger = up ? 'M44 68 C34 54 22 44 6 38' : 'M44 72 C32 76 20 86 10 100';
  const ear = 'M44 58 C38 46 38 34 42 24 C50 32 56 40 60 48 Z';
  const body = 'M64 44 C80 44 90 56 88 72 C86 88 76 96 64 96 C52 96 42 88 40 72 C38 56 48 44 64 44 Z';
  return (
    path(wing, P.violetSh) + flipX(path(wing, '#574A9C')) +
    stroke(finger, P.violet, 2.5) + flipX(stroke(finger, P.violetSh, 2.5)) +
    path(ear, P.violet) + flipX(path(ear, P.violetSh)) +
    path('M46 52 C43 44 43 38 44 32 C48 38 52 42 55 47 Z', P.red) +
    cel(body, P.violet, P.violetSh) +
    // 짝짝이 눈
    circle(55, 68, 9, P.cream) + circle(76, 70, 6.5, P.cream) + circle(58, 70, 4, INK) + circle(78, 71, 3, INK) +
    path('M55 82 C60 90 70 90 76 83 C70 86 61 86 55 82 Z', INK) + path('M61 85 L63 92 L66 85 Z', P.cream) +
    path('M54 94 L51 102 L56 99 L58 103 L60 96 Z', P.violetSh) + path('M68 96 L70 103 L72 99 L77 102 L74 94 Z', '#574A9C')
  );
}
add('m_bats_a', bat(true));
add('m_bats_b', bat(false));

/** b: 걷는 두 번째 프레임 */
const bruteArt = (b) =>
  // 뒤쪽 팔
  `<g transform="rotate(${b ? -14 : 0} 44 50)">${path('M40 46 C24 52 14 74 16 98 C16 110 30 112 34 102 C32 86 38 70 50 60 Z', P.creamSh)}</g>` +
  // 다리
  path(b ? 'M46 88 L50 112 L48 118 L70 118 L64 92 Z' : 'M40 88 L36 112 L32 118 L54 118 L56 92 Z', P.creamSh) +
  path(b ? 'M52 90 L42 110 L36 116 L56 120 L68 92 Z' : 'M56 90 L58 112 L54 118 L78 118 L72 110 L72 90 Z', '#E3D8C4') +
  // 등뼈 돌기
  path('M32 44 L20 36 L33 33 L28 20 L43 27 L46 14 L56 25 Z', P.creamSh) +
  // 몸통
  cel('M30 50 C36 28 64 22 82 34 C94 42 96 62 88 78 C82 92 58 98 44 92 C30 86 26 66 30 50 Z', '#E6DBC7', '#C4B69E') +
  stroke('M36 62 C40 66 44 68 48 69', INK, 3) + stroke('M36 73 C40 77 46 80 52 81', INK, 3) + stroke('M42 84 C46 87 52 88 58 88', INK, 3) +
  // 머리: 작고 앞으로 내민다
  cel('M74 18 C80 2 106 2 112 20 C116 32 112 42 106 46 L104 54 C98 58 88 56 84 52 C74 48 68 32 74 18 Z', P.cream, P.creamSh, -5, -5) +
  ellipse(89, 30, 6.5, 8, INK) + ellipse(104, 29, 5, 7, INK) + circle(90, 32, 3, P.red) +
  path('M97 38 L94 44 L100 44 Z', INK) + stroke('M92 4 L95 11 L91 15 L94 21', INK, 2) +
  // 아래턱: 이가 위로 삐져나온다
  path('M82 50 C90 54 102 54 110 48 L110 58 C102 66 90 66 82 60 Z', P.creamSh) +
  path('M86 52 L89 44 L92 53 Z', P.cream) + path('M98 53 L101 45 L104 52 Z', P.cream) +
  // 앞쪽 팔: 어깨에서 곧게 내려와 땅을 짚는 큰 주먹
  cel('M48 44 C60 34 78 40 78 56 C78 70 78 82 82 90 C96 90 104 100 100 110 C96 121 78 121 70 115 C62 109 61 99 64 92 C58 80 48 66 45 54 C44 50 45 46 48 44 Z', P.cream, P.creamSh) +
  stroke('M74 100 C78 96 86 96 92 100', INK, 2.5) + stroke('M72 108 C78 105 88 105 96 109', INK, 2.5) +
  // 금 간 어깨
  stroke('M56 42 L60 49 L55 53 L58 58', INK, 2);
add('m_brute', bruteArt(false));
add('m_brute_b', bruteArt(true));

/** b: 걷는 두 번째 프레임 */
const mageArt = (b) =>
  // 구부러진 지팡이와 매달린 부적
  stroke('M100 118 C98 92 104 72 100 50 C98 36 104 26 114 30', P.wood, 5) +
  `<g transform="rotate(${b ? 14 : -4} 113 30)">${stroke('M113 30 L113 44', P.creamSh, 1.8) + circle(113, 50, 7.5, P.red) + circle(110.5, 47.5, 2.2, P.cream)}</g>` +
  stroke('M104 40 L104 50', P.creamSh, 1.8) + path('M101 50 L107 50 L104 58 Z', P.cream) +
  // 로브: 두건 끝이 뒤로 말리고 밑단은 찢어졌다
  cel(`M58 14 C44 8 28 12 20 26 C30 22 40 26 44 34 C34 52 30 80 24 112 ${b ? 'L34 114 L44 102 L54 114 L64 102 L74 114 L90 106' : 'L36 104 L46 116 L56 104 L66 116 L76 104 L90 112'} C88 84 86 56 76 34 C72 24 66 16 58 14 Z`, P.teal, P.tealSh, -7, -4) +
  // 기운 자국
  stroke('M38 86 L46 90 M42 84 L40 92', P.tealSh, 2) +
  // 얼굴: 어둠 속 짝짝이 눈
  path('M50 44 C56 34 74 36 78 48 C80 60 72 68 62 68 C52 68 46 56 50 44 Z', INK) +
  circle(61, 52, 5, P.moon) + circle(72, 55, 3.4, P.moon) + circle(62.5, 52.5, 1.8, INK) +
  // 지팡이를 쥔 소매
  path('M68 68 C80 62 94 66 102 74 L98 86 C88 80 78 82 68 86 Z', P.tealSh) +
  path('M97 72 L106 70 L104 76 L108 80 L100 82 Z', P.cream);
add('m_mage', mageArt(false));
add('m_mage_b', mageArt(true));

/** b: 걷는 두 번째 프레임 */
const bomberArt = (b) =>
  `<g transform="rotate(8 64 80)">` +
  // 꼬리
  stroke('M34 98 C22 100 14 108 18 118', P.redSh, 4) + path('M12 116 L20 124 L24 114 Z', P.redSh) +
  // 달리는 다리
  (b
    ? path('M58 104 L72 114 L80 112 L78 124 L66 122 L52 110 Z', P.redSh) + path('M70 104 L66 116 L60 122 L78 122 L80 108 Z', P.red)
    : path('M50 104 L40 116 L36 122 L52 122 L58 108 Z', P.redSh) + path('M70 106 L84 112 L92 110 L88 122 L78 120 L64 112 Z', P.red)) +
  // 뒤쪽 팔
  path('M32 80 C22 76 14 80 12 88 C20 90 28 90 34 88 Z', P.redSh) +
  // 뿔
  path('M40 58 C30 50 26 38 28 26 C38 30 46 38 50 48 Z', P.cream) + path('M88 56 C96 50 100 40 99 32 C91 35 84 41 80 49 Z', P.creamSh) +
  // 도화선
  rect(54, 36, 20, 12, 3, P.slateSh) + stroke('M64 36 C64 24 76 26 80 16', P.creamSh, 4) +
  path('M82 0 L86 9 L96 12 L86 16 L82 26 L78 16 L68 12 L78 9 Z', P.moon) + circle(82, 12.5, 3.5, P.cream) +
  // 몸통
  cel('M64 44 C86 44 100 60 98 80 C96 100 82 110 64 110 C46 110 32 100 30 80 C28 60 42 44 64 44 Z', P.red, P.redSh) +
  stroke('M38 62 C44 54 52 50 60 50', '#FF7A98', 3) +
  // 화난 짝짝이 눈
  circle(52, 72, 10, P.cream) + circle(77, 70, 7, P.cream) + circle(55, 74, 4, INK) + circle(79, 72, 3, INK) +
  path('M38 58 L66 70 L66 62 L42 52 Z', P.redSh) + path('M92 58 L68 68 L69 61 L90 52 Z', P.redSh) +
  // 이를 드러낸 웃음
  path('M40 86 C52 102 80 102 90 84 C76 92 54 94 40 86 Z', INK) +
  path('M46 89 L50 96 L54 91 L58 98 L63 92 L68 98 L72 91 L77 96 L81 89 C68 93 58 93 46 89 Z', P.cream) +
  // 앞쪽 팔
  path(b ? 'M96 78 C108 78 116 84 118 92 C108 92 100 90 92 86 Z' : 'M96 76 C106 70 114 62 114 54 C104 56 98 62 92 70 Z', P.red) +
  `</g>`;
add('m_bomber', bomberArt(false));
add('m_bomber_b', bomberArt(true));

add('m_totem',
  // 날개 조각: 한쪽은 부러졌다
  path('M36 66 L8 54 L18 72 L6 82 L36 90 Z', P.slateSh) + path('M94 64 L114 60 L106 72 L98 80 Z', '#44547A') +
  // 뿔
  path('M34 28 L22 6 L48 22 Z', P.cream) + path('M90 22 L106 6 L80 20 Z', P.creamSh) +
  // 삐뚤게 쌓인 세 덩이
  cel('M28 98 L100 98 L104 120 L24 120 Z', P.slate, P.slateSh, -5, -4) +
  cel('M36 62 L94 58 L98 98 L32 98 Z', P.slate, P.slateSh, -5, -4) +
  cel('M30 28 L92 22 L96 58 L34 62 Z', P.slate, P.slateSh, -5, -4) +
  stroke('M34 62 L96 58', '#44547A', 2.5) + stroke('M30 98 L100 98', '#44547A', 2.5) +
  // 이끼
  path('M30 28 C40 24 50 26 60 25 L58 31 C52 31 50 36 44 34 C40 38 34 36 31 36 Z', P.teal) +
  // 윗얼굴: 튀어나온 눈썹 아래 빛나는 눈
  path('M36 38 L62 46 L92 34 L93 41 L64 54 L36 46 Z', '#44547A') +
  path('M42 48 L58 53 L57 58 L42 55 Z', P.red) + path('M86 45 L70 52 L71 57 L86 51 Z', P.red) +
  // 아랫얼굴: 벌린 입
  path('M44 70 L88 68 L86 90 L46 92 Z', INK) +
  path('M46 70 L52 78 L58 70 Z M60 70 L66 78 L72 69 Z M74 69 L80 77 L86 68 Z', P.cream) +
  path('M50 92 L56 85 L62 91 Z M70 91 L76 84 L82 90 Z', P.cream) +
  // 금과 문양
  stroke('M82 24 L78 32 L83 38', INK, 2) + stroke('M40 100 L44 108 L40 114', '#44547A', 2) +
  path('M64 102 L71 109 L64 116 L57 109 Z', P.red) + circle(46, 109, 2.5, P.red) + circle(84, 109, 2.5, P.red),
);

// ── 영웅 ────────────────────────────────────────────────────────────────
/** b: 걷는 두 번째 프레임 */
const knightArt = (b) =>
  // 망토
  cel(b ? 'M50 58 C32 60 16 74 4 98 C16 94 24 100 26 110 C34 100 46 98 58 98 Z' : 'M50 58 C34 64 20 82 12 110 C22 104 30 108 34 116 C40 104 48 100 58 98 Z', P.dawn, P.dawnSh, -4, -5) +
  // 다리
  (b
    ? path('M48 94 L36 108 L30 114 L48 120 L60 96 Z', P.boot) + path('M66 94 L78 106 L76 112 L96 112 L92 103 L80 94 Z', '#42547A')
    : path('M48 94 L44 112 L40 118 L60 118 L60 96 Z', P.boot) + path('M66 94 L70 112 L68 118 L90 118 L84 110 L80 94 Z', '#42547A')) +
  // 몸통과 허리띠
  cel('M44 64 C44 54 84 54 84 64 L82 100 L46 100 Z', P.steel, P.steelSh) +
  path('M45 86 L83 86 L82 93 L46 93 Z', P.moon) + rect(60, 85, 9, 9, 2, P.moonSh) +
  // 칼: 앞으로 치켜든다
  path('M92 64 L111 12 L120 15 L103 67 Z', P.cream) + path('M103 67 L120 15 L116 13.5 L98 65.5 Z', P.creamSh) +
  path('M82 60 L108 70 L106 77 L80 67 Z', P.moon) + circle(88, 78, 3.5, P.moonSh) +
  cel('M86 62 C96 60 102 66 100 74 C98 82 88 82 84 76 C82 70 82 64 86 62 Z', P.steel, P.steelSh, -3, -3) +
  // 투구와 깃털
  path('M64 12 C58 -4 34 -2 24 14 C34 11 44 15 50 22 C40 24 34 31 32 40 C44 31 56 26 68 18 Z', P.dawn) +
  cel('M40 22 C40 8 88 6 90 22 L92 54 C80 62 52 62 40 54 Z', P.steel, P.steelSh) +
  path('M40 22 C40 8 88 6 90 22 L90 27 C80 20 50 21 40 28 Z', P.moon) +
  path('M56 34 L92 32 L92 41 L56 43 Z', INK) + circle(72, 37.5, 2.6, P.cream) + circle(84, 37, 2.6, P.cream) +
  circle(64, 50, 1.6, INK) + circle(72, 51, 1.6, INK) + circle(80, 51, 1.6, INK) +
  // 방패
  cel('M18 62 L48 56 L50 84 C46 96 38 102 32 104 C22 98 18 88 18 78 Z', P.mana, P.manaSh, -4, -4) +
  path('M24 66 L43 62 L44 68 L25 72 Z', P.cream) + path('M30 62 L36 61 L38 96 L32 99 Z', P.cream);
add('h_knight', knightArt(false));
add('h_knight_b', knightArt(true));

/** b: 걷는 두 번째 프레임 */
const rangerArt = (b) =>
  // 화살통
  path('M36 48 L48 44 L54 86 L44 90 Z', P.wood) +
  path('M34 30 L40 28 L42 46 L37 47 Z', P.cream) + path('M42 26 L48 26 L48 44 L43 45 Z', P.red) +
  // 망토
  cel('M48 58 C34 70 28 92 24 112 L38 104 L46 114 L56 102 L62 98 L60 60 Z', P.green, P.greenSh, -4, -5) +
  // 다리
  (b
    ? path('M52 94 L40 108 L34 114 L52 120 L62 96 Z', P.boot) + path('M66 94 L76 106 L74 112 L94 112 L90 103 L78 94 Z', '#42547A')
    : path('M52 94 L50 112 L46 118 L62 118 L62 96 Z', P.boot) + path('M66 94 L70 112 L68 118 L88 118 L82 110 L78 94 Z', '#42547A')) +
  // 몸통
  cel('M50 60 L78 60 L78 100 L52 100 Z', '#8BD992', P.green, -5, -5) + path('M51 86 L78 86 L78 92 L52 92 Z', P.wood) +
  // 목도리가 뒤로 날린다
  path(b ? 'M52 64 C38 60 26 62 16 70 C28 72 40 74 52 74 Z' : 'M52 64 C38 66 28 74 22 86 C32 82 42 80 52 74 Z', P.dawnSh) + path('M50 60 L84 58 L84 68 L50 70 Z', P.dawn) +
  // 두건과 얼굴
  cel('M60 14 C44 12 28 18 20 34 C30 31 38 35 42 42 C40 52 44 60 52 64 L82 62 C90 54 92 38 86 26 C80 18 70 14 60 14 Z', P.green, P.greenSh, -5, -5) +
  cel('M62 34 C72 28 86 34 86 46 C86 56 76 62 66 60 C58 58 56 42 62 34 Z', P.skin, P.skinSh, -4, -4) +
  circle(77, 45, 3, INK) + stroke('M71 38 L81 39', INK, 2.2) +
  // 활과 메긴 화살
  stroke('M100 28 C118 50 118 86 100 110', P.wood, 6) + stroke('M100 28 L84 70 L100 110', P.cream, 1.8) +
  stroke('M76 70 L116 70', P.cream, 2.6) + path('M113 64 L125 70 L113 76 Z', P.steel) +
  circle(84, 70, 6, P.skin) + circle(108, 70, 6, P.skinSh);
add('h_ranger', rangerArt(false));
add('h_ranger_b', rangerArt(true));

/** b: 걷는 두 번째 프레임 */
const priestArt = (b) =>
  // 로브
  rect(b ? 66 : 42, 114, 20, 9, 4, P.boot) +
  cel('M48 58 C40 80 34 100 28 118 L98 118 C92 100 88 80 80 58 Z', P.cream, P.creamSh) +
  path('M29 110 L96 110 L98 118 L28 118 Z', P.moon) +
  path('M58 62 L68 62 L66 110 L54 110 Z', P.dawn) + path('M57 80 L66.5 80 L66 88 L56 88 Z', P.moon) +
  // 머리, 수염, 관
  cel('M48 44 C48 32 84 30 86 44 C86 54 78 62 68 62 C56 62 48 54 48 44 Z', P.skin, P.skinSh, -4, -4) +
  cel('M50 48 C50 68 60 82 70 82 C82 80 90 64 86 46 C78 56 62 56 50 48 Z', P.steel, P.steelSh, -4, -4) +
  circle(76, 43, 2.8, INK) + stroke('M70 37 L81 38', P.steelSh, 3) +
  cel('M46 36 C48 16 58 6 68 0 C80 8 86 22 86 34 C74 30 60 30 46 36 Z', P.cream, P.creamSh, -4, -4) +
  path('M46 36 C60 30 74 30 86 34 L86 41 C74 37 60 37 46 43 Z', P.moon) +
  path('M64 10 L70 10 L70 15 L75 15 L75 20 L70 20 L70 28 L64 28 L64 20 L59 20 L59 15 L64 15 Z', P.moon) +
  // 해 모양 지팡이
  rect(101, 34, 5, 84, 2.5, P.wood) +
  path('M103.500 2.000 L107.327 11.761 L116.935 7.565 L112.739 17.173 L122.500 21.000 L112.739 24.827 L116.935 34.435 L107.327 30.239 L103.500 40.000 L99.673 30.239 L90.065 34.435 L94.261 24.827 L84.500 21.000 L94.261 17.173 L90.065 7.565 L99.673 11.761 Z', P.moon) +
  circle(103.5, 21, 8, P.cream) +
  path('M78 60 C90 58 100 64 106 72 L102 84 C94 78 86 80 78 84 Z', '#E6DBC7') + circle(103.5, 76, 6, P.skin);
add('h_priest', priestArt(false));
add('h_priest_b', priestArt(true));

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
// 게임 속 기사와 같은 투구: 옆을 보고, 깃털이 뒤로 날린다
const knightHead = () =>
  path('M64 12 C58 -4 34 -2 24 14 C34 11 44 15 50 22 C40 24 34 31 32 40 C44 31 56 26 68 18 Z', P.cream) +
  cel('M40 22 C40 8 88 6 90 22 L92 54 C80 62 52 62 40 54 Z', P.steel, P.steelSh) +
  path('M40 22 C40 8 88 6 90 22 L90 27 C80 20 50 21 40 28 Z', P.moon) +
  path('M56 34 L92 32 L92 41 L56 43 Z', INK) + circle(72, 37.5, 2.6, P.cream) + circle(84, 37, 2.6, P.cream) +
  circle(64, 50, 1.6, INK) + circle(72, 51, 1.6, INK) + circle(80, 51, 1.6, INK);
const teeth = (y, dir) => {
  let d = '';
  // 이빨은 길이와 기울기가 제각각이다
  const len = dir > 0 ? [170, 235, 150, 215, 180] : [200, 155, 230, 165, 210];
  const lean = dir > 0 ? [18, -10, 6, -16, 10] : [-12, 14, -6, 12, -18];
  for (let i = 0; i < 5; i++) {
    const x = i * 204.8;
    d += path(`M${x + 10} ${y} L${x + 102.4 + lean[i]} ${y + dir * len[i]} L${x + 194.8} ${y} Z`);
  }
  return `<g fill="${P.cream}">${d}</g>`;
};
const icons = {
  // 몬스터의 입 안에 든 용사
  jaws: icon(
    rect(0, 0, 1024, 1024, 0, P.dawn) + circle(512, 512, 330, P.dawnSh) +
    `<g transform="translate(-14 262) scale(8.4)">${knightHead()}</g>` +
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
