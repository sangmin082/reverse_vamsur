# 출시 가이드

마지막 갱신: 2026-12-22

## 지금 상태

| 항목 | 상태 |
|---|---|
| 게임, 시뮬레이션 테스트, 웹 빌드 | ✅ |
| 서명, 번들 ID, App Store Connect 앱 레코드, TestFlight 업로드 | ✅ (Actions → iOS TestFlight) |
| 스토어 문구(한국어·영어), 키워드, 스크린샷 5장×2개 언어, 가격(무료), 판매 지역, 연령 등급, 인앱결제 심사 정보, 심사 메모 | ✅ 자동 업로드 (`scripts/release.py`, 커밋 메시지에 `[store]`) |
| 개인정보 매니페스트(`PrivacyInfo.xcprivacy`) | ✅ |
| AdMob 실 광고 ID (보상형·전면·배너) | ✅ 빌드에 반영. GDPR 메시지만 AdMob 웹에서 게시 필요 |
| 개인정보 처리방침·지원 페이지 공개 | ✅ main 에 병합됨 |
| App Privacy 설문, 유료 앱 계약 | ❌ **사람이 해야 함** (웹 전용) |
| 실기기 확인(광고, 추적 허용 팝업, 인앱결제) | ❌ **사람이 해야 함** |

## 사람이 해야 하는 일 (순서대로)

### 1. AdMob (실 광고 ID 는 반영 완료, 2026-12-22)
앱 ID 와 광고 단위 3개(보상형·전면·배너)는 `.github/workflows/ios.yml` 에 들어가 있어 TestFlight 빌드에 쓰인다
(웹 개발 빌드는 Google 테스트 ID). 남은 일:
1. AdMob → 개인정보 보호 및 메시지 → **GDPR 메시지**를 이 앱에 게시 (유럽 동의 창)
2. 실 광고 빌드에서는 **자기 광고를 누르지 말 것**(계정 제한 위험). AdMob → 설정 → 테스트 기기에 본인 아이폰 등록
3. app-ads.txt 는 sangmin082.github.io 에 이미 있고 게시자 ID 가 같다.

### 2. 작업 브랜치를 main 에 병합 (1분)
`claude/tender-curie-bacbdt` → `main`. 개인정보 처리방침·지원 URL 이 `blob/main/docs/…` 라서
main 에 있어야 열린다. **심사에서 확인한다.**

### 3. TestFlight 로 실기기 확인 (30분)
새로 설치해서 확인한다. 자동으로는 확인하지 못했다.
- 첫 실행 직후 추적 허용 팝업이 뜨는지
- 보상형 광고: 결과 화면 "2배로 받기", 시간 종료 시 "+30초 더 싸우기"
- 전면 광고: 4번째 판부터 3판마다, 결과 화면을 떠날 때
- 배너 광고: 로비·강화 화면 아래에만 뜨고 버튼을 가리지 않는지, 전투에서는 사라지는지
- 설정 → 광고 제거 구매(샌드박스)와 구매 복원
- 노치·홈 인디케이터에 UI 가 가리지 않는지, 소리와 진동
- **새로 설치 → 추적 허용 팝업이 뜨는 화면 녹화**를 남겨 둔다. 다른 앱 심사에서 요구받은 적이 있다.

### 4. App Store Connect 웹에서만 되는 것 (15분)
https://appstoreconnect.apple.com → 용사를 잡아라
- **앱 개인정보 보호(App Privacy)** 설문: [store_listing.md](store_listing.md) 의 답변대로
  (기기 ID·광고 데이터·제품 상호작용·대략적인 위치 수집, 제3자 광고, 추적에 사용, 신원과 연결 안 됨)
- **비즈니스 → 유료 앱 계약·세금·은행 정보** (다른 앱에서 이미 했다면 생략)
- Claude 가 올린 설명·스크린샷·연령 등급 확인
- 심사 연락처가 비어 있다는 경고가 나오면 **앱 심사 정보**에 입력

### 5. 심사 제출
1~4 가 끝나고 실 광고 빌드가 TestFlight 에 올라간 뒤 Claude 에게 "심사 제출해줘".
(Actions → **App Store 출시 준비** → `submit` 켜고 실행해도 된다.)
심사는 보통 1~3일. 반려되면 사유를 Claude 에게 붙여 주면 대응한다.

## 정해진 것

- **영문 이름**: "Hunt the Hero: Reverse Horde" 로 확정 (2026-12-22). 부제는 "Reverse survivor: summon, hunt".
  ("Hunt the Hero: Reverse Survivor" 는 31자라 30자 제한을 넘고, "Hunt the Hero" 단독은 이미 쓰이고 있다.)
- **번들 ID** `com.huntbeforedawn.game` 은 출시 뒤 바꿀 수 없다.

## Claude 가 할 수 있는 것

- TestFlight 업로드(Actions 실행), 스토어 정보 재업로드(`[store]`), 심사 제출
- 스크린샷 다시 찍기(`node scripts/store_shots.cjs`), 문구·밸런스 수정, 반려 대응
