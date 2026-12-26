# Adds the placed pieces to the atlas as extra binary chunks. Run it on the BodyParts3D-only atlas.json; it stops if imported pieces are already there.
import sys;sys.path.insert(0,'/tmp/za')
import json,pickle,re,os,glob,collections,numpy as np
from build import normals
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def outward(V,F):
    # Mirrored source meshes arrive inside-out, so every connected piece is turned to face outward.
    n=len(V);e=np.vstack([F[:,:2],F[:,1:]]);lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False)[1]
    k=lab.max()+1;cnt=np.maximum(np.bincount(lab,minlength=k),1);cen=np.stack([np.bincount(lab,V[:,i],k)/cnt for i in range(3)],1)
    t=V[F]-cen[lab[F[:,0]]][:,None];vol=np.bincount(lab[F[:,0]],np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])),k)
    bad=vol[lab[F[:,0]]]<0;F=F.copy();F[bad]=F[bad][:,[0,2,1]];return F
R='/home/user/workspace/human-atlas/public/models/'
from spec import LEFT_OUT
a=json.load(open(R+'atlas.json'));res=pickle.load(open('/tmp/za/placed.pkl','rb'))
assert not [r['name'] for r in res if r['name'] in LEFT_OUT],'a left-out piece was built'
if any(p['id'].startswith('ZA') for p in a['parts']): raise SystemExit('run on the original atlas.json')
SIDE={'l':'Left ','r':'Right ','':''}
cap=lambda n:n[0].upper()+n[1:]
order=['nervous','muscular','connective','arterial','venous','lymphatic','respiratory','digestive','endocrine','reproductive']
res.sort(key=lambda r:order.index(r['system']))
byname={c['name'].lower():c for c in a['concepts']};bn=len(a['chunks']);buf=bytearray();ci=bn;added=collections.defaultdict(list);tri=0
def flush():
    global buf,ci
    if not buf: return
    open(R+f'body-{ci}.bin','wb').write(buf);a['chunks'].append({'url':f'/models/body-{ci}.bin','bytes':len(buf)});ci+=1;buf=bytearray()
def link(name,ids,cid):
    c=byname.get(name.lower())
    if c: c['elements']+= [i for i in ids if i not in c['elements']]
    else: c={'id':cid,'name':name,'elements':list(ids)};a['concepts'].append(c);byname[name.lower()]=c
    return c
sided={r['name'] for r in res if r['side']}
# build.py gives every twin its side; a name with sided and unsided pieces would mean that step was skipped.
assert not [r['name'] for r in res if not r['side'] and r['name'] in sided],'unsided twin'
for k,r in enumerate(res):
    r['F']=outward(r['V'],r['F'])
    V=r['V'].astype(np.float32);F=r['F'].astype(np.uint32);N=(np.clip(normals(r['V'],r['F']),-1,1)*32767).round().astype(np.int16)
    size=len(V)*18+3+len(F)*12
    if len(buf)+size>3_600_000: flush()
    pid=f'ZA{k+1:04d}';po=len(buf);buf+=V.tobytes();no=len(buf);buf+=N.tobytes()
    while len(buf)%4: buf+=b'\0'
    io=len(buf);buf+=F.tobytes()
    # "left upper lobe" style names already carry their side.
    name=cap(SIDE[r['side']].lower()+r['name']) if r['side'] else cap(r['name'])
    c=link(name[0].lower()+name[1:],[pid],pid)
    a['parts'].append({'id':pid,'name':name,'conceptId':c['id'],'system':r['system'],'chunk':ci,'positions':po,'normals':no,'indices':io,'vertexCount':len(V),'indexCount':int(F.size),'bounds':[V.min(0).astype(float).round(7).tolist(),V.max(0).astype(float).round(7).tolist()]})
    added[r['name']].append(pid);tri+=len(F)
flush()
slug=lambda n:re.sub('[^a-z0-9]+','-',n.lower()).strip('-')
for n,ids in added.items():
    if len(ids)>1: link(n,ids,'ZA:'+slug(n))
