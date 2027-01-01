# 서버 켜기 전 보안 준비 — 님이 콘솔에서 할 순서 (2027-01-01)

결론: 요금 폭탄을 막는 장치 3겹(예산 알림 + 예산 넘으면 결제 자동 끊기 + 우리 사이트 요청만 통과·횟수 제한)을 코드로 준비해 뒀어. 배포는 안 했어.
Blaze 전환, 카드 등록, 콘솔 설정, 배포 승인은 님이 직접 해. Claude는 비밀 키를 받지 않아.

## 막는 장치 3겹
| 겹 | 하는 일 | 코드 |
|---|---|---|
| 1. 예산 알림 | 월 예산의 50·90·100%에 메일 | 콘솔 설정만 |
| 2. 자동 끊기 | 예산 100%를 넘었다는 알림이 오면 이 프로젝트의 결제 연결을 끊음 → 모든 유료 기능이 즉시 멈춤 | guard.js killBilling |
| 3. 문지기 | App Check(우리 사이트에서 온 요청만), 사람마다 1분에 60번(사기·초대 10번, 결제 10번), 함수가 늘어나는 최대 수(1~5개) | guard.js appCheck · limit, index.js maxInstances |

자동 끊기의 대가: 결제가 끊기면 로그인 뒤 저장·결제 서버가 같이 멈춰 (사이트 화면은 계속 보임). Google 안내로는 결제를 끊으면 리소스가 바로 멈추고 일부는 복구가 안 될 수 있어. 그래서 예산은 "이걸 넘으면 공격이다" 싶은 금액으로 잡아.

## 님이 할 순서
1. **Blaze 전환**: Firebase 콘솔 → 프로젝트 modu-tarot → 왼쪽 아래 요금제(Spark) → Blaze → 결제 계정 만들기/연결 → 카드 등록
2. **예산 + 알림**: Google Cloud 콘솔 → 결제 → 예산 및 알림 → 예산 만들기
   - 범위: 프로젝트 modu-tarot / 금액: 월 10,000원 (처음엔 작게)
   - 알림 기준: 50% · 90% · 100% (실제 비용)
   - "Pub/Sub 주제에 연결" 켜고 새 주제 이름 **billing-budget**
3. **자동 끊기 권한**: Google Cloud 콘솔 → 결제 → 계정 관리 → 구성원 추가
   - 구성원: Cloud Functions가 쓰는 서비스 계정 (배포할 때 정확한 이름을 같이 확인)
   - 역할: 결제 계정 관리자 (Billing Account Administrator)
4. **App Check 등록**: Google Cloud 콘솔 → reCAPTCHA Enterprise → 키 만들기(웹, 도메인 hanbamtarot.com) → Firebase 콘솔 → App Check → 웹 앱에 reCAPTCHA Enterprise로 등록
   - 받은 사이트 키(공개돼도 되는 키)만 주면 config.js appCheckKey 에 넣을게
   - 처음엔 서버를 monitor(기록만)로 두고, 며칠 문제 없으면 enforce(막기)로 바꿔 (환경 값 APP_CHECK_MODE)
   - 켜면 로그인 기능이 뜰 때 Google reCAPTCHA 파일을 한 번 더 받아 (바깥 요청 1곳 늘어남)
5. **규칙 게시**: Firestore Database → 규칙 → server/firestore.rules 통째로 붙여 넣고 게시
   - 이번에 추가: sajuEnt(사주 풀이 이용권), rl(요청 횟수) — 둘 다 화면에서 못 씀, 서버만
6. **요청 횟수 칸 자동 정리(선택)**: Firestore → TTL → 컬렉션 rl, 필드 exp
7. **운영자 표시**: 환불 기능(refundOrder)은 운영자만 — 배포 때 님 계정에 admin 표시를 붙이는 순서를 같이 안내할게
8. **배포** (님 OK 후): 비밀 키는 `firebase functions:secrets:set` 로만, 채팅·코드에 쓰지 않음. 순서는 server/README.md

## 결제가 끊겼을 때 다시 켜는 법
1. 알림 메일 확인 → Cloud 콘솔 → 결제 → 보고서에서 어느 서비스가 썼는지 보기
2. 원인(App Check enforce, 횟수 제한 강화 등)을 먼저 막고
3. Google Cloud 콘솔 → 결제 → 내 프로젝트 → modu-tarot 에 결제 계정 다시 연결
4. 예산 금액을 필요하면 올리기

## 환불 규칙 (님 "1번으로 가")
- 쓴 만큼 빼고, 그 결제에서 남은 유료 달만 토스 부분 취소. 덱·꾸미기·사주 풀이·리딩에 쓴 달은 사용분이라 안 돌려주고, 얻은 것도 안 거둠
- 7일 안 수수료 0, 7일 지나면 10% (약관 그대로)
- 운영자는 토스 콘솔에서 직접 전액 취소하지 말고 refundOrder 로 (dryRun:true 로 먼저 금액 확인)

## 코드 위치 (브랜치 l4b-server, 배포 안 함)
- server/functions/guard.js: 예산 초과 끊기 · App Check · 횟수 제한
- server/functions/items.js: 달로 사기(가격 서버 재확인, 가진 것 0개) · 환불 계산
- 화면: auth.js(App Check 표 받기), dal.js·pay.js(서버 요청에 표 붙이기), config.js appCheckKey (비어 있으면 안 씀)
- 검사: `node server/functions/test-items.mjs` (18개) · `node server/functions/test-guard.mjs` (8개)

## 확인 불가
- 실제 Firebase에서 돌려 보기(배포 전이라 못 함), 서비스 계정 정확한 이름, reCAPTCHA Enterprise 무료 사용량·요금
