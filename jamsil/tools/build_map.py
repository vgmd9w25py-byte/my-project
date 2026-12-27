"""원본 GeoJSON -> 게임용 맵. 사용: python build_map.py <원본폴더> <출력폴더>
좌표: 원점 = 롯데월드타워(127.1025E, 37.5126N), x = 동쪽 m, z = 남쪽 m."""
import heapq, json, math, random, sys
from collections import defaultdict
import mapbox_earcut as earcut
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely import STRtree, make_valid
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, box, shape
from shapely.ops import substring, unary_union
from shapely.prepared import prep

SRC, OUT = sys.argv[1], sys.argv[2]
random.seed(7)
O = (127.1025, 37.5126)
KX, KY = 111320 * math.cos(math.radians(O[1])), 110950
X0, Z0, X1, Z1 = -3400, -3088, 2824, 2936     # 게임 영역: 잠실역 반경 3km (서쪽은 종합운동장까지)
AREA = box(X0, Z0, X1, Z1)
CELL = 8
NX, NZ = (X1 - X0) // CELL + 1, (Z1 - Z0) // CELL + 1

def local(g):
    return affine_transform(g, [KX, 0, 0, -KY, -O[0] * KX, O[1] * KY])

def load(t):
    r = []
    for f in json.load(open(f'{SRC}/{t}.geojson'))['features']:
        g = local(shape(f['geometry']))
        if not g.is_valid: g = make_valid(g)
        p = f['properties']; p['name'] = (p.get('names') or {}).get('primary')
        r.append((g, p))
    return r

def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [q for p in getattr(g, 'geoms', []) for q in polys(p)]

def dump(name, rows):
    with open(f'{OUT}/{name}.json', 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n')
    print(name, len(rows))

seg, bld, parts = load('segment'), load('building'), load('building_part')
water, luse, land, infra = load('water'), load('land_use'), load('land'), load('infrastructure')

# ---------- 물 ----------
river = unary_union([g.intersection(AREA) for g, p in water if p['subtype'] == 'river' and g.area > 0]).buffer(0)
lake = unary_union([g.intersection(AREA) for g, p in water if p['subtype'] in ('lake', 'pond', 'water', 'reservoir', 'stream') and g.area > 300])
lake = lake.difference(river)
seokchon = [g for g, p in water if p['name'] == '석촌호수'][0]

# ---------- 도로 ----------
W = {'trunk': (4, 3.4), 'primary': (4, 3.2), 'secondary': (3, 3.2), 'tertiary': (2, 3.2),
     'residential': (2, 2.9), 'living_street': (2, 2.6), 'unclassified': (2, 3), 'service': (1, 4.4), 'unknown': (1, 4)}
WALK = {'trunk': 0, 'primary': 4.5, 'secondary': 4, 'tertiary': 2.8, 'residential': 0, 'living_street': 0, 'unclassified': 1.5, 'service': 0, 'unknown': 0}
RANK = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'unknown']

def flag(p, name, at):
    for r in p.get('road_flags') or p.get('rail_flags') or []:
        if name in r['values']:
            b = r.get('between')
            if not b or b[0] <= at <= b[1]: return True
    return False

def level(p, at):
    for r in p.get('level_rules') or []:
        b = r.get('between')
        if not b or b[0] <= at <= b[1]: return r['value']
    return 0

def oneway(p):
    for a in p.get('access_restrictions') or []:
        w = a.get('when') or {}
        if a['access_type'] == 'denied' and w.get('heading') == 'backward' and not w.get('mode') and not w.get('using'): return 1
    return 0

edges, foot, rail = [], [], []
nodes, nodeid = [], {}
def node(cid, pt):
    if cid not in nodeid:
        nodeid[cid] = len(nodes); nodes.append((pt.x, pt.y))
    return nodeid[cid]

