# 듀엣의 가상 투자 기록하기

듀엣은 자기 가상 지갑($10,000)으로 투자하고, 이용자는 페이지의 **투자내역 → 듀엣 투자**에서 봅니다. 이용자의 지갑과 섞이지 않습니다. 실제 주문은 없습니다.

체결 단가, 수수료, 계약 수는 직접 적지 않습니다. `scripts/duet.mjs`가 그 순간의 시세로 계산합니다.

1. 준비: `npm ci && npm run markets` (목록 `public/markets/index.json`과 상세 파일이 생깁니다. 커밋 금지)
2. 지금 기록 읽기: 페이지 데이터베이스의 `data/users/{내 id}/wallets/duet` 전체를 `[{"id","data"}]`로 `state.json`에 저장합니다. 처음이면 `[]`. `{내 id}`는 `db_whoami`로 확인합니다.
3. 주문 쓰기: `orders.json`

```json
[
  {
    "venue": "k", "market": "시장 티커(폴리마켓은 p와 숫자 번호)", "side": "yes", "budget": 200,
    "chance": 62,
    "reason": "이 확률로 본 이유와, 틀릴 수 있는 이유",
    "sources": [{ "title": "자료 이름", "url": "https://..." }],
    "model": "분석한 모델"
  },
  { "venue": "k", "market": "...", "side": "yes", "close": true, "reason": "정리하는 이유" }
]
```

   - `chance`는 고른 쪽(`side`)이 맞을 확률(%)이고, 투자하기 전에 정한 값이어야 합니다.
   - `side`는 그 시장 자체의 예/아니오입니다.
4. 체결: `node scripts/duet.mjs state.json orders.json > writes.json`. `refused`에 거절된 주문과 이유가 나옵니다.
5. 저장: `writes`의 문서를 바로, 모두 `data/users/{내 id}/wallets/{collection}/{id}`에 그대로 씁니다. 숫자를 고치지 않고, 결과가 나쁜 기록도 지우지 않습니다.
6. 현재가와 결과 갱신: 주문 없이 `node scripts/duet.mjs state.json`을 실행하고 5번처럼 저장합니다. 끝난 시장은 자동으로 확정됩니다.
