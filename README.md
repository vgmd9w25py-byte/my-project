# my-project

미국 상장사의 이해관계자 지분과 분기 실적을 SEC 공시로 추적합니다. Python 3 표준 라이브러리만 씁니다.

```sh
python3 -m tracker.revenue 1321655   # 분기 매출, 전 분기·전년 대비 (회사 번호 또는 티커)
SEC_USER_AGENT="이름 이메일" python3 -m tracker PLTR 80   # 이해관계자별 매도·잔여·평단
python3 -m tests.test_ledger && python3 -m tests.test_revenue
```

- `www.sec.gov`는 연락처가 없는 자동 접속을 거절합니다. 티커 검색과 이해관계자 추적에는 `SEC_USER_AGENT`가 필요합니다.
- 평단은 공시된 장내 매수와 옵션 행사 가격으로만 계산합니다. `cost_coverage`는 잔여 지분 중 가격이 공시된 비율입니다.
- 이해관계자 추적은 예시 데이터로만 테스트했고, 실제 공시로는 아직 확인하지 않았습니다.

## 아이폰 앱
`app/index.html` — 클로드에서 여는 USAR 추적 앱. 목표 달성, 큰손 매도, 수급, 공매도, 질문 다섯 화면.
열면 현재가와 옵션 미결제 약정을 자동으로 불러오고, 가격대별로 매물과 매수 수요를 합산합니다.

## 꿀꺽 시티 (게임)
`hole/index.html` — 구멍으로 도시를 삼키는 3D 게임. 2분 대결, 생존전, 느긋하게, 혼자 싹쓸이 네 모드에 서울(광화문·잠실·남산), 뉴욕, 도쿄, 파리, 런던, 로마의 실제 도심 여덟 곳.
빌드 없이 `python3 -m http.server`로 열면 됩니다. 크기·속도·점수 조절값은 `hole/game.js` 맨 위에, 물건·명소 모형과 도시별 색은 `hole/maps.js`에 있습니다.
도로·건물·강·공원은 실제 지도입니다. `hole/tools/download.py`로 받아 `make_cities.py`로 `hole/cities/*.js`를 만듭니다. 지도 출처: © OpenStreetMap contributors, Overture Maps Foundation (ODbL). 게임 화면의 출처 표시는 지우면 안 됩니다.
아이폰 앱과 TestFlight 방법은 `hole/ios-app/README.md`에 있습니다.
상대는 모두 컴퓨터입니다. 기록은 기기에 저장되고, 클로드에서 열면 내 계정에도 저장됩니다.
