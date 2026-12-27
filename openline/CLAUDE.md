# Openline

예측 시장 질문을 비교하고 점검하는 리서치 화면. React + TypeScript + Vite. 이름은 임시입니다.

```sh
npm install
npm run dev      # 개발 서버
npm test         # 판정 규칙, 번역 누락 검사
npm run build    # 타입 검사 후 dist/index.html 한 파일로 빌드
```

## 구조
- `src/research.ts` — 카드 질문, 다섯 점검의 답과 확인됨/주의 판정. AI를 연결할 때 바꿀 곳
- `src/components/ResearchSheet.tsx` — 쪽 고르기 → 점검 → `Brief`(요약, 결정, 선택적 퍼센트)
- `src/data/markets.ts` — 예시 데이터. 실제 시세가 아님
- `src/ko.ts` — 영어 원문이 키인 한국어 번역(검토용). 문구를 바꾸면 여기도 바꿀 것

## 규칙
- 베팅이나 돈을 다루지 않습니다. 사거나 팔라고 말하지 않습니다.
- 이용자가 쪽을 고르기 전에는 추정치를 보여주지 않습니다.
- 예시 데이터는 화면에 예시라고 표시합니다.
- Kalshi API는 서면 허가 없이 연결하지 않습니다. 개발자 약관 3조가 본인 거래 외의 이용, 저장, 제3자 공유를 금지합니다.
- 백테스트에는 그 시점에 공개돼 있던 값만 씁니다.
