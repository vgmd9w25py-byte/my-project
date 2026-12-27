"""download.py가 받은 실제 지도(Overture Maps, OpenStreetMap 기반)를 게임용 cities/*.js로 바꾼다.
사용: python make_cities.py <pkl 폴더> <출력 폴더> [도시]      필요: shapely, numpy
좌표는 게임 단위의 10배 정수. x는 동쪽, z는 남쪽."""
import sys, json, math, pickle, random, collections
import numpy as np, shapely
from shapely.geometry import box, Point, LineString, Polygon
from shapely.ops import unary_union, substring
from shapely.strtree import STRtree

# 중심 위도, 경도, 반지름(m), 한 칸이 몇 m, 높이 정보가 없을 때의 범위(m), 랜드마크[모형, 위도, 경도, 이름, 회전, 비울 반지름]
C = dict(
  newyork=(40.7530, -73.9815, 700, 2.6, (25, 90), [
    ('empire', 40.7484, -73.9857, '엠파이어 스테이트 빌딩', -.506, 13), ('chrysler', 40.7516, -73.9755, '크라이슬러 빌딩', -.506, 9), ('grandcentral', 40.7527, -73.9772, '그랜드 센트럴역', -.506, 11),
    ('timessq', 40.7583, -73.9853, '타임스 스퀘어', -.506, 7), ('timessq', 40.7560, -73.9868, '타임스 스퀘어', -.506, 7), ('library', 40.7532, -73.9820, '뉴욕 공립 도서관', 1.06, 11)]),
  seoul=(37.5735, 126.9790, 750, 2.7, (9, 32), [
    ('gwang', 37.5786, 126.9770, '경복궁 근정전', 0, 15), ('gate', 37.5760, 126.9769, '광화문', 0, 9), ('sejong', 37.5727, 126.9769, '세종대왕상', 0, 4), ('admiral', 37.5710, 126.9769, '이순신 장군상', 0, 4),
    ('cityhall', 37.5668, 126.9784, '서울시청', 0, 11), ('jogye', 37.5740, 126.9820, '조계사', 0, 8)]),
  jamsil=(37.5120, 127.1010, 750, 2.7, (14, 45), [
    ('lotte', 37.5126, 127.1026, '롯데월드타워', 0, 11), ('magic', 37.5088, 127.1001, '롯데월드 매직아일랜드', 0, 11), ('adventure', 37.5112, 127.0981, '롯데월드 어드벤처', 0, 15)]),
  namsan=(37.5565, 126.9805, 850, 3.0, (9, 34), [
    ('nseoul', 37.5512, 126.9882, 'N서울타워', 0, 12), ('sungnye', 37.5600, 126.9754, '숭례문', 0, 9), ('cathedral', 37.5633, 126.9873, '명동대성당', 0, 9),
    ('oldstation', 37.5560, 126.9716, '옛 서울역', 1.571, 10), ('bank', 37.5620, 126.9805, '한국은행 화폐박물관', .5, 8)]),
  tokyo=(35.7122, 139.8030, 850, 3.0, (8, 24), [
    ('skytree', 35.7100, 139.8107, '도쿄 스카이트리', 0, 12), ('sensoji', 35.7147, 139.7967, '센소지', 0, 13), ('pagoda', 35.7144, 139.7955, '센소지 오층탑', 0, 7), ('kaminari', 35.7111, 139.7963, '가미나리몬', 0, 4),
    ('flame', 35.7098, 139.8003, '아사히 황금 불꽃', 0, 8), ('torii', 35.7151, 139.7976, '아사쿠사 신사', 0, 4)]),
  paris=(48.8580, 2.2955, 750, 2.7, (18, 26), [('eiffel', 48.8583, 2.2945, '에펠탑', -.785, 20), ('chaillot', 48.8620, 2.2885, '샤요 궁', -.785, 12)]),
  london=(51.5040, -0.1245, 700, 2.6, (15, 30), [
    ('bigben', 51.5006, -0.1248, '빅 벤', 0, 13), ('londoneye', 51.5033, -0.1196, '런던 아이', .7, 10), ('abbey', 51.4994, -0.1275, '웨스트민스터 사원', 0, 13), ('nelson', 51.5078, -0.1280, '트래펄가 광장', 0, 5), ('phoneboxes', 51.5024, -0.1262, '', 0, 0)]),
  rome=(41.8940, 12.4850, 750, 2.7, (12, 21), [
    ('colosseum', 41.8902, 12.4922, '콜로세움', .3, 26), ('triumph', 41.8898, 12.4906, '콘스탄티누스 개선문', .9, 8), ('pantheon', 41.8986, 12.4769, '판테온', 0, 11), ('vitt', 41.8946, 12.4831, '조국의 제단', -.5, 16),
    ('trajan', 41.8958, 12.4843, '트라야누스 기둥', 0, 4)]),
)
W = dict(motorway=7.5, trunk=7.8, primary=7.2, secondary=6.4, tertiary=5, residential=3.7, unclassified=3.7, living_street=3.2, pedestrian=3.2, service=2)
DRIVE = set(W) - {'pedestrian', 'service'}
GREEN = {'park', 'horticulture', 'managed', 'recreation', 'cemetery', 'golf'}
import os
src, out = sys.argv[1:3]; only = sys.argv[3:]
D = {t: pickle.load(open(f'{src}/{t}.pkl', 'rb')) for t in ('building', 'segment', 'water', 'land_use')}
KO = {'言問通り':'고토토이도리', '雷門通り':'가미나리몬도리', '仲見世通り':'나카미세도리', '浅草通り':'아사쿠사도리', '江戸通り':'에도도리', '馬道通り':'우마미치도리', '国際通り':'고쿠사이도리', '伝法院通り':'덴보인도리', '春日通り':'가스가도리', '清澄通り':'기요스미도리', '三ツ目通り':'미쓰메도리', '隅田公園':'스미다공원', 'ホッピー通り':'홋피도리', '花やしき通り':'하나야시키도리', '千束通り':'센조쿠도리', '浅草六区通り':'아사쿠사 롯쿠도리', '新仲見世':'신나카미세', 'タワービュー通り':'타워뷰도리', '桜橋通り':'사쿠라바시도리', '墨堤通り':'보쿠테이도리', '水戸街道':'미토가도', '曳舟川通り':'히키후네가와도리', '雷門仲通り':'가미나리몬 나카도리', 'オレンジ通り':'오렌지도리', '浅草中央通り':'아사쿠사 주오도리', '観音通り':'간논도리', '小梅通り':'고우메도리', '見番通り':'겐반도리'}        # 도쿄 큰길은 한국어 발음을 함께 적는다
if os.path.exists(f'{src}/land.pkl'): D['land'] = pickle.load(open(f'{src}/land.pkl', 'rb'))      # 산과 숲 (있을 때만)
def ko(o):
    n = o.get('names') or {}; v = dict(n.get('common') or []).get('ko') or n.get('primary') or ''
    return '' if any(k in v for k in ('号', '交差点')) else KO[v] + ' ' + v if v in KO else v
