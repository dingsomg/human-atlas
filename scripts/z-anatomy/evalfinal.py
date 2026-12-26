# Per-piece quality report for placed.pkl: neighbour context kept, bending, bone overlap.
import sys,pickle,collections,time,numpy as np
sys.path.insert(0,'/tmp/za')
from scipy.spatial import cKDTree
from warp import at,verts,faces,surf,za,zmesh
ANC=pickle.load(open('/tmp/za/anchors.pkl','rb'));byid={p['id']:p for p in at['parts']}
def area(V,F): return np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1).sum()/2
def umeyama(A,B):
    a,b=A.mean(0),B.mean(0);A0,B0=A-a,B-b;U,S,Vt=np.linalg.svd(B0.T@A0/len(A));D=np.eye(3)
    if np.linalg.det(U@Vt)<0:D[2,2]=-1
    r=U@D@Vt;s=np.trace(np.diag(S)@D)/max((A0**2).sum()/len(A),1e-30);return s,r,b-s*r@a
def clouds():
    try: return pickle.load(open('/tmp/za/clouds.pkl','rb'))
    except Exception: pass
    zs={}
    for s in za: zs.setdefault((s['sys'],s['en'],s.get('side')),[]).append(s)
    rng=np.random.default_rng(11);ZC=[];AC=[]
    for o in ANC:
        V,F=zmesh([s for s in zs[(o['sys'],o['en'],o['side'])] if zmesh(s) is not None][0]);ZC.append(surf(V,F,int(np.clip(area(V,F)/9e-6,300,12000)),rng))
        p=byid[o['pid']];PV,PF=verts(p),faces(p);AC.append(surf(PV,PF,int(np.clip(area(PV,PF)/9e-6,300,12000)),rng))
    pickle.dump((ZC,AC),open('/tmp/za/clouds.pkl','wb'));return ZC,AC
def evaluate(out):
    ZC,AC=clouds();lab=np.concatenate([np.full(len(c),i) for i,c in enumerate(ZC)]);big=cKDTree(np.vstack(ZC));zt={};att={};rows=[]
    for o in out:
        V0,V,F=o['V0'],o['V'],o['F'];size=float(np.linalg.norm(np.ptp(V0,0))*1000);row=dict(system=o['system'],name=o['name'],side=o['side'],size=size,exempt=o['exempt'],nv=len(V))
        s,r,t=umeyama(V0,V);res=np.linalg.norm(s*V0@r.T+t-V,axis=1)*1000;E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);l0=np.linalg.norm(V0[E[:,0]]-V0[E[:,1]],axis=1);l1=np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1);q=l0>1e-6;st=l1[q]/l0[q]
        row.update(rms=float(np.sqrt((res**2).mean())),scale=float(s),st=np.quantile(st,[.02,.5,.98]).tolist())
        row.update(in_nat=float((o['snat']<0).mean()),in_warp=float((o['s0']<0).mean()),in_new=float((o['s1']<0).mean()),deep=float((o['s1']<-0.002).mean()),push=float(np.quantile(np.linalg.norm(V-o['Vw'],axis=1),.98)*1000))
        nb=big.query_ball_point(V0,0.003);cnt=collections.defaultdict(list)
        for j,ls in enumerate(nb):
            for l in set(lab[ls].tolist()): cnt[l].append(j)
        ctx=[]
        for l,js in cnt.items():
            if len(js)<8: continue
            if l not in zt: zt[l]=cKDTree(ZC[l]);att[l]=cKDTree(AC[l])
            dz=zt[l].query(V0[js])[0]*1000;da=att[l].query(V[js])[0]*1000;ctx.append((l,len(js),float(np.median(da-dz)),float(np.median(np.abs(da-dz))),float(np.quantile(np.abs(da-dz),.9))))
        row['ctx']=ctx;w=np.array([c[1] for c in ctx]);row['cs']=float((w*np.array([c[3] for c in ctx])).sum()/w.sum()) if len(ctx) else None;rows.append(row)
    return rows
def flag(r): return r['rms']/r['size']>0.06 or r['st'][2]/r['st'][0]>2.5 or r['st'][2]>1.8 or r['st'][0]<0.55
if __name__=='__main__':
    out=pickle.load(open('/tmp/za/placed.pkl','rb'));rows=evaluate(out);pickle.dump(rows,open('/tmp/za/evalfinal.pkl','wb'))
    cs=np.array([r['cs'] for r in rows if r['cs'] is not None]);print('context: pieces %d median %.2f p90 %.2f p99 %.2f max %.2f | >3mm %d >6mm %d'%(len(cs),np.median(cs),*np.quantile(cs,[.9,.99]),cs.max(),(cs>3).sum(),(cs>6).sum()))
    rel=np.array([r['rms']/r['size'] for r in rows]);sc=np.array([r['scale'] for r in rows]);print('bending: rms/size q50 %.3f q90 %.3f q99 %.3f | scale q01 %.2f q99 %.2f min %.2f max %.2f | flagged %d'%(*np.quantile(rel,[.5,.9,.99]),*np.quantile(sc,[.01,.99]),sc.min(),sc.max(),sum(flag(r) for r in rows)))
    for k in('in_nat','in_warp','in_new'): v=np.array([r[k] for r in rows]);print('inside-bone share %-8s mean %.3f pieces >10%%: %d >25%%: %d >50%%: %d'%(k,v.mean(),(v>.1).sum(),(v>.25).sum(),(v>.5).sum()))
    for k in('in_warp','in_new'):
        d=np.array([r[k]-r['in_nat'] for r in rows]);ex=np.array([r['exempt'] for r in rows]);print('increase over native %-8s >+5%%: %d  >+10%%: %d  >+20%%: %d  >+40%%: %d   (not exempt: >+5%%: %d >+10%%: %d)'%(k,(d>.05).sum(),(d>.1).sum(),(d>.2).sum(),(d>.4).sum(),((d>.05)&~ex).sum(),((d>.1)&~ex).sum()))
    print('\nstill sunk (increase > +5%), not exempt:')
    for r in sorted(rows,key=lambda r:-(r['in_new']-r['in_nat'])):
        if r['in_new']-r['in_nat']<=.05: break
        if not r['exempt']: print('  %-10s %-46s %s size %4.0f native %.2f warp %.2f final %.2f deep>2mm %.2f'%(r['system'][:10],r['name'][:46],r['side'] or '-',r['size'],r['in_nat'],r['in_warp'],r['in_new'],r['deep']))
    print('\nexempt (run through bone):')
    for r in rows:
        if r['exempt']: print('  %-10s %-46s %s native %.2f final %.2f'%(r['system'][:10],r['name'][:46],r['side'] or '-',r['in_nat'],r['in_new']))
    print('\ndeep inside bone after warp while outside in the source (candidates for the run-through-bone list):')
    for o,r in zip(out,rows):
        m=(o['snat']>0.0003)&(o['s0']<-0.0025);f=float(m.mean())
        if f>0.08 and not r['exempt']: print('  %-10s %-46s %s share %.2f'%(r['system'][:10],r['name'][:46],r['side'] or '-',f))
