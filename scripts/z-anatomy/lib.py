import json,struct,numpy as np
def quat(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32,5122:np.int16,5120:np.int8}
class Glb:
    def __init__(s,path):
        b=open(path,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.bin=b[20+n+8:]
        s.idx={x.get('name'):i for i,x in enumerate(s.j['nodes'])}
        s.par={c:i for i,x in enumerate(s.j['nodes']) for c in x.get('children',[])}
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']]
        t=CT[a['componentType']];o=v.get('byteOffset',0)+a.get('byteOffset',0);assert v.get('byteStride') in(None,c*np.dtype(t).itemsize)
        return np.frombuffer(s.bin,t,a['count']*c,o).reshape(-1,c)
    def mesh(s,name):
        i=s.idx[name];n=s.j['nodes'][i];V=[];F=[];o=0
        if 'mesh' not in n: return None
        for p in s.j['meshes'][n['mesh']]['primitives']:
            if p.get('mode',4)!=4: continue
            v=s.acc(p['attributes']['POSITION']).astype(float);f=s.acc(p['indices']).reshape(-1,3).astype(np.int64);V.append(v);F.append(f+o);o+=len(v)
        if not V: return None
        V=np.vstack(V);F=np.vstack(F)
        while i is not None:
            n=s.j['nodes'][i];V=V*np.array(n.get('scale',[1,1,1]));
            if 'rotation' in n: V=V@quat(n['rotation']).T
            V=V+np.array(n.get('translation',[0,0,0]));i=s.par.get(i)
        return V,F