def grp(name,members):
    ids=[i for m in members for i in added[m]] if isinstance(members,list) else [i for m,v in added.items() if members(m) for i in v]
    assert ids,name;link(name,ids,'ZA:'+slug(name))
S={p['id']:p['system'] for p in a['parts']}
sysof=lambda m:S[added[m][0]]
cn=['olfactory nerve','oculomotor nerve','trigeminal nerve','abducens nerve','facial nerve','vestibulocochlear nerve','glossopharyngeal nerve','vagus nerve','accessory nerve','hypoglossal nerve','maxillary nerve','mandibular nerve','inferior alveolar nerve','mental nerve','lingual nerve','buccal nerve','chorda tympani','nerve to mylohyoid']
tracts=[m for m in added if re.search(r'(corticospinal|spinothalamic|spinocerebellar|rubrospinal|tectospinal|vestibulospinal|reticulospinal|posterolateral) tract$|(gracile|cuneate) fasciculus',m)]
face=['buccinator','orbicularis oculi','orbicularis oris','zygomaticus major','zygomaticus minor','levator labii superioris','levator labii superioris alaeque nasi','levator anguli oris','depressor anguli oris','depressor labii inferioris','depressor septi nasi','mentalis','risorius','nasalis','procerus','corrugator supercilii','frontalis','occipitalis','temporoparietalis']
chew=['masseter','temporalis','medial pterygoid','lateral pterygoid']
grp('cranial nerve',cn);grp('muscle of face',face);grp('muscles of facial expression',face);grp('muscles of mastication',chew)
grp('spinal cord',['white matter of spinal cord','anterior horn of spinal cord','posterior horn of spinal cord','lateral intermediate substance of spinal cord']+tracts);grp('tracts of spinal cord',tracts)
grp('brachial plexus',[m for m in added if 'brachial plexus' in m])
grp('nervous system',lambda m:sysof(m)=='nervous');grp('nerve',lambda m:'nerve' in m and sysof(m)=='nervous')
grp('salivary gland',['parotid gland']);grp('pharynx',['nasopharynx','oropharynx','laryngopharynx']);grp('parathyroid gland',['superior parathyroid gland','inferior parathyroid gland'])
grp('lymph nodes',lambda m:'lymph node' in m)
grp('dural venous sinuses',[m for m in added if re.search(r'sinus(es)?$',m) and sysof(m)=='venous'])
grp('respiratory system',lambda m:sysof(m)=='respiratory' or m=='laryngopharynx');grp('alimentary system',lambda m:sysof(m)=='digestive')
grp('cruciate ligaments of knee',['anterior cruciate ligament','posterior cruciate ligament']);grp('meniscus',['medial meniscus','lateral meniscus'])
grp('lateral ligament of ankle',['anterior talofibular ligament','posterior talofibular ligament','calcaneofibular ligament'])
for lung,lobes in {'left lung':['upper lobe of left lung','lower lobe of left lung'],'right lung':['upper lobe of right lung','middle lobe of right lung','lower lobe of right lung']}.items(): grp(lung,lobes)
if 'middle lobe of lung' in byname: grp('middle lobe of lung',['middle lobe of right lung'])
a['triangles']+=tri;a['version']='BodyParts3D 4.0 + Z-Anatomy';a['source']='BodyParts3D and Z-Anatomy'
a['scope']=f"Adult male reference anatomy · {len(a['parts']):,} modeled pieces";a['supplement']={'source':'Z-Anatomy','license':'CC BY-SA 4.0','parts':len(res),'triangles':tri,'firstChunk':bn}
json.dump(a,open(R+'atlas.json','w'),separators=(',',':'),ensure_ascii=False)
print('parts',len(a['parts']),'concepts',len(a['concepts']),'tris',a['triangles'],'new chunks',[c['bytes'] for c in a['chunks'][bn:]])
nm=collections.Counter(p['name'] for p in a['parts']);print('dupe names involving new',[p['name'] for p in a['parts'] if p['id'].startswith('ZA') and nm[p['name']]>1])
cc=collections.Counter(c['name'].lower() for c in a['concepts']);print('dupe concept names',[n for n in cc if cc[n]>1][:10])
