"""build_map.py 결과를 위성사진·거리뷰·상호 위치 자료로 바로잡는다. 여러 번 돌려도 같은 결과가 나온다.
사용: python refine_map.py <맵폴더> <place.geojson>"""
import json, math, random, sys, time
T0 = time.time(); tick = lambda n: print(f'[{time.time() - T0:.1f}s {n}]', flush=True)
from collections import defaultdict
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon

D, PLACE = sys.argv[1], sys.argv[2]
random.seed(11)
L = lambda n: json.load(open(f'{D}/{n}.json'))
def S(n, rows):
    with open(f'{D}/{n}.json', 'w') as f: f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')
B, T, LP, PR, RD, RT = (L(n) for n in ('buildings', 'trees', 'lamps', 'props', 'roads', 'retail'))
meta = json.load(open(f'{D}/meta.json')); island = Polygon(list(zip(meta['island'][::2], meta['island'][1::2])))
B = [b for b in B if b[4] != '_dup' and not str(b[4]).startswith('+')]
def cen(b):
    r = b[5][0]; n = len(r) / 2; return sum(r[::2]) / n / 100, sum(r[1::2]) / n / 100
near = lambda b, x, z, d=8: math.dist(cen(b), (x, z)) < d
seen, out = set(), []
def scale(r, f):
    n = len(r) / 2; cx, cz = sum(r[::2]) / n, sum(r[1::2]) / n
    return [round((cx if k % 2 == 0 else cz) + (v - (cx if k % 2 == 0 else cz)) * f) for k, v in enumerate(r)]
for b in B:
    k = (tuple(b[5][0]), b[2])
    if b[0] == 10 and b[2] > 0 and not b[4]: continue            # 앞선 실행에서 붙인 단
    if k in seen: continue                                      # 똑같이 겹친 건물
    seen.add(k); x, z = cen(b)
    if island.buffer(3).contains(Point(x, z)): continue          # 매직아일랜드는 js/magic.js 가 짓는다
    if b[4] == '롯데호텔월드': b[0] = 11
    if near(b, 118, -895, 6): continue                             # 잠실나루역: js/street.js 가 짓는다
    if near(b, -129, -40) or near(b, -132, -15): continue           # 거리뷰에는 없는 자리 (열린 광장)
    if near(b, -149, 93): b[0], b[1] = 2, 4.5
    if near(b, -92, -212): continue                             # 캐슬골드 상가에 포함
    if near(b, 158, 73): b[0], b[1] = 3, 8                      # 호숫가 2층 식당
    if b[0] == 0 and b[1] == 44.7: b[0] = 9                     # 주공5단지
    if b[4] == '잠실롯데캐슬골드':
        if b[2] > 0: continue
        ring = b[5][0]; b[0], b[1] = 10, 118; out.append(b)
        for f, h0, h1 in ((.86, 118, 133), (.7, 133, 143), (.5, 143, 149)): out.append([10, h1, h0, b[3], '+단', [scale(ring, f)]])
        continue
    out.append(b)
B = out
def curve(P, step=4.6):                                          # 캣멀롬 곡선을 일정한 간격으로
    pts = []; Q = [P[0]] + P + [P[-1]]
    for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]):
        for k in range(12):
            t = k / 12; pts.append(tuple(.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t ** 3) for i in (0, 1)))
    l = LineString(pts + [P[-1]]); n = max(2, round(l.length / step)); return [tuple(l.interpolate(k / n, normalized=True).coords[0]) for k in range(n + 1)]
CASTLE = curve([(-232, -201), (-234, -190), (-227, -178), (-213, -171.5), (-198, -171), (-184, -168), (-170, -160.5), (-156, -156.5), (-142, -158), (-128, -160.5), (-111, -162.5), (-98, -171), (-93, -186)]) + [(-90, -206), (-106, -224), (-150, -214), (-182, -212)]
HOTEL = curve([(-214, 79), (-203, 80.5), (-192, 88), (-184, 101), (-178, 118), (-172, 135), (-171, 150), (-177, 163)]) + [(-207, 167), (-218, 140)]
# 지도에 빠져 있고 위성사진(10m)에서 자리를 확인한 건물. 높이는 거리뷰와 그림자에서 어림한 값
EXTRA = [
    [14, 27, '+캐슬플라자', CASTLE],
    [14, 18, '+롯데호텔월드 연회동', HOTEL],
    [14, 22, '+샤롯데씨어터', [(-259.1, 214), (-195.6, 184.1), (-205, 164.2), (-268.5, 194.1)]],  # 거리뷰 두 장(37.51045,127.09960 / 37.51066,127.10018)의 각도로 어림
    [14, 40, '+롯데월드 웰빙센터', [(-514.4, 203.6), (-517.6, 207.6), (-520.0, 212.1), (-521.5, 216.9), (-522.0, 222.0), (-521.5, 227.1), (-520.0, 231.9), (-517.6, 236.4), (-514.4, 240.4), (-510.4, 243.6), (-505.9, 246.0), (-501.1, 247.5), (-496.0, 248.0), (-491.7, 247.6), (-504.3, 207.5), (-511.0, 209.6), (-513.3, 202.7)]],                 # 롯데월드 외곽선 밖으로 나온 둥근 동의 일부 (중심 -496,222 반지름 26, 거리뷰 각도로 어림)
]
for st, h, n, p in EXTRA: B.append([st, h, 0, 0, n, [[round(v * 100) for q in p for v in q]]])
WING = [(-336.4, 13.2), (-493, 60.3), (-487, 118.5), (-319.3, 66)]            # 롯데월드 앞 쇼핑동 (js/adventure.js 의 외곽선과 같은 자리)
newp = [Polygon([(-251, -236), (-251, -200), (-236, -200), (-236, -236)])] + [Polygon(p).buffer(3) for *_, p in EXTRA] + [Polygon(WING).buffer(6.5)]
hit = lambda x, z: any(p.contains(Point(x, z)) for p in newp)
T = [t for t in T if not hit(t[1], t[3]) and not island.contains(Point(t[1], t[3]))]
LP = [l for l in LP if not hit(l[0], l[2])]; PR = [p for p in PR if p[0].startswith('subway') or not hit(p[1], p[3])]

