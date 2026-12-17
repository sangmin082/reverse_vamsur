# 출시 가이드

마지막 갱신: 2026-12-17

다른 앱(slot_defence 등)과 같은 방식이다: fastlane match 로 `sangmin082/ios-certificates` 의 배포 인증서를 쓰고,
커밋 메시지에 `[testflight]` 를 넣어 푸시하면 서명 빌드를 만들어 TestFlight 에 올린다.

## 지금 상태

| 항목 | 상태 |
|---|---|
| 게임(스테이지, 영웅 3종, 몬스터 5종, 계약, 스킬, 영구 강화, 저장) | ✅ 웹에서 동작 확인 |
| 시뮬레이션 테스트, 웹 빌드 CI | ✅ |
| Capacitor iOS 프로젝트, 아이콘, 스플래시 | ✅ 작성 (macOS 러너 빌드 결과는 Actions 확인) |
| AdMob(보상형·전면)·추적 허용 팝업·인앱결제(광고 제거) 코드 | ⚠️ 작성했지만 **실기기에서 확인하지 못함** |
| 저장소 Secrets (서명·App Store Connect) | ❌ 아래 1번 |
| App Store Connect 앱 레코드 | ❌ 아래 2번 |
| AdMob 실 광고 ID | ❌ 아래 3번 (없으면 Google 테스트 광고) |
| 스토어 문구·스크린샷·개인정보 설문 | ❌ 아직 |

## 사람이 해야 하는 일 (순서대로)

### 1. 배포 시크릿 복사 (1분)
`sangmin082/ios-certificates` → Actions → **Provision app secrets** → Run workflow → `repo` 에 `reverse_vamsur` 입력.

### 2. App Store Connect 에 앱 만들기 (1분)
애플이 API 로 앱 생성을 막아 두어 웹에서 한 번 만들어야 한다. https://appstoreconnect.apple.com/apps → **+ → 신규 앱**

| 항목 | 값 |
|---|---|
| 플랫폼 | iOS |
| 이름 | 용사를 잡아라: 리버스 뱀서라이크 (이미 쓰이고 있으면 뒤에 부제를 붙인다) |
| 기본 언어 | 한국어 |
| 번들 ID | com.huntbeforedawn.game (1번 뒤 `[testflight]` 빌드를 한 번 돌리면 자동 등록된다) |
| SKU | com.huntbeforedawn.game |

이름은 임시로 지은 것이다. 스토어 이름은 나중에도 바꿀 수 있지만 **번들 ID 는 바꿀 수 없다.**
번들 ID 를 바꾸고 싶으면 첫 `[testflight]` 빌드 전에 알려 줄 것
(`capacitor.config.ts`, `fastlane/`, `.github/workflows/ios.yml`, `src/services/purchases.ts`, Xcode 프로젝트를 함께 바꿔야 한다).

### 3. AdMob (10분)
1. AdMob 에서 iOS 앱을 추가하고 광고 단위 2개(보상형, 전면)를 만든다.
2. 저장소 Secrets 에 `ADMOB_APP_ID_IOS`, `ADMOB_REWARDED_IOS`, `ADMOB_INTERSTITIAL_IOS` 를 넣는다.
3. sangmin082.github.io 의 app-ads.txt 는 게시자 ID 가 같으면 그대로 쓴다.

시크릿이 없으면 Google 공식 테스트 광고로 빌드된다. **테스트 광고 빌드는 심사에 내면 안 된다.**

### 4. TestFlight 로 실기기 확인
새로 설치해서 다음을 확인한다. 이 부분은 자동으로 확인하지 못했다.
- 첫 실행 직후 추적 허용 팝업이 뜨는지 (심사에서 확인한다)
- 보상형 광고: 결과 화면 "2배로 받기", 시간 종료 시 "+30초 더 싸우기"
- 전면 광고: 4번째 판부터 3판마다, 결과 화면을 떠날 때
- 설정 → 광고 제거 구매(샌드박스)와 구매 복원
- 노치·홈 인디케이터에 UI 가 가리지 않는지, 소리와 진동

## Claude 가 할 수 있는 것

- 커밋 메시지 `[testflight]` → 번들 ID 등록, 인앱결제(광고 제거 ₩5,500) 생성, 빌드 번호 증가, 서명, TestFlight 업로드
- 밸런스 수정(`src/config.ts`)과 봇 시뮬레이션(`npm run balance`), 버그 수정
