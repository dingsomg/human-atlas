import pickle,sys,re,json,numpy as np
sys.path.insert(0,'/tmp/za')
from scipy.interpolate import RBFInterpolator
rep,L,M=pickle.load(open('/tmp/za/pairs.pkl','rb'))
ok=[i for i,r in enumerate(rep) if r[4]<3 and r[5]<7]
rng=np.random.default_rng(3)
def pts(idx,n):
    A=[];B=[]
    for i in idx:
        k=rng.choice(len(L[i]),n,False);A.append(L[i][k]);B.append(M[i][k])
    A=np.vstack(A);B=np.vstack(B);_,u=np.unique((A*2000).round().astype(int),axis=0,return_index=True);return A[u],B[u]
def fit(idx,n=36):
    A,B=pts(idx,n);P=np.c_[A,np.ones(len(A))];X=np.linalg.lstsq(P,B,rcond=None)[0];f=RBFInterpolator(A,B-P@X,neighbors=90,smoothing=3e-4,kernel='linear')
    def w(V):
        V=np.asarray(V,float);o=np.empty_like(V)
        for a in range(0,len(V),20000): v=V[a:a+20000];o[a:a+20000]=np.c_[v,np.ones(len(v))]@X+f(v)
        return o
    return w
if __name__=='__main__':
    print('usable',len(ok))
    perm=rng.permutation(ok);err={}
    for f in range(4):
        te=perm[f::4];tr=np.setdiff1d(perm,te);w=fit(tr)
        for i in te: err.setdefault(rep[i][0],[]).append(np.median(np.linalg.norm(w(L[i][:200])-M[i][:200],axis=1))*1000)
    for k,v in err.items(): print('held-out',k,len(v),'median mm',np.median(v).round(2),'p90',np.quantile(v,.9).round(2),'max',max(v).round(1))