# ---------- 에비뉴엘 앞 소나무 ----------
polyb = [Polygon(list(zip(b[5][0][::2], b[5][0][1::2]))) for b in B]
polyb = [Polygon([(x / 100, z / 100) for x, z in p.exterior.coords]).buffer(0) for p in polyb]
tree = STRtree(polyb)
rl = [LineString(list(zip(r[8][::3], r[8][2::3]))) for r in RD]; rtree = STRtree(rl)
T = [t for t in T if len(t) <= 5]; PR = [p for p in PR if not (p[0] == 'subway' and len(p) > 6)]
av = Polygon(list(zip(*(lambda r: (r[::2], r[1::2]))([r for r in RT if r[0] == 'avenuel'][0][2]))))
wells = [(p[1], p[3]) for p in PR if p[0] == 'subway']
if not any(t[0] == 3 and av.buffer(18).contains(Point(t[1], t[3])) for t in T):
    for off, step in ((8.5, 5.6), (13.5, 7.3)):
        e = av.convex_hull.buffer(off).exterior; s = 0
        while s < e.length:
            p = e.interpolate(s); s += step * random.uniform(.8, 1.3); x, z = p.x + random.uniform(-1, 1), p.y + random.uniform(-1, 1); q = Point(x, z)
            if not (x < -55 and z < 30 or z < -82 and x < 10): continue
            if any(rl[i].distance(q) < RD[i][4] / 2 + 1.5 for i in rtree.query(q.buffer(12))) or len(tree.query(q.buffer(1.5), 'intersects')) or any(math.dist(w, (x, z)) < 8 for w in wells): continue
            T.append([3, round(x, 1), 0, round(z, 1), round(random.uniform(.72, 1), 2)])

tick('base')
# ---------- 실제 상호 간판 ----------
K = math.cos(math.radians(37.5126)) * 111320
UP = ('clinic', 'doctor', 'dentist', 'hospital', 'medic', 'school', 'academy', 'tutor', 'education', 'gym', 'fitness', 'yoga', 'pilates', 'lawyer', 'office', 'real_estate', 'church', 'spa', 'massage', 'karaoke', 'golf', 'studio', 'account', 'service')
NO = ('apartment', 'lake', 'station', 'bus_', 'park', 'atm', 'landmark', 'neighborhood', 'road', 'bridge', 'river', 'parking', 'housing', 'condomin')
shut = [Polygon(list(zip(r[2][::2], r[2][1::2]))).buffer(2) for r in RT]
targets = [(p, b[0], b[1], b[3], i) for i, (p, b) in enumerate(zip(polyb, B)) if b[2] == 0 and b[0] in (1, 2, 3, 4, 6, 14) and b[4] != '+롯데호텔월드 연회동' and b[1] > 5]
wing = Polygon([(-337.6, 9.4), (-494, 56.4), (-487, 118.5), (-319.3, 66)]); targets.append((wing, 15, 20, .1, -1))
tt = STRtree([t[0] for t in targets]); bag = defaultdict(list)
# 프랜차이즈: 이름을 통일하고, 자료 점이 건물에서 조금 떨어져 있어도 가장 가까운 상가 1층에 먼저 넣는다
import re
FR = [(r'맥도날드|mcdonald', '맥도날드'), (r'파스쿠[찌치]|pascucci', '파스쿠찌'), (r'스타벅스|starbucks', '스타벅스'), (r'투썸|twosome', '투썸플레이스'), (r'이디야|ediya', '이디야커피'), (r'메가.?커피|메가엠지씨|mega ?mgc', '메가MGC커피'), (r'컴포즈', '컴포즈커피'), (r'빽다방', '빽다방'), (r'할리스|hollys', '할리스'), (r'엔제리너스|angel-?in-?us', '엔제리너스'), (r'폴 ?바셋|paul bassett', '폴 바셋'), (r'커피빈|coffee bean', '커피빈'), (r'탐앤탐스|tom n toms', '탐앤탐스'), (r'공차|gong ?cha', '공차'), (r'파리바게|paris bag', '파리바게뜨'), (r'뚜레쥬르|tous les', '뚜레쥬르'), (r'던킨|dunkin', '던킨'), (r'[배베]스킨|baskin', '배스킨라빈스'), (r'버거킹|burger king', '버거킹'), (r'롯데리아|lotteria', '롯데리아'), (r'맘스터치', '맘스터치'), (r'\bkfc\b', 'KFC'), (r'노브랜드 ?버거', '노브랜드 버거'), (r'[서써]브웨이|\bsubway\b(?! station)', '써브웨이'), (r'이삭토스트|isaac toast', '이삭토스트'), (r'\bgs ?25|지에스25', 'GS25'), (r'^cu\b|^씨유', 'CU'), (r'세븐일레븐|7-eleven', '세븐일레븐'), (r'이마트 ?24', '이마트24'), (r'올리브영|olive young', '올리브영'), (r'다이소|daiso', '다이소'), (r'^bbq|비비큐|bbq ?치킨', 'BBQ 치킨'), (r'^bhc', 'bhc 치킨'), (r'교촌', '교촌치킨'), (r'굽네', '굽네치킨'), (r'본죽', '본죽'), (r'김밥천국', '김밥천국'), (r'한솥', '한솥도시락'), (r'신전떡볶이', '신전떡볶이'), (r'엽기떡볶이', '동대문엽기떡볶이'), (r'죠스떡볶이', '죠스떡볶이'), (r'도미노', '도미노피자'), (r'피자헛|pizza hut', '피자헛'), (r'파파존스', '파파존스'), (r'(kb)?국민은행', 'KB국민은행'), (r'신한은행|shinhan bank', '신한은행'), (r'우리은행|woori bank', '우리은행'), (r'하나은행', '하나은행'), (r'농협은행', 'NH농협은행'), (r'기업은행', 'IBK기업은행'), (r'설빙|sulbing', '설빙'), (r'크리스피', '크리스피크림'), (r'아티제', '아티제')]
FR = [(re.compile(a, re.I), b) for a, b in FR]; franchise = lambda n: None if re.search(r'atm|대우|참숯|korean|캐시|주차', n, re.I) else next((b for a, b in FR if a.search(n)), None); FN = {b for _, b in FR}; seenF = defaultdict(list)
for f in json.load(open(PLACE))['features']:
    p = f['properties']; n = ((p.get('names') or {}).get('primary') or '').strip(); c = p.get('basic_category') or ''
    if not n or (p.get('confidence') or 0) < (.4 if franchise(n) else .55) or any(k in c for k in NO) and not franchise(n) or p.get('operating_status') not in (None, 'open'): continue
    x, y = f['geometry']['coordinates']; q = Point((x - 127.1025) * K, -(y - 37.5126) * 110950)
    if any(s.contains(q) for s in shut): continue
    j = tt.nearest(q)
    fr_ = franchise(n)
    if targets[j][0].distance(q) > (30 if targets[j][1] in (14, 15) else 45 if fr_ else 14): continue
    if fr_:                                                       # 같은 상호가 45m 안에 두 번 있으면 같은 매장으로 본다
        if any(q.distance(o) < 45 for o in seenF[fr_]): continue
        seenF[fr_].append(q); n = fr_
    n = n.split('(')[0].strip()
    if 1 < len(n) <= 26: bag[j].append((n, c, p.get('confidence') or 0))
