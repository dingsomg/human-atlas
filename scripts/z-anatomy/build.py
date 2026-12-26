import sys;sys.path.insert(0,'/tmp/za')
from warp import *
import warp, collections, fast_simplification as fs
from spec import SPEC,LEFT_OUT
SYS={'nervous','muscular','respiratory','digestive','endocrine','reproductive','lymphatic','arterial','venous','connective'}
BYS=collections.defaultdict(list)
for s in za:
    if s['kind']!='landmark' and s['meshes']: BYS[s['en']].append(s)
items=[];cur=None;used=set()
for l in SPEC.strip().split('\n'):
    if l in SYS: cur=l;continue
    n,_,r=l.partition('=');src=r.split('+') if r else [l[0].upper()+l[1:]]
    items.append((cur,n,src));used|=set(src)
skipJ=re.compile(r'capsule|Intervertebral disc|Nucleus pulposus|intercostal membrane|Frenula|Zona orb|Intersesamoid|Interpubic disc|Interosseous membrane of|Lateral thyrohyoid|Long plantar|Median (crico|thyro)|Stylohyoid|Quadrangular')
def low(n): return n[0].lower()+n[1:]
for n in sorted({s['en'] for s in za if s['sys']=='joints' and s['meshes'] and s['kind']!='landmark'}-used):
    if not skipJ.search(n) and low(n) not in LEFT_OUT: items.append(('connective',low(n),[n]))
for n in sorted({s['en'] for s in za if s['sys']=='lymphoid' and s['meshes'] and s['kind']!='landmark'}-used):
    if re.search(r'\bnodes?\b',n) and n!='Lymph node': items.append(('lymphatic',low(re.sub(r'\bnode',"lymph node",n)),[n]))
def weld(V,F,q=2e5):
    _,i,inv=np.unique(np.round(V*q).astype(np.int64),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();F=inv[F]
    F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];_,k=np.unique(np.sort(F,1),axis=0,return_index=True);F=F[np.sort(k)]
    u,inv2=np.unique(F,return_inverse=True);return V[i][u],inv2.reshape(-1,3)
def area(V,F): return np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1).sum()/2
def target(sysm,n,A):
    if n<260: return n
    if sysm in('nervous','arterial','venous'): return int(min(n,max(260,min(5000,n*.42 if n<6000 else 2520+(n-6000)*.12))))
    if sysm=='lymphatic': return int(min(n,max(300,min(1500,n*.3))))
    return int(min(n,max(260,min(6500,1500+A*9e4,n*.6))))
LIM={'nervous':.6,'arterial':.6,'venous':.6,'lymphatic':.6,'connective':.8,'muscular':1.0,'respiratory':1.0,'digestive':.9,'endocrine':.6,'reproductive':.8}   # mm
def dense(V,F): return surf(V,F,int(np.clip(area(V,F)/1.5e-7,20000,400000)),np.random.default_rng(1))
def geoside(s):
    """Side of the body a source mesh lies on, when all of it is on one side of the midline."""
    m=zall(s)
    if not m or not len(m[0]): return None
    x=m[0][:,0];return 'l' if x.min()>0.002 else 'r' if x.max()<-0.002 else None
def normals(V,F):
    N=np.zeros_like(V);t=V[F];e=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
    fn=e/np.maximum(np.linalg.norm(e,axis=1,keepdims=True),1e-20)
    for i in range(3):
        a=t[:,(i+1)%3]-t[:,i];b=t[:,(i+2)%3]-t[:,i]
        w=np.arccos(np.clip((a*b).sum(1)/np.maximum(np.linalg.norm(a,axis=1)*np.linalg.norm(b,axis=1),1e-20),-1,1));np.add.at(N,F[:,i],fn*w[:,None])
    l=np.linalg.norm(N,axis=1,keepdims=True);N=np.where(l>1e-12,N/np.maximum(l,1e-12),[0,0,1]);return N
if __name__=='__main__':
    # Pieces are welded and thinned in the source model's own space; place.py moves them onto the atlas body afterwards.
    res=[];miss=[];fixed=[]
    for sysm,name,src in items:
        G2=collections.defaultdict(list);named=bool(re.search(r'\b(left|right)\b',name));ent=[]
        for n in src:
            for s in BYS[n]:
                side=s.get('side') or sd(s['en']);side=side if side in('l','r') and not named else '';g=None if named else geoside(s)
                # The mesh decides when the source label is on the wrong side of the body.
                if side and g and g!=side: fixed.append((name,side,g));side=g
                ent.append([side,s,g])
        if {e[0] for e in ent}&{'l','r'}:
            for e in ent:
                # A twin that lost its side label joins the side it lies on.
                if not e[0] and e[2]: fixed.append((name,'',e[2]));e[0]=e[2]
        for side,s,_ in ent: G2[side].append(s)
        if not G2: miss.append(name)
        for side,ss in sorted(G2.items()):
            ms=[m for m in (zall(s) for s in ss) if m and len(m[1])]
            if not ms: miss.append((name,side));continue
            o=np.cumsum([0]+[len(v) for v,_ in ms]);V=np.vstack([v for v,_ in ms]);F=np.vstack([f+k for (_,f),k in zip(ms,o)])
            V,F=weld(V,F);n0=len(F);T=target(sysm,n0,area(V,F));d=0
            if T<n0*.97:
                # Thin the mesh, but never at the cost of its shape: if the result strays too far the target is raised until it does not.
                ref=surf(V,F,3000,np.random.default_rng(0));d0=np.quantile(cKDTree(dense(V,F)).query(ref)[0],.99)
                while True:
                    v2,f2=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=T,agg=3);v2,f2=weld(v2.astype(float),f2.astype(int))
                    d=np.quantile(cKDTree(dense(v2,f2)).query(ref)[0],.99);d=np.sqrt(max(d*d-d0*d0,0))
                    if d*1000<=LIM[sysm]: V,F=v2,f2;break
                    T=int(T*1.6)
                    if T>=n0*.97: d=0;break
            res.append(dict(system=sysm,name=name,side=side,V=V,F=F,n0=n0,dev=d*1000,src=src))
    pickle.dump(res,open('/tmp/za/parts.pkl','wb'))
    print('side labels corrected from the mesh:',sorted(set(fixed)))
    print('parts',len(res),'tris',sum(len(r['F']) for r in res),'raw',sum(r['n0'] for r in res),'missing',miss)
    c=collections.Counter();t=collections.Counter()
    for r in res: c[r['system']]+=1;t[r['system']]+=len(r['F'])
    print({k:(c[k],t[k]) for k in c})
    print('worst dev mm',[(r['name'],r['side'],round(r['dev'],2),r['n0'],len(r['F'])) for r in sorted(res,key=lambda r:-r['dev'])[:25]])
    names=collections.Counter((r['name']) for r in res);print('sides odd',[n for n in names if names[n]==1 and any(r['side'] for r in res if r['name']==n)])