for g, p in seg:
    if g.geom_type != 'LineString' or g.length < .5: continue
    c = p.get('class')
    cs = sorted(p.get('connectors') or [], key=lambda q: q['at'])
    if p['subtype'] == 'rail':
        ats = [k / 60 for k in range(61)]
        for a, b in zip(ats, ats[1:]):
            if level(p, (a + b) / 2) > 0 or flag(p, 'is_bridge', (a + b) / 2): rail.append((substring(g, a, b, True), c))
        continue
    if p['subtype'] != 'road': continue
    if c not in W:
        if level(p, .5) == 0 and not flag(p, 'is_tunnel', .5): foot.append((g, c))
        continue
    if flag(p, 'is_under_construction', .5): continue
    for a, b in zip(cs, cs[1:]):
        if b['at'] - a['at'] < 1e-6: continue
        s = substring(g, a['at'], b['at'], True); m = (a['at'] + b['at']) / 2
        if s.geom_type != 'LineString' or s.length < .3 or flag(p, 'is_tunnel', m) or level(p, m) < 0: continue
        n, w = W[c]; ow = oneway(p)
        if flag(p, 'is_link', m): n = 1 if c != 'trunk' else 2
        if not ow and c in ('trunk', 'primary', 'secondary'): n = 6 if c != 'secondary' else 4
        edges.append(dict(a=node(a['connector_id'], Point(s.coords[0])), b=node(b['connector_id'], Point(s.coords[-1])),
                          g=s, ow=ow, n=n, w=n * w + (.8 if n > 1 else 0), c=c, br=flag(p, 'is_bridge', m) or level(p, m) > 0,
                          lv=max(1, level(p, m)), name=p['name'] or ''))
print('edges', len(edges), 'bridges', sum(e['br'] for e in edges), 'rail', len(rail))
major = unary_union([e['g'].buffer(e['w'] / 2) for e in edges if not e['br'] and RANK.index(e['c']) <= 3])

# ---------- 지형 고도 ----------
def raster(g):
    im = Image.new('L', (NX, NZ), 0); d = ImageDraw.Draw(im)
    for p in polys(g):
        d.polygon([((x - X0) / CELL, (z - Z0) / CELL) for x, z in p.exterior.coords], fill=1)
        for h in p.interiors: d.polygon([((x - X0) / CELL, (z - Z0) / CELL) for x, z in h.coords], fill=0)
    return np.array(im, bool)
dist = lambda m: ndimage.distance_transform_edt(~m) * CELL if m.any() else np.full((NZ, NX), 1e4)
ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
park = unary_union([g.intersection(AREA) for g, p in luse if p['name'] and '한강' in p['name'] and '공원' in p['name']]
                   + [g.intersection(AREA) for g, p in land if p['name'] == '한강백사장'])
rm, lm = raster(river), raster(lake)
dr, dl, dp, dm = dist(rm), dist(lm), dist(raster(park)), dist(raster(major))
H = np.zeros((NZ, NX))
H = np.minimum(H, -4.4 * ss(1 - dp / 34))                       # 한강 둔치
H = np.minimum(H, -5.6 * ss(1 - (dr - 4) / 30))                 # 강변
guard = ss((dm - 2) / 18)                                       # 큰길은 평평하게
H = np.where(dl < dr, np.minimum(H, -4.3 * ss(1 - (dl - 9) / 26) * np.maximum(guard, ss(1 - (dl - 4) / 10))), H)
H = np.where(rm, -7.2 - np.minimum(dist(~rm), 40) * .09, H)
H = np.where(lm, -5.6 - np.minimum(dist(~lm), 30) * .08, H)
H = ndimage.gaussian_filter(H, .7)
RIVER_Y, LAKE_Y = -6.4, -4.9