shops, real = [], set()
for j, lst in bag.items():
    poly, st, h, y0, bi = targets[j]; c = list(poly.exterior.coords)[:-1]; ccw = poly.exterior.is_ccw; sides = []
    for a, b in zip(c, c[1:] + c[:1]):
        l = math.dist(a, b)
        if l < 3.2: continue
        d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l); n = (d[1], -d[0]) if ccw else (-d[1], d[0]); m = Point((a[0] + b[0]) / 2 + n[0] * 3, (a[1] + b[1]) / 2 + n[1] * 3)
        if any(polyb[k].contains(m) for k in tree.query(m)) and st != 15: continue
        k = rtree.nearest(m); r = rl[k].distance(m) - RD[k][4] / 2
        if st == 15 and n[1] > -.9: continue
        if r < (45 if st == 14 else 60 if any(q[0] in FN for q in lst) else 24): sides.append((r + RD[k][5] * 1.5 - min(l, 30) * .1, a, d, n, l))
    if not sides: continue
    sides.sort(key=lambda s: s[0]); uniq = {}
    for n, cat, cf in sorted(lst, key=lambda q: -q[2]): uniq.setdefault(n.replace(' ', '').lower(), (n, cat, cf))
    lst = sorted(uniq.values(), key=lambda q: (q[0] not in FN, any(k in q[1] for k in UP), -q[2]))
    if st == 14: sides = [x for x in sides if x[0] < 45][:24]
    fh = {1: 3, 2: 3.6, 3: 4, 4: 3.4, 6: 3.6, 14: 5, 15: 5}[st]; nf = max(1, math.floor((h - 1.1) / fh + .5)); fv = (h - 1.1) / nf; it = iter(lst); done = False
    for fl in range(0, min(nf, 5 if st in (2, 3, 4) else 2)):
        for sc, a, d, n, l in sides[:24 if st == 14 else 3]:
            if fl and (sc > sides[0][0] + 14): continue
            m = max(1, int(l / (4.4 if fl == 0 else 5.4))); w = l / m
            if w > 6.4: w = 6.4
            for s in range(m):
                if fl and (st == 14 or random.random() < .35): continue
                u = (s + .5) * l / m
                if st == 15 and (u < 41 or 60 < u < 118): continue
                if st == 14 and (-206 < a[0] < -178 or -147 < a[0] < -137): continue   # 상가 입구와 흰 벽             # 롯데월드 정문 자리
                q = next(it, None)
                if q is None: done = True; break
                y = y0 + (fv * .76 + .43 if fl == 0 and st in (1, 2) else (4.1 if st == 15 else 4.35 if st == 14 else fv - .55) if fl == 0 else fl * fv + .38)
                shops.append([round(a[0] + d[0] * u + n[0] * .16, 2), round(y, 2), round(a[1] + d[1] * u + n[1] * .16, 2), round(math.atan2(n[0], n[1]), 3), round(min(w * .9, 5.2), 2), q[0], q[1], fl] + ([round(y0, 2)] if q[0] in FN and fl == 0 and st in (1, 2, 3, 4, 6) else []))
            if done: break
        if done: break
    if bi >= 0: real.add(bi)
for b in B:
    while len(b) > 6: b.pop()
