#!/usr/bin/env python3
"""가게 목록을 2026년 12월 자료에 맞춘다(참고 페이지 37, 38번). 여러 번 돌려도 결과가 같다."""
import json
S = [json.loads(l.strip().rstrip(',')) for l in open('data/shops.json') if l.strip() not in ('[', ']')]
n = len(S)
# 월드타워빌딩: 맥도날드와 파스쿠찌는 송파대로 쪽 모형(js/spots.js)에 직접 붙였다
S = [s for s in S if not (-206 < s[0] < -199 and -302 < s[2] < -288 and s[5] in ('맥도날드', '파스쿠찌'))]
# 캐슬플라자 앞면과 서쪽 곡면: 간판은 js/corner.js 에 직접 붙였다. 2층·지하 가게가 1층에 붙어 있던 것을 치운다
S = [s for s in S if not (-240 < s[0] < -203 and -202 < s[2] < -168)]
# 9번 출구 역 건물은 승무사업소라 가게 간판을 붙이지 않는다
S = [s for s in S if not (107 < s[0] < 167 and -268 < s[2] < -223)]
# 뒷면: 2026년 12월 층별 표의 1층 가게만 남긴다. 순서는 어림
KEEP = {-121.44: ('우리은행', 'bank_or_credit_union'), -125.84: ('은누리약국', 'pharmacy'), -130.24: ('낙원타코', 'restaurant'), -134.64: ('스칼렛 가발', 'fashion_and_apparel_store'), -139.04: ('피아 네일아트', 'beauty_salon'), -143.44: ('신한은행', 'bank_or_credit_union'), -147.84: ('킴스델리마켓', 'food_and_beverage_store')}
out = []
for s in S:
    if -182 < s[0] < -120 and -222 < s[2] < -211:
        if s[0] not in KEEP: continue
        s[5], s[6] = KEEP[s[0]]
    out.append(s)
open('data/shops.json', 'w').write('[\n' + ',\n'.join(json.dumps(s, ensure_ascii=False, separators=(',', ':')) for s in out) + '\n]\n'); print(n, '->', len(out))
