// 게임 설명서 PDF 만들기: node grade/doc.mjs (playwright 필요)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = import.meta.dirname, img = n => 'data:image/png;base64,' + fs.readFileSync(path.join(here, '../store', n)).toString('base64');
const T = (head, rows) => `<table>${head ? `<tr>${head.map(x => `<th>${x}</th>`).join('')}</tr>` : ''}${rows.map(r => `<tr>${r.map((x, i) => `<${i || head ? 'td' : 'th'}>${x}</${i || head ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table>`;
const html = `<!DOCTYPE html><meta charset="utf-8"><style>@page{size:A4;margin:16mm}body{font:10.5pt/1.6 "Noto Sans CJK KR","Noto Sans KR",sans-serif;color:#1b1730}h1{font-size:21pt;margin:0 0 2mm}h2{font-size:13pt;margin:7mm 0 2mm;break-after:avoid}table{width:100%;border-collapse:collapse;break-inside:avoid}th,td{border:1px solid #aaa;padding:1.6mm 2.4mm;text-align:left;vertical-align:top}th{background:#eee9ff;white-space:nowrap}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;break-inside:avoid}.g img{width:100%}</style>
<h1>숫자게이트 돌격대 게임 설명서</h1>등급분류 신청용
<h2>1. 기본 정보</h2>${T(null, [['게임물 이름', '숫자게이트 돌격대 (Gate Squad)'], ['장르', '액션 러너, 부대 육성'], ['플랫폼과 유통', '모바일. 토스 앱의 앱인토스 게임 미니앱'], ['이용 방식', '혼자 하는 게임. 다른 이용자와의 대전, 대화, 거래 기능 없음'], ['이용 요금', '무료. 게임 안 결제 상품 없음'], ['광고', '첫 버전에는 없음. 나중에 상점에서 이용자가 직접 누르는 보상형 광고(하루 5번)를 넣을 수 있음'], ['언어', '한국어']])}
<h2>2. 게임 내용</h2><p>좌우로 화면을 끌어 병사 부대를 움직입니다. 길에 놓인 더하기, 빼기, 곱하기, 나누기 게이트 가운데 하나를 지나면 병력 수가 바뀝니다. 부대와 영웅은 다가오는 몬스터를 자동으로 공격합니다. 병력이 모두 사라지면 끝나고, 모은 코인으로 부대와 영웅을 키워 다시 도전합니다.</p>
${T(['모드', '내용'], [['게이트 모드', '보통, 어려움, 지옥 난이도에 각각 100스테이지. 5스테이지마다 보스'], ['좀비 로드', '제자리에서 방어선을 지키며 양옆의 강화 상자를 골라 부숨. 100스테이지'], ['무한 모드', '끝없이 달려 최고 기록에 도전']])}
<h2>3. 주요 화면</h2><div class="g">${['shot-1-battle', 'shot-2-skill', 'shot-3-heroes', 'shot-4-evolution'].map(n => `<img src="${img(n + '.png')}">`).join('')}</div>
<h2>4. 등급에 영향을 줄 수 있는 요소</h2>${T(['항목', '게임 안의 내용'], [['폭력성', '머리가 큰 만화풍 캐릭터가 활, 검, 도끼, 마법으로 고블린, 트롤, 좀비, 용 같은 상상의 몬스터를 물리칩니다. 맞은 몬스터는 번쩍이며 튕겨 나가 사라집니다. 피, 상처, 신체 훼손, 시체 표현은 없습니다. 실제 사람이나 단체를 공격하는 내용도 없습니다.'], ['공포', '뿔과 가면을 쓴 악마풍 영웅, 만화풍 좀비가 나옵니다. 놀라게 하는 연출은 없습니다.'], ['선정성', '없음'], ['언어', '욕설, 비하 표현 없음'], ['약물, 술, 담배', '없음'], ['사행성', '베팅, 배당, 환전, 카지노 놀이를 흉내 낸 내용 없음'], ['확률형 요소', '영웅 뽑기, 전투 중 소환, 진화에 확률이 있습니다. 쓰이는 다이아와 코인은 게임 안에서만 얻고 돈으로 살 수 없습니다. 확률은 뽑기 화면과 진화 버튼에 표시합니다.']])}
<h2>5. 확률</h2>${T(['', '일반', '희귀', '영웅', '전설', '신화'], [['영웅 뽑기', '50%', '30%', '14%', '5%', '1%'], ['전투 중 소환 (강화 전)', '56%', '30%', '11%', '2.6%', '0.4%']])}<p>10회 뽑기는 영웅 등급 이상 1명, 60회 안에 전설 등급 이상 1명을 보장합니다. 진화는 단계가 오를수록 성공 확률이 낮아지고, 실패할 때마다 다음 확률이 올라갑니다.</p>
<h2>6. 개인정보와 통신</h2><p>이름, 전화번호 같은 개인정보를 받지 않습니다. 게임 기록은 이용자의 휴대폰 안에 저장하며, 토스가 주는 익명 식별값으로 계정을 구분합니다. 별도 서버와 통신하지 않습니다.</p>
<h2>7. 제출 영상 시간표 (실행영상.mp4, 55초, 소리 없음)</h2>${T(['시간', '내용', '관련 항목'], [['0:00~0:02', '로비', ''], ['0:02~0:20', '게이트 모드 전투, 영웅 소환과 스킬', '폭력성, 확률형 요소'], ['0:20~0:28', '보스 전투', '폭력성'], ['0:28~0:38', '좀비 로드', '폭력성, 공포'], ['0:38~0:43', '영웅 목록과 스킬 미리보기', ''], ['0:43~0:51', '영웅 뽑기와 확률 안내', '확률형 요소'], ['0:51~0:55', '상점과 부대 강화', '확률형 요소']])}`;
const b = await chromium.launch(), p = await b.newPage(); await p.setContent(html); await p.waitForTimeout(500); await p.pdf({ path: here + '/게임설명서.pdf', preferCSSPageSize: true, printBackground: true }); await b.close();
