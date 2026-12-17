// 게임 아트 생성기: node art/gen.mjs → public/art/*.svg
// 규칙은 art/STYLE.md 참고. 모든 그림은 여기서 직접 그린 SVG 다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'art');
mkdirSync(OUT, { recursive: true });

const INK = '#1E1430';
const HI = 'fill="#fff" fill-opacity=".55" stroke="none"';

const wrap = (body, w = 128, h = 128) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
  `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>\n`;

const files = {};
const add = (name, body, w, h) => (files[name] = wrap(body, w, h));

/** 좌우 대칭 복사 (128 캔버스 기준) */
const mirror = (s, w = 128) => `${s}<g transform="translate(${w} 0) scale(-1 1)">${s}</g>`;

/** 눈: 잉크색 타원 + 흰 반사광 */
const eye = (x, y, r = 5) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r * 0.8}" ry="${r}" fill="${INK}" stroke="none"/>` +
  `<circle cx="${x - r * 0.25}" cy="${y - r * 0.4}" r="${r * 0.3}" fill="#fff" stroke="none"/>`;

/** 빛나는 눈 (몬스터) */
const glowEye = (x, y, r, color) =>
  `<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${color}" fill-opacity=".35" stroke="none"/>` +
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${INK}" stroke-width="3"/>` +
  `<ellipse cx="${x + 0.5}" cy="${y + 0.5}" rx="${r * 0.36}" ry="${r * 0.6}" fill="${INK}" stroke="none"/>`;

// ── 몬스터 ──────────────────────────────────────────────────────────────

function bat(wingUp) {
  const wing = wingUp
    ? 'M46 66 C36 50 22 40 6 34 C10 46 10 54 8 62 C16 58 22 62 22 70 C30 64 36 68 40 78 Z'
    : 'M46 68 C34 66 20 72 8 92 C16 86 22 88 24 96 C30 86 36 86 40 94 C42 86 44 82 48 78 Z';
  const wingShade = wingUp
    ? 'M40 78 C36 68 30 64 22 70 C22 66 20 62 14 60 C26 58 36 62 46 70 Z'
    : 'M48 78 C44 82 42 86 40 94 C36 86 30 86 24 96 C28 82 38 74 48 72 Z';
  return (
    mirror(`<path d="${wing}" fill="#9B6BFF"/><path d="${wingShade}" fill="#6B41C8" stroke="none"/>`) +
    // 귀
    mirror('<path d="M44 48 L40 26 L58 40 Z" fill="#9B6BFF"/><path d="M46 44 L44 33 L53 40 Z" fill="#FF9BCB" stroke="none"/>') +
    // 몸
    '<circle cx="64" cy="68" r="27" fill="#9B6BFF"/>' +
    '<path d="M64 95 A27 27 0 0 0 89 58 C88 78 76 90 54 93 Z" fill="#6B41C8" stroke="none"/>' +
    `<ellipse cx="52" cy="52" rx="8" ry="5" transform="rotate(-30 52 52)" ${HI}/>` +
    glowEye(53, 66, 7, '#FFF1A8') + glowEye(75, 66, 7, '#FFF1A8') +
    // 못된 눈썹
    '<path d="M44 56 L58 60 M84 56 L70 60" fill="none" stroke-width="4"/>' +
    // 송곳니
    '<path d="M56 80 Q64 86 72 80" fill="none" stroke-width="3"/>' +
    '<path d="M58 81 L60 88 L63 83 Z M70 81 L68 88 L65 83 Z" fill="#fff" stroke-width="2"/>'
  );
}
add('m_bats_a', bat(true));
add('m_bats_b', bat(false));

