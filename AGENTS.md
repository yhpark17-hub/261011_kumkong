<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 금콩 작업 수칙

금콩은 금융공기업·공공기관·은행 채용 일정(서류 마감·필기·면접·발표)을 한 달력에 모은 사이트입니다. 매거진(데일리 브리핑 아침판·점심 3문제, 한 주 경제 몰아보기, 금융 블로그), 필기 후기, 콩밭 게시판도 있습니다.
Next.js 16(App Router) + Tailwind v4 · DB는 Turso · `main` 에 푸시하면 Vercel 이 곧바로 배포합니다. `mobile/` 은 따로 도는 Expo 앱입니다(`mobile/AGENTS.md`).

클라우드 자동 루틴(점검·브리핑)은 `scripts/automation/ROUTINE.md` 를 따릅니다. 이 문서와 어긋나면 ROUTINE.md 가 우선입니다.

잡알리오의 새 신입 공고는 서버가 매시간 찾아 승인 없이 바로 올립니다(2026-12-25부터). 훑기는 `src/lib/server/alio-scan.ts`, 가려내는 규칙은 `scripts/lib/alio-core.mjs`, 끄고 켜기는 운영자 화면 'AI 검토 제안'(`/admin/proposals`)에 있습니다. 접수 기간까지만 자동이고 필기·면접 날짜는 루틴이 공고문을 읽어 채웁니다.
잡알리오에 안 나오는 은행·공제회·협회·지방공기업은 같은 시각에 각 기관 채용 게시판의 새 글을 읽습니다(`src/lib/server/board-scan.ts`, 게시판 목록 `scripts/lib/board-core.mjs`). 확인 시간은 한국 시간 오전 8시~저녁 6시입니다(`vercel.json`).
새 공고·일정 수정·새 기관은 운영자에게 묻지 않고 바로 올립니다(운영자 지시 2026-12-25). 점검 루틴이 올린 것은 `src/lib/server/proposal-apply.ts` 가 곧바로 커밋하고, 대화형 작업에서도 원문 대조(`fact-checker`)를 마치면 바로 푸시합니다. 확신이 낮거나 근거 링크가 없는 것, 로고를 못 찾은 새 기관만 운영자 화면에 남깁니다.
콩밭·댓글·톡·후기의 광고 막기는 `src/lib/spam-rules.ts`(글자 규칙)와 `src/lib/server/spam.ts`(자동 등록·해외 접속·도배)에 있습니다. 확실한 광고는 막고, 애매한 글은 지우지 않고 '확인 대기'(status 숨김 + `hold` 까닭)로 받아 운영자가 공개하거나 지웁니다. 규칙에 말을 더할 때는 준비생이 실제로 쓰는 말(보증 제한 업종, 금융사기 예방, 환전 업무)이 걸리지 않는지 함께 봅니다.

## 1. 사실 — 날짜·숫자를 지어내지 않습니다

- 모르는 값은 비워 둡니다(`null` → 화면에 "확인 중"). 지난 회차 정보는 '예상'·'지난해' 표시를 붙입니다.
- 일정은 공고문 원문·기관 공식 홈페이지·잡알리오·보도자료로 직접 확인한 것만 씁니다. 블로그·카페·커뮤니티는 단서일 뿐 근거가 아닙니다.
- "11월 초 예정"처럼 정확한 날이 없으면 `events` 가 아니라 `note` 에 문장으로 남깁니다.
- 자소설닷컴 같은 곳은 시간이 UTC 로 보일 때가 있습니다. 공식 공고의 한국 시간으로 다시 확인합니다.
- 운영자가 준 브리프·제보·요약도 틀릴 수 있습니다. 숫자는 늘 원문과 다시 맞춰 봅니다.
- 날짜·숫자가 많은 글(브리핑, 한 주 경제 몰아보기, 블로그, 일정 데이터)은 올리기 전에 `fact-checker` 에이전트로 원문 대조를 받습니다(7번).

## 2. 공개 저장소 — 개인 정보·저작권

