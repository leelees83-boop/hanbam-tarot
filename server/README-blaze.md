# Blaze 요금제 전환 · 예산 알림 · 서버 달 확인 켜기 (2027-01-01 L4-B, 님이 직접 하는 단계)

결론: 서버 코드는 준비돼 있고(배포 안 함), 님이 ① Blaze 전환 ② 예산 알림 ③ 규칙 게시까지 하면 내가 배포 명령 순서를 같이 볼게.
Blaze 전환·결제 수단 등록·배포는 Claude가 하지 않아.

## 왜 필요한가
- 달파편 잔액·구매 기록·사주 유료 풀이 이용권을 서버(Cloud Functions)에서 확인해야 화면 숫자를 고쳐도 안 뚫림.
- Cloud Functions 배포는 무료(Spark) 요금제에서는 안 되고 Blaze(쓴 만큼 내는 요금제)가 있어야 함. 카카오·네이버 로그인, 아침 7시 푸시 서버도 같음.
- Blaze에도 무료 사용량이 있고 넘은 만큼만 청구됨. 정확한 무료 한도는 Firebase 요금 안내 페이지 기준(여기서는 확인 불가로 둠).

## 1. Blaze 전환 (Firebase 콘솔, 님)
1. Firebase 콘솔 → 프로젝트 modu-tarot → 왼쪽 아래 요금제 표시(Spark) 누르기
2. Blaze 선택 → 결제 계정 만들기 또는 연결 → 카드 등록
3. 전환 화면에서 예산 금액을 묻으면 낮게(예: 월 1만 원) 적기

## 2. 예산 알림 (Google Cloud 콘솔, 님) — 꼭
1. Google Cloud 콘솔 → 결제 → 예산 및 알림 → 예산 만들기
2. 범위: 프로젝트 modu-tarot / 금액: 월 10,000원(처음엔 작게)
3. 알림: 50% · 90% · 100% 에 메일
4. 주의: 예산 알림은 "알려 주기만" 하고 자동으로 멈추지는 않음. 알림 메일 오면 나한테 말해 줘.

## 3. 규칙 게시 (Firebase 콘솔, 님)
- Firestore Database → 규칙 → server/firestore.rules 통째로 붙여 넣고 게시
- 이번에 추가된 것: sajuEnt/{uid} (한밤사주 유료 풀이 이용권, 본인 읽기만, 쓰기는 서버만)

## 4. 배포 (님 OK 후, 순서는 server/README.md)
- 비밀 키는 `firebase functions:secrets:set` 로만. 채팅·코드에 쓰지 않음
- 배포 전 `node server/functions/sync.js` 가 catalog.js · dalcore.js · 사주 가격표(saju-prices.json)를 복사
- 배포 뒤 config.js 의 dalApi 주소를 채우면 화면이 서버 모드로 바뀜(그 전까지는 지금처럼 기기 저장)

## 이번 시안에서 바뀐 서버 코드 (브랜치 l4b-server)
- dalApi spend_item: 화면이 부르던 상점 구매가 서버에 없었음 → 추가. 가격은 서버 표(catalog.js dalPrice · saju-products.js)에서 다시 읽고, 이미 가진 건 0개, 유료 달에서만 차감
- dalApi saju_ent: 다른 기기에서 로그인해도 연 사주 풀이를 다시 안 받게 내 열쇠 목록
- 사주 풀이 구매 때 생년월일 원문은 안 보내고 SHA-256 열쇠만 보냄
- 검사: node server/functions/test-items.mjs (13개)

## 환불 규칙 (2027-01-01 님 "1번으로 가")
- 쓴 만큼 빼고, 그 결제에서 남은 유료 달만 토스 부분 취소. 덱·꾸미기·사주 풀이를 얻는 데 쓴 달과 리딩에 쓴 달은 사용분이라 안 돌려주고, 얻은 것도 안 거둠
- 7일 안 수수료 0, 7일 지나면 10% (약관 그대로)
- 운영자는 토스 콘솔에서 직접 전액 취소하지 말고 refundOrder 로 (dryRun:true 로 먼저 금액 확인)
- refundOrder 는 운영자 계정만: 님 계정에 커스텀 클레임 admin=true 를 한 번 붙여야 함 (배포 때 같이 안내)
- 토스 콘솔에서 남은 달보다 많이 취소되면 기록에 overRefund 표시가 남음
- 검사: test-items.mjs 환불 5개 포함 18개