def hgt(x, z):
    u = min(max((x - X0) / CELL, 0), NX - 1.001); v = min(max((z - Z0) / CELL, 0), NZ - 1.001)
    i, j = int(u), int(v); u -= i; v -= j
    return float((H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v)

# ---------- 교량 높이 ----------
grounded = set()
adj = defaultdict(list)
for e in edges:
    if e['br']:
        adj[e['a']].append((e['b'], e['g'].length)); adj[e['b']].append((e['a'], e['g'].length))
    else: grounded |= {e['a'], e['b']}
D = {n: 0 for n in adj if n in grounded or len(adj[n]) == 1 and not AREA.buffer(-60).contains(Point(nodes[n]))}
q = [(0, n) for n in D]; heapq.heapify(q)
while q:
    d, n = heapq.heappop(q)
    if d > D[n]: continue
    for m, l in adj[n]:
        if d + l < D.get(m, 1e9): D[m] = d + l; heapq.heappush(q, (d + l, m))
def deck(e, t):
    L = e['g'].length; d = min(D.get(e['a'], 0) + t * L, D.get(e['b'], 0) + (1 - t) * L)
    p = e['g'].interpolate(t, normalized=True); wet = river.distance(p) < 90 or lake.distance(p) < 10
    top = 3.2 if wet else 6.2 * e['lv']
    base = max(hgt(*nodes[e['a']]) * (1 - t) + hgt(*nodes[e['b']]) * t, hgt(p.x, p.y))
    if wet: base = max(base, min(0, base + d * .06))
    return base + top * float(ss(np.array(d / (45 if wet else 105))))

rows, elines = [], []
for i, e in enumerate(edges):
    g = e['g'].simplify(.12)
    step = 10 if e['br'] else 18
    n = max(1, round(g.length / step)); ts = sorted({k / n for k in range(n + 1)} | {g.project(Point(c), normalized=True) for c in g.coords})
    pts, last = [], -1
    for t in ts:
        if t - last < 1.2 / max(g.length, 1.3) and 0 < t < 1: continue
        p = g.interpolate(t, normalized=True); last = t
        pts += [round(p.x, 2), round(deck(e, t) if e['br'] else hgt(p.x, p.y), 2), round(p.y, 2)]
    rows.append([e['a'], e['b'], e['ow'], e['n'], round(e['w'], 1), RANK.index(e['c']), int(e['br']), e['name'], pts])
dump('roads', rows)
# 잠실철교 / 지상 2호선
rrows = []
for g, c in rail:
    g = g.intersection(AREA)
    for l in ([g] if g.geom_type == 'LineString' else getattr(g, 'geoms', [])):
        if l.geom_type != 'LineString' or l.length < 5: continue
        n = max(1, round(l.length / 12)); pts = []
        for k in range(n + 1):
            p = l.interpolate(k / n, normalized=True); pts += [round(p.x, 2), 7.5 if c != 'monorail' else 5.5, round(p.y, 2)]
        rrows.append([c, pts])
dump('rails', rrows)

# ---------- 건물 ----------
def style(p, area, h):
    c, s, n = p.get('class'), p.get('subtype'), p.get('name') or ''
    if c == 'roof' or c == 'shelter': return 7
    if n.startswith('롯데월드몰') or n == '롯데백화점' or n == '롯데월드': return 5
    if c == 'hotel' or '호텔' in n: return 4
    if c == 'apartments' or (s == 'residential' and h > 24): return 0
    if c in ('school', 'church', 'public', 'hospital', 'university', 'kindergarten') or s in ('education', 'civic', 'religious', 'medical'): return 6
    if c == 'office' or h > 45: return 3
    if c in ('commercial', 'retail', 'parking') or s == 'commercial': return 2
    if c in ('residential', 'house') or area < 330: return 1
    return 2

known, items = defaultdict(list), []
partids = {p['building_id'] for _, p in parts}
TOWER = '63a5ee87-0cbf-4c8f-a75e-08c527397d02'
names = {p['id']: (p['name'], p.get('class'), p.get('subtype')) for _, p in bld}
SKIP_NAMES = {'올림픽 주경기장', '잠실야구장'}     # 전용 모델
allb = [(g, p) for g, p in bld if p['id'] not in partids and not p.get('is_underground')]
for g, p in parts:
    if p['building_id'] == TOWER: continue
    n, c, s = names.get(p['building_id'], (None, None, None))
    p['name'] = p['name'] or n; p['class'] = p.get('class') or c; p['subtype'] = s
    allb.append((g, p))
for g, p in allb:
    if p['name'] in SKIP_NAMES or p['id'] == TOWER: continue
    if not AREA.contains(g.centroid): continue
    h = p.get('height') or (p.get('num_floors') and p['num_floors'] * (2.9 if p.get('class') == 'apartments' else 3.5) + 1.2)
    key = 'a' if p.get('class') == 'apartments' else 'o'
    if h: known[key].append((g.centroid.x, g.centroid.y, h))
    items.append([g, p, h, key])
K = {k: np.array(v) for k, v in known.items()}
for it in items:
    g, p, h, key = it
    if h: continue
    c = p.get('class')
    if c in ('roof', 'shelter'): it[2] = 4.2; continue
    if p['name'] == '롯데월드': it[2] = 34; continue
    if p['name'] in ('잠실체육관', '서울특별시 학생체육관'): it[2] = 24; continue
    a = K[key]; d = np.hypot(a[:, 0] - g.centroid.x, a[:, 1] - g.centroid.y)
    o = np.argsort(d)[:5]; near = a[o][d[o] < 260][:, 2]
    if key == 'a' and len(near): it[2] = float(np.median(near)) + random.choice([-2.9, 0, 0, 2.9])
    elif g.area < 40: it[2] = 3.4
    elif g.area < 330: it[2] = random.choice([10.5, 14, 14, 17.5, 17.5])
    else: it[2] = min(38, max(9, float(np.median(near)) if len(near) else 16) + random.choice([-3.5, 0, 3.5]))
brows, bgeo = [], []
MALL_H = 36
retail = []
for g, p in bld:
    if p['name'] == '롯데백화점': retail.append(['dept', 58.8, g])
    if p['name'] == '롯데월드몰': retail.append(['mall' if g.centroid.x > 20 else 'avenuel', MALL_H, g])
for g, p, h, key in items:
    for q in polys(g):
        q = q.simplify(.25)
        if q.geom_type != 'Polygon' or q.area < 8: continue
        c = list(q.exterior.coords)[:-1]; y = min(hgt(x, z) for x, z in c)
        mh = p.get('min_height') or (p.get('min_floor') or 0) * 3.3
        if p['name'] == '롯데백화점': bgeo.append(q); continue
        if p['name'] == '롯데월드몰':
            if h <= MALL_H + 1 or q.area < 5000: bgeo.append(q); continue
            mh = MALL_H + 1
        if h <= mh + 1: continue
        rings = [[round(v * 100) for xy in list(r.coords)[:-1] for v in xy] for r in [q.exterior, *q.interiors] if Polygon(r).area > 6]
        brows.append([style(p, q.area, h), round(h, 1), round(mh, 1), round(y, 2), p['name'] or '', rings]); bgeo.append(q)
dump('buildings', brows)
dump('retail', [[k, h, [round(v, 2) for xy in list(max(polys(g.simplify(.6)), key=lambda q: q.area).exterior.coords)[:-1] for v in xy]] for k, h, g in retail])
allbuild = unary_union([b.buffer(.3) for b in bgeo])
towerfoot = [g for g, p in bld if p['id'] == TOWER][0]
stad = {p['name']: g for g, p in bld if p['name'] in SKIP_NAMES}
blocked = unary_union([allbuild, towerfoot.buffer(6), *[g.buffer(8) for g in stad.values()]])

# ---------- 지표면 레이어 ----------
flat = [e for e in edges if not e['br']]
road = unary_union([e['g'].buffer(e['w'] / 2, quad_segs=4) for e in flat]).simplify(.1).intersection(AREA)
road = road.difference(towerfoot.buffer(4)).buffer(0)
walk = unary_union([e['g'].buffer(e['w'] / 2 + WALK[e['c']], quad_segs=4) for e in flat if WALK[e['c']]]
                   + [g.buffer(1.6, quad_segs=3) for g, c in foot if c != 'steps']
                   + [g for g, p in luse if p['subtype'] == 'pedestrian']
                   + [g for g, p in luse if p['name'] and p['name'].startswith('롯데월드타워 &')])
walk = walk.simplify(.12).intersection(AREA).difference(road).difference(lake).difference(river).buffer(0)
sel = lambda f: unary_union([g.buffer(0) for g, p in [*luse, *land] if g.area > 0 and f(p)] or [Polygon()]).intersection(AREA)
pitch = sel(lambda p: p.get('class') in ('pitch', 'playground', 'track')).difference(road).difference(walk).buffer(0)
green = sel(lambda p: p.get('class') in ('park', 'grass', 'garden', 'wood', 'scrub', 'forest', 'grassland', 'recreation_ground', 'golf', 'greenfield', 'traffic_island'))
apt = sel(lambda p: p.get('class') == 'residential')
band = unary_union([river.buffer(26), seokchon.buffer(24)]).intersection(AREA)
green = unary_union([green, band, apt.difference(allbuild.buffer(5)).buffer(-1.5)]).difference(road).difference(walk).difference(pitch).buffer(0).simplify(.15)
rest = AREA.difference(unary_union([road, walk, pitch, green]))
shore = seokchon.simplify(1).buffer(2).buffer(-2)
bigroad = unary_union([e['g'].buffer(e['w'] / 2 + 3) for e in edges if RANK.index(e['c']) <= 3])
path = shore.buffer(8.6).difference(shore.buffer(5.4)).difference(unary_union([road, bigroad, allbuild])).buffer(0)     # 석촌호수 붉은 산책로
JX, JZ = -210, -76                                               # 잠실역 (2·8호선)
subway = []
zone = unary_union([walk, rest]).difference(unary_union([road.buffer(1.2), blocked.buffer(2.5)])).buffer(0)
for k in range(72):
    a = k * math.pi / 36
    for r in range(38, 120, 3):
        x, z = JX + math.cos(a) * r, JZ + math.sin(a) * r
        if any(math.hypot(x - q[0], z - q[1]) < 42 for q in subway): continue
        e = min((e for e in flat if RANK.index(e['c']) <= 2), key=lambda e: e['g'].distance(Point(x, z)))
        d = e['g'].project(Point(x, z)); p, q = e['g'].interpolate(max(0, d - 2)), e['g'].interpolate(d + 2)
        L = math.hypot(q.x - p.x, q.y - p.y) or 1; ux, uz = (q.x - p.x) / L, (q.y - p.y) / L
        if ux * (x - JX) + uz * (z - JZ) < 0: ux, uz = -ux, -uz  # 계단은 교차로 쪽으로 내려간다
        hole = Polygon([(x + ux * s * 5.2 - uz * t * 1.9, z + uz * s * 5.2 + ux * t * 1.9) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        if e['g'].distance(Point(x, z)) < e['w'] / 2 + 9 and zone.contains(hole.buffer(.6)): subway.append((x, z, math.atan2(ux, uz), hole)); break
# 역사(js/subway.js, js/station.js)와 맞물린 자리라 구역을 바꿔도 움직이지 않게 고정한다
subway = [(x, z, a, Polygon([(x + math.sin(a) * s * 5.2 - math.cos(a) * t * 1.9, z + math.cos(a) * s * 5.2 + math.sin(a) * t * 1.9) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))])) for x, z, a in [[-133.0, -76.0, 2.479], [-146.93, -31.83, 0.006], [-127.98, 6.02, 0.538], [-191.0, -43.09, 0.597], [-187.74, 7.07, 0.599], [-229.15, -23.38, -1.897], [-275.88, -20.72, -1.277], [-294.69, -61.07, -0.812], [-271.08, -98.23, 2.892], [-287.37, -140.92, -2.658], [-247.62, -179.37, -2.525]]]
subholes = unary_union([q[3] for q in subway] + [g.buffer(-.6) for _, _, g in retail])
road = road.difference(subholes)
walk, green, pitch, rest = [g.difference(path).difference(subholes).buffer(0) for g in (walk, green, pitch, rest)]
layers = [('road', road), ('walk', walk), ('grass', green), ('pitch', pitch), ('pave', rest), ('path', path)]
fence = shore.buffer(4.6).exterior.difference(bigroad)
dump('lake', [[round(v, 2) for c in l.simplify(.3).coords for v in c] for l in getattr(fence, 'geoms', [fence]) if l.length > 6])

TILE = 208
def tri(p, out):
    vs = [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]
    vs = [v for v in vs if len(v) > 2]
    if not vs: return
    v = np.concatenate(vs); idx = earcut.triangulate_float64(v, np.cumsum([len(r) for r in vs]).astype(np.uint32))
    base = len(out[0]) // 2
    out[0].extend(int(round(c * 100)) for c in v.ravel())
    for a, b, c in idx.reshape(-1, 3):
        A, B, C = v[a], v[b], v[c]
        s = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])
        out[1].extend((int(base + a), int(base + c), int(base + b)) if s > 0 else (int(base + a), int(base + b), int(base + c)))

