# 듀엣의 가상 투자 기록하기

듀엣은 자기 가상 지갑($10,000)으로 투자하고, 이용자는 페이지의 **투자내역 → 듀엣 투자**에서 봅니다. 이용자의 지갑과 섞이지 않습니다. 실제 주문은 없습니다.

체결 단가, 수수료, 계약 수는 직접 적지 않습니다. `scripts/duet.mjs`가 그 순간의 시세로 계산합니다.

1. 준비: Node 22.18 이상에서 `npm run markets`(설치할 패키지 없음) (목록 `public/markets/index.json`과 상세 파일이 생깁니다. 커밋 금지)
2. 지금 기록 읽기: 페이지 데이터베이스의 `data/users/{내 id}/wallets/duet` 전체를 `[{"id","data"}]`로 `state.json`에 저장합니다. 처음이면 `[]`. `{내 id}`는 `db_whoami`로 확인합니다.
3. 주문 쓰기: `orders.json`

```json
[
  {
    "market": "Polymarket 시장 번호", "side": "yes", "budget": 200,
    "chance": 62,
    "reason": "이 확률로 본 이유와, 틀릴 수 있는 이유",
    "sources": [{ "title": "자료 이름", "url": "https://..." }],
    "model": "분석한 모델"
  },
  { "market": "...", "side": "yes", "close": true, "reason": "정리하는 이유" }
]
```

   - `chance`는 고른 쪽(`side`)이 맞을 확률(%)이고, 투자하기 전에 정한 값이어야 합니다.
   - `limit`(선택)은 낼 수 있는 가장 비싼 단가(¢)입니다. 이보다 비싼 호가는 사지 않고, 물량이 모자라면 산 만큼만 기록합니다.
   - `reason`은 대시보드에 바로 보입니다. 두세 문장으로 짧게 씁니다.
   - `side`는 그 시장 자체의 예/아니오입니다.
4. 체결: `node scripts/duet.mjs state.json orders.json > writes.json`. `refused`에 거절된 주문과 이유가 나옵니다.
5. 저장: `writes`의 문서를 바로, 모두 `data/users/{내 id}/wallets/{collection}/{id}`에 그대로 씁니다. 숫자를 고치지 않고, 결과가 나쁜 기록도 지우지 않습니다.
6. 현재가와 결과 갱신: 주문 없이 `node scripts/duet.mjs state.json`을 실행하고 5번처럼 저장합니다. 끝난 시장은 자동으로 확정됩니다.

## 매시간 시세 저장

1. `db_list`(as_file, limit 1000)로 `wallets/duet`, `data/users/{내 id}`, `wallets/duet-check`를 읽습니다. `nextCursor`가 있으면 끝까지 읽어 한 파일로 합칩니다.
2. `node scripts/keep.mjs OUT duet.txt mine.txt check.txt`. `ok: false`면 **아무것도 저장하지 않고** 이유를 이용자에게 알립니다. 기록을 고쳐서 통과시키지 않습니다.
3. 나온 `files`를 한 번의 `db_write_files`로 저장합니다. `path` 앞에 `data/users/{내 id}/`를 붙이고 `ifVersion`이 있으면 그대로 넣습니다. 한 번에 저장되거나 하나도 저장되지 않습니다. 거절되면 1번부터 다시 합니다.
4. 같은 모음과 `wallets/duet-prices`를 다시 읽어 `node scripts/keep.mjs --verify OUT duet.txt mine.txt check.txt prices.txt`로 비교합니다.

`duet-check/latest`에는 듀엣 기록마다 지문이 있어, 지난 기록이 바뀌거나 사라지면 다음 저장이 멈춥니다. 이용자가 직접 지우라고 한 기록만 `REMOVED=기록번호`를 붙여 한 번 실행합니다. 지운 번호는 `removed`에 남습니다.

## Polymarket만 씁니다

Kalshi는 약관 때문에 API도 웹사이트 수집도 하지 않습니다. 필요한 접속은 `gamma-api.polymarket.com`(목록, 규칙, 결과)과 `clob.polymarket.com`(지금 호가, 읽기만)입니다. 목록 API의 단가는 최대 5분 전 것일 수 있어 체결에는 쓰지 않습니다. 클라우드 세션에서는 앞에 `NODE_USE_ENV_PROXY=1`을 붙입니다.

## 무엇에 투자하고 무엇으로 배우는지

- **투자는 지금 진행 중인 이벤트에만** 합니다. 도구도 끝난 이벤트와 닫힌 시장, 오래된 시세의 주문을 거절합니다.
- **끝난 이벤트는 학습에만** 씁니다. 과거 이벤트로 연습한 결과를 `duet`이나 `duet-prices`에 넣지 않습니다. 대시보드의 수익률에는 실시간으로 한 투자만 들어갑니다.
- 학습할 때는 결과가 나오기 전에 공개돼 있던 자료만 보고 확률을 먼저 적은 뒤, 결과와 비교합니다. 결과를 이미 아는 이벤트의 성적은 실력으로 세지 않습니다.
- 배운 점은 `data/users/{내 id}/wallets/duet-study/{id}`에 `{at, lesson, basis}`로 남기고, 다음 투자 전에 읽습니다. `basis`에는 어떤 이벤트 몇 건에서 나온 것인지 적습니다.
- 투자 전에는 `npm run markets`로 목록을 새로 받습니다.
- 적힌 종료일이 지나도 선택지나 규칙의 실제 마감이 남았으면 진행 중으로 봅니다. 기준은 `scripts/deadlines.mjs`에 있습니다. 마감을 확인할 수 없는 이벤트는 목록에 넣지 않습니다.