add('m_brute',
  // 다리
  '<path d="M48 100 L46 116 L58 116 L58 102 Z M70 102 L70 116 L82 116 L80 100 Z" fill="#B9AE9A"/>' +
  // 팔 + 주먹
  mirror('<path d="M38 74 Q22 76 20 90" fill="none" stroke-width="13"/><path d="M38 74 Q22 76 20 90" fill="none" stroke="#E8E2D0" stroke-width="7"/>' +
    '<circle cx="19" cy="96" r="12" fill="#E8E2D0"/><path d="M19 108 A12 12 0 0 0 30 92 C28 100 24 104 14 106 Z" fill="#B9AE9A" stroke="none"/>') +
  // 갈비뼈 몸통
  '<path d="M42 68 Q64 62 86 68 L82 102 Q64 108 46 102 Z" fill="#E8E2D0"/>' +
  '<path d="M86 68 L82 102 Q72 106 64 106 Q76 90 78 68 Z" fill="#B9AE9A" stroke="none"/>' +
  '<path d="M48 80 Q64 86 80 80 M49 90 Q64 96 79 90 M64 72 L64 102" fill="none" stroke-width="3"/>' +
  // 두개골
  '<path d="M26 40 Q26 10 64 10 Q102 10 102 40 Q102 58 90 62 L90 72 Q64 80 38 72 L38 62 Q26 58 26 40 Z" fill="#F4EEDC"/>' +
  '<path d="M102 40 Q102 58 90 62 L90 72 Q78 76 66 76 Q88 60 88 30 Q88 20 82 14 Q102 20 102 40 Z" fill="#C9BEA8" stroke="none"/>' +
  `<ellipse cx="46" cy="24" rx="12" ry="6" transform="rotate(-24 46 24)" ${HI}/>` +
  // 눈구멍
  '<path d="M36 36 Q46 30 56 38 Q56 52 46 52 Q36 52 36 36 Z M92 36 Q82 30 72 38 Q72 52 82 52 Q92 52 92 36 Z" fill="' + INK + '" stroke="none"/>' +
  '<circle cx="47" cy="43" r="4.5" fill="#FF5A5A" stroke="none"/><circle cx="81" cy="43" r="4.5" fill="#FF5A5A" stroke="none"/>' +
  '<circle cx="45.5" cy="41.5" r="1.5" fill="#fff" stroke="none"/><circle cx="79.5" cy="41.5" r="1.5" fill="#fff" stroke="none"/>' +
  '<path d="M64 50 L59 59 L69 59 Z" fill="' + INK + '" stroke="none"/>' +
  // 이빨
  '<path d="M44 66 L44 73 M52 67 L52 75 M60 68 L60 76 M68 68 L68 76 M76 67 L76 75 M84 66 L84 73" fill="none" stroke-width="3"/>' +
  // 금
  '<path d="M70 12 L66 22 L72 28" fill="none" stroke-width="3"/>');

add('m_mage',
  // 지팡이
  '<path d="M100 44 L104 116" fill="none" stroke-width="10"/><path d="M100 44 L104 116" fill="none" stroke="#8A5A3A" stroke-width="5"/>' +
  '<circle cx="99" cy="34" r="16" fill="#FF5FA2" fill-opacity=".3" stroke="none"/>' +
  '<circle cx="99" cy="34" r="11" fill="#FF5FA2"/><path d="M99 45 A11 11 0 0 0 109 30 C108 38 104 42 95 44 Z" fill="#C2327A" stroke="none"/>' +
  `<circle cx="95" cy="30" r="3.5" ${HI}/>` +
  // 로브
  '<path d="M30 116 Q32 80 44 66 L80 66 Q92 80 94 116 Q62 122 30 116 Z" fill="#2FA39A"/>' +
  '<path d="M94 116 Q92 80 80 66 L70 66 Q80 90 76 118 Q86 118 94 116 Z" fill="#1F7069" stroke="none"/>' +
  '<path d="M62 76 L62 116" fill="none" stroke-width="3"/>' +
  '<path d="M32 104 Q62 112 92 104" fill="none" stroke="#FFD76A" stroke-width="4"/>' +
  // 소매 (손)
  '<path d="M80 78 Q96 76 102 84 L98 94 Q88 90 78 92 Z" fill="#2FA39A"/>' +
  // 후드
  '<path d="M62 6 Q70 22 90 40 Q96 60 84 72 Q62 80 40 72 Q28 60 34 40 Q48 28 62 6 Z" fill="#37BDB2"/>' +
  '<path d="M62 6 Q70 22 90 40 Q96 60 84 72 Q76 75 68 76 Q84 56 74 38 Q68 26 62 6 Z" fill="#1F7069" stroke="none"/>' +
  `<ellipse cx="48" cy="40" rx="5" ry="10" transform="rotate(28 48 40)" ${HI}/>` +
  // 얼굴 (어둠)
  '<ellipse cx="62" cy="54" rx="19" ry="15" fill="#120C22"/>' +
  '<circle cx="54" cy="54" r="7" fill="#B8FFE8" fill-opacity=".3" stroke="none"/><circle cx="72" cy="54" r="7" fill="#B8FFE8" fill-opacity=".3" stroke="none"/>' +
  '<path d="M49 52 L59 55 L50 58 Z M77 52 L67 55 L76 58 Z" fill="#B8FFE8" stroke="none"/>');

