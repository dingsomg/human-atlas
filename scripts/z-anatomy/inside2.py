# Fast point-in-mesh (ray parity on a 2-D grid, 3 ray directions, majority vote) and signed distance to a set of closed meshes.
import numpy as np
from scipy.spatial import cKDTree
def _rot(seed):
    q,r=np.linalg.qr(np.random.default_rng(seed).normal(size=(3,3)));q=q*np.sign(np.diag(r))
    if np.linalg.det(q)<0: q[:,0]=-q[:,0]
    return q
class Parity:
    def __init__(self,meshes,cell=0.004,seeds=(11,12,13)):
        self.n=len(meshes);off=np.cumsum([0]+[len(V) for V,_ in meshes]);V=np.vstack([V for V,_ in meshes]);F=np.vstack([F+o for (_,F),o in zip(meshes,off)])
        self.mid=np.concatenate([np.full(len(F),i) for i,(_,F) in enumerate(meshes)]);self.cell=cell;self.grids=[]
        for s in seeds:
            R=_rot(s);T=(V@R.T)[F];xy=T[:,:,:2];lo=xy.min(1);hi=xy.max(1);org=lo.min(0)-cell
            i0=np.floor((lo-org)/cell).astype(np.int64);i1=np.floor((hi-org)/cell).astype(np.int64);nx=i1[:,0]-i0[:,0]+1;ny=i1[:,1]-i0[:,1]+1;cnt=nx*ny
            tri=np.repeat(np.arange(len(T)),cnt);st=np.cumsum(cnt)-cnt;loc=np.arange(cnt.sum())-np.repeat(st,cnt);nyr=np.repeat(ny,cnt)
            cx=np.repeat(i0[:,0],cnt)+loc//nyr;cy=np.repeat(i0[:,1],cnt)+loc%nyr;NY=int(i1[:,1].max())+3
            key=cx*NY+cy;o=np.argsort(key,kind='stable');key=key[o];tri=tri[o];uk,s0=np.unique(key,return_index=True);e0=np.r_[s0[1:],len(key)]
            self.grids.append((R,org,NY,uk,s0,e0,tri,T))
    def _q(self,P):
        allk=[]
        for R,org,NY,uk,s0,e0,tri,T in self.grids:
            Pr=P@R.T;c=np.floor((Pr[:,:2]-org)/self.cell).astype(np.int64);ok=(c[:,0]>=0)&(c[:,1]>=0)&(c[:,1]<NY);key=c[:,0]*NY+c[:,1]
            j=np.searchsorted(uk,key);j[j>=len(uk)]=0;f=ok&(uk[j]==key);cn=np.where(f,e0[j]-s0[j],0)
            pi=np.repeat(np.arange(len(P)),cn);st=np.cumsum(cn)-cn;ti=tri[np.repeat(s0[j],cn)+np.arange(cn.sum())-np.repeat(st,cn)]
            a=T[ti,0];b=T[ti,1]-a;c2=T[ti,2]-a;p=Pr[pi]-a;den=b[:,0]*c2[:,1]-c2[:,0]*b[:,1];g=np.abs(den)>1e-20;den=np.where(g,den,1)
            u=(p[:,0]*c2[:,1]-c2[:,0]*p[:,1])/den;v=(b[:,0]*p[:,1]-p[:,0]*b[:,1])/den;h=g&(u>=0)&(v>=0)&(u+v<=1)&(u*b[:,2]+v*c2[:,2]>p[:,2])
            k,m=np.unique(pi[h]*self.n+self.mid[ti[h]],return_counts=True);allk.append(k[m%2==1])
        k,m=np.unique(np.concatenate(allk),return_counts=True);w=k[m>=2];out=np.full(len(P),-1);out[w//self.n]=w%self.n;return out
    def query(self,P,chunk=15000):
        P=np.asarray(P,float);return np.concatenate([self._q(P[a:a+chunk]) for a in range(0,len(P),chunk)]) if len(P) else np.zeros(0,int)
class Surf:
    """Signed distance (m, negative inside) to the union of closed meshes, with nearest surface point and outward normal."""
    def __init__(self,meshes,density=1.5e6,seed=4,cell=0.004):
        rng=np.random.default_rng(seed);pts=[];nor=[];mid=[]
        for i,(V,F) in enumerate(meshes):
            t=V[F];cr=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(cr,axis=1)/2;A=ar.sum()
            if A<=0: continue
            n=cr/np.maximum(np.linalg.norm(cr,axis=1,keepdims=True),1e-30);c=V.mean(0)
            if np.einsum('ij,ij->i',t[:,0]-c,cr).sum()<0: n=-n          # make normals point outward
            k=max(200,int(A*density));fi=rng.choice(len(F),k,p=ar/A);u=rng.random((k,2));m=u.sum(1)>1;u[m]=1-u[m]
            pts.append(t[fi,0]+u[:,:1]*(t[fi,1]-t[fi,0])+u[:,1:]*(t[fi,2]-t[fi,0]));nor.append(n[fi]);mid.append(np.full(k,i))
            pts.append(V);vn=np.zeros_like(V);np.add.at(vn,F.ravel(),np.repeat(n*ar[:,None],3,0));nor.append(vn/np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-30));mid.append(np.full(len(V),i))
        self.P=np.vstack(pts);self.N=np.vstack(nor);self.mid=np.concatenate(mid);self.tree=cKDTree(self.P);self.par=Parity(meshes,cell)
    def query(self,Q):
        Q=np.asarray(Q,float);d,j=self.tree.query(Q);ins=self.par.query(Q)>=0;s=np.where(ins,-d,d);c=self.P[j];n=self.N[j]
        r=Q-c;l=np.linalg.norm(r,axis=1,keepdims=True);g=np.where(ins[:,None],-r,r)/np.maximum(l,1e-12);g=np.where(l>3e-4,g,n)      # outward direction
        return s,c,g,self.mid[j]