- 저장소와 사이트는 공개입니다. 운영자 개인 정보(이름·직장·신원)를 글·코드·주석·커밋 메시지에 쓰지 않습니다.
- `.env*` 파일(비밀값)은 읽지도, 스테이징하지도 않습니다(`.env.example` 만 예외). 커밋 전에 스테이징한 파일에 토큰이 없는지 봅니다.
- 기사 문장을 그대로 옮기지 않고 요약합니다. 인용은 꼭 필요할 때 한 문장만.
- 언론사 사진, 다른 매체의 캐릭터·로고는 쓰지 않습니다. 사진은 PD·CC0·CC BY·공공누리 제1유형만 쓰고 출처를 남기며, 내려받기 전에 운영자에게 묻습니다.

## 3. 글쓰기

- 정보 제공형으로 씁니다. 작성자 본인 경험이나 "저도…" 같은 1인칭 일화는 넣지 않습니다(브리프에 '작성자 경험' 칸이 있어도 건너뜁니다).
- 금융을 잘 모르는 사람이 처음부터 끝까지 따라올 수 있게, 이어지는 문장으로 씁니다. 메모 조각이나 "의원: 발언" 나열 대신 상황 → 돈의 흐름 → 의미 순서로 풀고, 전문 용어는 처음 나오는 자리에서 짧게 풀어 줍니다. 이 원칙이 브리프의 "짧은 문장" 지시보다 우선입니다.
- 브리핑·몰아보기는 '~해요' 말투로, 과장·추측 표현 없이 씁니다.
- 장문(요약·본문)은 양쪽 맞춤 `ko-justify` 유틸리티를 씁니다(그냥 `text-align: justify` 는 휴대폰에서 틈이 벌어집니다).

## 4. 화면 — '보라 금콩' (2026-11-15 6차 시안 A)