add('m_bomber',
  // 불꽃 심지
  '<path d="M74 30 Q82 18 92 16" fill="none" stroke-width="8"/><path d="M74 30 Q82 18 92 16" fill="none" stroke="#C9A36A" stroke-width="4"/>' +
  '<path d="M96 2 L99 11 L108 8 L103 16 L111 21 L101 22 L100 31 L94 24 L86 28 L89 19 L82 13 L91 12 Z" fill="#FFE27A" stroke-width="3"/>' +
  '<circle cx="96" cy="17" r="4" fill="#fff" stroke="none"/>' +
  // 발
  '<ellipse cx="48" cy="114" rx="12" ry="7" fill="#7A2E12"/><ellipse cx="80" cy="114" rx="12" ry="7" fill="#7A2E12"/>' +
  // 뿔
  mirror('<path d="M36 46 Q24 36 28 22 Q38 28 46 38 Z" fill="#FFD9A8"/>') +
  // 몸
  '<circle cx="64" cy="72" r="38" fill="#FF8A3D"/>' +
  '<path d="M64 110 A38 38 0 0 0 99 58 C98 86 82 102 50 107 Z" fill="#D2571C" stroke="none"/>' +
  `<ellipse cx="46" cy="50" rx="12" ry="7" transform="rotate(-32 46 50)" ${HI}/>` +
  // 뚜껑
  '<path d="M54 36 L56 28 L76 28 L78 36 Z" fill="#5A4A6A"/>' +
  // 얼굴
  eye(50, 70, 7) + eye(78, 70, 7) +
  '<path d="M38 58 L56 62 M90 58 L72 62" fill="none" stroke-width="4"/>' +
  '<path d="M46 86 Q64 102 82 86 Q64 92 46 86 Z" fill="#5A1A10"/>' +
  '<path d="M52 88 L55 95 L59 89 Z M76 88 L73 95 L69 89 Z" fill="#fff" stroke-width="2"/>');

add('m_totem',
  // 받침
  '<path d="M30 116 L34 102 L94 102 L98 116 Z" fill="#4A3A66"/>' +
  // 날개 장식
  mirror('<path d="M40 44 L16 34 L22 52 L12 58 L40 62 Z" fill="#8E76B8"/><path d="M40 62 L12 58 L22 52 L40 54 Z" fill="#5E4A84" stroke="none"/>') +
  // 기둥
  '<path d="M38 104 L38 22 Q64 8 90 22 L90 104 Z" fill="#8E76B8"/>' +
  '<path d="M90 22 L90 104 L74 104 L74 16 Q84 18 90 22 Z" fill="#5E4A84" stroke="none"/>' +
  `<path d="M44 26 Q52 20 60 19 L60 24 Q52 26 44 32 Z" ${HI}/>` +
  '<path d="M38 68 L90 68" fill="none" stroke-width="4"/>' +
  // 위 얼굴
  '<circle cx="52" cy="42" r="10" fill="#E08CFF" fill-opacity=".35" stroke="none"/><circle cx="76" cy="42" r="10" fill="#E08CFF" fill-opacity=".35" stroke="none"/>' +
  '<path d="M44 36 L60 40 L60 48 L46 48 Z M84 36 L68 40 L68 48 L82 48 Z" fill="#F0B8FF" stroke-width="3"/>' +
  '<path d="M50 58 L54 54 L59 59 L64 54 L69 59 L74 54 L78 58" fill="none" stroke-width="4"/>' +
  // 아래 룬
  '<circle cx="64" cy="86" r="14" fill="#E08CFF" fill-opacity=".3" stroke="none"/>' +
  '<path d="M64 74 L74 86 L64 98 L54 86 Z" fill="#F0B8FF" stroke-width="3"/>' +
  '<path d="M64 80 L64 92 M58 86 L70 86" fill="none" stroke-width="3"/>');

// ── 영웅 ────────────────────────────────────────────────────────────────

