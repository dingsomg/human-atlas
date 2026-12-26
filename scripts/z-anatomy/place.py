# Moves the thinned Z-Anatomy pieces (slim.pkl, source-model space) onto the atlas body.
#   1. warp      - the anchor-based warp from fit.py
#   2. blobs     - lymph nodes, glands, bursae and fat pads keep their own shape: each connected blob is moved rigidly to where the warp puts it
#   3. clearance - a piece never ends up closer to (or deeper inside) a bone than it is in the source model
import sys,pickle,re,collections,time,numpy as np
sys.path.insert(0,'/tmp/za')
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from warp import at,verts,faces,za,zmesh
from inside2 import Surf
import fit3
CAP=0.0025                                   # clearance is preserved up to 2.5 mm; beyond that a piece only has to stay 2.5 mm clear
BLOB=re.compile(r'\b(bursa|fat pad)\b')
# Pieces that really do run through bone (canals, foramina, joints inside bone); the atlas bones are solid there, so these stay where the warp puts them.
INBONE=re.compile(r'^(inferior alveolar nerve|mental nerve|chorda tympani|facial nerve|vestibulocochlear nerve|nerve of pterygoid canal|artery of pterygoid canal|greater palatine artery|lesser palatine arter(y|ies)|descending palatine artery|branches of sphenopalatine artery|sphenopalatine artery|anterior ethmoidal artery|posterior ethmoidal artery|inferior alveolar artery|cauda equina|intra-articular ligament of head of rib|.*interosseous ligament.*|sacrococcygeal symphysis)$')
AIR=re.compile(r'^Sinus of|cells of ethmoid')
def zset():
    m=[zmesh(s) for s in za if s['meshes'] and ((s['sys']=='skeletal' and s['kind']=='bone' and not AIR.search(s['en'])) or s['en'].startswith('Intervertebral disc'))]
    return [x for x in m if x is not None and len(x[1])]
def aset():
    return [(verts(p),faces(p)) for p in at['parts'] if not p['id'].startswith('ZA') and (p['system']=='skeletal' or re.search(r'nasal cartilage',p['name'],re.I))]
def comps(n,F):
    e=np.vstack([F[:,:2],F[:,1:]]);return connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False)[1]
def rigid(A,B,lo=.92,hi=1.08):
    a,b=A.mean(0),B.mean(0);A0,B0=A-a,B-b;U,S,Vt=np.linalg.svd(B0.T@A0);D=np.eye(3)
    if np.linalg.det(U@Vt)<0: D[2,2]=-1
    r=U@D@Vt;s=float(np.clip(np.trace(np.diag(S)@D)/max((A0**2).sum(),1e-30),lo,hi));return s*A0@r.T+b
def spread(D,E,L,recv,ell=0.003,rounds=12):
    """Each vertex takes over the largest push among its mesh neighbours, weakened with distance (falls to 1/e over 3 mm)."""
    mag=np.linalg.norm(D,axis=1);u=np.r_[E[:,0],E[:,1]];v=np.r_[E[:,1],E[:,0]];dec=np.exp(-np.r_[L,L]/ell);ok=recv[v];u,v,dec=u[ok],v[ok],dec[ok]
    for _ in range(rounds):
        cand=mag[u]*dec;o=np.argsort(cand);bestc=np.zeros(len(D));src=np.zeros(len(D),int);bestc[v[o]]=cand[o];src[v[o]]=u[o];m=bestc>mag+1e-7
        if not m.any(): break
        Dn=D.copy();Dn[m]=D[src[m]]/np.maximum(mag[src[m]],1e-30)[:,None]*bestc[m,None];D=Dn;mag=np.linalg.norm(D,axis=1)
    return D
