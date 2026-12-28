# 실시간 서버 올리기

본인만 쓰는 테스트 서버입니다. 실제 주문은 보내지 않습니다.

```sh
cd openline
npm ci
npm run build
HOST=0.0.0.0 PORT=8080 ACCESS_KEY=... DB=/계속-남는-경로/fills.db node server/server.mjs
```

- Node 22.18 이상, 프로세스 하나로 항상 켜 둡니다. 여러 개로 늘리면 안 됩니다(SQLite).
- `ACCESS_KEY`(12자 이상)는 호스팅의 비밀값 설정에만 넣습니다. 코드, 저장소, 대화에 적지 않습니다.
- `DB`는 다시 배포해도 지워지지 않는 디스크에 둡니다.
- 처음 켜면 이벤트를 모으는 데 1~2분 걸리고, 그 뒤 10분마다 새로 받습니다. 메모리는 2GB를 권합니다.
- 나가는 연결: `api.elections.kalshi.com`, `gamma-api.polymarket.com`
- HTTPS 주소로만 엽니다. 상태 확인은 `/healthz`.
- 주소를 다른 사람에게 공유하지 않습니다. 시세 이용 약관을 아직 확인하지 않았습니다.