const face = (cx, cy) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="21" ry="19" fill="#F2C19B"/>` +
  `<path d="M${cx} ${cy + 19} A21 19 0 0 0 ${cx + 20} ${cy - 5} C${cx + 18} ${cy + 8} ${cx + 8} ${cy + 15} ${cx - 8} ${cy + 17} Z" fill="#D99A78" stroke="none"/>` +
  eye(cx - 8, cy + 1, 5.5) + eye(cx + 9, cy + 1, 5.5) +
  `<circle cx="${cx - 15}" cy="${cy + 8}" r="3.5" fill="#F29A8A" fill-opacity=".7" stroke="none"/><circle cx="${cx + 16}" cy="${cy + 8}" r="3.5" fill="#F29A8A" fill-opacity=".7" stroke="none"/>`;

add('h_knight',
  // 검
  '<path d="M100 18 L106 24 L104 70 L96 70 L94 24 Z" fill="#E6EEF4"/><path d="M100 18 L106 24 L104 70 L100 70 Z" fill="#A9B7C4" stroke="none"/>' +
  '<path d="M88 70 L112 70 L112 77 L88 77 Z" fill="#F2B53B"/><path d="M97 77 L103 77 L103 90 L97 90 Z" fill="#8A5A3A"/>' +
  // 다리
  '<path d="M48 100 L46 116 L60 116 L60 102 Z M68 102 L68 116 L82 116 L80 100 Z" fill="#8E9BA8"/>' +
  // 몸 (갑옷)
  '<path d="M40 78 Q64 70 88 78 L84 104 Q64 110 44 104 Z" fill="#C9D3DB"/>' +
  '<path d="M88 78 L84 104 Q74 107 66 107 Q78 94 78 74 Z" fill="#8E9BA8" stroke="none"/>' +
  '<path d="M44 92 Q64 98 84 92" fill="none" stroke="#F2B53B" stroke-width="4"/>' +
  // 팔 (검 든 손)
  '<path d="M84 82 Q96 80 100 84" fill="none" stroke-width="12"/><path d="M84 82 Q96 80 100 84" fill="none" stroke="#C9D3DB" stroke-width="6"/>' +
  // 깃털 장식
  '<path d="M62 14 Q66 -2 86 4 Q92 14 84 26 Q76 16 62 22 Z" fill="#E0483E"/><path d="M84 26 Q92 14 86 4 Q84 14 76 18 Z" fill="#A8302C" stroke="none"/>' +
  // 투구
  '<path d="M34 52 Q34 20 64 20 Q94 20 94 52 L94 66 Q64 78 34 66 Z" fill="#DCE4EA"/>' +
  '<path d="M94 52 L94 66 Q80 72 68 73 Q84 56 80 26 Q94 34 94 52 Z" fill="#8E9BA8" stroke="none"/>' +
  `<ellipse cx="50" cy="32" rx="9" ry="5" transform="rotate(-28 50 32)" ${HI}/>` +
  // 얼굴 창
  '<path d="M42 46 Q64 40 86 46 L86 60 Q64 68 42 60 Z" fill="#F2C19B" stroke-width="4"/>' +
  eye(55, 53, 5) + eye(74, 53, 5) +
  '<path d="M64 20 L64 42" fill="none" stroke="#F2B53B" stroke-width="5"/>' +
  // 방패
  '<path d="M12 70 L44 70 L44 94 Q28 110 28 110 Q12 100 12 94 Z" fill="#3E8ED0"/>' +
  '<path d="M28 70 L44 70 L44 94 Q36 104 28 110 Z" fill="#2B5F99" stroke="none"/>' +
  '<path d="M28 76 L28 102 M18 86 L38 86" fill="none" stroke="#FFE08A" stroke-width="5"/>');

add('h_ranger',
  // 활
  '<path d="M98 30 Q122 68 98 106" fill="none" stroke-width="10"/><path d="M98 30 Q122 68 98 106" fill="none" stroke="#B5733F" stroke-width="5"/>' +
  '<path d="M98 30 L98 106" fill="none" stroke="#F4E6C8" stroke-width="2"/>' +
  // 다리
  '<path d="M48 100 L46 116 L60 116 L60 102 Z M68 102 L68 116 L82 116 L80 100 Z" fill="#7E4A25"/>' +
  // 망토 몸
  '<path d="M38 74 Q64 66 90 74 L88 104 Q64 112 40 104 Z" fill="#7BBE4A"/>' +
  '<path d="M90 74 L88 104 Q76 108 66 108 Q80 94 80 72 Z" fill="#4F8A2E" stroke="none"/>' +
  '<path d="M46 76 L82 100" fill="none" stroke="#7E4A25" stroke-width="5"/>' +
  // 팔
  '<path d="M84 80 Q94 74 98 68" fill="none" stroke-width="12"/><path d="M84 80 Q94 74 98 68" fill="none" stroke="#7BBE4A" stroke-width="6"/>' +
  // 후드
  '<path d="M64 8 Q98 14 96 56 Q92 72 64 76 Q36 72 32 56 Q30 14 64 8 Z" fill="#8ACF55"/>' +
  '<path d="M64 8 Q98 14 96 56 Q92 72 70 75 Q88 54 80 24 Q74 12 64 8 Z" fill="#4F8A2E" stroke="none"/>' +
  `<ellipse cx="48" cy="22" rx="9" ry="5" transform="rotate(-30 48 22)" ${HI}/>` +
  '<path d="M64 8 L60 -2 L72 6 Z" fill="#8ACF55"/>' +
  face(62, 50) +
  // 앞머리
  '<path d="M42 42 Q52 30 64 36 Q74 30 82 42 Q70 38 64 44 Q56 38 42 42 Z" fill="#B5733F" stroke-width="3"/>');

add('h_priest',
  // 지팡이
  '<path d="M102 36 L104 116" fill="none" stroke-width="10"/><path d="M102 36 L104 116" fill="none" stroke="#F2B53B" stroke-width="5"/>' +
  '<circle cx="102" cy="26" r="17" fill="#FFE08A" fill-opacity=".35" stroke="none"/>' +
  '<path d="M102 10 L106 21 L118 26 L106 31 L102 42 L98 31 L86 26 L98 21 Z" fill="#FFE08A" stroke-width="3"/>' +
  // 로브
  '<path d="M34 116 Q34 86 44 74 L84 74 Q94 86 94 116 Q64 122 34 116 Z" fill="#F4F7FA"/>' +
  '<path d="M94 116 Q94 86 84 74 L72 74 Q82 94 78 118 Q88 118 94 116 Z" fill="#B8C6D6" stroke="none"/>' +
  '<path d="M64 78 L64 118" fill="none" stroke="#3E8ED0" stroke-width="7"/>' +
  '<path d="M56 92 L72 92" fill="none" stroke="#3E8ED0" stroke-width="6"/>' +
  // 팔
  '<path d="M82 84 Q94 82 100 78" fill="none" stroke-width="12"/><path d="M82 84 Q94 82 100 78" fill="none" stroke="#F4F7FA" stroke-width="6"/>' +
  // 머리카락 뒤
  '<path d="M36 50 Q34 22 64 22 Q94 22 92 50 Q94 66 86 72 L42 72 Q34 66 36 50 Z" fill="#F4E6C8"/>' +
  face(64, 52) +
  // 앞머리
  '<path d="M40 46 Q44 24 64 24 Q84 24 88 46 Q76 34 64 40 Q52 34 40 46 Z" fill="#F4E6C8" stroke-width="4"/>' +
  // 후광
  '<ellipse cx="64" cy="12" rx="22" ry="7" fill="none" stroke-width="9"/><ellipse cx="64" cy="12" rx="22" ry="7" fill="none" stroke="#FFE08A" stroke-width="4"/>');

// ── 이펙트·소품 ─────────────────────────────────────────────────────────

add('fx_shadow', '<ellipse cx="64" cy="32" rx="52" ry="20" fill="#000" fill-opacity=".38" stroke="none"/>', 128, 64);

add('fx_gem',
  '<path d="M32 6 L54 26 L32 58 L10 26 Z" fill="#58E0FF"/>' +
  '<path d="M32 6 L54 26 L32 58 Z" fill="#2A9FD0" stroke="none"/>' +
  '<path d="M10 26 L54 26" fill="none" stroke-width="3"/>' +
  `<path d="M22 22 L31 12 L31 22 Z" ${HI}/>`, 64, 64);

// 오른쪽을 향하는 마법탄 (게임에서 진행 방향으로 돌린다)
add('fx_bolt',
  '<path d="M6 32 Q30 14 50 20 A14 14 0 0 1 50 44 Q30 50 6 32 Z" fill="#FFE27A" stroke-width="4"/>' +
  '<path d="M6 32 Q30 40 50 44 A14 14 0 0 0 62 32 Q40 36 6 32 Z" fill="#F2A53B" stroke="none"/>' +
  '<circle cx="48" cy="29" r="6" fill="#fff" stroke="none"/>', 72, 64);

add('fx_hex',
  '<circle cx="32" cy="32" r="26" fill="#FF5FA2" fill-opacity=".28" stroke="none"/>' +
  '<circle cx="32" cy="32" r="15" fill="#FF5FA2" stroke-width="4"/>' +
  '<path d="M32 47 A15 15 0 0 0 46 26 C44 38 38 43 26 45 Z" fill="#C2327A" stroke="none"/>' +
  '<circle cx="27" cy="27" r="5" fill="#fff" fill-opacity=".8" stroke="none"/>', 64, 64);

// 위를 향하는 칼날 (영웅 주위를 돈다)
add('fx_blade',
  '<path d="M32 2 L42 16 L40 44 L24 44 L22 16 Z" fill="#E6EEF4" stroke-width="4"/>' +
  '<path d="M32 2 L42 16 L40 44 L32 44 Z" fill="#A9B7C4" stroke="none"/>' +
  '<path d="M16 44 L48 44 L48 51 L16 51 Z" fill="#F2B53B" stroke-width="4"/>' +
  '<path d="M28 51 L36 51 L36 62 L28 62 Z" fill="#8A5A3A" stroke-width="4"/>', 64, 64);

// 성스러운 오라 (천천히 돈다)
{
  let rays = '';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const p = (r, da = 0) => `${(128 + Math.cos(a + da) * r).toFixed(1)} ${(128 + Math.sin(a + da) * r).toFixed(1)}`;
    rays += `<path d="M${p(104, -0.07)} L${p(122)} L${p(104, 0.07)} Z" fill="#FFE08A" fill-opacity=".8" stroke="none"/>`;
  }
  files.fx_aura =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">' +
    '<circle cx="128" cy="128" r="100" fill="#FFF3B0" fill-opacity=".14"/>' +
    '<circle cx="128" cy="128" r="100" fill="none" stroke="#FFE08A" stroke-opacity=".8" stroke-width="5"/>' +
    '<circle cx="128" cy="128" r="86" fill="none" stroke="#FFE08A" stroke-opacity=".45" stroke-width="3" stroke-dasharray="10 14"/>' +
    rays + '</svg>\n';
}

// 소환 금지 구역 표시 (점선 고리)
files.fx_ward =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">' +
  '<circle cx="256" cy="256" r="250" fill="#FFE27A" fill-opacity=".04"/>' +
  '<circle cx="256" cy="256" r="250" fill="none" stroke="#FFE27A" stroke-opacity=".5" stroke-width="4" stroke-dasharray="22 18" stroke-linecap="round"/>' +
  '</svg>\n';

// 소환 마법진
{
  let runes = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = 128 + Math.cos(a) * 92;
    const y = 128 + Math.sin(a) * 92;
    runes += `<path d="M${x.toFixed(1)} ${(y - 9).toFixed(1)} L${(x + 7).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y + 9).toFixed(1)} L${(x - 7).toFixed(1)} ${y.toFixed(1)} Z" fill="#E0B8FF"/>`;
  }
  const star = [0, 1, 2, 3, 4].map((i) => {
    const a = -Math.PI / 2 + ((i * 2) % 5) * ((Math.PI * 2) / 5);
    return `${(128 + Math.cos(a) * 74).toFixed(1)} ${(128 + Math.sin(a) * 74).toFixed(1)}`;
  });
  files.fx_sigil =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">' +
    '<circle cx="128" cy="128" r="112" fill="#9B6BFF" fill-opacity=".16"/>' +
    '<g fill="none" stroke="#C79BFF" stroke-width="5" stroke-linejoin="round">' +
    '<circle cx="128" cy="128" r="112"/><circle cx="128" cy="128" r="76"/>' +
    `<path d="M${star.join(' L')} Z"/></g>` + runes + '</svg>\n';
}

// 속박 고리 (영웅 발밑)
{
  let links = '';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 360;
    links += `<ellipse cx="128" cy="34" rx="20" ry="11" transform="rotate(${a} 128 128)" fill="none" stroke="${INK}" stroke-width="12"/>`;
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 360;
    links += `<ellipse cx="128" cy="34" rx="20" ry="11" transform="rotate(${a} 128 128)" fill="none" stroke="#8FC0FF" stroke-width="6"/>`;
  }
  files.fx_bind = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">${links}</svg>\n`;
}

