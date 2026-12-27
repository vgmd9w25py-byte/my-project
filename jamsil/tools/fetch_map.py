"""Overture Maps 공개 S3에서 잠실 영역 원본 지도를 받는다.
사용: python fetch_map.py <저장폴더>   (필요: pyarrow, shapely)"""
import json, os, sys
import pyarrow.compute as pc
import pyarrow.dataset as ds
import pyarrow.fs as fs
from shapely import wkb
from shapely.geometry import mapping

BBOX = (127.0638, 37.4858, 127.1348, 37.5408)
RELEASE = '2026-12-16.0'
LAYERS = ['buildings/building', 'buildings/building_part', 'transportation/segment',
          'base/water', 'base/land_use', 'base/land', 'base/infrastructure']

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
b = lambda k: pc.field('bbox', k)
where = (b('xmin') < BBOX[2]) & (b('xmax') > BBOX[0]) & (b('ymin') < BBOX[3]) & (b('ymax') > BBOX[1])
for layer in LAYERS:
    theme, typ = layer.split('/')
    path = f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/'
    rows = ds.dataset(path, filesystem=s3, format='parquet').to_table(filter=where).to_pylist()
    feats = []
    for r in rows:
        g = wkb.loads(r.pop('geometry')); r.pop('bbox', None)
        feats.append({'type': 'Feature', 'geometry': mapping(g), 'properties': r})
    with open(f'{out}/{typ}.geojson', 'w') as f:
        json.dump({'type': 'FeatureCollection', 'features': feats}, f, default=str, ensure_ascii=False)
    print(typ, len(feats))
