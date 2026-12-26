# Second pass: pairs that failed get a multi-start ICP; then anchors are accepted by an inlier rule.
import sys,pickle,collections,numpy as np
sys.path.insert(0,'/tmp/za')
import warp
from warp import at,verts,faces,surf,za,zmesh,canon,sd,cKDTree
from pa2 import good,tol
P=pickle.load(open('/tmp/za/pairs2.pkl','rb'));byid={p['id']:p for p in at['parts']}
key=lambda s:(s['sys'],s['en'],s.get('side'))
zs={}
for s in za: zs.setdefault(key(s),[]).append(s)
def sim(A,B,k):
    a0,b0=A[k].mean(0),B[k].mean(0);U,S,Vt=np.linalg.svd((B[k]-b0).T@(A[k]-a0));D=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);r=U@D@Vt
    q=float(np.clip(np.sqrt(((B[k]-b0)**2).sum()/max(((A[k]-a0)**2).sum(),1e-30)),.85,1.15));return q*r,b0-q*r@a0
def rot(ax,deg):
    a=np.radians(deg);ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
rng=np.random.default_rng(4);fixed=0
for o in P:
    o['multi']=False
    if good(o): continue
    cand=[s for s in zs[(o['sys'],o['en'],o['side'])] if zmesh(s) is not None]
    s=cand[0];V,F=zmesh(s);p=byid[o['pid']];A=surf(V,F,900,rng);Ad=surf(V,F,6000,rng);PV,PF=verts(p),faces(p);B=surf(PV,PF,8000,rng);tr=cKDTree(B)
    c=A.mean(0);ax=np.linalg.svd(A-c,full_matrices=False)[2];q=float(np.clip(np.sqrt(((B-B.mean(0))**2).sum(1).mean()/((A-c)**2).sum(1).mean()),.85,1.15))
    best=None
    for R0 in [np.eye(3)]+[rot(ax[j],d) for j in range(3) for d in(-20,-10,10,20)]:
        Lm=q*R0;t=B.mean(0)-Lm@c
        for it in range(40):
            Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.9);Lm,t=sim(A,B[i],k)
        Ls,ts=Lm.copy(),t.copy()
        for it in range(20):
            Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.9);T=np.c_[A,np.ones(len(A))];Z=np.linalg.lstsq(T[k],B[i[k]],rcond=None)[0];Lm,t=Z[:3].T,Z[3]
        sv=np.linalg.svd(Lm,compute_uv=False);affine=bool(sv.min()>=.82 and sv.max()<=1.22)
        if not affine: Lm,t=Ls,ts
        Yd=Ad@Lm.T+t;ab=tr.query(Yd)[0]*1000;ba=cKDTree(Yd).query(B)[0]*1000;cost=np.quantile(ab,.95)+np.quantile(ba,.95)
        if best is None or cost<best[0]: best=(cost,Lm.copy(),t.copy(),affine,sv,[np.quantile(ab,x) for x in(.5,.95,.99)]+[np.quantile(ba,x) for x in(.5,.95,.99)])
    cost,Lm,t,affine,sv,st=best
    if cost<o['st'][1]+o['st'][4]-1e-9:
        u,_,vt=np.linalg.svd(Lm);R=u@vt;was=good(o)
        o.update(L=Lm,t=t,affine=affine,sv=sv.tolist(),st=st,ang=float(np.degrees(np.arccos(np.clip((np.trace(R)-1)/2,-1,1)))),multi=True);n=o['n'];o['A']=surf(V,F,max(n,900),rng)[:n];o['Y']=o['A']@Lm.T+t
        if good(o) and not was: fixed+=1;print('fixed by multi-start: %s %s %s  a>b %.1f/%.1f b>a %.1f/%.1f ang %.1f'%(o['sys'],o['en'],o['side'],st[0],st[1],st[3],st[4],o['ang']))
print('fixed',fixed)
# inlier statistics for the final acceptance rule
for o in P:
    cand=[s for s in zs[(o['sys'],o['en'],o['side'])] if zmesh(s) is not None];V,F=zmesh(cand[0]);p=byid[o['pid']];ta,tb=tol(o)
    Ad=surf(V,F,6000,rng);B=surf(verts(p),faces(p),8000,rng);Yd=Ad@o['L'].T+o['t'];o['fa']=float((cKDTree(B).query(Yd)[0]*1000<=ta).mean());o['fb']=float((cKDTree(Yd).query(B)[0]*1000<=tb).mean())
    o['da']=cKDTree(B).query(o['Y'])[0]*1000
pickle.dump(P,open('/tmp/za/pairs3.pkl','wb'));print('saved')
