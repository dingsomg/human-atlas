# Warp v3: anchor targets snapped onto the atlas surface of the matched structure, bones fitted tighter than soft tissue.
import pickle,sys,numpy as np
sys.path.insert(0,'/tmp/za')
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
from warp import at,verts,faces
ANC=pickle.load(open('/tmp/za/anchors.pkl','rb'));byid={p['id']:p for p in at['parts']}
def closest(P,V,F):
    """Exact closest points on a triangle mesh (candidate triangles from nearest vertices/centroids)."""
    t=V[F];cen=t.mean(1);rad=np.linalg.norm(t-cen[:,None],axis=2).max(1);tr=cKDTree(cen);k=min(24,len(F));d,j=tr.query(P,k=k);j=j.reshape(len(P),-1)
    best=np.full(len(P),np.inf);out=np.zeros_like(P)
    for c in range(j.shape[1]):
        a=t[j[:,c],0];b=t[j[:,c],1];cc=t[j[:,c],2];ab=b-a;ac=cc-a;ap=P-a
        d1=(ab*ap).sum(1);d2=(ac*ap).sum(1);d00=(ab*ab).sum(1);d01=(ab*ac).sum(1);d11=(ac*ac).sum(1);den=np.maximum(d00*d11-d01*d01,1e-30)
        v=(d11*d1-d01*d2)/den;w=(d00*d2-d01*d1)/den;u=1-v-w;ins=(u>=0)&(v>=0)&(w>=0);q=a+v[:,None]*ab+w[:,None]*ac
        # outside the triangle: clamp to the three edges
        def seg(p0,p1):
            e=p1-p0;s=np.clip(((P-p0)*e).sum(1)/np.maximum((e*e).sum(1),1e-30),0,1);return p0+s[:,None]*e
        cand=[seg(a,b),seg(b,cc),seg(cc,a)];dd=np.stack([np.linalg.norm(P-x,axis=1) for x in cand]);i=dd.argmin(0);e=np.where((i==0)[:,None],cand[0],np.where((i==1)[:,None],cand[1],cand[2]))
        q=np.where(ins[:,None],q,e);dist=np.linalg.norm(P-q,axis=1);m=dist<best;best[m]=dist[m];out[m]=q[m]
    return out,best
_snap=None
def snapped():
    global _snap
    if _snap is None:
        _snap=[]
        for o in ANC:
            p=byid[o['pid']];Y,d=closest(o['Y'],verts(p),faces(p));_snap.append((Y,d))
    return _snap
def pts(idx,snap=True):
    S=snapped() if snap else None;A=[];B=[];bone=[]
    for i in idx:
        o=ANC[i];k=o['k'];A.append(o['A'][k]);B.append((S[i][0] if snap else o['Y'])[k]);bone.append(np.full(int(k.sum()),o['sys']=='skeletal'))
    A=np.vstack(A);B=np.vstack(B);bone=np.concatenate(bone);_,u=np.unique((A*2000).round().astype(int),axis=0,return_index=True);return A[u],B[u],bone[u]
def fit(idx=None,neighbors=90,sm_bone=5e-5,sm_soft=3e-4,snap=True):
    A,B,bone=pts(range(len(ANC)) if idx is None else idx,snap);P=np.c_[A,np.ones(len(A))];X=np.linalg.lstsq(P,B,rcond=None)[0]
    f=RBFInterpolator(A,B-P@X,neighbors=neighbors,smoothing=np.where(bone,sm_bone,sm_soft),kernel='linear')
    def w(V):
        V=np.asarray(V,float);o=np.empty_like(V)
        for a in range(0,len(V),20000): v=V[a:a+20000];o[a:a+20000]=np.c_[v,np.ones(len(v))]@X+f(v)
        return o
    w.X=X;w.n=len(A);w.A=A;w.B=B;w.bone=bone;return w
if __name__=='__main__':
    S=snapped();d=np.concatenate([s[1][o['k']] for s,o in zip(S,ANC)])*1000;print('snap distance mm: median %.2f p90 %.2f p99 %.2f max %.2f'%(np.median(d),*np.quantile(d,[.9,.99]),d.max()))
    for name,kw in (('v2 (no snap, uniform 3e-4)',dict(snap=False,sm_bone=3e-4)),('snap, uniform 3e-4',dict(sm_bone=3e-4)),('snap, bone 5e-5',dict()),('snap, bone 1e-5',dict(sm_bone=1e-5))):
        w=fit(**kw);r=np.linalg.norm(w(w.A)-w.B,axis=1)*1000
        print('%-28s in-sample residual mm  bones: median %.2f p90 %.2f p99 %.2f | soft: median %.2f p90 %.2f p99 %.2f'%(name,np.median(r[w.bone]),*np.quantile(r[w.bone],[.9,.99]),np.median(r[~w.bone]),*np.quantile(r[~w.bone],[.9,.99])))