for i in real: B[i].append(1)                                    # 실제 간판이 있는 건물: 임의 간판을 그리지 않는다
# ---------- 잠실역 광장과 넓은 보도: 화단, 벤치, 말뚝, 팝업 매장 (자리는 추정) ----------
ring = json.loads('[' + open(__file__.replace('tools/refine_map.py', 'js/adventure.js')).read().split('export const RING = [')[1].split(']];')[0] + ']]'); tick('shops'); solid = [Polygon(ring)] + [s.buffer(-2) for s in shut]
# 2026 롯데타운 크리스마스 마켓: 몰 남쪽 벽과 나란한 월드파크 큰 잔디밭. 자리는 기사 사진의 각도로 어림했고, 위성지도의 회전목마(37.51283,127.10414)와 2m 안에서 맞는다. 둘째는 에비뉴엘 남쪽 작은 마켓(추정)
MK = [[168, -31.5, .37, 32, 21], [-72, 76, .505, 15, 8]]
def rect(x, z, a, hu, hv): c, s2 = math.cos(a), math.sin(a); return Polygon([(x + u * c + v * s2, z - u * s2 + v * c) for u, v in ((-hu, -hv), (hu, -hv), (hu, hv), (-hu, hv))])
MP = [rect(*m) for m in MK]; solid += MP; T = [t for t in T if not any(m.buffer(3).contains(Point(t[1], t[3])) for m in MP)]
trees = STRtree([Point(t[1], t[3]) for t in T]); things = STRtree([Point(l[0], l[2]) for l in LP] + [Point(p[1], p[3]) for p in PR])
def free(q, m, tm=None):
    if any(rl[i].distance(q) < RD[i][4] / 2 + m + 1.2 for i in rtree.query(q.buffer(m + 22))): return False
    if any(polyb[i].distance(q) < m + 2 for i in tree.query(q.buffer(m + 3))) or any(s.distance(q) < m + 2 for s in solid): return False
    if any(math.dist(w, (q.x, q.y)) < m + 7 for w in wells): return False
    return not len(trees.query(q.buffer(tm if tm is not None else m + .4), 'intersects')) and not len(things.query(q.buffer(m + .5), 'intersects'))
plaza = []; used = lambda q, m: all(q.distance(Point(p[1], p[2])) > m + (5 if p[0] == 'pop' else 1.6) for p in plaza)
for k, (x, z, name) in enumerate([(-120, -45, '겨울 팝업스토어'), (-150, -5, '디저트 팝업'), (-190, -140, '북 팝업'), (-262, -8, '뷰티 팝업'), (60, -45, '캐릭터 팝업'), (150, -40, '리빙 팝업'), (10, 5, '굿즈 팝업')]):
    best = None
    for _ in range(500):
        q = Point(x + random.uniform(-32, 32), z + random.uniform(-32, 32))
        if free(q, 4.4) and used(q, 7):
            d = q.distance(Point(x, z)); best = min(best or (1e9,), (d, q.x, q.y))
    if best:
        q = Point(best[1:]); i = rtree.nearest(q); f = rl[i].interpolate(rl[i].project(q)); plaza.append(['pop', round(q.x, 1), round(q.y, 1), round(math.atan2(f.x - q.x, f.y - q.y), 2), name])
st0 = Point(-190, -77)
for i, l in enumerate(rl):
    if RD[i][4] < 9 or l.distance(st0) > 420: continue
    for side in (-1, 1):
        for off, step, kind in ((RD[i][4] / 2 + 3.6, 8.5, 'bed'), (RD[i][4] / 2 + 8.2, 17, 'bench'), (RD[i][4] / 2 + 13, 11, 'bed')):
            o = l.parallel_offset(off, 'left' if side > 0 else 'right')
            if o.is_empty or o.geom_type != 'LineString': continue
            t = 3
            while t < o.length:
                q = o.interpolate(t); q2 = o.interpolate(min(o.length, t + .5)); t += step
                if q.distance(st0) < 420 and free(q, 1.7, 1.5) and used(q, 3): plaza.append([kind, round(q.x, 1), round(q.y, 1), round(-math.atan2(q2.y - q.y, q2.x - q.x), 2)])
import os
CR = [Point((f['geometry']['coordinates'][0] - 127.1025) * K, -(f['geometry']['coordinates'][1] - 37.5126) * 110950) for f in json.load(open(os.path.join(os.path.dirname(PLACE), 'infrastructure.geojson')))['features'] if f['properties'].get('class') == 'crossing' and f['geometry']['type'] == 'Point']
ct = STRtree(CR)
for i, l in enumerate(rl):                                        # 차도 가장자리 스테인리스 난간
    if RD[i][4] < 9 or l.distance(st0) > 300: continue
    for side in ('left', 'right'):
        o = l.parallel_offset(RD[i][4] / 2 + .75, side)
        if o.is_empty or o.geom_type != 'LineString': continue
        for k in range(int(o.length / 2.2)):
            a, b = o.interpolate(k * 2.2), o.interpolate(k * 2.2 + 2.2); q = o.interpolate(k * 2.2 + 1.1)
            if q.distance(st0) > 260 or len(ct.query(q.buffer(11), 'intersects')) or any(j != i and rl[j].distance(q) < RD[j][4] / 2 + .5 for j in rtree.query(q.buffer(20))): continue
            if any(p.distance(q) < 1 for p in solid) or len(things.query(q.buffer(3.2), 'intersects')) or math.dist((a.x, a.y), (b.x, b.y)) < 1.8 or q.distance(l) > RD[i][4] / 2 + 1: continue
            plaza.append(['rail', round(q.x, 2), round(q.y, 2), round(-math.atan2(b.y - a.y, b.x - a.x), 3)])