def polys(g):
    if g.is_empty: return []
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon'] if g.geom_type != 'GeometryCollection' else [q for p in g.geoms for q in polys(p)]
def rings(g, tol, amin):
    r = []
    for p in polys(g.simplify(tol)):
        if p.area < amin: continue
        r.append([[round(c * 10) for xy in ring.coords[:-1] for c in xy] for ring in [p.exterior, *[i for i in p.interiors if Polygon(i).area > amin]]])
    return r

for key, (la0, lo0, half, s, hdef, marks) in C.items():
    if only and key not in only: continue
    CAP = {'newyork': 8, 'london': 9}.get(key, 12.5)      # 큰 건물뿐인 도시는 더 잘게 나눠야 중간 크기에서 막히지 않는다
    rng = random.Random(7); H = half / s; B = box(-H, -H, H, H); kx = 111320 * math.cos(math.radians(la0)) / s; kz = 110950 / s
    tr = lambda a: np.column_stack([(a[:, 0] - lo0) * kx, -(a[:, 1] - la0) * kz])
    G = lambda o: shapely.make_valid(shapely.transform(shapely.from_wkb(o['geometry']), tr))
    mk = [(t, (lo - lo0) * kx, -(la - la0) * kz, n, a, r) for t, la, lo, n, a, r in marks]
    water = unary_union([g for g in (G(o) for o in D['water'][key] if o['class'] not in ('swimming_pool', 'fairway')) if g.geom_type.endswith('Polygon')]).intersection(B)
    # 도로: 연결점에서 끊어 그래프로 만든다
    raw, feet = [], []
    for o in D['segment'][key]:
        if o['subtype'] != 'road': continue
        fl = [v for f in (o.get('road_flags') or []) for v in (f.get('values') or [])]
        if 'is_tunnel' in fl or 'is_indoor' in fl: continue
        g = G(o)
        if g.geom_type != 'LineString': continue
        if o['class'] in ('footway', 'path', 'cycleway'): feet.append(g); continue
        if o['class'] not in W: continue
        cs = sorted({0., 1., *[c['at'] for c in (o['connectors'] or [])]})
        for a, b in zip(cs, cs[1:]):
            q = substring(g, a, b, normalized=True)
            if q.geom_type != 'LineString' or q.length < .3 or not B.covers(q): 
                q = q.intersection(B)
                if q.geom_type != 'LineString' or q.length < 1: continue
            raw.append((q.simplify(.25), o['class'], ko(o)))
    nodes, names, edges = {}, [''], []
    nid = lambda p: nodes.setdefault((round(p[0], 1), round(p[1], 1)), len(nodes))
    for q, c, n in raw:
        if n not in names: names.append(n)
        cs = list(q.coords); edges.append([nid(cs[0]), nid(cs[-1]), c, names.index(n), cs])
    par = list(range(len(nodes)))                      # 차가 갇히지 않게 가장 큰 연결망만 주행용으로
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for e in edges:
        if e[2] in DRIVE: par[find(e[0])] = find(e[1])
    big = collections.Counter(find(e[0]) for e in edges if e[2] in DRIVE).most_common(1)[0][0]
    roads = unary_union([LineString(e[4]).buffer(W[e[2]] / 2, cap_style='round') for e in edges]); shapely.prepare(roads)
    # 녹지와 광장
    lu = [(o['subtype'], G(o)) for o in D['land_use'][key]] + [('park', G(o)) for o in D.get('land', {}).get(key, []) if o['subtype'] in ('forest', 'grass', 'shrub')]
    green = unary_union([g for t, g in lu if t in GREEN and g.geom_type.endswith('Polygon')]).intersection(B).difference(water)
    plaza = unary_union([g for t, g in lu if t == 'pedestrian' and g.geom_type.endswith('Polygon')]).intersection(B).difference(water).difference(green)
    paths = [q for f in feet for q in (lambda x: getattr(x, 'geoms', [x]))(f.intersection(green)) if q.geom_type == 'LineString' and q.length > 1.5]
    # 건물: 큰 것은 구멍에 들어갈 크기로 나눈 방향 있는 상자
    blds, shapes = [], []
    clear = unary_union([Point(x, z).buffer(r) for _, x, z, _, _, r in mk if r])
    def split(p, dep=0):
        r = p.minimum_rotated_rectangle
        if r.geom_type != 'Polygon': return
        c = np.array(r.exterior.coords[:4]); a, b = c[1] - c[0], c[2] - c[1]; la_, lb = np.hypot(*a), np.hypot(*b)
        if la_ < lb: a, b, la_, lb = b, a, lb, la_
        fill = p.area / max(r.area, .01)
        if dep < 7 and (la_ > CAP or (fill < .68 and la_ > 5)):
            m = c.mean(0); u, v = a / la_, b / max(lb, .01); R = 200
            for sg in (-1, 1):
                hp = Polygon([m - v * R, m + v * R, m + v * R + u * R * sg, m - v * R + u * R * sg])
                for q in polys(p.intersection(hp)): 
                    if q.area > 4: yield from split(q, dep + 1)
            return
        if lb < 1.3: return
        k = math.sqrt(min(1, fill / .95)); ang = math.atan2(-a[1], a[0]); m = np.array(p.representative_point().coords[0]) if fill < .6 else c.mean(0)
        yield m[0], m[1], la_ * k, lb * k, ang
    for o in D['building'][key]:
        if o['class'] in ('roof', 'bridge', 'carport', 'shed'): continue
        for p in polys(G(o)):
            if p.area < 6.5 or not B.contains(p.centroid): continue
            p = p.intersection(B)
            m = o['height'] or (o['num_floors'] or 0) * 3.4 or rng.uniform(*hdef) * min(1, .55 + p.area / 160)
            if not o['height'] and any(t == 'magic' and math.hypot(p.centroid.x - x, p.centroid.y - z) < 42 for t, x, z, *_ in mk): m = min(m, 8)      # 놀이공원 시설은 낮게
            u = max(2, m / s); u = u if u < 11 else min(24, 11 + (u - 11) * .16)
            for q0 in polys(p):
                for x, z, w, d, ang in split(q0):
                    q = shapely.affinity.translate(shapely.affinity.rotate(box(-w / 2, -d / 2, w / 2, d / 2), -ang, use_radians=True, origin=(0, 0)), x, z)
                    if clear.intersects(q) or roads.intersection(q).area > q.area * .3 or (not water.is_empty and water.contains(q.centroid)): continue
                    st = 0
                    if key == 'seoul' and w * d < 60 and ((z < -kz * .0040 and x > kx * .0025) or (z < -kz * .0025 and abs(x + kx * .002) < kx * .0032)): st, u2 = 1, min(u, 3.2)     # 북촌과 궁궐: 한옥
                    else: u2 = u
                    blds += [round(x * 10), round(z * 10), round(w * 10), round(d * 10), round(ang * 100), round(u2 * 10), st]; shapes.append(q)
    tree = STRtree(shapes)
    def free(x, z, r, road=True, wet=False):
        p = Point(x, z)
        if not B.contains(p.buffer(1)) or clear.contains(p) or (not wet and water.intersects(p.buffer(r))) or (road and roads.intersects(p.buffer(r * .6))): return False
        return len(tree.query(p.buffer(r), predicate='intersects')) == 0
    walk = []
    seen = set()
    for a, b, c, n, cs in edges:
        if c == 'service': continue
        L = LineString(cs); w = W[c] / 2 + 1
        for sg in (-1, 1):
            t = 1.6
            while t < L.length - 1:
                p, q = L.interpolate(t), L.interpolate(min(L.length, t + .2)); dx, dz = q.x - p.x, q.y - p.y; k = math.hypot(dx, dz) or 1
                x, z = p.x - dz / k * w * sg, p.y + dx / k * w * sg; cell = (round(x / 2.2), round(z / 2.2)); t += 3
                if cell in seen or not free(x, z, .55): continue
                seen.add(cell); walk.append((round(x * 10), round(z * 10), round(math.atan2(dz * sg, -dx * sg) * 10)))
    def sprinkle(g, gap, r, cap, road=True, wet=False):
        pts, used = [], set()
        for p in polys(g):
            x0, z0, x1, z1 = p.bounds; shapely.prepare(p); n = int(min(6000, p.area / gap ** 2 * 1.3))
            for _ in range(n):
                x, z = rng.uniform(x0, x1), rng.uniform(z0, z1); cell = (int(x / gap), int(z / gap))
                if cell in used or not p.contains(Point(x, z)) or not free(x, z, r, road, wet): continue
                used.add(cell); pts.append((round(x * 10), round(z * 10)))
        rng.shuffle(pts); return pts[:cap]
    rng.shuffle(walk); walk = walk[:5200]
    gp = sprinkle(green, 2.7, .9, 2600); pp = sprinkle(plaza, 3.2, .8, 700); wp = sprinkle(water.buffer(-2.6), 11, 0, 90, road=True, wet=True)
    flat = lambda l: [v for t in l for v in t]
    data = dict(half=round(H, 1), scale=s, center=[la0, lo0], names=names, nodes=len(nodes),
      edges=[[a, b, round(W[c] * 10), n, int(c in DRIVE and find(a) == big), *[round(v * 10) for xy in cs for v in xy]] for a, b, c, n, cs in edges],
      water=rings(water, .35, 6), green=rings(green, .4, 8), plaza=rings(plaza, .4, 8), paths=[[round(v * 10) for xy in q.simplify(.4).coords for v in xy] for q in paths],
      blds=blds, walk=flat(walk), gp=flat(gp), pp=flat(pp), wp=flat(wp), marks=[[t, round(x * 10), round(z * 10), n, a] for t, x, z, n, a, r in mk if r])
    js = f"// {key}: © OpenStreetMap contributors, Overture Maps Foundation (ODbL). tools/make_cities.py가 만든 파일\nCITY.{key}=" + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(f'{out}/{key}.js', 'w').write(js)
    print(key, 'half', round(H), 'KB', len(js.encode()) // 1024, 'blds', len(blds) // 7, 'edges', len(edges), 'walk', len(walk), 'green', len(gp), 'plaza', len(pp), 'boats', len(wp), flush=True)
