// Measures each piece's bounding box again, from the triangles that are actually shipped.
// The source conversion measured the box before the meshes were simplified and included points no triangle uses,
// so a few boxes reached across the midline (the right sclera's box covered both eyes). The box decides where the
// camera aims, what a click can hit and how pieces are laid out, so it has to match the mesh.
// Run after scripts/correct-labels.mjs: node scripts/correct-bounds.mjs. Safe to run twice.
import {readFileSync,writeFileSync} from 'node:fs';
const dir='public/models/',file=dir+'atlas.json';
const raw=readFileSync(file,'utf8'),atlas=JSON.parse(raw);
const chunks=atlas.chunks.map(c=>readFileSync(dir+c.url.split('/').pop()));
// Rounded outwards to a tenth of a micrometre, so the box always contains the mesh.
const down=v=>+(Math.floor(v*1e7)/1e7).toFixed(7),up=v=>+(Math.ceil(v*1e7)/1e7).toFixed(7);
let changed=0,worst=0,worstPart=null;
for(const p of atlas.parts){
 const b=chunks[p.chunk];
 const pos=new Float32Array(b.buffer.slice(b.byteOffset+p.positions,b.byteOffset+p.positions+p.vertexCount*12));
 const indices=new Uint32Array(b.buffer.slice(b.byteOffset+p.indices,b.byteOffset+p.indices+p.indexCount*4));
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const i of indices)for(let k=0;k<3;k++){const v=pos[i*3+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}
 if(!lo.every(Number.isFinite)||!hi.every(Number.isFinite))throw new Error(`${p.id} has no usable triangles`);
 const next=[lo.map(down),hi.map(up)];
 const moved=Math.max(...[0,1].flatMap(s=>[0,1,2].map(k=>Math.abs(next[s][k]-p.bounds[s][k]))));
 if(moved>worst){worst=moved;worstPart=p;}
 if(moved>1e-6){changed++;p.bounds=next;}
}
const out=JSON.stringify(atlas)+(raw.endsWith('\n')?'\n':'');
if(out!==raw)writeFileSync(file,out);
console.log(`Measured ${atlas.parts.length} boxes; ${changed} were off by more than a micrometre`+(changed?`, the furthest by ${(worst*1000).toFixed(1)} mm (${worstPart.id} ${worstPart.name}).`:'.'));