- 기준은 `src/app/globals.css` 의 토큰입니다: 10월 처음 금콩의 보라 `--primary`(#533afd)·루비·마젠타·셔벗 주황·라벤더, 남색 글자 `--ink`, 아주 옅은 회청색 `bg-page`, 둥근 흰 카드 `card`(20px · 1px 선 · `shadow-level-1` 옅은 보랏빛 그림자), 알약 `btn`·`tag`, 보라 강조 글자 `text-brand-text`, 큰 제목은 프리텐다드 ExtraBold.
- 그림은 글의 얼굴(썸네일)과 브리핑·블로그 화면 안에서만 씁니다. 사이트의 틀에는 그림 대신 색 번짐만 씁니다(`components/layout/MeshGlow`: 홈 첫 칸 `HeroMesh`, 화면 머리 `HeaderGlow`). 화면 머리는 `components/layout/PageHeader` 를 씁니다.
- 주아체(Jua)는 브리핑 화면 안에서만 `jua.className` 으로 씁니다. 사이트 제목에는 쓰지 않습니다.
- 홈은 색 번짐 위 첫 칸(소개 · 기관 검색 · 반투명 흰 판의 '곧 다가오는 마감·필기') → 금콩 매거진 그림 카드 한 줄 → 필기 후기 | 콩밭(옅은 회청색 둥근 바탕 목록) 입니다. 홈에는 달력을 두지 않습니다(채용 캘린더에만).
- 상자 안에 상자를 겹치지 않습니다. 보라 그라데이션 판(`card-featured`)은 숫자를 크게 보여 주는 곳에만 씁니다.
- 일정 색: 서류 루비 · 필기 보라 · 1차 면접 자두 · 2차 면접 갈색 · 발표 남색. 달력의 지난 날은 `bg-past` 음영.
- 후기 참여 수는 `reviews/ParticipantCount` 로 — 20명부터 옅은 루비, 50명부터 루비 알약 + 불꽃.
- 휴대폰이 주 유입입니다. 휴대폰에서는 옆으로 넘기는 카드, 짧은 목록, 큰 터치 영역을 먼저 생각합니다.
- 루트의 `DESIGN.md` 는 개편 전(10월) 문서라 지금 디자인과 다릅니다. 따르지 않습니다.
- 기관 로고는 빠짐없이 있어야 합니다. 공공기관 281곳의 이름·소개·공식 로고를 `src/data/generated/directory.json` 과 `public/logos` 에 미리 넣어 뒀으니 새 기관은 그 `id` 를 씁니다. 명부에 없는 기관은 공식 누리집 CI 이미지로 만들어 함께 올립니다.
- 사이트 로고는 '어긋난 콩'(2026-12-20)입니다 — 먹색 선으로 그린 콩과 왼쪽 아래로 비켜난 노란 면, 옆에 '금콩' 글자. 좌표와 색은 `src/lib/logo-mark.json` 한 곳에 두고 `components/ui.tsx` 의 Logo·공유 썸네일 이름표·앱 아이콘이 함께 씁니다. 사이트에서는 바탕 없이 콩만(어두운 화면에서는 선이 크림색), 앱 아이콘은 크림 바탕, 파비콘(`src/app/icon.svg`)은 콩을 키우고 선을 굵게 한 작은 그림용입니다. 좌표를 바꾸면 `mobile/scripts/make-icons.mjs` 를 다시 돌립니다. 얼굴이 있는 콩이(`KongMascot`)는 브리핑·썸네일 그림 속 캐릭터로만 씁니다.
- Tailwind 테마가 기본 색을 지워 두었으니 `text-white`/`bg-white` 대신 `text-on-primary`/`bg-canvas` 를 씁니다.
- 그린 썸네일이 들어가는 칸은 40:21 비율로 둡니다(16:9 로 하면 잘립니다).

## 5. 썸네일·그림

- 모든 글에 주제에 맞는 썸네일이 있어야 하고, 글마다 구성이 달라야 합니다(아이콘 자리표시 금지).
- 브리핑 그림은 매일 새로 그립니다. 미리 그려 둔 세트를 돌려쓰지 않습니다.
- 아침판 공유 썸네일은 헤드라인 뉴스를 비유 없이 그 장면 그대로 그립니다(그림만 보고 주제를 맞힐 수 있게).
- 그림 속 숫자·인용은 그 판 글에 글자 그대로 있어야 합니다. 실존 인물을 희화화하지 않습니다.

## 6. 작업 흐름 (대화형 작업)

- 고친 뒤 `npm run check`(타입 검사 + eslint)를 돌립니다. 화면이 바뀌면 미리보기(`.claude/launch.json` 의 `kumkong-dev`)로 직접 확인합니다.
- 로컬 DB(`.env.local`)는 오래된 사본입니다. 데이터에 기대는 화면은 운영 사이트(https://www.kumkong.com — 옛 주소 kumkong.vercel.app 은 넘어가요. 이사 스위치는 `src/lib/site-move.ts` 의 MOVE_ACTIVE)에서 확인합니다.
- 검증이 끝난 작업은 묻지 않고 커밋(한국어 메시지)하고 `git push origin main` 합니다.
- `.claude/launch.json` 에 임시로 넣은 항목은 커밋 전에 되돌립니다.
- `mobile/scripts/sync-shared.mjs` 가 앱으로 복사하는 `src/lib` 파일을 고쳤으면 그 스크립트를 다시 돌립니다.

## 7. 하네스 — 자동 검사와 검증 에이전트

- **훅** (`.claude/settings.json` → `scripts/hooks/guard.mjs`): `git commit` 직전과 작업을 끝내려 할 때, 바뀐 코드 파일이 있으면 타입 검사와 eslint 를 돌리고 실패하면 막습니다. 막히면 오류를 고칩니다. `--no-verify` 같은 우회는 쓰지 않습니다. 손으로 돌리려면 `node scripts/hooks/guard.mjs`.
- **`fact-checker`** (`.claude/agents/`): 초안의 날짜·숫자·이름·인용을 원문 링크와 하나씩 대조합니다. 읽기·웹 검색만 하고 파일은 고치지 않습니다.
- **`quiz-solver`**: 정답을 모르는 채로 문제를 풀어, 정답이 하나뿐인지 확인합니다(점심 3문제).
- 검증 에이전트에게는 재료(초안 파일 경로, 원문 주소)만 넘기고 내 결론은 넘기지 않습니다. 쓴 쪽의 판단을 미리 들으면 검증이 그 판단을 따라갑니다.
