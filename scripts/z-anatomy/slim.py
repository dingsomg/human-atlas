import sys;sys.path.insert(0,'/tmp/za')
import pickle,numpy as np,time,collections
from multiprocessing import Pool
import fast_simplification as fs
from scipy.spatial import cKDTree
from build import weld
from warp import surf
TOL={'nervous':.35,'arterial':.35,'venous':.4,'lymphatic':.45,'connective':.5,'muscular':.8,'respiratory':.9,'digestive':.7,'endocrine':.4,'reproductive':.5}
def work(r):
    V,F=r['V'],r['F'];n=len(F)
    if n<200: return r
    ref=surf(V,F,1500,np.random.default_rng(0));tol=TOL[r['system']]/1000;d0=np.quantile(cKDTree(surf(V,F,12000,np.random.default_rng(1))).query(ref)[0],.99)
    # thin tubes: tolerance follows thickness so small nerves never collapse
    best=(V,F,0)
    for k in (.72,.5,.36,.26,.18):
        T=int(n*k)
        if T<140: break
        v,f=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=T,agg=3)
        v,f=weld(v.astype(float),f.astype(int))
        if len(f)<60: break
        d=np.quantile(cKDTree(surf(v,f,12000,np.random.default_rng(1))).query(ref)[0],.99)
        d=np.sqrt(max(d*d-d0*d0,0))
        if d>tol: break
        best=(v,f,d)
    r=dict(r);r['V'],r['F']=best[0],best[1];r['slimdev']=best[2]*1000;return r
if __name__=='__main__':
    res=pickle.load(open('parts.pkl','rb'));t0=time.time()
    with Pool() as p: out=p.map(work,res,chunksize=4)
    pickle.dump(out,open('slim.pkl','wb'))
    t=collections.Counter()
    for r in out: t[r['system']]+=len(r['F'])
    print('tris',sum(t.values()),dict(t),'sec',round(time.time()-t0))
    print('worst',[(r['name'],r['side'],round(r.get('slimdev',0),2),len(r['F'])) for r in sorted(out,key=lambda r:-r.get('slimdev',0))[:8]])
    print('big',[(r['name'],r['side'],len(r['F'])) for r in sorted(out,key=lambda r:-len(r['F']))[:30]])
