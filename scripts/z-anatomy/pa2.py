import sys,pickle,collections,numpy as np
P=pickle.load(open('/tmp/za/pairs2.pkl','rb'))
def tol(o): s=o['size'];return max(2.5,min(.02*s,5.0)),max(3.5,min(.03*s,7.0))
def good(o):
    ta,tb=tol(o);st=o['st'];return st[1]<=ta and st[4]<=tb and st[2]<=2.2*ta and st[5]<=2.2*tb
if __name__=='__main__':
    c=collections.Counter();g=collections.Counter()
    for o in P: c[o['sys']]+=1;g[o['sys']]+=good(o)
    print({k:(g[k],c[k]) for k in c},'total good',sum(g.values()))
    mode=sys.argv[1] if len(sys.argv)>1 else 'bad'
    for o in sorted(P,key=lambda o:(o['sys'],o['en'],str(o['side']))):
        if (mode=='bad' and not good(o)) or (mode=='good' and good(o) and (not o['affine'] or o['ang']>12)) or mode==o['sys']:
            ta,tb=tol(o);print('%s %-8s %-44s %-4s size %4.0f %s sv %.2f %.2f %.2f ang %4.1f  a>b %.1f/%.1f/%.1f b>a %.1f/%.1f/%.1f tol %.1f/%.1f'%('ok ' if good(o) else 'BAD',o['sys'],o['en'][:44],o['side'],o['size'],'aff' if o['affine'] else 'sim',*o['sv'],o['ang'],*o['st'],ta,tb))
