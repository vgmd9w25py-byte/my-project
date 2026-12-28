# Openline

경제 질문을 거래하기 전에 점검하는 리서치 화면. React + TypeScript + Vite. 이름은 임시입니다.

```sh
npm install
npm run dev      # 개발 서버
npm run data     # 클리블랜드 연은 자료를 받아 src/data/inflation.json 갱신
npm test         # 과거 기록 계산, 판정, 문구 검사
npm run markets  # Polymarket의 진행 중인 이벤트와 시세를 받아 public/markets/에 저장 (커밋 금지)
npm start        # 실시간 서버. http://127.0.0.1:4600, 체결은 data-private/fills.db
npm run build    # 타입 검사 후 dist/index.html 한 파일로 빌드
```

## 모의 투자 (개인 테스트용)
- `scripts/update-markets.mjs` → `build-markets.mjs`(목록과 상세 파일)
- `server/server.mjs` — 실시간 시세, 주문 순간의 시세로 체결, 결과 정산, SQLite 저장
- `src/trade.ts` — 수수료, 체결, 지갑 계산. 화면과 서버가 함께 씀
- `src/account.ts` — 체결 저장. 서버 → 페이지 데이터베이스 → 브라우저 순으로 있는 것을 씀
- `scripts/deadlines.mjs` — 적힌 종료일이 지난 이벤트의 실제 마감. 규칙을 읽고 확인한 것만 `REVIEWED`에 넣음
- `src/ended.ts` — 끝난 이벤트 판정. 목록 만들기, 화면, 듀엣 도구가 함께 씀
- `src/market.ts` — 목록과 시세. 서버가 있으면 실시간, 없으면 저장된 시세
- `scripts/duet.mjs` — 듀엣의 가상 투자를 지금 시세로 체결. 절차는 `DUET.md`, 화면은 `DuetPage.tsx`(목록)와 `DuetTrade.tsx`(기록 한 건). 읽기 전용, 별도 지갑
- 저장하는 것은 체결뿐입니다. 현금, 보유, 손익은 `replay`로 매번 계산합니다.

## 구조
- `src/questions.ts` — 질문 목록. 새 질문은 여기에 직접 써서 넣습니다
- `src/components/Home.tsx` — 메인. 대표 질문 → 최근 바뀐 추정치·곧 나올 결과 → 점검 가능 → 준비 중 순서
- `src/upcoming.ts` — 섹터 목록과, 담당이 아직 없는 질문(규칙과 일정만 표시)
- `src/stats.ts` — 공식 발표치와 추정치, 과거 기록 계산
- `src/check.ts` — 근거와 다섯 줄 점검의 확인됨/주의/모름 판정. AI 대화를 연결할 때 바꿀 곳
- `src/desk.ts` — `desk: true`인 질문의 확률 범위, 과거 성적, 이어지는 질문과 답. AI가 아니라 계산
- `src/components/Help.tsx` — 담당이 상황(고민 중/가격 있음/들고 있음)을 묻고 이끄는 창. `desk: true`인 질문에서 `Ticket` 대신 쓰임
- `src/components/Ticket.tsx` — 쪽·가격 입력 → 다섯 줄 → 결정 → 포지션 저장. 화면의 나머지와 `Draft`로만 이어짐
- `src/i18n.ts` — `t(영어, 한국어)`로 두 언어를 함께 적음. 한국어는 검토용

## 규칙
- 질문과 규칙 설명은 우리 말로 씁니다. 다른 서비스의 문장, 이름, 로고, 색을 옮기지 않습니다.
- 실제 주문이나 실제 돈을 다루지 않습니다. 투자는 가상 자금뿐입니다. 사거나 팔라고 말하지 않습니다.
- 확률은 `trackRecord`로 성적을 시험한 질문에만, 숫자 하나가 아닌 범위로, "실험 중" 표시와 함께 보여줍니다. 나머지는 "36개월 중 15개월"처럼 씁니다.
- 따로 읽는 정보(근거, 규칙)는 카드로, 비교하는 정보(차트, 결과 목록)는 넓게 보여줍니다.
- 우세한 쪽 근거와 반대 근거는 같은 크기로 보여줍니다.
- AI를 연결하기 전에는 화면에 AI라고 쓰지 않습니다. 연결한 뒤에도 확률은 `desk.ts`가 계산하고 AI는 설명만 합니다.
- 화면의 숫자는 저장된 자료에서 계산합니다. 자료가 없으면 "모름"으로 둡니다.
- 과거 비교에는 그 시점에 공개돼 있던 추정치만 씁니다.
- 거래소 시세는 개인 테스트에서만 씁니다. 약관을 확인하거나 허가를 받기 전에는 다른 사람에게 공개하지 않습니다.
- Kalshi 자료는 API로도 웹사이트로도 받지 않습니다. 데이터 약관이 소프트웨어 개발, 자동 수집, AI 활용을 서면 동의 없이 금지합니다(2026-12 확인).
- 체결과 평가에는 `clob.polymarket.com`의 호가창을 씁니다. 목록 API(gamma)는 최대 5분 전 답을 줄 수 있습니다. 시세의 `at`에는 받은 때가 아니라 만들어진 때를 적습니다.
- 저장된 체결은 고치지 않습니다. `src/audit.ts`가 이상을 찾으면 저장을 멈춥니다.
- 받은 거래소 자료는 커밋하지 않습니다.
- 거래소 이름은 가격의 출처로만, `src/venues.ts` 한 곳에 글자로 둡니다.