def cutter(g):
    ps = polys(g); t = STRtree(ps)
    def f(b):
        hit = [ps[i] for i in t.query(b)]
        return [r for p in hit for r in polys(p.intersection(b)) if r.area > .02]
    return f

def tiles(name, g, sub=True):
    cut = cutter(g); rows = []
    for tx in range(X0, X1, TILE):
        for tz in range(Z0, Z1, TILE):
            b = box(tx, tz, min(tx + TILE, X1), min(tz + TILE, Z1)); ps = cut(b)
            if not ps: continue
            i, j = (tx - X0) // CELL, (tz - Z0) // CELL; n = TILE // CELL
            out = ([], []); loc = H[j:j + n + 1, i:i + n + 1]
            if sub and np.ptp(loc) > .12:
                c2 = cutter(unary_union(ps)); big = CELL * 2
                for jj in range(0, n, 2):
                    for ii in range(0, n, 2):
                        h = loc[jj:jj + 3, ii:ii + 3]
                        if not h.size: continue
                        if np.ptp(h) < .05:
                            for p in c2(box(tx + ii * CELL, tz + jj * CELL, tx + ii * CELL + big, tz + jj * CELL + big)): tri(p, out)
                        else:
                            for u in (0, 1):
                                for v in (0, 1):
                                    x, z = tx + (ii + u) * CELL, tz + (jj + v) * CELL
                                    for p in c2(box(x, z, x + CELL, z + CELL)): tri(p, out)
            else:
                for p in ps: tri(p, out)
            rows.append([name, tx, tz, [c - (tz if k % 2 else tx) * 100 for k, c in enumerate(out[0])], out[1]])   # 타일 기준 cm
    return rows
