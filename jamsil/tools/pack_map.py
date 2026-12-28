"""data/*.json 을 data/map.bin 하나로 묶는다. 자료를 고친 뒤에는 꼭 다시 돌린다: python3 tools/pack_map.py
머리글 길이(u32), 머리글 JSON, 그리고 도로·노면표시 꼭짓점과 삼각형 번호를 앞 값과의 차이로 적은 16비트 정수들. 전체를 gzip 으로 누른다."""
import gzip, json, os, struct
import array
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
R = lambda n: json.load(open(os.path.join(D, n + '.json')))
head, body = {k: R(k) for k in 'meta roofs height roads rails buildings water trees lamps props retail lake shops plaza park'.split()}, []
for name in ('surface', 'marks'):
    rows = []
    for kind, tx, tz, v, idx in R(name):
        assert len(v) // 2 < 65536
        out = array.array('H')
        for c in (0, 1):                       # 차이값의 아래 16비트, 그다음 위 16비트
            q = [b - a for a, b in zip([0] + v[c::2][:-1], v[c::2])]
            out.extend(b & 65535 for b in q); out.extend((b >> 16) & 65535 for b in q)
        p = 0
        for q in idx: out.append((q - p) & 65535); p = q
        body.append(out.tobytes()); rows.append([kind, tx, tz, len(v) // 2, len(idx)])
    head[name] = rows
h = json.dumps(head, ensure_ascii=False, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4)
raw = struct.pack('<I', len(h)) + h + b''.join(body)
open(os.path.join(D, 'map.bin'), 'wb').write(gzip.compress(raw, 9, mtime=0)); print(len(raw), '->', os.path.getsize(os.path.join(D, 'map.bin')))
