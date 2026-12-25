# 금콩 앱 — 스토어 등록 자료

App Store Connect·Google Play Console 칸에 그대로 옮겨 적을 글과 답이에요. 사이트 기능이 바뀌면 여기도 같이 고쳐요.
개인정보 처리방침 원문: https://www.kumkong.com/privacy (7번이 앱 항목)

## 공통 주소

| 칸 | 값 |
|---|---|
| 개인정보 처리방침 URL | https://www.kumkong.com/privacy |
| 지원 URL | https://www.kumkong.com/about (연락 이메일이 이 화면에 나와요) |
| 마케팅 URL | https://www.kumkong.com |
| 저작권 | 2026 금콩 (App Store는 © 기호를 자동으로 붙여요) |
| 가격 | 무료 · 앱 내 구입 없음 · 광고 없음 |
| 배포 국가 | 대한민국만 (유럽까지 열면 판매자 주소·전화번호 공개를 요구받을 수 있어요) |

## 스토어 글

**이름** (30자 이내): `금콩`
이미 쓰는 이름이라 막히면 `금콩 - 금융권 채용 캘린더`.

**부제** (App Store, 30자 이내): `금융공기업·은행 채용 일정 캘린더`

**간단한 설명** (Google Play, 80자 이내): `금융공기업·은행 채용 일정과 필기 후기를 한곳에서, 새 공고는 알림으로`

**홍보 문구** (App Store, 170자 이내, 심사 없이 바꿀 수 있어요):
```
서류 마감부터 필기·면접·발표까지, 금융공기업·공공기관·은행 채용 일정을 한 달력에서 보세요. 관심 기관을 고르면 새 공고와 다가오는 일정을 알림으로 알려 드려요.
```

**설명** (4000자 이내, 두 스토어 같이):
```
금콩은 금융공기업·공공기관·은행 채용 일정을 한 달력에 모은 앱이에요.
서류 마감, 필기, 면접, 발표 날짜를 기관마다 찾아다니지 않아도 돼요.

■ 채용 캘린더
기관별 서류 마감·필기·1차 면접·2차 면접·발표를 색으로 나눠 한 달력에 보여 드려요. 공고문과 기관 공식 자료로 확인한 일정만 확정으로 표시하고, 아직 공고 전인 일정은 '예상'으로 따로 표시해요.

■ 새 공고·일정 알림
관심 기관만, 또는 금융공기업·시중은행 같은 기관 종류를 골라 알림을 받을 수 있어요.
· 새 공고가 올라오면 알려 드려요.
· 서류 마감·필기·면접·발표 전날과 당일 아침에 알려 드려요.
· 필기 당일 오후에는 후기를 남길 수 있게 알려 드려요.

■ 기관 정보
기관마다 전형 일정, 필기 구성, 모집 직렬, 자기소개서 항목, 경쟁률을 한 화면에 정리했어요.

■ 필기 후기
시험을 본 사람들이 남긴 체감 난이도와 출제 경향을 모아 보여 드려요. 문제 원문은 올리지 않고, 경향과 난이도만 나눠요.

■ 시사 뉴스
아침에는 금융·경제 뉴스를 쉽게 풀어 쓴 금콩 브리핑을, 점심에는 그 뉴스로 만든 필기형 문제 3개를 받아 보세요.

■ 콩밭
같은 길을 준비하는 사람들과 익명으로 이야기하는 게시판이에요. 신고와 차단 기능이 있고, 운영 규칙에 어긋나는 글은 숨기거나 지워요.

회원가입 없이 바로 쓸 수 있어요.
```

**키워드** (App Store, **100자** 이내 — 안내문에는 100바이트라고 나오지만 실제 입력 칸은 글자 수로 세요(12-25 확인). 쉼표로만 나누고, 부제와 겹치는 말·다른 서비스 이름은 넣지 않아요):
```
공기업,공공기관,NCS,필기시험,필기후기,서류마감,면접,취업,취준,경제뉴스
```

**카테고리**: 비즈니스 (App Store 보조 카테고리: 뉴스)

## 화면 캡처 (아이폰에서 찍기)

다듬은 파일 (2026-12-25 Apple 안내 기준, 크기마다 1~10장):
- `mobile/store/screenshots/medium/` — 1179×2556, 'Dynamic Island 기능이 있는 iPhone(중형 디스플레이)' 칸. **이 크기가 필수예요.**
- `mobile/store/screenshots/` — 1290×2796, 'Dynamic Island 기능이 있는 iPhone(대형 디스플레이)' 칸.