srows = []
for n, g in layers: srows += tiles(n, g)
dump('surface', srows)
wrows = []
for y, g in ((RIVER_Y, river.buffer(6)), (LAKE_Y, lake.buffer(5).difference(river.buffer(6)))):
    out = ([], [])
    for p in polys(g.intersection(AREA)): tri(p.simplify(.4), out)
    wrows.append([y, *out])
dump('water', wrows)

# ---------- 노면 표시 ----------
junc = {}
inc = defaultdict(list)
for e in flat: inc[e['a']].append(e); inc[e['b']].append(e)
for n, es in inc.items():
    maj = [e for e in es if RANK.index(e['c']) <= 5]
    if len(maj) > 2: junc[n] = max(e['w'] for e in maj) / 2 + 3
marks = {'white': [], 'yellow': []}
def dash(line, col, on=None, off=0, w=.15):
    L = line.length
    if on is None: marks[col] += polys(line.buffer(w / 2, cap_style='flat')); return
    d = 1.
    while d + on < L: marks[col] += polys(substring(line, d, d + on).buffer(w / 2, cap_style='flat')); d += on + off
crosses = [g for g, p in infra if p.get('class') == 'crossing' and AREA.contains(g)]
rt = STRtree([e['g'] for e in flat]); ctree = STRtree(crosses)
for e in flat:
    if RANK.index(e['c']) > 3: continue
    L = e['g'].length; a, b = junc.get(e['a'], 0), junc.get(e['b'], 0)
    if L - a - b < 8: continue
    s = substring(e['g'], a, L - b).simplify(.1)
    others = [flat[i]['g'].buffer(flat[i]['w'] / 2) for i in rt.query(s.buffer(3)) if flat[i] is not e and not {flat[i]['a'], flat[i]['b']} & {e['a'], e['b']} and RANK.index(flat[i]['c']) <= 3]
    holes = [crosses[i].buffer(4.5) for i in ctree.query(s.buffer(10))] + others
    hole = unary_union(holes) if holes else None
    lw = (e['w'] - .8) / e['n']
    for k in range(e['n'] + 1):
        o = -e['w'] / 2 + .4 + k * lw
        l = s if abs(o) < .01 else s.offset_curve(o)
        if hole is not None: l = l.difference(hole)
        for q in ([l] if l.geom_type == 'LineString' else getattr(l, 'geoms', [])):
            if q.geom_type != 'LineString' or q.length < 3: continue
            if k in (0, e['n']): dash(q, 'yellow' if e['ow'] and k == 0 else 'white')
            elif not e['ow'] and k * 2 == e['n']:
                dash(q.offset_curve(.16), 'yellow'); dash(q.offset_curve(-.16), 'yellow')
            else: dash(q, 'white', 3, 5)
