# reverse_vamsur

리버스 서바이버류 모바일 게임 프로토타입. 플레이어는 몬스터 군단을 지휘해, 자동으로 싸우는 영웅을 새벽(3분)이 오기 전에 쓰러뜨린다.
몬스터가 죽으면 영웅이 경험치를 얻어 강해지므로, 무작정 소환하면 영웅을 키워주게 된다.

## 실행

```bash
npm install
npm run dev      # 개발 서버 (세로 화면 기준, 모바일 브라우저로도 접속 가능)
npm run build    # 타입 검사 + 프로덕션 빌드
npm test         # 시뮬레이션 테스트
npm run balance  # 봇 전략별 승률 출력
```

URL 옵션: `?seed=7`(난수 고정), `?speed=2`(배속).

## 조작

아래 카드를 탭해 몬스터를 고르고, 전장을 탭해 소환한다. 영웅 주변 원 안에는 소환할 수 없다.

## 구조

- `src/config.ts` — 모든 밸런스 수치
- `src/sim/world.ts` — 렌더링과 분리된 순수 시뮬레이션 (영웅 AI, 전투, 성장)
- `src/scenes/GameScene.ts` — Phaser 렌더링과 입력
- `scripts/balance.ts` — 봇 시뮬레이션