아이패드는 지원하지 않아서(`supportsTablet: false`) 아이패드 사진은 필요 없어요. 다른 크기로 찍어도 맞춰서 다듬을 수 있어요. 이 순서로 찍어요.
1. 홈 (오늘의 브리핑 · 관심 기관 · 임박한 일정)
2. 캘린더 (일정이 많은 달)
3. 기관 정보 (필기 과목이 보이는 기관)
4. 알림 설정 (새 공고 · 기관 종류 고르기)
5. 브리핑 화면
6. 필기 후기 (후기가 많은 시험)

## App Store Connect — 앱 개인정보 (개인정보 보호 라벨)

'데이터를 수집합니까?' → **예**. 일곱 가지 모두 **추적에 사용 안 함**.

| 데이터 종류 | 쓰는 곳 | 신원에 연결 | 무엇 |
|---|---|---|---|
| 연락처 정보 → 이메일 주소 | 앱 기능 | **예** | 제보 창의 '답변 받을 이메일(선택)' |
| 사용자 콘텐츠 → 고객 지원 | 앱 기능 | **예** | 제보 창에 적은 내용·첨부 (이메일과 함께 저장될 수 있어요) |
| 사용자 콘텐츠 → 사진 또는 비디오 | 앱 기능 | 아니요 | 콩밭 글에 첨부한 사진 |
| 사용자 콘텐츠 → 기타 사용자 콘텐츠 | 앱 기능 | 아니요 | 콩밭 글·댓글, 필기 후기, 시험 날 톡 |
| 식별자 → 사용자 ID | 앱 기능 | 아니요 | 콩밭 닉네임 (Apple 예시의 '대화명') |
| 식별자 → 기기 ID | 앱 기능 | 아니요 | 알림을 보낼 푸시 토큰 (알림을 켠 경우만) |
| 사용 데이터 → 제품 상호 작용 | 분석 | 아니요 | 앱 안의 사이트 화면에서 남는 방문 통계 (무작위 ID) |

제보 창은 앱의 기관 화면 → '응시자 톡·콩밭 글 보기' → '정보 제보하기'로 열려요. 푸시 토큰을 기기 ID로 넣는 건 넉넉하게 잡은 답이에요(적게 적는 것보다 안전해요). 위치·전화번호·이름·결제·건강 정보는 받지 않아요. 받는 정보가 바뀌면 이 표, App Store Connect의 답, 처리방침 7번을 같이 고쳐요.

## App Store Connect — 연령 등급 설문

설문 답에 따라 등급이 자동으로 정해져요. 금콩에 해당하는 답만 적었어요(나머지는 모두 '없음').
- 사용자 제작 콘텐츠: **예** (콩밭·필기 후기)
- 소셜 미디어: **예** (콩밭 — 글 목록에서 조회·댓글·추천으로 반응하는 게시판이라 Apple 정의에 들어가요. 이 답으로 13+가 돼요)
- 13세 미만 사용자의 소셜 미디어 비활성화: 아니요
- 메시지 및 채팅: **예** (필기 후기 화면의 시험 날 톡, 익명 · 공개 게시도 여기에 들어가요)
- 유해 콘텐츠 차단·나이 확인·위치 공유: 아니요
- 광고: 아니요
- 제한 없는 웹 접근: 아니요 (앱 안에서는 금콩 화면만 열고, 바깥 링크는 그 링크 하나만 따로 브라우저 창으로 열어요)
- 폭력·성적 내용·도박·약물 등: 없음

## App Store Connect — 기타 항목

- 수출 규정(암호화): 표준 HTTPS만 써요. `app.json` 에 `ITSAppUsesNonExemptEncryption: false` 가 들어 있어 묻지 않아요.
- 콘텐츠 권한: 제3자 콘텐츠 **있음** — 기관 채용 공고 정보와 뉴스를 요약해 원문 링크를 달아요. 요약문은 금콩이 직접 써요.
- 로그인 정보: 필요 없음 (로그인이 없는 앱) — '로그인 필요' 체크를 꺼요.
- 버전: `1.0.0` (빌드와 같은 번호).
- 디지털 서비스법(EU): 새 앱을 낼 때 유럽에 내지 않아도 거래자인지 물어요. Apple 안내로는 유럽 App Store에 내지 않으면 거래자로 활동하지 않는 것으로 봐요(한국만 배포).

