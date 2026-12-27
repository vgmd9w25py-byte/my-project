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

## 예측 마켓 리서치 (Openline)
`openline/` — 미국 물가와 기준금리 질문을 거래 전에 다섯 가지로 점검하는 React 화면. 클리블랜드 연은의 공개 자료를 씁니다.
실행 방법과 구조는 `openline/CLAUDE.md`에 있습니다.
