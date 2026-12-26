import pickle,re,json,collections
at=json.load(open('/home/user/workspace/human-atlas/public/models/atlas.json'))
out=pickle.load(open('cand.pkl','rb'))
def key(n):
    n=re.sub(r'\b(left|right)\b','',n.lower())
    n=n.replace('coeliac','celiac').replace('veins','vein').replace('arteries','artery').replace('branches','branch').replace('gastro-omental','gastroepiploic').replace('aortic arch','arch of aorta').replace('fibular','fibular')
    n=re.sub(r'\b(trunk of|the|of|muscle|proper|set)\b','',n);return ' '.join(sorted(re.findall('[a-z]+',n)))
mine=collections.defaultdict(set)
for p in at['parts']: mine[key(p['name'])].add(p['system'])
for c in at['concepts']: mine[key(c['name'])].add('concept')
if __name__=='__main__':
    v=collections.defaultdict(set)
    for p in at['parts']:
        if p['system'] in('arterial','venous','cardiac'): v[p['system']].add(re.sub(r'\b(left|right) ','',re.sub(r'\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\b','N',p['name'].lower())))
    for k in v: print('## MINE',k,len(v[k]),'; '.join(sorted(v[k])))
    q=collections.defaultdict(list)
    for s,c,d,n in out:
        if s['sys']=='vascular' and key(s['en']) not in mine: q[s['en']].append((c,n))
    print('## ZA vascular not named in mine:',len(q),'; '.join(f"{e}[{len(x)}] {x[0][0]:.0%}" for e,x in sorted(q.items())))