// 터지는 불꽃
add('fx_boom',
  '<path d="M64 6 L76 38 L108 22 L92 54 L124 64 L92 76 L108 108 L76 90 L64 122 L52 90 L20 108 L36 76 L4 64 L36 54 L20 22 L52 38 Z" fill="#FF8A3D"/>' +
  '<path d="M64 30 L72 50 L92 42 L82 60 L100 66 L82 72 L90 90 L72 80 L64 98 L56 80 L38 90 L46 72 L28 66 L46 60 L36 42 L56 50 Z" fill="#FFE27A" stroke="none"/>' +
  '<circle cx="64" cy="64" r="12" fill="#fff" stroke="none"/>');

// 둥근 입자 (죽을 때 흩어진다)
files.fx_dot = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><circle cx="16" cy="16" r="12" fill="#fff"/></svg>\n';

// ── 아이콘 ──────────────────────────────────────────────────────────────

add('ic_soul',
  '<path d="M32 4 Q52 22 50 40 A18 18 0 0 1 14 40 Q12 30 22 20 Q24 30 30 30 Q26 16 32 4 Z" fill="#7FE0FF"/>' +
  '<path d="M50 40 A18 18 0 0 1 28 57 Q44 50 42 26 Q51 32 50 40 Z" fill="#3AA6D0" stroke="none"/>' +
  eye(26, 42, 4) + eye(38, 42, 4), 64, 64);

