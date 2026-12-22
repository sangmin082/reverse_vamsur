# reverse_vamsur — 용사를 잡아라: 리버스 뱀서라이크 (Hunt the Hero)

리버스 서바이버류 모바일 게임. 플레이어는 몬스터 군단을 지휘해, 자동으로 싸우는 영웅을 새벽(3분)이 오기 전에 쓰러뜨린다.
몬스터가 죽으면 영웅이 경험치를 얻어 강해지므로, 무작정 소환하면 영웅을 키워주게 된다.

## 실행

```bash
npm install
npm run dev      # 개발 서버 (세로 화면 기준, 모바일 브라우저로도 접속 가능)
npm run build    # 타입 검사 + 프로덕션 빌드
npm test         # 시뮬레이션 테스트
npm run balance  # 봇 전략별·스테이지별 승률 출력
```

URL 옵션: `?seed=7`(난수 고정), `?speed=2`(배속), `?stage=3`, `?lang=en`,
`?fakeads=1`(가짜 광고로 흐름 확인), `?fakeiap=1`(가짜 결제), `?scene=game`(바로 전투).

## 게임

- **조작**: 카드를 탭해 몬스터를 고르고 전장을 탭해 소환한다. 영웅 주변 원 안에는 소환할 수 없다.
- **몬스터 5종**: 박쥐 떼, 해골 거인, 저주술사 + 영혼으로 해금하는 폭탄 임프, 저주 토템
- **스킬 2종**: 속박(영웅 둔화), 광란(몬스터 가속)
- **어둠의 계약**: 30초마다 3개 중 하나를 골라 이번 판을 강화한다.
- **스테이지**: 기사 → 궁수 → 성직자가 번갈아 나오며 점점 강해진다.
- **영구 강화**: 판마다 얻는 영혼으로 시작 마나, 마나 회복, 몬스터 체력·공격력, 영혼 획득을 올린다.

## 구조

- `src/config.ts` — 모든 밸런스 수치
- `src/sim/world.ts` — 렌더링과 분리된 순수 시뮬레이션 (영웅 AI, 전투, 성장, 계약, 스킬)
- `src/scenes/` — Phaser 화면 (부트, 로비, 강화, 전투)
- `src/services/` — 광고(AdMob), 결제(StoreKit), 효과음, 진동. 게임 코드는 `ads.ts`, `purchases.ts` 인터페이스만 쓴다.
- `src/i18n.ts` — 한국어·영어 문구
- `ios/` — Capacitor iOS 프로젝트 (`npm run build && npx cap sync ios` 로 갱신)
- `scripts/balance.ts` — 봇 시뮬레이션, `scripts/asc.py` — App Store Connect 준비
- `art/icon.svg` — 앱 아이콘 원본

## 배포

[docs/release_guide.md](docs/release_guide.md) 참고.
