import sys,time,os,pickle
from concurrent.futures import ThreadPoolExecutor
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, math
theme,typ=sys.argv[1:3]
R='overturemaps-us-west-2/release/2026-12-16.0/theme=%s/type=%s'%(theme,typ)
f=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy'),tls_ca_file_path='/root/.ccr/ca-bundle.crt') if 'tls_ca_file_path' in fs.S3FileSystem.__init__.__doc__ else None
if f is None:
    fs.initialize_s3 if 0 else None
    f=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy'))
C=dict(newyork=(40.7530,-73.9815,700),seoul=(37.5735,126.9790,750),tokyo=(35.7122,139.8030,850),paris=(48.8580,2.2955,750),london=(51.5040,-0.1245,700),rome=(41.8940,12.4850,750),jamsil=(37.5120,127.1010,750),namsan=(37.5565,126.9805,850))
if len(sys.argv)>3: C={k:C[k] for k in sys.argv[3:]}   # 일부 도시만 받기
B={k:(lo-h/111320/math.cos(math.radians(la)),la-h/110950,lo+h/111320/math.cos(math.radians(la)),la+h/110950) for k,(la,lo,h) in C.items()}
t=time.time(); files=[i.path for i in f.get_file_info(fs.FileSelector(R)) if i.path.endswith('.parquet')]
want={'building':['id','geometry','height','num_floors','class','names'],'segment':['id','geometry','subtype','class','names','connectors','road_flags'],'water':['geometry','subtype','class','names'],'land_use':['geometry','subtype','class','names'],'land':['geometry','subtype','class']}[typ]
def one(p):
    out=[]
    for tr in range(4):
        try:
            pf=pq.ParquetFile(f.open_input_file(p)); md=pf.metadata; break
        except Exception as e:
            if tr==3: raise
            time.sleep(1)
    idx={md.schema.column(i).path:i for i in range(md.num_columns)}
    X=[idx['bbox.'+k] for k in ('xmin','ymin','xmax','ymax')]
    hit={}
    for g in range(md.num_row_groups):
        rg=md.row_group(g); s=[rg.column(i).statistics for i in X]
        for k,b in B.items():
            if s[0].min<=b[2] and s[2].max>=b[0] and s[1].min<=b[3] and s[3].max>=b[1]: hit.setdefault(g,[]).append(k)
    names=set(pf.schema_arrow.names)
    for g,ks in hit.items():
        tb=pf.read_row_group(g,columns=[c for c in want if c in names]+['bbox'])
        bb=tb['bbox'].combine_chunks()
        for k in ks:
            b=B[k]; m=pc.and_(pc.and_(pc.less_equal(bb.field('xmin'),b[2]),pc.greater_equal(bb.field('xmax'),b[0])),pc.and_(pc.less_equal(bb.field('ymin'),b[3]),pc.greater_equal(bb.field('ymax'),b[1])))
            q=tb.filter(m)
            if q.num_rows: out.append((k,q.drop(['bbox']).to_pylist()))
    return out
res={k:[] for k in B}
with ThreadPoolExecutor(24) as ex:
    for r in ex.map(one,files):
        for k,l in r: res[k]+=l
pickle.dump(res,open(typ+'.pkl','wb')); print(typ,len(files),{k:len(v) for k,v in res.items()},round(time.time()-t),'s')