add('ic_mana',
  '<path d="M32 4 Q54 30 54 40 A22 22 0 0 1 10 40 Q10 30 32 4 Z" fill="#4AA8FF"/>' +
  '<path d="M54 40 A22 22 0 0 1 28 61 Q46 54 46 28 Q54 36 54 40 Z" fill="#2B6FC0" stroke="none"/>' +
  `<ellipse cx="24" cy="34" rx="4" ry="8" transform="rotate(24 24 34)" ${HI}/>`, 64, 64);

add('ic_bind',
  '<ellipse cx="22" cy="24" rx="14" ry="10" transform="rotate(40 22 24)" fill="none" stroke-width="13"/>' +
  '<ellipse cx="42" cy="40" rx="14" ry="10" transform="rotate(40 42 40)" fill="none" stroke-width="13"/>' +
  '<ellipse cx="22" cy="24" rx="14" ry="10" transform="rotate(40 22 24)" fill="none" stroke="#8FC0FF" stroke-width="6"/>' +
  '<ellipse cx="42" cy="40" rx="14" ry="10" transform="rotate(40 42 40)" fill="none" stroke="#8FC0FF" stroke-width="6"/>', 64, 64);

add('ic_frenzy',
  '<path d="M32 4 Q40 18 50 26 Q58 36 54 46 A22 18 0 0 1 10 46 Q8 36 18 28 Q20 36 26 34 Q22 18 32 4 Z" fill="#FF5A7A"/>' +
  '<path d="M32 30 Q44 40 40 50 A9 9 0 0 1 24 50 Q22 42 32 30 Z" fill="#FFE27A" stroke-width="3"/>', 64, 64);

