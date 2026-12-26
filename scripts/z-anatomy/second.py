# Second-source check for label corrections: for each atlas piece given on the command line,
# which Z-Anatomy structures of the same kind land on it once the source model is warped onto the atlas body?
import sys,re,time,numpy as np
sys.path.insert(0,'/tmp/za')
from warp import at,verts,faces,surf,za,zall
from scipy.spatial import cKDTree
import fit3
rng=np.random.default_rng(5);t0=time.time()
P={p['id']:p for p in at['parts']}
KIND={'arterial':{'vascular'},'venous':{'vascular'},'muscular':{'muscular'},'connective':{'muscular','joints'},'nervous':{'nervous'},'digestive':{'visceral'},'respiratory':{'visceral'},'urinary':{'visceral'}}
ids=sys.argv[1:];want=set().union(*[KIND[P[i]['system']] for i in ids])
src=[]
for s in za:
    if not s['meshes'] or s['sys'] not in want: continue
    m=zall(s)
    if m is None or not len(m[0]): continue
    src.append((s,m[0],m[1]))
print('source structures considered:',len(src),'%.0fs'%(time.time()-t0),file=sys.stderr)
B0=np.array([v.min(0) for _,v,_ in src]);B1=np.array([v.max(0) for _,v,_ in src]);SYS=np.array([s['sys'] for s,_,_ in src])
tg={};need=set()
for i in ids:
    p=P[i];V=verts(p);F=faces(p);lo,hi=V.min(0),V.max(0);ext=np.linalg.norm(hi-lo);pad=0.03
    c=[k for k in np.where(np.all(B0<=hi+pad,axis=1)&np.all(B1>=lo-pad,axis=1))[0] if SYS[k] in KIND[p['system']] and not (np.linalg.norm(B1[k]-B0[k])>ext*2.2+0.004 or ext>np.linalg.norm(B1[k]-B0[k])*2.2+0.004)]
    tg[i]=(surf(V,F,600,rng),ext,c);need|=set(c)
need=sorted(need);print('candidates to move:',len(need),file=sys.stderr)
smp=[surf(src[k][1],src[k][2],500,rng) if len(src[k][2]) else src[k][1][:500] for k in need];off=np.cumsum([0]+[len(x) for x in smp])
w=fit3.fit();print('fit ready %.0fs'%(time.time()-t0),file=sys.stderr)
W=w(np.vstack(smp));print('moved %d points %.0fs'%(len(W),time.time()-t0),file=sys.stderr)
pos={k:W[off[j]:off[j+1]] for j,k in enumerate(need)}
for i in ids:
    A,ext,c=tg[i];rows=[]
    for k in c:
        S=pos[k];a=np.median(cKDTree(S).query(A)[0])*1000;b=np.median(cKDTree(A).query(S)[0])*1000;rows.append((max(a,b),a,b,src[k][0]['en'],src[k][0].get('side') or '-',src[k][0]['sys']))
    rows.sort();p=P[i]
    print('%s "%s" [%s] size %.0f mm'%(i,p['name'],p['system'],ext*1000))
    for d,a,b,en,sd,sy in rows[:4]: print('      %5.1f mm (atlas->src %.1f, src->atlas %.1f)  "%s" %s [%s]'%(d,a,b,en,sd,sy))
