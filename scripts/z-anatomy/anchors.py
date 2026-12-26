# Final anchor set for the warp.
import sys,pickle,collections,numpy as np
sys.path.insert(0,'/tmp/za')
from pa2 import good,tol
P=pickle.load(open('/tmp/za/pairs4.pkl','rb'))
def rotof(o): u,_,vt=np.linalg.svd(o['L']);return u@vt
def inl(o,fa):
    ta,tb=tol(o);return o['affine'] and o['fa']>=fa and o['fb']>=.93 and o['st'][0]<=.5*ta and o['st'][3]<=.5*tb
bones=[o for o in P if o['sys']=='skeletal' and (good(o) or (inl(o,.85) and o['en'] in('Mandible','Sacrum','Temporal bone')))]
bc=np.array([o['A'].mean(0) for o in bones]);bR=[rotof(o) for o in bones]
acc=[];rej=[]
for o in P:
    if o['sys']=='skeletal':
        (acc if o in bones else rej).append(o);o['why']='bone';continue
    j=int(np.argmin(np.linalg.norm(bc-o['A'].mean(0),axis=1)));R=rotof(o)@bR[j].T;o['rel']=float(np.degrees(np.arccos(np.clip((np.trace(R)-1)/2,-1,1))));o['near']=bones[j]['en']
    ok=o['rel']<=15 and (good(o) or (o['sys'] in('muscular','visceral') and inl(o,.90)))
    (acc if ok else rej).append(o);o['why']='strict' if good(o) else 'inlier'
A=[];
for o in acc:
    ta,_=tol(o);k=o['da']<=ta;o['k']=k
print('accepted',len(acc),collections.Counter(o['sys'] for o in acc),'anchor points',sum(int(o['k'].sum()) for o in acc))
print('rejected',len(rej),collections.Counter(o['sys'] for o in rej))
print('--- good gaps but rejected for rotation relative to nearest bone')
for o in rej:
    if o['sys']!='skeletal' and (good(o) or inl(o,.90)): print('   %-8s %-40s %-4s rel %5.1f vs %s (ang %.1f) size %.0f'%(o['sys'],o['en'][:40],o['side'],o['rel'],o['near'],o['ang'],o['size']))
pickle.dump(acc,open('/tmp/za/anchors.pkl','wb'))
