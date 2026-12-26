// Checks the atlas the app ships: counts, buffers, groups, and that every name agrees with where its piece lies.
// node scripts/validate-atlas.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';

const filename=process.argv[2]??'atlas.json';
const base=new URL('../public/models/',import.meta.url),atlas=JSON.parse(fs.readFileSync(new URL(filename,base)));
const PARTS=3175,CONCEPTS=4806,IMPORTED=941;
const SYSTEMS=['integumentary','skeletal','muscular','connective','nervous','sensory','cardiac','arterial','venous','lymphatic','respiratory','digestive','urinary','reproductive','endocrine'];
assert.equal(atlas.parts.length,PARTS);assert.equal(atlas.concepts.length,CONCEPTS);
const ids=new Set(atlas.parts.map(p=>p.id));assert.equal(ids.size,PARTS);

// Every listed buffer is present, has its recorded size and matches its compressed copy; no stale buffer is left behind.
const fileOf=url=>url.split('/').pop();
const files=atlas.chunks.map(c=>{
 const b=fs.readFileSync(new URL(fileOf(c.url),base));assert.equal(b.length,c.bytes);
 const z=fs.readFileSync(new URL(fileOf(c.gzip),base));assert.equal(z.length,c.gzipBytes,`${c.gzip}: size`);assert.ok(gunzipSync(z).equals(b),`${c.gzip}: out of date`);
 return b;
});
const listed=new Set(atlas.chunks.flatMap(c=>[fileOf(c.url),fileOf(c.gzip)]));
for(const name of fs.readdirSync(base))if(/^body-\d+\.bin(\.gz)?$/.test(name))assert.ok(listed.has(name),`${name} is not used by the atlas`);

// Every piece: a real name, a known system, readable geometry, and a box that matches its mesh.
let tris=0,importedTris=0;
const meanX=new Map();
for(const p of atlas.parts){
 assert.ok(p.name.trim()&&p.name!=='-'&&!p.name.includes('Bounds('));assert.match(p.name,/^[A-Z]/,`${p.id}: "${p.name}" is not capitalised`);
 assert.ok(p.conceptId!=='-');assert.ok(SYSTEMS.includes(p.system),`${p.id}: system ${p.system}`);
 const imported=p.id.startsWith('ZA');assert.equal(p.chunk>=atlas.supplement.firstChunk,imported,`${p.id}: chunk ${p.chunk}`);
 const b=files[p.chunk];assert.ok(p.indices+p.indexCount*4<=b.length);
 const pos=new Float32Array(b.buffer,b.byteOffset+p.positions,p.vertexCount*3),indices=new Uint32Array(b.buffer,b.byteOffset+p.indices,p.indexCount);
 assert.ok(indices.length>=3);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const i of indices){assert.ok(i<p.vertexCount,`${p.id}: invalid vertex`);for(let k=0;k<3;k++){const v=pos[i*3+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}}
 let x=0;for(let i=0;i<pos.length;i+=3)x+=pos[i];
 for(const value of pos)assert.ok(Number.isFinite(value));
 for(let k=0;k<3;k++)assert.ok(Math.abs(p.bounds[0][k]-lo[k])<1e-6&&Math.abs(p.bounds[1][k]-hi[k])<1e-6,`${p.id} "${p.name}": box does not match the mesh (run scripts/correct-bounds.mjs)`);
 meanX.set(p.id,x/p.vertexCount);tris+=p.indexCount/3;if(imported)importedTris+=p.indexCount/3;
}
assert.equal(tris,atlas.triangles);
assert.equal(atlas.parts.filter(p=>p.id.startsWith('ZA')).length,IMPORTED);assert.equal(atlas.supplement.parts,IMPORTED);assert.equal(atlas.supplement.triangles,importedTris);

// Groups: none empty, none listing a piece twice or a piece that does not exist, and each piece is in the group it is named after.
const concepts=new Map(atlas.concepts.map(c=>[c.id,c]));assert.equal(concepts.size,CONCEPTS);
for(const c of atlas.concepts){assert.ok(c.name.trim());assert.ok(c.elements.length,`${c.id}: empty`);assert.equal(new Set(c.elements).size,c.elements.length,`${c.id}: repeats a piece`);for(const id of c.elements)assert.ok(ids.has(id),`${c.id}: missing ${id}`);}
for(const p of atlas.parts){const c=concepts.get(p.conceptId);assert.ok(c,`${p.id} "${p.name}": no concept ${p.conceptId}`);assert.ok(c.elements.includes(p.id),`${p.id} "${p.name}": not in its own concept`);}

// Left and right. +x is the body's left. Heart vessels and chambers are named after the heart's own sides, which do not follow the body's.
const sideOf=name=>{const m=name.toLowerCase().match(/\b(left|right)\b/g);return m&&new Set(m).size===1?m[0]:null;};
const HEART=/coronary|ventric|conus artery|marginal|interventricular/i;
for(const p of atlas.parts){
 const side=sideOf(p.name);if(!side||HEART.test(p.name))continue;
 const x=meanX.get(p.id);assert.ok(side==='left'?x>-0.03:x<0.03,`${p.id} "${p.name}" lies ${Math.abs(x*1000).toFixed(0)} mm on the other side`);
}
const byName=new Map();for(const p of atlas.parts){const k=p.name.toLowerCase();byName.set(k,[...(byName.get(k)??[]),p]);}
const centre=ps=>ps.reduce((s,p)=>s+meanX.get(p.id)*p.vertexCount,0)/ps.reduce((s,p)=>s+p.vertexCount,0);
let pairs=0;
for(const [name,ps] of byName){
 if(sideOf(name)!=='left')continue;
 const twin=byName.get(name.replace(/\b(left|right)\b/g,m=>m==='left'?'right':'left'));if(!twin)continue;
 pairs++;
 // Below the lungs the two vagus nerves cross to the front and back of the stomach.
 if(name==='left vagus nerve')continue;
 assert.ok(centre(ps)-centre(twin)>-0.001,`"${name}" lies to the right of its right-hand twin`);
}