add('ic_pact',
  '<path d="M32 4 L58 20 L58 44 L32 60 L6 44 L6 20 Z" fill="#6B41C8"/>' +
  '<path d="M32 4 L58 20 L58 44 L32 60 Z" fill="#4A2A96" stroke="none"/>' +
  '<path d="M32 16 L44 32 L32 48 L20 32 Z" fill="#E0B8FF" stroke-width="3"/>', 64, 64);

add('ic_clock',
  '<circle cx="32" cy="34" r="24" fill="#FFB38A"/><path d="M32 58 A24 24 0 0 0 54 24 C54 42 46 52 24 56 Z" fill="#E0704A" stroke="none"/>' +
  '<path d="M32 20 L32 34 L42 40" fill="none" stroke-width="5"/>', 64, 64);

// ── 배경 ────────────────────────────────────────────────────────────────

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 전장: 달빛 비치는 묘지 들판. 세로로 길게 그려 두고 게임에서 필요한 만큼만 쓴다.
{
  const W = 720;
  const H = 1200;
  const r = rng(7);
  let s = '';
  // 바닥 얼룩
  for (let i = 0; i < 46; i++) {
    const x = r() * W, y = r() * H, rx = 40 + r() * 90, ry = 18 + r() * 34;
    s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${rx.toFixed(0)}" ry="${ry.toFixed(0)}" fill="${r() < 0.5 ? '#231A3C' : '#161026'}" fill-opacity=".55"/>`;
  }
  // 흙길
  s += '<path d="M-20 300 Q200 380 360 600 T740 940" fill="none" stroke="#2A2046" stroke-width="70" stroke-linecap="round" stroke-opacity=".7"/>';
  s += '<path d="M-20 300 Q200 380 360 600 T740 940" fill="none" stroke="#33285A" stroke-width="40" stroke-linecap="round" stroke-opacity=".35" stroke-dasharray="60 90"/>';
  // 풀
  for (let i = 0; i < 150; i++) {
    const x = r() * W, y = r() * H, k = 6 + r() * 8;
    const c = r() < 0.5 ? '#3B3466' : '#2E4A5A';
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} l${(-k * 0.5).toFixed(1)} ${(-k).toFixed(1)} M${x.toFixed(0)} ${y.toFixed(0)} l0 ${(-k * 1.3).toFixed(1)} M${x.toFixed(0)} ${y.toFixed(0)} l${(k * 0.5).toFixed(1)} ${(-k).toFixed(1)}" stroke="${c}" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  }
  // 돌
  for (let i = 0; i < 26; i++) {
    const x = r() * W, y = r() * H, k = 8 + r() * 12;
    s += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${k.toFixed(0)}" ry="${(k * 0.62).toFixed(0)}" fill="#3A3358" stroke="#120C22" stroke-width="3"/>`;
    s += `<ellipse cx="${(x - k * 0.25).toFixed(0)}" cy="${(y - k * 0.2).toFixed(0)}" rx="${(k * 0.4).toFixed(0)}" ry="${(k * 0.2).toFixed(0)}" fill="#5A5180"/>`;
  }
  // 묘비 (가장자리 쪽)
  for (let i = 0; i < 12; i++) {
    const x = r() < 0.5 ? 20 + r() * 110 : W - 130 + r() * 110;
    const y = 60 + r() * (H - 120);
    s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><ellipse cx="0" cy="24" rx="26" ry="8" fill="#000" fill-opacity=".3"/>` +
      '<path d="M-16 24 L-16 -8 Q-16 -26 0 -26 Q16 -26 16 -8 L16 24 Z" fill="#4A4370" stroke="#120C22" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M4 -25 Q16 -24 16 -8 L16 24 L6 24 Z" fill="#332D52"/>' +
      '<path d="M-6 -8 L6 -8 M0 -14 L0 4" stroke="#120C22" stroke-width="3" stroke-linecap="round"/></g>';
  }
  // 꽃 (작은 빛)
  for (let i = 0; i < 40; i++) {
    const x = r() * W, y = r() * H;
    s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + r() * 2).toFixed(1)}" fill="#C79BFF" fill-opacity="${(0.25 + r() * 0.4).toFixed(2)}"/>`;
  }
  files.bg_field =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    '<defs><radialGradient id="g" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#2A2148"/><stop offset="1" stop-color="#120D22"/></radialGradient></defs>' +
    `<rect width="${W}" height="${H}" fill="url(#g)"/>${s}</svg>\n`;
}