def place(res,log=print):
    t0=time.time();w=fit3.fit();off=np.cumsum([0]+[len(r['V']) for r in res]);N=np.vstack([r['V'] for r in res]);Q=w(N);log('warped %d vertices in %.0fs'%(len(N),time.time()-t0))
    piece=np.concatenate([np.full(len(r['V']),i) for i,r in enumerate(res)]);blob=np.zeros(len(N),bool);grp=np.full(len(N),-1);g=0
    for i,r in enumerate(res):
        a,b=off[i],off[i+1];big=50 if BLOB.search(r['name']) else 30
        if not (r['system'] in('lymphatic','endocrine') or BLOB.search(r['name'])): continue
        lab=comps(b-a,r['F'])
        for c in range(lab.max()+1):
            k=np.where(lab==c)[0]+a
            if len(k)<4 or np.linalg.norm(np.ptp(N[k],0))*1000>big: continue
            Q[k]=rigid(N[k],Q[k]);blob[k]=True;grp[k]=g;g+=1
    log('rigid blobs: %d in %d pieces'%(g,len({int(x) for x in piece[blob]})))
    SZ=Surf(zset());SA=Surf(aset());log('bone surfaces ready %.0fs'%(time.time()-t0))
    snat=SZ.query(N)[0];s0=SA.query(Q)[0];target=np.minimum(snat,CAP)
    exempt=np.array([bool(INBONE.search(r['name'])) for r in res])[piece];act=~exempt;W=Q.copy()
    E=np.vstack([np.vstack([r['F'][:,[0,1]],r['F'][:,[1,2]],r['F'][:,[2,0]]])+off[i] for i,r in enumerate(res)]);E=np.unique(np.sort(E,1),axis=0)
    recv=~blob&act&(snat>=0);best=W.copy();bv=np.full(len(W),np.inf)
    for it in range(8):
        s,c,gdir,_=SA.query(W);need=np.where(act,target-s,0);v=np.maximum(need,0);k=v<bv;best[k]=W[k];bv[k]=v[k];m=need>1e-4
        if not m.any(): break
        # blobs move as a whole so they stay round; everything else is pushed vertex by vertex, and the push fades out along the mesh so thin tubes and sheets do not kink
        mv=np.zeros_like(W);mv[m&~blob]=gdir[m&~blob]*need[m&~blob,None];mv=spread(mv,E,np.linalg.norm(W[E[:,0]]-W[E[:,1]],axis=1),recv)
        for gi in np.unique(grp[m&blob]):
            k=np.where(grp==gi)[0];kk=k[m[k]];d=(gdir[kk]*need[kk,None]).sum(0);n=np.linalg.norm(d)
            if n>0: mv[k]=d/n*need[kk].max()
        W+=mv;log('  clearance pass %d: %d vertices short, worst %.1f mm'%(it,int(m.sum()),need.max()*1000))
    s=SA.query(W)[0];v=np.maximum(np.where(act,target-s,0),0);k=v>bv+1e-5;W[k]=best[k];log('  kept best position for %d vertices that could not be cleared'%int(k.sum()))
    s1=SA.query(W)[0];out=[]
    for i,r in enumerate(res):
        a,b=off[i],off[i+1];o=dict(r);o['V0']=N[a:b];o['Vw']=Q[a:b];o['V']=W[a:b];o['snat']=snat[a:b];o['s0']=s0[a:b];o['s1']=s1[a:b];o['exempt']=bool(exempt[a]);out.append(o)
    return out
if __name__=='__main__':
    res=pickle.load(open('/tmp/za/slim.pkl','rb'));out=place(res);pickle.dump(out,open('/tmp/za/placed.pkl','wb'))
    mv=np.concatenate([np.linalg.norm(o['V']-o['Vw'],axis=1) for o in out])*1000;print('pieces',len(out),'vertices',len(mv),'moved by clearance',int((mv>.1).sum()),'median of moved %.2f mm p99 %.2f max %.2f'%(np.median(mv[mv>.1]),np.quantile(mv[mv>.1],.99),mv.max()))