ncross = 0
for c in crosses:
    near = [flat[i] for i in rt.query(c.buffer(3)) if RANK.index(flat[i]['c']) <= 6]
    if not near: continue
    e = min(near, key=lambda e: e['g'].distance(c)); g = e['g']; d = g.project(c)
    p, q = g.interpolate(max(0, d - .5)), g.interpolate(min(g.length, d + .5)); l = math.hypot(q.x - p.x, q.y - p.y) or 1
    ux, uz = (q.x - p.x) / l, (q.y - p.y) / l; m = g.interpolate(d); ncross += 1; o = -e['w'] / 2 + .5
    while o < e['w'] / 2 - .4:
        cx, cz = m.x - uz * (o + .25), m.y + ux * (o + .25)
        marks['white'].append(Polygon([(cx + ux * a * 2 - uz * b * .25, cz + uz * a * 2 + ux * b * .25) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])); o += .95
mrows = []
for col, ps in marks.items():
    grid = defaultdict(lambda: ([], []))
    for p in ps:
        c = p.centroid
        if AREA.contains(p): tri(p.simplify(.02), grid[int((c.x - X0) // TILE), int((c.y - Z0) // TILE)])
    mrows += [[col, X0 + k[0] * TILE, Z0 + k[1] * TILE, [c - ((Z0 + k[1] * TILE) if q % 2 else (X0 + k[0] * TILE)) * 100 for q, c in enumerate(v[0])], v[1]] for k, v in grid.items()]
dump('marks', mrows)

# ---------- 나무 / 가로등 / 시설물 ----------
trees, lamps, taken = [], [], set()
noTree = prep(unary_union([road.buffer(.4), blocked.buffer(2.2), lake, river, pitch, path.buffer(.5), subholes.buffer(1.5)]))
def plant(x, z, t, gap=5):
    k = (round(x / gap), round(z / gap))
    if k in taken or not (X0 + 5 < x < X1 - 5 and Z0 + 5 < z < Z1 - 5) or noTree.contains(Point(x, z)): return
    taken.add(k); trees.append([t, round(x, 1), round(hgt(x, z), 2), round(z, 1), round(random.uniform(.75, 1.25), 2)])
for e in flat:                                                   # 가로수 (잠실은 은행/플라타너스)
    r = RANK.index(e['c'])
    if not 1 <= r <= 3: continue
    kind = 1 if e['name'] in ('올림픽로', '잠실로') else 0
    for side in (-1, 1):
        l = e['g'].offset_curve(side * (e['w'] / 2 + 1.1))
        if l.geom_type != 'LineString' or l.is_empty: continue
        d = 5
        while d < l.length: p = l.interpolate(d); plant(p.x, p.y, kind, 6); d += 9
        l2 = e['g'].offset_curve(side * (e['w'] / 2 + .6)); d = 12 + 8 * side
        while l2.geom_type == 'LineString' and d < l2.length:
            p, q = l2.interpolate(d), e['g'].interpolate(e['g'].project(l2.interpolate(d)))
            if not road.contains(p): lamps.append([round(p.x, 1), round(hgt(p.x, p.y), 2), round(p.y, 1), round(math.atan2(q.x - p.x, q.y - p.y), 2)])
            d += 34
for r in (11, 17, 24):                                            # 석촌호수 벚나무
    ring = seokchon.buffer(r).exterior; d = 0
    while d < ring.length: p = ring.interpolate(d); plant(p.x + random.uniform(-1.5, 1.5), p.y + random.uniform(-1.5, 1.5), 2, 5); d += 8
wood = sel(lambda p: p.get('class') in ('wood', 'forest')); parkA = sel(lambda p: p.get('class') in ('park', 'garden'))
def scatter(g, per, kinds):
    for p in polys(g):
        x0, z0, x1, z1 = p.bounds; pp = prep(p)
        for _ in range(int((x1 - x0) * (z1 - z0) / per)):
            x, z = random.uniform(x0, x1), random.uniform(z0, z1)
            if pp.contains(Point(x, z)): plant(x, z, random.choice(kinds), 5)
scatter(wood, 45, [0, 0, 3]); scatter(parkA, 170, [0, 0, 1, 2, 3]); scatter(apt.intersection(green), 150, [0, 0, 1, 2, 3])
for g, p in land:
    if p.get('class') == 'tree' and AREA.contains(g): plant(g.x, g.y, 3 if p['name'] == '소나무' else 0)
dump('trees', trees)
seen, L2 = set(), []
for l in lamps:
    k = (round(l[0] / 14), round(l[2] / 14))
    if k not in seen and not blocked.contains(Point(l[0], l[2])): seen.add(k); L2.append(l)
dump('lamps', L2)

props = []
walkE = walk.boundary
for g, p in infra:
    c = p.get('class')
    if g.geom_type != 'Point' or not AREA.contains(g): continue
    if c in ('bus_stop', 'bench', 'bicycle_rental', 'fountain', 'subway_station'):
        i = rt.nearest(g); q = flat[i]['g'].interpolate(flat[i]['g'].project(g))
        x, z = g.x, g.y
        if road.contains(g): continue
        props.append([c, round(x, 1), round(hgt(x, z), 2), round(z, 1), round(math.atan2(q.x - x, q.y - z), 2), p['name'] or ''])
sig = []
for n, es in inc.items():                                        # 신호등: 큰길이 만나는 교차로
    r = sorted(RANK.index(e['c']) for e in es)
    if len(r) >= 3 and r[2] <= 3:
        x, z = nodes[n]
        if not AREA.contains(Point(x, z)) or any(math.hypot(x - s[0], z - s[1]) < 30 for s in sig): continue
        sig.append((x, z))
        for e in es:
            g = e['g'] if e['a'] == n else LineString(list(e['g'].coords)[::-1])
            if RANK.index(e['c']) > 3 or g.length < 14: continue
            w = min(g.length - 1, junc.get(n, 10) + 3); a = g.interpolate(w); b = g.interpolate(max(0, w - 4)); L = a.distance(b) or 1
            dx, dz = (b.x - a.x) / L, (b.y - a.y) / L; o = e['w'] / 2 + 1
            px, pz = a.x - dz * o, a.y + dx * o
            props.append(['signal', round(px, 1), round(hgt(px, pz), 2), round(pz, 1), round(math.atan2(dz, -dx), 3), str(n)])
for x, z, a, _ in subway: props.append(['subway', round(x, 2), round(hgt(x, z), 2), round(z, 2), round(a, 3), '잠실역'])
dump('props', props); print('subway', len(subway))

# ---------- 지형 / 메타 ----------
dump('height', [[int(round(v * 100)) for v in r] for r in H])
ring = lambda g: [round(v, 1) for xy in list(max(polys(g), key=lambda p: p.area).exterior.coords)[:-1] for v in xy]
island = [g for g, p in luse if p['name'] == '롯데월드 매직아일랜드'][0]
places = [[p['name'], round(g.centroid.x), round(g.centroid.y)] for g, p in luse if p['name'] and g.area > 6000 and AREA.contains(g.centroid)]
meta = dict(origin=O, x0=X0, z0=Z0, x1=X1, z1=Z1, cell=CELL, nx=NX, nz=NZ, tile=TILE, riverY=RIVER_Y, lakeY=LAKE_Y,
            tower=ring(towerfoot), olympic=ring(stad['올림픽 주경기장']), baseball=ring(stad['잠실야구장']), island=ring(island), places=places)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), ensure_ascii=False)
