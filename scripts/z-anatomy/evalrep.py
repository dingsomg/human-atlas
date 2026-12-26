import pickle,numpy as np,sys
sys.path.insert(0,'/tmp/za')
from evalfinal import flag
ANC=pickle.load(open('anchors.pkl','rb'));rows=pickle.load(open('evalfinal.pkl','rb'));out=pickle.load(open('placed.pkl','rb'))
print('worst context (mm):')
for r in sorted([r for r in rows if r['cs'] is not None],key=lambda r:-r['cs'])[:14]:
    print('  %-10s %-44s %s size %4.0f cs %.1f :: %s'%(r['system'][:10],r['name'][:44],r['side'] or '-',r['size'],r['cs'],'; '.join('%s%s n%d %+.1f'%(ANC[c[0]]['en'][:22],'/'+(ANC[c[0]]['side'] or ''),c[1],c[2]) for c in sorted(r['ctx'],key=lambda c:-c[1])[:3])))
print('\nlargest clearance pushes (p98 mm):')
for r in sorted(rows,key=lambda r:-r['push'])[:40]:
    print('  %-10s %-44s %s size %4.0f push %.1f | native-in %.2f warp-in %.2f final-in %.2f | rms %.1f (%.0f%%) scale %.2f stretch %.2f/%.2f/%.2f'%(r['system'][:10],r['name'][:44],r['side'] or '-',r['size'],r['push'],r['in_nat'],r['in_warp'],r['in_new'],r['rms'],100*r['rms']/r['size'],r['scale'],*r['st']))
un=[]
for o,r in zip(out,rows):
    if r['exempt']: continue
    need=np.minimum(o['snat'],0.0025)-o['s1'];m=need>2e-4
    if m.any(): un.append((int(m.sum()),float(need.max()*1000),r))
print('\npieces with unresolved clearance: %d (vertices %d)'%(len(un),sum(u[0] for u in un)))
for n,mx,r in sorted(un,key=lambda u:-u[0])[:30]: print('  %-10s %-44s %s size %4.0f verts %d of %d, worst %.1f mm'%(r['system'][:10],r['name'][:44],r['side'] or '-',r['size'],n,r['nv'],mx))
fl=[r for r in rows if flag(r)];print('\nbending flagged',len(fl),'by system',{s:sum(1 for r in fl if r['system']==s) for s in sorted({r['system'] for r in fl})})
print('scale <0.8 or >1.25:')
for r in sorted(rows,key=lambda r:r['scale']):
    if 0.8<=r['scale']<=1.25: continue
    print('  %-10s %-44s %s size %4.0f scale %.2f stretch %.2f/%.2f/%.2f rms %.0f%%'%(r['system'][:10],r['name'][:44],r['side'] or '-',r['size'],r['scale'],*r['st'],100*r['rms']/r['size']))
