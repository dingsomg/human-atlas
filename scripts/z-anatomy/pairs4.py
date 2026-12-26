# Third pass: a failing left/right pair is restarted from its twin's mirrored fit.  Then the final anchor set is chosen.
import sys,pickle,collections,numpy as np
sys.path.insert(0,'/tmp/za')
from warp import at,verts,faces,surf,za,zmesh,cKDTree
from pa2 import good,tol
P=pickle.load(open('/tmp/za/pairs3.pkl','rb'));byid={p['id']:p for p in at['parts']}
zs={}
for s in za: zs.setdefault((s['sys'],s['en'],s.get('side')),[]).append(s)
def zm(o): return zmesh([s for s in zs[(o['sys'],o['en'],o['side'])] if zmesh(s) is not None][0])
def sim(A,B,k):
    a0,b0=A[k].mean(0),B[k].mean(0);U,S,Vt=np.linalg.svd((B[k]-b0).T@(A[k]-a0));D=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);r=U@D@Vt
    q=float(np.clip(np.sqrt(((B[k]-b0)**2).sum()/max(((A[k]-a0)**2).sum(),1e-30)),.85,1.15));return q*r,b0-q*r@a0
S=np.diag([-1.,1,1]);rng=np.random.default_rng(6);tw={(o['sys'],o['en'],o['side']):o for o in P}
for o in P:
    o['twin']=False
    if good(o) or o['side'] not in('l','r'): continue
    t2=tw.get((o['sys'],o['en'],'r' if o['side']=='l' else 'l'))
    if not t2 or not good(t2): continue
    V,F=zm(o);p=byid[o['pid']];A=surf(V,F,900,rng);Ad=surf(V,F,6000,rng);B=surf(verts(p),faces(p),8000,rng);tr=cKDTree(B)
    Lm=S@t2['L']@S;t=S@t2['t'];d0=np.median(tr.query(A@Lm.T+t)[0])
    # the atlas body is not perfectly symmetric: let the start slide onto the target first
    for it in range(15):
        Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.8);t=t+(B[i[k]]-Y[k]).mean(0)
    for it in range(40):
        Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.9);Lm,t=sim(A,B[i],k)
    Ls,ts=Lm.copy(),t.copy()
    for it in range(20):
        Y=A@Lm.T+t;d,i=tr.query(Y);k=d<=np.quantile(d,.9);T=np.c_[A,np.ones(len(A))];Z=np.linalg.lstsq(T[k],B[i[k]],rcond=None)[0];Lm,t=Z[:3].T,Z[3]
    sv=np.linalg.svd(Lm,compute_uv=False);affine=bool(sv.min()>=.82 and sv.max()<=1.22)
    if not affine: Lm,t=Ls,ts
    Yd=Ad@Lm.T+t;ab=tr.query(Yd)[0]*1000;ba=cKDTree(Yd).query(B)[0]*1000;st=[np.quantile(ab,x) for x in(.5,.95,.99)]+[np.quantile(ba,x) for x in(.5,.95,.99)]
    if st[1]+st[4]<o['st'][1]+o['st'][4]-1e-9:
        u,_,vt=np.linalg.svd(Lm);R=u@vt;ta,tb=tol(o);n=o['n']
        o.update(L=Lm,t=t,affine=affine,sv=sv.tolist(),st=st,ang=float(np.degrees(np.arccos(np.clip((np.trace(R)-1)/2,-1,1)))),twin=True,fa=float((ab<=ta).mean()),fb=float((ba<=tb).mean()))
        o['A']=surf(V,F,max(n,900),rng)[:n];o['Y']=o['A']@Lm.T+t;o['da']=tr.query(o['Y'])[0]*1000
        print('%s twin-start: %-8s %-40s %s a>b %.1f/%.1f/%.1f b>a %.1f/%.1f/%.1f ang %.1f'%('FIXED' if good(o) else 'better',o['sys'],o['en'][:40],o['side'],*st,o['ang']))
pickle.dump(P,open('/tmp/za/pairs4.pkl','wb'))
