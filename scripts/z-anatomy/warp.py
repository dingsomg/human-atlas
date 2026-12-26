import json,re,sys,pickle,numpy as np
sys.path.insert(0,'/tmp/za')
from lib import Glb
from scipy.spatial import cKDTree
R='/home/user/workspace/human-atlas/public/models/'
at=json.load(open(R+'atlas.json'));bins={}
def raw(p):
    c=at['chunks'][p['chunk']]['url'].split('/')[-1]
    if c not in bins: bins[c]=open(R+c,'rb').read()
    return bins[c]
def verts(p): return np.frombuffer(raw(p),np.float32,p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float)
def faces(p): return np.frombuffer(raw(p),np.uint32,p['indexCount'],p['indices']).reshape(-1,3).astype(int)
def surf(V,F,n,rng):
    a=V[F[:,0]];b=V[F[:,1]];c=V[F[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1);tot=ar.sum()
    if tot<=0: return V
    k=rng.choice(len(F),n,p=ar/tot);u,v=rng.random((2,n));m=u+v>1;u[m]=1-u[m];v[m]=1-v[m]
    return a[k]+u[:,None]*(b-a)[k]+v[:,None]*(c-a)[k]
ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth']
FT=['','big toe','second toe','third toe','fourth toe','little toe'];FH=['','thumb','index finger','middle finger','ring finger','little finger']
def canon(n):
    n=n.lower().strip()
    m=re.match(r'(proximal|middle|distal) phalanx of (\w+) finger of (hand|foot)',n)
    if m: n=f"{m[1]} phalanx of {(FT if m[3]=='foot' else FH)[ORD.index(m[2])]}"
    m=re.search(r'\((c|t|l)(\d+)\)|vertebra (c|t|l)(\d+)',n)
    if m and 'vertebra' in n:
        a=(m[1] or m[3]);k=int(m[2] or m[4]);n=f"{ORD[k]} {dict(c='cervical',t='thoracic',l='lumbar')[a]} vertebra"
    n=n.replace('atlas (c1)','atlas').replace('axis (c2)','axis').replace('costal cartilage of ','').replace(' rib','rib') if 'cartilage of' in n else n.replace('atlas (c1)','atlas').replace('axis (c2)','axis')
    n=re.sub(r'\b(left|right|bone|muscle|proper|of foot|of hand|the)\b','',n)
    for a,b in [('colli','cervicis'),('external abdominal oblique','external oblique'),('oesophagus','esophagus'),('suprarenal','adrenal'),('vermiform appendix','appendix'),('inferior gemellus','gemellus inferior'),('superior gemellus','gemellus superior'),('sternocostal head','sternocostal part'),('clavicular head','clavicular part')]: n=n.replace(a,b)
    return re.sub(r'[^a-z]','',n)
sd=lambda n:'l' if re.search(r'\bleft\b',n,re.I) else 'r' if re.search(r'\bright\b',n,re.I) else ''
FILE={'skeletal':'bones','nervous':'nerves','muscular':'muscles','visceral':'viscera','lymphoid':'lymph','vascular':'vessels','joints':'joints'}
G={k:Glb(f'/tmp/za/{v}.glb') for k,v in FILE.items()}
za=json.load(open('/tmp/za/za.json'))['structures']
def zmesh(s):
    g=G[s['sys']];ms=[m for m in s['meshes'] if m in g.idx]
    pref=[m for m in ms if re.search(r'\.(l|r)$',m)] or [m for m in ms if not re.search(r'\.(i|j)$',m)] or ms
    return g.mesh(pref[0]) if pref else None
def zall(s):
    g=G[s['sys']];ms=[m for m in s['meshes'] if m in g.idx]
    pref=[m for m in ms if re.search(r'\.(l|r)$',m)] or [m for m in ms if not re.search(r'\.(i|j)$',m)] or ms
    q=[x for x in (g.mesh(m) for m in pref) if x]
    if not q: return None
    o=np.cumsum([0]+[len(v) for v,_ in q]);return np.vstack([v for v,_ in q]),np.vstack([f+k for (_,f),k in zip(q,o)])
if __name__=='__main__':
    SY={'skeletal':{'skeletal'},'muscular':{'muscular'},'visceral':{'digestive','urinary','endocrine','reproductive','respiratory','lymphatic'},'nervous':{'nervous'},'vascular':{'arterial','venous'}}
    bp={}
    for p in at['parts']: bp.setdefault((canon(p['name']),sd(p['name'])),[]).append(p)
    pairs=[]
    for s in za:
        if s['sys'] not in SY or s['kind'] in('landmark','attachment','fascia','bursa','sheath') or not s['meshes']: continue
        side=s.get('side') or sd(s['en']);side=side if side in('l','r') else ''
        c=[p for p in bp.get((canon(s['en']),side),[]) if p['system'] in SY[s['sys']]]
        if len(c)!=1: continue
        m=zmesh(s)
        if m and len(m[0])>60: pairs.append((s,m,c[0]))
    import collections;print('matched',collections.Counter(p[0]['sys'] for p in pairs))
    print('unmatched bones',sorted({s['en'] for s in za if s['sys']=='skeletal' and s['kind']=='bone'}-{p[0]['en'] for p in pairs})[:60])
    rng=np.random.default_rng(2);L=[];M=[];rep=[]
    for s,(V,F),p in pairs:
        A=surf(V,F,900,rng);B=surf(verts(p),faces(p),6000,rng);tr=cKDTree(B)
        X=np.eye(3);sc=np.sqrt(((B-B.mean(0))**2).sum(1).mean()/((A-A.mean(0))**2).sum(1).mean());Y=(A-A.mean(0))*sc+B.mean(0)
        for it in range(60):
            d,i=tr.query(Y);k=d<=np.quantile(d,.9);T=np.c_[A,np.ones(len(A))]
            if it<30:
                a0,b0=A[k].mean(0),B[i[k]].mean(0);U,S,Vt=np.linalg.svd((B[i[k]]-b0).T@(A[k]-a0));D=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);r=U@D@Vt
                q=np.sqrt(((B[i[k]]-b0)**2).sum()/((A[k]-a0)**2).sum());Y=(A-a0)@r.T*q+b0
            else:
                Z=np.linalg.lstsq(T[k],B[i[k]],rcond=None)[0];Y=T@Z
        ab=tr.query(Y)[0];ba=cKDTree(Y).query(B)[0];scale=np.ptp(B,0).max()
        rep.append((s['sys'],s['en'],s.get('side'),np.median(ab)*1000,np.quantile(ab,.95)*1000,np.quantile(ba,.95)*1000,scale*1000));L.append(A);M.append(Y)
    pickle.dump((rep,L,M),open('/tmp/za/pairs.pkl','wb'))
    for k in SY:
        q=np.array([r[3:7] for r in rep if r[0]==k])
        if len(q): print(k,len(q),'median gap',np.median(q[:,0]).round(2),'p95 a>b',np.median(q[:,1]).round(2),'b>a',np.median(q[:,2]).round(2))
    print('worst',[(r[1],r[2],round(r[4],1),round(r[5],1)) for r in sorted(rep,key=lambda r:-max(r[4],r[5]))[:40]])