## 심사 메모 (App Review Information → 메모, 영어로)

```
Kumkong is a free hiring-calendar app for people applying to Korean financial public enterprises, public institutions and banks. No account or sign-in is needed, so there is no demo account.

Native screens: Home, Calendar, company details, exam reviews list, daily news briefing, and notification settings (Settings > 알림). Push notifications are optional and only used for alerts the user picks (new job postings, schedule reminders, exam-day review prompts, daily briefing). They are requested when the user first stars a company or turns alerts on.

User-generated content (community board "콩밭", exam reviews and exam-day chat) is shown from our website inside the app:
- Users must agree to the community rules (in-app, before first entry). Rules: https://www.kumkong.com/board/policy
- Every post, comment and review has a Report button; content with 5 reports is hidden automatically and reviewed by the operator.
- In the app, a Block button sits next to Report; the blocked author's posts and comments are hidden immediately on that device.
- Profanity and hate words are filtered automatically, and repeat offenders can be banned by the operator.
- Contact: the email on https://www.kumkong.com/about

The app shows no ads and has no in-app purchases.
```

## Google Play Console

- 앱 이름·간단한 설명·자세한 설명: 위 '스토어 글'과 같이.
- 카테고리: 비즈니스 · 연락처 이메일: 사이트와 같은 연락 이메일 · 개인정보처리방침: 위 주소.
- 앱 액세스: 로그인 없이 모든 기능 사용 가능.
- 광고: 없음.
- 타겟층: 18세 이상 (취업 준비생 대상 — 아동 대상 정책을 피하려면 13세 미만을 넣지 않아요).
- 콘텐츠 등급 설문(IARC): 사용자 간 소통 **예**, 사용자 제작 콘텐츠 공유 **예**, 위치 공유 아니요, 디지털 상품 구매 아니요.
- 데이터 보안:
  - 수집: 이메일 주소(제보 답변용, 선택, 앱 기능) · 사용자 ID(콩밭 닉네임, 앱 기능) · 기기 또는 기타 ID(푸시 토큰, 앱 기능) · 사진(앱 기능) · 기타 사용자 제작 콘텐츠(글·후기·제보, 앱 기능) · 앱 상호작용(분석)
  - 공유(제3자에게 넘김): 없음 — 알림 전달 서비스(Expo·Google)는 '서비스 제공업체'라 공유로 치지 않아요
  - 전송 중 암호화: 예 · 계정이 없어 계정 삭제 항목은 해당 없음. 알림을 끄면 서버의 기기 정보가 지워져요.
- 개인 계정은 출시 전에 비공개 테스트를 **테스터 12명 이상, 14일 연속**으로 해야 정식 출시를 신청할 수 있어요. 신청할 때 테스터 의견을 정리해서 적고, 검토는 보통 7일 안에 끝난다고 해요(구글 도움말 14151465, 2026-12-25 확인).
- 새 개인 계정은 **실제 안드로이드 폰(안드로이드 10 이상, 루팅 안 한 것)** 에 Play Console 앱을 깔아 기기 확인을 해야 해요(도움말 14316361). 가입비는 25달러 한 번이고 신분증 확인이 있을 수 있어요.
- 스토어에는 실명·국가·개발자 이메일이 보여요. 앱에서 돈을 벌면(광고 포함) 주소도 보여요(도움말 13628312).
- 그림: 아이콘 512×512 PNG, 대표 그림 1024×500(투명 없음), 폰 사진 2~8장(긴 쪽이 짧은 쪽의 2.3배 이하). 아이폰 화면 말고 안드로이드 화면으로 찍어요(도움말 9866151).
- 안드로이드 알림에는 Firebase 프로젝트의 FCM 서비스 계정 키가 필요해요 (`eas credentials` 로 Expo에 올려요).

## 출시 빌드 (아이폰)

PowerShell 에서 `mobile` 폴더로 가서 차례로 (애플 로그인·문자 인증만 직접):
1. `npx.cmd --yes eas-cli@latest build --platform ios --profile production`
2. `npx.cmd --yes eas-cli@latest submit --platform ios --latest` — App Store Connect 에 앱이 없으면 만들어 주고, 빌드를 TestFlight 에 올려요.
3. App Store Connect 에서 위 칸을 채우고, 빌드를 고르고, '심사에 추가' → '제출 초안' → '심사를 위해 제출'.
