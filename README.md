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

## 숫자게이트 돌격대
`game/index.html` — 광고형 숫자 게이트 게임. 게이트 모드는 끊기지 않고 이어지는 100스테이지(난이도 3개, 5스테이지마다 보스, 해금 조건과 보상은 heroes.js의 LEVELS), 제자리에서 방어선을 지키는 좀비 로드 100스테이지, 무한 모드, 영웅 22명, 뽑기, 상점, 강화.
- `game/heroes.js` 영웅 데이터, 캐릭터 모형, 공격 모션, 챕터. `game/heroes.html`은 영웅 디자인 시안 페이지.
- `game/save.js` 세이브. 바뀔 때마다 기기에 이중 저장하고, 클로드에서 열면 계정 저장소에도 올립니다. 저장 형식을 바꿀 때는 `SAVE_V`를 올리고 `clean()`에서 옛 기록을 변환하세요.
- `node tests/test_save.js` 세이브 유실 시나리오 검사
- 3D는 `game/three.min.js`(three.js r128, MIT)

### 게임 파일 구성
- `game/look.js`: 머리카락, 망토, 날개, 등 장비
- `game/helm.js`: 영웅마다 다른 투구(`KNIGHT`)
- `game/skill.js`: 전설과 신화의 진화 단계별 스킬. 연계(`COMBO`), 마무리(`STAGES`), 지속(`ZONE`), 위력 배분(`SHARE`)과 효과 그림
- `game/world.js`: 스테이지 배경, 길, 난간, 섬
- `game/rig.js`: 캐릭터 모형, 관절, 영웅별 스킬 모션(`CLIPS`)과 무기별 기본 공격(`BASIC`)
- `game/orc.js`: 거인 오크의 몸통, 갑옷, 양날 도끼 모형
- `game/heroes.js`: 영웅 능력치(사거리 `rg`, 초당 공격 `as`, 동시 타격 `hit`), 고유 스킬 `UNIQ`, 진화 `EVO`, 스테이지
- 진화는 3단계 확률제(`EVO_P`, 실패할 때마다 확률 상승), 2차부터 궁극기. 난이도 조절 값은 `index.html`의 `BAL`
- 전투 중 소환과 합성: 소환석으로 영웅을 부르고 같은 등급 셋을 합친다 (`index.html`의 `summon`, `fuse`). 전설 이상은 영웅 조각(`save.frag`)을 준다
- 도감 보너스(`dex`), 목표 영웅(`save.want`), 병력 한도 초과분은 서서히 코인으로 바뀐다(`ease`)
- 자동 전투와 2배속은 `index.html`의 `PASS`로 잠글 수 있음 (`FREE:false`면 `save.pass`에 있는 것만 열림). 실제로 팔 때는 서버에서 구매를 확인해야 함
- `game/foes.js`: 몬스터 모형과 종류 `TYPE`(체력, 속도, 공격, 나오기 시작하는 스테이지)
- `game/fx.js`: 공격과 스킬 효과, `game/sound.js`: 효과음과 배경음, `game/stand.js`: 영웅 카드의 3D 전시대

### 앱인토스 버전
`toss/`: 토스 앱에 올리는 묶음(`npm run build`), 검사(`npm test`), 콘솔용 그림(`toss/store`). 등록 순서는 `toss/README.md`. 게임은 `window.host`로만 토스와 이야기하고, 웹에서는 `host`가 없어 그대로 동작합니다.
