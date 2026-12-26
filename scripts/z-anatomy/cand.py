import sys;sys.path.insert(0,'/tmp/za')
from warp import *
from fit import fit,ok
w=fit(ok);rng=np.random.default_rng(5)
P=[surf(verts(p),faces(p),max(200,int(p['indexCount']/6)),rng) for p in at['parts']]
SYSOF=[p['system'] for p in at['parts']];grp={'nervous':{'nervous','sensory'},'muscular':{'muscular','connective'},'visceral':{'digestive','urinary','endocrine','reproductive','respiratory','lymphatic'},'vascular':{'arterial','venous'},'lymphoid':{'lymphatic'},'joints':{'connective','skeletal'}}
T={k:cKDTree(np.vstack([q for q,s in zip(P,SYSOF) if s in v])) for k,v in grp.items()}
bad=re.compile(r'cochlea|vestibule$|semicircular|bony|internal ear|kidney|renal pelvis|tympanic|auditory tube|sulcus|sulci|fissure|_|curve|axis|meridian|equator|funiculus|fascicul|tract$|nucleus|nuclei|profile|path|communicating',re.I)
out=[]
for s in za:
    if s['sys']=='skeletal' or s['kind'] in('landmark','attachment','fascia','bursa','sheath','joint') or not s['meshes'] or bad.search(s['en']): continue
    m=zall(s)
    if not m or len(m[1])<12: continue
    V=w(surf(*m,400,rng));d=T[s['sys']].query(V)[0];out.append((s,float((d<.002).mean()),float(np.median(d))*1000,len(m[1])))
pickle.dump(out,open('/tmp/za/cand.pkl','wb'))
names={}
for s,c,d,n in out: names.setdefault((s['sys'],s['en']),[]).append((c,d,n))
for k in grp:
    q=sorted((e,np.mean([x[0] for x in v]),sum(x[2] for x in v)) for (a,e),v in names.items() if a==k)
    print('\n##',k,'NEW:','; '.join(f"{e} {c:.0%}" if c>.2 else e for e,c,n in q if c<.6)); print('  ALREADY HAVE:',sum(c>=.6 for _,c,_ in q),'; '.join(e for e,c,n in q if .6<=c<.8))
