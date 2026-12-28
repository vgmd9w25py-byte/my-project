#!/usr/bin/env python3
"""잠실역 출구를 js/subway.js 의 새 자리로 옮긴 뒤, 그 자리에 겹치는 나무·화단·난간·소품을 치운다. 여러 번 돌려도 결과가 같다."""
import json, math, re
W = [(float(a), float(b), math.pi - float(c) * math.pi / 180) for a, b, c in re.findall(r"^  \['[\d-]+', (-?[\d.]+), (-?[\d.]+), ([\d.]+),", open('js/subway.js').read(), re.M)]
assert len(W) == 11, len(W)
def hit(x, z, m):
    if math.hypot(x + 188, z - 358) < 18 or math.hypot(x + 172, z - 341) < 12: return True   # 메이플 아일랜드
    if math.hypot(x + 145, z + 65) < 5.6 + m or math.hypot(x + 279, z + 259) < 1.4 + m: return True   # 자전거 주차타워, 월드타워빌딩 앞 조형물
    for a, b, r in W:
        u, v = (x - a) * math.cos(r) - (z - b) * math.sin(r), (x - a) * math.sin(r) + (z - b) * math.cos(r)
        if abs(u) < 2.4 + m and -10.5 - m < v < 7 + m: return True
    return False
def run(f, xz, m):
    d = json.load(open(f'data/{f}.json')); n = len(d); d = [e for e in d if not (isinstance(xz(e)[0], (int, float)) and hit(*xz(e), m(e)))]
    open(f'data/{f}.json', 'w').write('[' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in d) + ']'); print(f, n, '->', len(d))
run('trees', lambda t: (t[1], t[3]), lambda t: .6)
run('props', lambda p: ('x', 0) if p[0] == 'subway' else (p[1], p[3]), lambda p: .8)
run('plaza', lambda p: (p[1], p[2]), lambda p: .4 if p[0] == 'rail' else 1.4)
run('park', lambda p: ('x', 0) if p[0] in ('cycle', 'market') or len(p) < 3 else (p[1], p[2]), lambda p: 2)
