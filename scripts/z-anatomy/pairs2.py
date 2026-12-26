# Re-do the matched-pair alignment with a bounded ICP and honest two-way coverage statistics.
import sys,pickle,collections,numpy as np
sys.path.insert(0,'/tmp/za')
import warp
from warp import at,verts,faces,surf,za,zmesh,canon,sd,cKDTree
SY={'skeletal':{'skeletal'},'muscular':{'muscular'},'visceral':{'digestive','urinary','endocrine','reproductive','respiratory','lymphatic'},'nervous':{'nervous'},'vascular':{'arterial','venous'}}
bp={}
for p in at['parts']:
    if not p['id'].startswith('ZA'): bp.setdefault((canon(p['name']),sd(p['name'])),[]).append(p)
pairs=[]
for s in za:
    if s['sys'] not in SY or s['kind'] in('landmark','attachment','fascia','bursa','sheath') or not s['meshes']: continue
    side=s.get('side') or sd(s['en']);side=side if side in('l','r') else ''
    c=[p for p in bp.get((canon(s['en']),side),[]) if p['system'] in SY[s['sys']]]
    if len(c)!=1: continue
    m=zmesh(s)
    if m and len(m[0])>60: pairs.append((s,m,c[0]))
print('candidate pairs',len(pairs),collections.Counter(p[0]['sys'] for p in pairs))
def sim(A,B,k):
    a0,b0=A[k].mean(0),B[k].mean(0);U,S,Vt=np.linalg.svd((B[k]-b0).T@(A[k]-a0));D=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);r=U@D@Vt
    q=float(np.clip(np.sqrt(((B[k]-b0)**2).sum()/max(((A[k]-a0)**2).sum(),1e-30)),.85,1.15));return q*r,b0-q*r@a0
def area(V,F): return np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1).sum()/2
rng=np.random.default_rng(2);out=[]
for s,(V,F),p in pairs:
    ar=area(V,F);n=int(np.clip(ar/1.2e-4,60,1500));A=surf(V,F,max(n,900),rng);Ad=surf(V,F,6000,rng);PV,PF=verts(p),faces(p);B=surf(PV,PF,8000,rng);tr=cKDTree(B)
    # start: centroids matched, no rotation, bounded scale
    q=float(np.clip(np.sqrt(((B-B.mean(0))**2).sum(1).mean()/((A-A.mean(0))**2).sum(1).mean()),.85,1.15));Lm=q*np.eye(3);t=B.mean(0)-Lm@A.mean(0)
    for it in range(50):
        Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.9);Lm,t=sim(A,B[i],k)
    Ls,ts=Lm.copy(),t.copy()
    for it in range(25):
        Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.9);T=np.c_[A,np.ones(len(A))];Z=np.linalg.lstsq(T[k],B[i[k]],rcond=None)[0];Lm,t=Z[:3].T,Z[3]
    sv=np.linalg.svd(Lm,compute_uv=False);affine=bool(sv.min()>=.82 and sv.max()<=1.22)
    if not affine: Lm,t=Ls,ts
    def stats(Lm,t):
        Yd=Ad@Lm.T+t;ab=tr.query(Yd)[0]*1000;ba=cKDTree(Yd).query(B)[0]*1000;return [np.quantile(ab,x) for x in(.5,.95,.99)]+[np.quantile(ba,x) for x in(.5,.95,.99)]
    st=stats(Lm,t);sts=stats(Ls,ts);size=float(np.linalg.norm(np.ptp(PV,0))*1000);u,_,vt=np.linalg.svd(Lm);R=u@vt;ang=float(np.degrees(np.arccos(np.clip((np.trace(R)-1)/2,-1,1))))
    out.append(dict(sys=s['sys'],en=s['en'],side=s.get('side'),pid=p['id'],pname=p['name'],size=size,area=ar,n=n,affine=affine,sv=sv.tolist(),svs=np.linalg.svd(Ls,compute_uv=False).tolist(),ang=ang,st=st,sts=sts,A=A[:n],Y=A[:n]@Lm.T+t,L=Lm,t=t))
pickle.dump(out,open('/tmp/za/pairs2.pkl','wb'));print('done',len(out))
