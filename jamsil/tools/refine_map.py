"""build_map.py 결과를 위성사진·거리뷰·상호 위치 자료로 바로잡는다. 여러 번 돌려도 같은 결과가 나온다.
사용: python refine_map.py <맵폴더> <place.geojson>"""
import json, math, random, sys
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
    [13, 22, '+샤롯데씨어터', [(-258, 197), (-214, 194), (-212, 226), (-234, 239), (-257, 228)]],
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
T = [t for t in T if not (t[0] == 3 and len(t) > 5)]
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

# ---------- 실제 상호 간판 ----------
K = math.cos(math.radians(37.5126)) * 111320
UP = ('clinic', 'doctor', 'dentist', 'hospital', 'medic', 'school', 'academy', 'tutor', 'education', 'gym', 'fitness', 'yoga', 'pilates', 'lawyer', 'office', 'real_estate', 'church', 'spa', 'massage', 'karaoke', 'golf', 'studio', 'account', 'service')
NO = ('apartment', 'lake', 'station', 'bus_', 'park', 'atm', 'landmark', 'neighborhood', 'road', 'bridge', 'river', 'parking', 'housing', 'condomin')
shut = [Polygon(list(zip(r[2][::2], r[2][1::2]))).buffer(2) for r in RT]
targets = [(p, b[0], b[1], b[3], i) for i, (p, b) in enumerate(zip(polyb, B)) if b[2] == 0 and b[0] in (1, 2, 3, 4, 6, 14) and b[4] != '+롯데호텔월드 연회동' and b[1] > 5]
wing = Polygon([(-337.6, 9.4), (-494, 56.4), (-487, 118.5), (-319.3, 66)]); targets.append((wing, 15, 20, .1, -1))
tt = STRtree([t[0] for t in targets]); bag = defaultdict(list)
for f in json.load(open(PLACE))['features']:
    p = f['properties']; n = ((p.get('names') or {}).get('primary') or '').strip(); c = p.get('basic_category') or ''
    if not n or (p.get('confidence') or 0) < .55 or any(k in c for k in NO) or p.get('operating_status') not in (None, 'open'): continue
    x, y = f['geometry']['coordinates']; q = Point((x - 127.1025) * K, -(y - 37.5126) * 110950)
    if any(s.contains(q) for s in shut): continue
    j = tt.nearest(q)
    if targets[j][0].distance(q) > (30 if targets[j][1] in (14, 15) else 14): continue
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
        if r < (45 if st == 14 else 24): sides.append((r + RD[k][5] * 1.5 - min(l, 30) * .1, a, d, n, l))
    if not sides: continue
    sides.sort(key=lambda s: s[0]); uniq = {}
    for n, cat, cf in sorted(lst, key=lambda q: -q[2]): uniq.setdefault(n.replace(' ', '').lower(), (n, cat, cf))
    lst = sorted(uniq.values(), key=lambda q: (any(k in q[1] for k in UP), -q[2]))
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
                shops.append([round(a[0] + d[0] * u + n[0] * .16, 2), round(y, 2), round(a[1] + d[1] * u + n[1] * .16, 2), round(math.atan2(n[0], n[1]), 3), round(min(w * .9, 5.2), 2), q[0], q[1], fl])
            if done: break
        if done: break
    if bi >= 0: real.add(bi)
for b in B:
    while len(b) > 6: b.pop()
for i in real: B[i].append(1)                                    # 실제 간판이 있는 건물: 임의 간판을 그리지 않는다
# ---------- 잠실역 광장과 넓은 보도: 화단, 벤치, 말뚝, 팝업 매장 (자리는 추정) ----------
ring = json.loads('[' + open(__file__.replace('tools/refine_map.py', 'js/adventure.js')).read().split('export const RING = [')[1].split(']];')[0] + ']]'); solid = [Polygon(ring)] + [s.buffer(-2) for s in shut]
trees = STRtree([Point(t[1], t[3]) for t in T]); things = STRtree([Point(l[0], l[2]) for l in LP] + [Point(p[1], p[3]) for p in PR])
def free(q, m, tm=None):
    if any(rl[i].distance(q) < RD[i][4] / 2 + m + 1.2 for i in rtree.query(q.buffer(m + 22))): return False
    if any(polyb[i].distance(q) < m + 2 for i in tree.query(q.buffer(m + 3))) or any(s.distance(q) < m + 2 for s in solid): return False
    if any(math.dist(w, (q.x, q.y)) < m + 7 for w in wells): return False
    return not len(trees.query(q.buffer(tm if tm is not None else m + .4), 'intersects')) and not len(things.query(q.buffer(m + .5), 'intersects'))
plaza = []; used = lambda q, m: all(q.distance(Point(p[1], p[2])) > m + (5 if p[0] == 'pop' else 1.6) for p in plaza)
for k, (x, z, name) in enumerate([(-120, -45, '겨울 팝업스토어'), (-150, -5, '디저트 팝업'), (-190, -140, '북 팝업'), (-262, -8, '뷰티 팝업'), (60, -45, '캐릭터 팝업'), (120, -25, '크리스마스 마켓'), (10, 5, '굿즈 팝업'), (-70, 75, '플리마켓')]):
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
S('plaza', plaza); print('plaza', len(plaza), [p for p in plaza if p[0] == 'pop'])
S('buildings', B); S('trees', T); S('lamps', LP); S('props', PR); S('shops', shops)
print('buildings', len(B), 'trees', len(T), 'shops', len(shops), 'signed', len(real), [s[5] for s in shops if '맥도' in s[5]])