// Names that say where a piece is must agree with where it is (metres; y is height above the soles).
const mid=p=>[0,1,2].map(k=>(p.bounds[0][k]+p.bounds[1][k])/2);
const REGIONS=[
 ['foot',/calcane|plantar(?!is)|metatars|\btarsal|dorsalis pedis|hallux|\btoe\b|of foot|pedis|\btal(us|o)|navicular|cuneiform|cuboid|subtalar|tarsometatarsal/,c=>c[1]<0.14,/tarsal (plate|muscle)|tarsus|cuneiform cartilage/],
 ['hand',/metacarp|\bcarpal|palmar|pollicis|of hand|finger|thumb|thenar|lunate|scaphoid|hamate|capitate|pisiform|triquetr|trapezium|trapezoid bone|radiocarpal|intercarpal|carpometacarp/,c=>Math.abs(c[0])>0.15&&c[1]>0.65&&c[1]<1.1],
 ['forearm',/\bcarpi\b|pronator|supinator|brachioradialis|anconeus|digitorum (superficialis|profundus)|extensor (digitorum|indicis)$|palmaris/,c=>Math.abs(c[0])>0.12&&c[1]>0.7&&c[1]<1.2],
 ['leg',/femor|tibia|fibul|peroneal|poplite|\bsural|saphenous|genicular|crural|patell|\bknee|quadriceps|vastus|gastrocnemius|soleus|sartorius|gracilis|adductor (longus|brevis|magnus)|biceps femoris|semitendinosus|semimembranosus|pectineus|malleol/,c=>c[1]<1.0,/genitofemoral/],
 ['arm',/brachial|brachii|brachialis|\bradial|\bulnar|\bulna\b|\bradius\b|humer|\baxillary|cubital|antebrach|basilic|cephalic vein|deltoid|olecranon|thoracoacromial|subscapular|scapul|clavic|acromi|coracoid/,c=>Math.abs(c[0])>0.03&&c[1]>0.7&&c[1]<1.6,/radial collateral ligament of (knee|ankle)|sternoclavicular|interclavicular|brachiocephalic|deltoid ligament/],
 ['head',/cerebr|cerebell|ophthalm|lingual|facial|maxill|mandib|\btemporal|occipit|frontal|parietal|nasal|orbit|palat|auricul|pharyn|laryn|thyroid|carotid|jugular|buccal|\bmental|alveolar|meningeal|tympan|lacrimal|\bretina\b|supraorbital|supratrochlear|zygomat|sphen|ethmoid|vomer|hyoid|cricoid|arytenoid|epiglott|tonsil|tongue|masseter|pterygoid|sublingual|submandibular|parotid|hypogloss|trigeminal|olfactory|\boptic|oculomotor|trochlear|abducens|vestibulocochlear|glossopharyngeal|gyrus|sulcus|cranial|cervical/,c=>c[1]>1.38,/recurrent laryngeal|vagus|accessory|cervical (pleura|part of)|parietal (pleura|peritoneum|pericardium)|coracoid|acromi|spinocerebellar|supratrochlear lymph/],
 ['chest',/pulmon|bronch|\blobar|\blung|cardiac|coronary|intercostal|thoracic|mediastin|pericardi|\batri(al|um)|aortic (valve|arch)|thym|trache|azygos|sternal|\bcostal|\brib\b|sternum|mitral|tricuspid/,c=>c[1]>1.05&&c[1]<1.58,/cardiac (notch|part) of stomach|cardia\b/],
 ['abdomen',/hepat|\bliver|\bgastr(?!ocnem)|epigastr|\brenal|kidney|splen(?!ius|ial|ium)|pancrea|\bcolic|colon|\bilea|ileum|jejun|mesenter|duoden|cystic|suprarenal|adrenal|lumbar|celiac|coeliac|portal|caec|cecum|appendi|omental|epiploic|umbilic|gallbladder|bile|ureter/,c=>c[1]>0.82&&c[1]<1.36],
 ['pelvis',/\biliac|ilium|glute|pudend|vesical|rectal|rectum|uterin|prostat|obturator|sacral|sacrum|coccy|perine|penis|penile|scrot|testic|\banal\b|pubic|pubis|ischi|inguinal|cremaster|urinary bladder|ureth|seminal|deferen|epididym/,c=>c[1]>0.6&&c[1]<1.2],
];
let placed=0;
for(const [region,names,inside,except] of REGIONS)for(const p of atlas.parts){
 const name=p.name.toLowerCase();if(!names.test(name)||except?.test(name)||(region==='foot'&&p.system==='sensory'))continue;
 placed++;assert.ok(inside(mid(p)),`${p.id} "${p.name}" is named for the ${region} but lies elsewhere`);
}
console.log(`Verified ${ids.size} individually indexed meshes, ${atlas.concepts.length} complete concept mappings, ${tris.toLocaleString()} triangles and every binary buffer; ${pairs} left-right pairs and ${placed} region names agree with where the pieces lie.`);
