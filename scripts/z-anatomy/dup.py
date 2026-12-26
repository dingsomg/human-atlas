# For every imported Z-Anatomy piece in the atlas, find original (FJ) pieces of the same kind that run alongside it
# closely enough to be the same structure under another name.
import sys,re,numpy as np
sys.path.insert(0,'/tmp/za')
from warp import at,verts,faces,surf
from scipy.spatial import cKDTree
rng=np.random.default_rng(3)
P=at['parts'];FJ=[p for p in P if p['id'].startswith('FJ')];ZA=[p for p in P if p['id'].startswith('ZA')]
B0=np.array([p['bounds'][0] for p in FJ]);B1=np.array([p['bounds'][1] for p in FJ])
cache={}
def S(p,n=500):
    if p['id'] not in cache:
        V=verts(p);F=faces(p);s=surf(V,F,n,rng) if len(F) else V;cache[p['id']]=(s,cKDTree(s))
    return cache[p['id']]
def norm(n):
    n=n.lower();n=re.sub(r'\b(left|right|set of|of|the|muscle|muscles|bone|proper|trunk)\b',' ',n)
    for a,b in [('arteries','artery'),('veins','vein'),('branches','branch'),('nerves','nerve'),('ligaments','ligament'),('fibular','peroneal')]: n=n.replace(a,b)
    return set(re.findall(r'[a-z]+',n))
thr=float(sys.argv[1]) if len(sys.argv)>1 else 12
rows=[]
for z in ZA:
    zs,zt=S(z);lo=np.array(z['bounds'][0]);hi=np.array(z['bounds'][1]);ext=np.linalg.norm(hi-lo);pad=thr/1000
    c=np.where(np.all(B0<=hi+pad,axis=1)&np.all(B1>=lo-pad,axis=1))[0];best=None
    for i in c:
        f=FJ[i]
        if f['system']!=z['system']: continue
        e2=np.linalg.norm(B1[i]-B0[i])
        if e2>ext*1.7+0.004 or ext>e2*1.7+0.004: continue
        fs,ft=S(f);a=np.median(ft.query(zs)[0])*1000;b=np.median(zt.query(fs)[0])*1000;d=max(a,b)
        rel=d/(ext*1000)
        if d<thr and rel<0.12 and (best is None or d<best[0]): best=(d,a,b,f,rel)
    if best: rows.append((z,best,ext*1000))
print(len(rows),'of',len(ZA))
for z,(d,a,b,f,rel),ext in sorted(rows,key=lambda r:(r[0]['system'],r[1][0])):
    wa,wb=norm(z['name']),norm(f['name']);j=len(wa&wb)/max(1,len(wa|wb))
    print(f"{z['system'][:5]:5} {d:5.1f}mm ({rel*100:3.0f}% of {ext:3.0f}) j{j:.2f}  {z['id']} \"{z['name']}\"  ~  {f['id']} \"{f['name']}\"")