// 로비: 달이 뜬 밤하늘, 언덕 위의 성, 지평선의 새벽빛
{
  const W = 720;
  const H = 1600;
  const r = rng(21);
  let stars = '';
  for (let i = 0; i < 120; i++) {
    stars += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H * 0.62).toFixed(0)}" r="${(0.8 + r() * 2).toFixed(1)}" fill="#fff" fill-opacity="${(0.2 + r() * 0.7).toFixed(2)}"/>`;
  }
  const hillY = 1090;
  files.bg_lobby =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0A1E"/><stop offset=".5" stop-color="#2A1B48"/>' +
    '<stop offset=".68" stop-color="#6A3562"/><stop offset=".76" stop-color="#E07A4A"/><stop offset="1" stop-color="#E07A4A"/></linearGradient>' +
    '<radialGradient id="moon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6D6" stop-opacity=".5"/><stop offset="1" stop-color="#FFF6D6" stop-opacity="0"/></radialGradient></defs>' +
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}` +
    // 달
    '<circle cx="560" cy="250" r="170" fill="url(#moon)"/>' +
    '<circle cx="560" cy="250" r="78" fill="#FFF3C8"/><circle cx="530" cy="228" r="78" fill="#FFF3C8" fill-opacity="0"/>' +
    '<circle cx="538" cy="226" r="13" fill="#E6D49A"/><circle cx="586" cy="272" r="18" fill="#E6D49A"/><circle cx="574" cy="216" r="8" fill="#E6D49A"/>' +
    // 먼 산
    `<path d="M0 ${hillY - 60} L90 ${hillY - 150} L190 ${hillY - 70} L300 ${hillY - 190} L420 ${hillY - 80} L520 ${hillY - 160} L640 ${hillY - 60} L720 ${hillY - 120} L720 ${H} L0 ${H} Z" fill="#3A2350"/>` +
    // 성
    `<g transform="translate(300 ${hillY - 250})" fill="#241634">` +
    '<path d="M-70 120 L-70 20 L-86 20 L-60 -40 L-34 20 L-48 20 L-48 60 L-16 60 L-16 -30 L-32 -30 L0 -110 L32 -30 L16 -30 L16 60 L48 60 L48 20 L34 20 L60 -40 L86 20 L70 20 L70 120 Z"/>' +
    '<rect x="-7" y="-10" width="14" height="24" rx="7" fill="#FFD27A"/><rect x="-64" y="40" width="9" height="16" rx="4" fill="#FFD27A"/><rect x="55" y="40" width="9" height="16" rx="4" fill="#FFD27A"/></g>' +
    // 가까운 언덕
    `<path d="M0 ${hillY} Q180 ${hillY - 90} 360 ${hillY - 20} T720 ${hillY - 40} L720 ${H} L0 ${H} Z" fill="#1E1430"/>` +
    `<path d="M0 ${hillY + 110} Q240 ${hillY + 30} 460 ${hillY + 100} T720 ${hillY + 70} L720 ${H} L0 ${H} Z" fill="#140D22"/>` +
    // 묘비·나무 실루엣
    `<g fill="#140D22"><path d="M60 ${hillY - 10} l0 -46 q0 -20 16 -20 q16 0 16 20 l0 46 Z"/><path d="M610 ${hillY - 20} l0 -40 q0 -18 14 -18 q14 0 14 18 l0 40 Z"/>` +
    `<path d="M150 ${hillY - 40} l6 -110 l-34 -30 l30 10 l-8 -50 l22 44 l26 -40 l-12 56 l34 -16 l-36 38 l8 98 Z"/></g>` +
    '</svg>\n';
}

for (const [name, content] of Object.entries(files)) writeFileSync(join(OUT, `${name}.svg`), content);
console.log(`${Object.keys(files).length}개 작성 → public/art`);