tick('plaza')
# ---------- 실제 잔디밭, 자전거도로, 조형물, 거치대, 다른 역 출입구 ----------
from shapely.geometry import box, shape, MultiLineString
from shapely.ops import unary_union, linemerge
src = lambda n: json.load(open(os.path.join(os.path.dirname(PLACE), n + '.geojson')))['features']
def world(g):
    f = lambda c: [f(q) for q in c] if isinstance(c[0], (list, tuple)) else ((c[0] - 127.1025) * K, -(c[1] - 37.5126) * 110950)
    return shape({'type': g['type'], 'coordinates': f(g['coordinates'])})
HT = L('height'); X0, Z0, CE = meta['x0'], meta['z0'], meta['cell']
def hg(x, z):
    u, v = (x - X0) / CE, (z - Z0) / CE; i, j = int(u), int(v); u -= i; v -= j
    return ((HT[j][i] * (1 - u) + HT[j][i + 1] * u) * (1 - v) + (HT[j + 1][i] * (1 - u) + HT[j + 1][i + 1] * u) * v) / 100
WA = unary_union([Polygon(t).buffer(.05) for w in L('water') for t in ([(w[1][2 * a] / 100, w[1][2 * a + 1] / 100) for a in w[2][k:k + 3]] for k in range(0, len(w[2]), 3)) if all(abs(x) < 700 and abs(z) < 700 for x, z in t)])
near0 = Point(0, 0).buffer(1300); RB = unary_union([l.buffer(r_[4] / 2 + .25, cap_style=2) for l, r_ in zip(rl, RD) if l.intersects(near0)]); BB = unary_union([q for q in polyb if q.intersects(near0)] + [Polygon(ring)] + [Polygon(list(zip(r_[2][::2], r_[2][1::2]))) for r_ in RT])
WE = unary_union([Point(w).buffer(6.5) for w in wells]); park = []; lawn = []
TW = Point(0, 0).buffer(38)
for f in src('land_use'):
    if f['properties'].get('class') != 'grass': continue
    g = world(f['geometry']); c = g.centroid
    if not (-100 < c.x < 200 and -70 < c.y < 110) or g.geom_type != 'Polygon': continue
    g = g.buffer(0).difference(unary_union([RB.buffer(.6), BB.buffer(4.5), WE, WA.buffer(3), TW] + [m.buffer(.6) for m in MP] + lawn)).buffer(-.3).buffer(.3)
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.area < 12: continue
        q = q.simplify(.15); lawn.append(q.buffer(.5)); park.append(['edge', [round(v, 2) for p_ in q.exterior.coords for v in p_]]); a, b, c2, d2 = q.bounds
        for i in range(int((a - X0) // CE), int((c2 - X0) // CE) + 1):
            for j in range(int((b - Z0) // CE), int((d2 - Z0) // CE) + 1):
                z = q.intersection(box(X0 + i * CE, Z0 + j * CE, X0 + i * CE + CE, Z0 + j * CE + CE))
                for y in getattr(z, 'geoms', [z]):
                    if y.geom_type == 'Polygon' and y.area > .05: park.append(['grass', [round(v, 2) for p_ in list(y.exterior.coords)[:-1] for v in p_]])
        for _ in range(int(q.area / 34)):                          # 잔디밭 나무: 소나무와 느티나무
            t = Point(random.uniform(a, c2), random.uniform(b, d2))
            if q.buffer(-1.2).contains(t) and all(m.distance(t) > 7 for m in MP) and all(math.dist((t.x, t.y), (o[1], o[3])) > 5.2 for o in T[-260:]) and math.dist((t.x, t.y), (98, -52)) > 7 and math.dist((t.x, t.y), (45, -77)) > 8: T.append([3 if random.random() < .6 else 0, round(t.x, 1), round(hg(t.x, t.y), 2), round(t.y, 1), round(random.uniform(.5, .8), 2), 1])
LAWN = unary_union(lawn); tick('lawn')
old = unary_union([Polygon([(s_[1] + s_[3][2 * a] / 100, s_[2] + s_[3][2 * a + 1] / 100) for a in s_[4][k:k + 3]]).buffer(.02) for s_ in L('surface') if s_[0] == 'path' and abs(s_[1]) < 1200 and abs(s_[2]) < 1200 for k in range(0, len(s_[4]), 3)])
CX = unary_union([p.buffer(3.2) for p in CR if p.distance(Point(0, 0)) < 1300]); bands = []; tick('path')
BL = STRtree(BLK := [q for g_ in (RB.buffer(1.0), BB.buffer(1.4), WE.buffer(-3.2), old.buffer(.6), CX) for q in getattr(g_, 'geoms', [g_])] + [m.buffer(1.6) for m in MP])
for f in src('segment'):                                           # 자전거도로: 실제 노선. 차도와 나란하면 난간 안쪽으로 붙인다
    if f['properties'].get('class') != 'cycleway': continue
    l = world(f['geometry'])
    if l.distance(Point(-60, 0)) > 1150 or l.length < 6: continue
    n = max(2, round(l.length / 3)); P = [l.interpolate(k / n, normalized=True) for k in range(n + 1)]; out = []
    for k, q in enumerate(P):
        a, b = P[max(0, k - 1)], P[min(n, k + 1)]; x, z = q.x, q.y
        for j in rtree.query(q.buffer(12)):
            w = RD[j][4] / 2 + 2.0; dd = rl[j].distance(q)
            if RD[j][4] < 9 or dd >= w or dd < .3: continue
            m = rl[j].interpolate(rl[j].project(q)); e = rl[j].interpolate(rl[j].project(q) + 1); vx, vz = e.x - m.x, e.y - m.y; lv = math.hypot(vx, vz) or 1; ab = math.dist((a.x, a.y), (b.x, b.y)) or 1
            if abs((b.x - a.x) * vx + (b.y - a.y) * vz) / ab / lv > .8: x, z = m.x + (q.x - m.x) / dd * w, m.y + (q.y - m.y) / dd * w
        out.append((x, z))
    l = LineString(out).simplify(.25); bx = box(*l.buffer(4).bounds); cut = [BLK[k].intersection(bx) for k in BL.query(l, 'intersects')] + [b_ for b_ in bands if b_.intersects(l)]
    if cut: l = l.difference(unary_union(cut))
    for q in getattr(l, 'geoms', [l]):
        if q.geom_type != 'LineString' or q.length < 5: continue
        n = max(1, round(q.length / 2.5)); bands.append(q.buffer(1.15)); park.append(['cycle', [round(v, 2) for k in range(n + 1) for v in q.interpolate(k / n, normalized=True).coords[0]]])
tick('cycle'); BD = unary_union(bands); BI = STRtree(bands)
hitc = lambda x, z, m: any(bands[k].distance(Point(x, z)) < m for k in BI.query(Point(x, z).buffer(m + .1)))
plaza = [p for p in plaza if p[0] == 'rail' or not hitc(p[1], p[2], 4.5 if p[0] == 'pop' else 1.0) and not LAWN.contains(Point(p[1], p[2]))]; T = [t for t in T if not hitc(t[1], t[3], .25)]
park += [['market', *m[:3], i] for i, m in enumerate(MK)] + [['possibilities', 45, -77, .2], ['lightforest', 98, -52, 0], ['raccoon', -124, 124, 1], ['bikeshed', -132, -15, .5]]
trees = STRtree([Point(t[1], t[3]) for t in T]); LP_ = STRtree([q.buffer(0) for q in lawn] + bands)
def spot(x, z, m, R=26):
    best = None
    for _ in range(260):
        q = Point(x + random.uniform(-R, R), z + random.uniform(-R, R)); d = q.distance(Point(x, z))
        if (not best or d < best[0]) and not len(LP_.query(q.buffer(m + .5), 'intersects')) and free(q, m, m * .75) and used(q, m) and all(math.dist((q.x, q.y), (p[1], p[2])) > m + 4 for p in park if isinstance(p[1], (int, float))): best = (d, q.x, q.y)
    if not best: return None
    q = Point(best[1:]); f = rl[(i := rtree.nearest(q))].interpolate(rl[i].project(q)); return round(q.x, 1), round(q.y, 1), round(math.atan2(f.x - q.x, f.y - q.y), 2)
for k, x, z, m in [('marshmallow', 116, 34, 3), ('marshmallow', 40, 40, 3), ('blooming', -50, 52, 3.5), ('smoke', 128, -34, 3), ('smoke', -118, 62, 3), ('smoke', -300, -100, 3), ('smoke', -205, -135, 3)] + [('rack', x, z, 2.4) for x, z in ((-140, -48), (-120, 25), (-205, -30), (-180, 25), (-235, -5), (-285, -5), (-300, -45), (-280, -110), (-275, -150), (-235, -165), (-195, -150), (-150, -140), (-60, -100), (20, -135), (90, -160), (170, -205), (240, -215), (30, 25), (-85, 60), (120, 10))]:
    q = spot(x, z, m)
    if q: park.append([k, *q])
tick('spots')
ST = [('잠실새내역', -1495, 112, ['2'], 8), ('종합운동장역', -2430, 150, ['2', '9'], 8), ('석촌역', 407, 810, ['8', '9'], 8), ('송파나루역', 909, 150, ['9'], 4), ('몽촌토성역', 898, -547, ['8'], 4), ('삼전역', -1350, 895, ['9'], 4), ('석촌고분역', -520, 1127, ['9'], 4), ('잠실나루역', 117, -898, ['2'], 4)]
for name, sx, sz, ln, num in ST:                                   # 다른 역: 역 위치는 지도 자료, 출입구 자리는 큰길 보도에서 고른 추정
    c0 = Point(sx, sz); C = []
    for i in rtree.query(c0.buffer(150)):
        if RD[i][4] < (6 if name == '잠실나루역' else 9): continue
        for side in ('left', 'right'):
            o = rl[i].parallel_offset(RD[i][4] / 2 + 4.6, side)
            if o.is_empty or o.geom_type != 'LineString': continue
            t = 2
            while t < o.length:
                q = o.interpolate(t); e = o.interpolate(min(o.length, t + 1)); t += 6; ln2 = LineString([(q.x - (e.x - q.x) * 6, q.y - (e.y - q.y) * 6), (q.x + (e.x - q.x) * 6, q.y + (e.y - q.y) * 6)]).buffer(2.2)
                if 25 < q.distance(c0) < 150 and all(rl[j].distance(ln2) > RD[j][4] / 2 + .3 for j in rtree.query(q.buffer(20))) and not any(polyb[k].intersects(ln2) for k in tree.query(ln2)): C.append((abs(q.distance(c0) - 70), q.x, q.y, math.atan2(e.x - q.x, e.y - q.y)))
    C.sort(); got = []
    for d, x, z, r_ in C:
        if len(got) < num and all(math.dist((x, z), g[:2]) > 26 for g in got):
            got.append((x, z)); PR.append(['subway', round(x, 2), round(hg(x, z), 2), round(z, 2), round(r_ + (math.pi if (math.sin(r_) * (sx - x) + math.cos(r_) * (sz - z)) < 0 else 0), 3), name, ln])
    T = [t for t in T if all(math.dist((t[1], t[3]), g) > 5 for g in got)]; LP = [l for l in LP if all(math.dist((l[0], l[2]), g) > 5 for g in got)]; print(name, len(got), end='; ')
# 2026년 12월 28일 지도 목록에서 확인한 정류장 (참고 페이지 33·35번). 롯데월드몰 앞은 지붕 네 개가 한 줄
BUS = [('잠실역7번출구', 37.514656, 127.099492), ('석촌역(한솔병원)', 37.505082, 127.106862), ('석촌호수로', 37.510748, 127.106776), ('잠실역2번출구', 37.512211, 127.101444), ('잠실역', 37.512691, 127.096971)]
for k in range(4):
    x, z = 36.8 + k * 7.33, -148.2 - k * 3.18; PR.append(['bus_stop', round(x, 1), round(hg(x, z), 2), round(z, 1), -2.73, '잠실역1번.11번출구']); T = [t for t in T if math.dist((t[1], t[3]), (x, z)) > 3.4]; plaza = [p for p in plaza if math.dist((p[1], p[2]), (x, z)) > (4 if p[0] != 'rail' else 2.4)]
for f in src('infrastructure') + BUS:                              # 지도에 있는데 빠졌던 버스 정류장. 차도 위에 찍힌 점은 보도로 옮긴다
    own = isinstance(f, tuple)
    if not own and f['properties'].get('class') != 'bus_stop': continue
    q = Point((f[2] - 127.1025) * 88300, (37.5126 - f[1]) * 111000) if own else world(f['geometry']).centroid; nm = f[0] if own else (f['properties'].get('names') or {}).get('primary')
    if not (-3380 < q.x < 1160 and -1800 < q.y < 1150) or any(p[0] == 'bus_stop' and math.dist((p[1], p[3]), (q.x, q.y)) < (5.5 if own else 16) for p in PR): continue
    j = min(rtree.query(q.buffer(40)), key=lambda k: rl[k].distance(q) - RD[k][4] / 2, default=None)
    if j is None: continue
    m_ = rl[j].interpolate(rl[j].project(q)); dd = m_.distance(q) or .1; w = max(dd, RD[j][4] / 2 + 2.4); ok = None
    e_ = rl[j].interpolate(rl[j].project(q) + 1); vx, vz = (q.x - m_.x) / dd, (q.y - m_.y) / dd
    for sh in (0, 6, -6, 12, -12, 18, -18, 26, -26):
        c_ = rl[j].interpolate(rl[j].project(q) + sh); x, z = c_.x + vx * w, c_.y + vz * w; o = Point(x, z)
        if all(rl[k].distance(o) > RD[k][4] / 2 + 1 for k in rtree.query(o.buffer(20))) and not len(tree.query(o, 'dwithin', 2.4)) and all(math.dist(w_, (x, z)) > 9 for w_ in wells): ok = (x, z); break
    if ok: PR.append(['bus_stop', round(ok[0], 1), round(hg(*ok), 2), round(ok[1], 1), round(math.atan2(-vx, -vz), 2), nm]); T = [t for t in T if math.dist((t[1], t[3]), ok) > 3.4]; plaza = [p for p in plaza if math.dist((p[1], p[2]), ok) > (4 if p[0] != 'rail' else 2.4)]
things = STRtree([Point(l[0], l[2]) for l in LP] + [Point(p[1], p[3]) for p in PR]); trees = STRtree([Point(t[1], t[3]) for t in T]); print('bus', sum(p[0] == 'bus_stop' for p in PR))
# ---------- 빈터 채우기: 학교 운동장, 건물 주차장, 가로수 (자리는 건물 사이 실제 빈 공간, 구성은 추정) ----------
W0 = Point(-190, -77).buffer(1000); fills = []
WA2 = [Polygon(t).buffer(.05) for w in L('water') for t in ([(w[1][2 * a] / 100, w[1][2 * a + 1] / 100) for a in w[2][k:k + 3]] for k in range(0, len(w[2]), 3))]; WT = STRtree(WA2)
def hug(r_, m, tr=0):                                             # 네모가 완전히 비어 있는가
    if any(rl[i].distance(r_) < RD[i][4] / 2 + m + .4 for i in rtree.query(r_.buffer(m + 24))) or len(tree.query(r_, 'dwithin', m + .8)): return False
    if any(o.distance(r_) < m + 2 for o in solid) or len(WT.query(r_, 'dwithin', 4)) or len(LP_.query(r_, 'dwithin', .6)) or any(o.distance(r_) < 1 for o in fills[-400:]) or any(r_.distance(Point(w)) < 7 for w in wells): return False
    if len(things.query(r_, 'dwithin', .8)) or any(r_.distance(Point(p[1], p[2])) < 1.5 for p in plaza) or any(r_.distance(Point(p[1], p[2])) < 4 for p in park if isinstance(p[1], (int, float))): return False
    a, b, c, d = r_.bounds; h = [hg(x, z) for x, z in ((a, b), (a, d), (c, b), (c, d))]
    return max(h) - min(h) < 1.2
ang = lambda q: (lambda e: math.atan2(-(e[1][1] - e[0][1]), e[1][0] - e[0][0]))(max(zip(e_ := list(polyb[tree.nearest(q)].minimum_rotated_rectangle.exterior.coords), e_[1:]), key=lambda e: math.dist(*e)))
SG = [(random.uniform(-6, 6), random.uniform(-6, 6)) for _ in range(5)]; gone = []
schools = [world(f['geometry']).buffer(0) for f in src('land_use') if f['properties'].get('class') == 'school'] + [q.buffer(75) for f in src('building') if '학교' in (((f['properties'].get('names') or {}).get('primary')) or '') for q in [world(f['geometry']).centroid] if q.within(W0)]
for sc in schools:
    if not sc.intersects(W0) or any(p[0] == 'field' and sc.distance(Point(p[1], p[2])) < 60 for p in park): continue
    a, b, c, d = sc.bounds; best = None
    for hu, hv in ((44, 26), (36, 22), (30, 18), (23, 14)):
        for _ in range(130):
            q = Point(random.uniform(a, c), random.uniform(b, d)); t = ang(q) + (math.pi / 2 if random.random() < .5 else 0); r_ = rect(q.x, q.y, t, hu, hv)
            if sc.contains(q) and hug(r_, .6): best = (q.x, q.y, t, hu, hv); break
        if best: break
    if best: r_ = rect(*best); fills.append(r_); gone.append(r_); park.append(['field', *[round(v, 2) for v in best]])
tick('fields')
SF = [q for s_ in L('surface') if s_[0] in ('grass', 'pitch') and abs(s_[1] + 190) < 1300 and abs(s_[2] + 77) < 1300 for k in range(0, len(s_[4]), 3) for q in [Polygon([(s_[1] + s_[3][2 * a] / 100, s_[2] + s_[3][2 * a + 1] / 100) for a in s_[4][k:k + 3]])] if q.area > .2]; SFT = STRtree(SF)
cars = []; n0 = 0
for bi, pb in enumerate(polyb):
    if B[bi][2] != 0 or pb.area < 180 or not pb.within(W0): continue
    e = list(pb.minimum_rotated_rectangle.exterior.coords)
    for u, v in zip(e, e[1:]):
        l = math.dist(u, v)
        if l < 11: continue
        t = math.atan2(-(v[1] - u[1]), v[0] - u[0]); mx, mz = (u[0] + v[0]) / 2, (u[1] + v[1]) / 2; nx, nz = mx - pb.centroid.x, mz - pb.centroid.y; k = abs(nx * math.sin(t) + nz * math.cos(t)) or 1; sg = 1 if nx * math.sin(t) + nz * math.cos(t) > 0 else -1; ok = False
        for off in (5.2, 9.5, 15):
            x, z = mx + math.sin(t) * sg * off, mz + math.cos(t) * sg * off
            for n in sorted({min(14, int(l / 2.5)), 8, 5}, reverse=True):
                if n * 2.5 > l + 6: continue
                r_ = rect(x, z, t, n * 1.25, 2.5)
                if len(SFT.query(r_, 'intersects')) or not hug(r_, .9): continue
                T_ = [q for q in trees.query(r_.buffer(.8), 'intersects')]
                if len(T_) > 3: continue
                fills.append(r_); gone.append(r_); park.append(['lot', round(x, 2), round(z, 2), round(t, 3), n, sg]); n0 += n; ok = True; break
            if ok: break
T = [t for t in T if not any(g.distance(Point(t[1], t[3])) < .6 for g in gone if abs(g.bounds[0] - t[1]) < 100 and abs(g.bounds[1] - t[3]) < 100)]; trees = STRtree([Point(t[1], t[3]) for t in T]); FT = STRtree(fills); tick('lots'); add = []; m = 0
for i in range(-125, 126):                                        # 남은 빈터: 8m 간격 나무와 낮은 화단
    for j in range(-125, 126):
        x, z = -190 + i * 8 + random.uniform(-1.6, 1.6), -77 + j * 8 + random.uniform(-1.6, 1.6); q = Point(x, z)
        if not q.within(W0) or len(trees.query(q, 'dwithin', 6.5)) or len(tree.query(q, 'dwithin', 4.2)) or len(FT.query(q, 'dwithin', 1.8)) or len(WT.query(q, 'dwithin', 3)) or len(LP_.query(q, 'dwithin', 1.6)) or any(o.distance(q) < 9 for o in solid) or any(rl[k].distance(q) < RD[k][4] / 2 + 2.6 for k in rtree.query(q.buffer(24))) or len(things.query(q, 'dwithin', 3)) or any(math.dist((x, z), w) < 9 for w in wells): continue
        if any(math.dist((x, z), (p[1], p[2])) < 3 for p in plaza if abs(p[1] - x) < 4) or random.random() < .22: continue
        add.append([random.choice((0, 0, 1, 3)), round(x, 1), round(hg(x, z), 2), round(z, 1), round(random.uniform(.55, .85), 2), 1])
        if random.random() < .2 and not len(SFT.query(q, 'intersects')): plaza.append(['bed', round(x, 1), round(z, 1), round(ang(q), 2)]); m += 1
park = [p for p in park if not (p[0] == 'lot' and any(abs(p[1] - x) < 3 and abs(p[2] - z) < 3 for x, z in ((-324.9, -339.9), (-286.5, -319))))]   # 타워730 광장: 거리뷰에 주차장이 없다
T += add; print('fill: fields', sum(p[0] == 'field' for p in park), 'lots', sum(p[0] == 'lot' for p in park), n0, 'stalls, trees', len(add), 'beds', m); tick('fill')
S('park', park); from collections import Counter; print('park', Counter(p[0] for p in park), round(sum(b.length for b in bands) / 2), 'm cycle')
S('plaza', plaza); print('plaza', len(plaza), [p for p in plaza if p[0] == 'pop'])
S('buildings', B); S('trees', T); S('lamps', LP); S('props', PR); S('shops', shops)
print('buildings', len(B), 'trees', len(T), 'shops', len(shops), 'signed', len(real), Counter(s[5] for s in shops if s[5] in FN).most_common(60))
