// Corrects pieces that the source atlas filed under the wrong name.
// Run after scripts/correct-systems.mjs on a regenerated public/models/atlas.json: node scripts/correct-labels.mjs
// Safe to run twice: a correction already in place is skipped, and anything unexpected stops the run before the file is written.
//
// How each entry was established: (1) where the piece lies and what it joins in this model, (2) the name its mirror twin or
// companion vessel carries, and (3) what the same place is called in a second, independently labelled model (Z-Anatomy).
// The reason is written beside each entry. Sides: +x is the body's left.
import {readFileSync,writeFileSync} from 'node:fs';
const file='public/models/atlas.json';
const raw=readFileSync(file,'utf8'),atlas=JSON.parse(raw);
const parts=new Map(atlas.parts.map(p=>[p.id,p])),concepts=new Map(atlas.concepts.map(c=>[c.id,c]));
const fail=message=>{throw new Error(message);};
const P=id=>parts.get(id)??fail(`No part ${id}`);
const C=id=>concepts.get(id)??fail(`No concept ${id}`);
const centreX=p=>(p.bounds[0][0]+p.bounds[1][0])/2;
const created=[];
let applied=0,skipped=0;

// A concept is the name a piece answers to plus every group that contains it; search, lessons, flashcards and notes all read them.
const define=(id,name)=>{
 const have=concepts.get(id);
 if(have){if(have.name!==name)fail(`${id} is "${have.name}", expected "${name}"`);return have;}
 const clash=atlas.concepts.find(c=>c.name.toLowerCase()===name);
 if(clash)fail(`"${name}" already exists as ${clash.id}`);
 const c={id,name,elements:[]};concepts.set(id,c);created.push(c);return c;
};
const join=(conceptId,...ids)=>{const c=C(conceptId);for(const id of ids){P(id);if(!c.elements.includes(id))c.elements.push(id);}};
const leave=(conceptId,...ids)=>{const c=C(conceptId);c.elements=c.elements.filter(e=>!ids.includes(e));};
const groupsOf=id=>[...concepts.values()].filter(c=>c.elements.includes(id)).map(c=>c.id);
const setGroups=(id,ids)=>{
 const want=new Set(ids);
 for(const c of concepts.values()){
  const has=c.elements.includes(id);
  if(want.has(c.id)&&!has)c.elements.push(id);
  else if(!want.has(c.id)&&has)c.elements=c.elements.filter(e=>e!==id);
 }
};
// Gives a piece the groups of a correctly labelled piece, optionally without some of them.
const like=(id,model,without=[])=>setGroups(id,groupsOf(model).filter(c=>!without.includes(c)));
// Renames a piece. Returns false when the correction is already in place.
const relabel=(id,from,to,conceptId,conceptName=to.toLowerCase())=>{
 const p=P(id);
 if(p.name===to&&p.conceptId===conceptId){skipped++;return false;}
 if(p.name!==from)fail(`${id} is "${p.name}", expected "${from}"`);
 define(conceptId,conceptName);p.name=to;p.conceptId=conceptId;applied++;return true;
};
const finish=id=>join(P(id).conceptId,id);

// ---- 1. Left and right exchanged -----------------------------------------------------------------------------------
// Each pair is a mirror pair whose two labels sit on the wrong sides of the body.
const SWAPS=[
 ['FJ1469','FJ1469M','Left flexor pollicis brevis','Right flexor pollicis brevis'],                    // every other muscle of that hand carries the opposite side
 ['FJ1735','FJ1736','Brachium of left superior colliculus','Brachium of right superior colliculus'],  // each lay beside the opposite colliculus; the inferior brachia are correct
 ['FJ2754','FJ2742','Left middle pharyngeal constrictor','Right middle pharyngeal constrictor'],      // superior and inferior constrictors are correct
 ['FJ3493','FJ3589','Left ascending lumbar vein','Right ascending lumbar vein'],                      // the "left" vein ran on the right of the spine, beside the inferior vena cava
];
for(const [a,b,leftName,rightName] of SWAPS){
 const A=P(a),B=P(b);
 if(centreX(A)*centreX(B)>=0)fail(`${a} and ${b} are not on opposite sides`);
 const [left,right]=centreX(A)>0?[A,B]:[B,A];
 if(left.name===leftName&&right.name===rightName){skipped++;continue;}
 if(left.name!==rightName||right.name!==leftName)fail(`${a}/${b} are "${A.name}" and "${B.name}"`);
 [left.name,right.name]=[right.name,left.name];
 [left.conceptId,right.conceptId]=[right.conceptId,left.conceptId];
 for(const c of concepts.values())c.elements=c.elements.map(e=>e===a?b:e===b?a:e);
 applied++;
}

// ---- 2. Wrong structure --------------------------------------------------------------------------------------------
// Thigh. The left twin of the right "set of perforating veins" carried a leg vein's name on the wrong side.
if(relabel('FJ2190','Right fibular vein','Set of perforating veins','FMA70922'))like('FJ2190','FJ2192');

// Pelvis. One of four identical quarters of the external anal sphincter kept its parent group's name.
if(relabel('FJ1450','superficial perineal muscle','External anal sphincter','FMA21930'))finish('FJ1450');

// Neck. The right digastric's intermediate tendon was a nameless "intermediate tendon"; on the left the same piece is "Left digastric".
if(relabel('FJ1581','Right intermediate tendon','Right digastric','FMA46292')){P('FJ1581').system='muscular';for(const c of groupsOf('FJ1556'))join(c,'FJ1581');}

// Abdominal wall. These run under the skin from the groin to the navel, on the superficial epigastric veins already in the
// atlas and 8 cm from the superior epigastric arteries behind the rectus muscle.
if(relabel('FJ3530','Left superior epigastric vein','Left superficial epigastric vein','FMA44341'))like('FJ3530','FJ2122');
if(relabel('FJ3615','Right superior epigastric vein','Right superficial epigastric vein','FMA44340'))like('FJ3615','FJ2178');

// Liver. Segments VI (lower back of the right lobe) and VII (upper back) are each present twice; the copies were numbered
// one too high. Segment VIII proper (upper front) is a separate piece and keeps its name.
if(relabel('FJ2409','Hepatovenous segment VII','Hepatovenous segment VI','FMA15744'))like('FJ2409','FJ2822');
if(relabel('FJ2823','Hepatovenous segment VIII','Hepatovenous segment VII','FMA15745')){like('FJ2823','FJ2822',['FMA15744']);finish('FJ2823');}
if(relabel('FJ1858','Hepatovenous segment IX','Hepatovenous segment VII','FMA15745'))like('FJ1858','FJ2823');

// Foot. Hand names on foot vessels: the veins lie on the backs of the metatarsals, the arteries pass between them.
for(const [id,side,conceptId] of [['FJ2186','Left','FMA44379'],['FJ2199','Right','FMA44378']])
 if(relabel(id,'Dorsal metacarpal vein',`${side} dorsal metatarsal vein`,conceptId)){
  define('FMA44377','dorsal metatarsal vein');leave('FMA22954',id);leave('FMA62504',id);join('FMA44377',id);finish(id);
 }
for(const id of ['FJ2095','FJ2204'])
 if(relabel(id,'Set of plantar digital arteries proper','Set of perforating branches of plantar metatarsal artery','FMA71563')){leave('FMA71564',id);finish(id);}

// Kidney. Two branches of the right renal artery carried the name, and all the groups, of an artery of the right lung.
// They fan from the hilum between the superior and inferior segmental branches, the upper one above the lower.
for(const [id,which,conceptId,unsided] of [['FJ2041','superior','FMA86342','FMA70500'],['FJ2044','inferior','FMA86344','FMA70501']])
 if(relabel(id,'Right anterior segmental artery',`Anterior ${which} segmental branch of right renal artery`,conceptId)){
  define(unsided,`anterior ${which} segmental renal artery`);like(id,'FJ2042',['FMA86340','FMA70499']);join(unsided,id);finish(id);
 }

// Hip and thigh. Four names were shifted along the deep femoral tree. Order matters: each step reads the groups of a piece
// before that piece is itself corrected.
//  - The lateral circumflex femoral artery (passes in front of the femur to its outer side, gives off the piece already
//    named as its descending branch) was "calcaneal branches of posterior tibial artery", a heel vessel.
for(const [id,model,side,conceptId] of [['FJ2091','FJ2078','Left','FMA20802'],['FJ2195','FJ2158','Right','FMA20801']])
 if(relabel(id,'Set of calcaneal branches of posterior tibial artery',`${side} lateral circumflex femoral artery`,conceptId))like(id,model);
//  - The piece that carried the lateral circumflex name winds round the inner side of the femur to the back of its neck: the medial circumflex.
for(const [id,side,conceptId,lateral] of [['FJ2078','Left','FMA20808','FMA20802'],['FJ2158','Right','FMA20807','FMA20801']])
 if(relabel(id,`${side} lateral circumflex femoral artery`,`${side} medial circumflex femoral artery`,conceptId)){
  define('FMA20799','medial circumflex femoral artery');leave('FMA20798',id);leave(lateral,id);join('FMA20799',id);finish(id);
 }
//  - The trunk that leaves the femoral artery below the groin, gives off both circumflex arteries and the perforating
//    arteries and runs down the back of the thigh is the deep femoral artery, not a second "set of perforating arteries".
for(const [id,model,side,conceptId] of [['FJ2094','FJ2078','Left','FMA20797'],['FJ2203','FJ2158','Right','FMA20796']])
 if(relabel(id,'Set of perforating arteries',`${side} deep femoral artery`,conceptId))like(id,model,['FMA20799','FMA20808','FMA20807','FMA69459']);
//    The deep femoral groups listed the descending genicular artery, a branch of the femoral artery at the knee, and
//    missed the deep femoral artery's own branches.
define('FMA20741','deep femoral artery');
for(const [conceptId,genicular,branches] of [['FMA20797','FJ2069',['FJ2063','FJ2090']],['FMA20796','FJ2137',['FJ2057','FJ2127']]]){
 leave(conceptId,genicular);leave('FMA69459',genicular);join(conceptId,...branches);join('FMA69459',branches[1]);
 join('FMA20741',...C(conceptId).elements);
}
// Leg. The artery that leaves the posterior tibial artery below the knee and runs down behind the fibula is the fibular
// artery (FMA43921, listed there as "peroneal artery"), not "dorsal digital arteries" of the hand.
for(const [id,model,side,conceptId,plantar] of [['FJ2093','FJ2079','Left','FMA43923','FMA43932'],['FJ2197','FJ2159','Right','FMA43922','FMA43931']])
 if(relabel(id,'Set of dorsal digital arteries',`${side} fibular artery`,conceptId)){
  define('FMA43921','fibular artery');like(id,model,['FMA43926',plantar]);join('FMA43921',id);finish(id);
 }

// Penis. Both dorsal veins are single midline vessels, present twice. The copy that runs back under the pubic bone is the
// deep dorsal vein. The inner pair of "dorsal arteries" runs inside the erectile bodies: the deep arteries.
if(relabel('FJ3426','Left superficial dorsal vein of penis','Deep dorsal vein of penis','FMA21354'))like('FJ3426','FJ2056');
if(relabel('FJ3637','Right superficial dorsal vein of penis','Superficial dorsal vein of penis','FMA21384'))like('FJ3637','FJ2208');
for(const [id,side,conceptId,dorsal] of [['FJ3497','Left','FMA20821','FMA20819'],['FJ3593','Right','FMA20820','FMA20818']])
 if(relabel(id,`${side} dorsal artery of penis`,`${side} deep artery of penis`,conceptId)){
  define('FMA19794','deep artery of penis');leave('FMA19795',id);leave(dorsal,id);join('FMA19794',id);finish(id);
 }

// Diaphragm. The veins on the right half run with the right inferior phrenic artery and end in the inferior vena cava,
// exactly as the "inferior phrenic vein" pieces do on the left.
for(const id of ['FJ3648','FJ3649','FJ3650','FJ3651','FJ3652','FJ3653','FJ3654'])
 if(relabel(id,'Superior phrenic vein','Inferior phrenic vein','FMA68068'))like(id,'FJ3447');

// Palm. Four veins between the metacarpals, continued towards the webs by the pieces already named "common palmar digital vein".
for(const [id,model,side] of [['FJ2319','FJ2322','left'],['FJ2349','FJ2352','right']])
 if(relabel(id,`Proper palmar digital vein of ${side} little finger`,'Common palmar digital vein','FMA22923'))like(id,model);

// Brain. The continuation of the posterior cerebral artery along the inner face of the occipital lobe, from which the
// piece already named "medial occipital artery" branches. The lateral occipital artery is its three temporal branches.
for(const [id,model,side,conceptId] of [['FJ1687','FJ1691','Right','FMA50645'],['FJ1687M','FJ1691M','Left','FMA50646']])
 if(relabel(id,`${side} lateral occipital artery`,`${side} medial occipital artery`,conceptId))like(id,model);
join('FMA50643','FJ1719');join('FMA50644','FJ1719M');join('FMA50647','FJ1719','FJ1719M');
C('FMA50633').elements=[...C('FMA50643').elements,...C('FMA50644').elements];

// Chest wall. These run the whole length of each space, from the azygos veins at the spine to the internal thoracic veins
// at the sternum, so they are the intercostal veins, not only their anterior ends.
for(const id of ['FJ1985','FJ1994'])
 if(relabel(id,'Set of anterior intercostal veins','Intercostal veins','FMA321641','intercostal vein')){leave('FMA70839',id);finish(id);}

// ---- 3. Names the source left without a capital ---------------------------------------------------------------------
let capitalised=0;
for(const p of atlas.parts)if(/^[a-z]/.test(p.name)){p.name=p.name[0].toUpperCase()+p.name.slice(1);capitalised++;}

// ---- 4. Tidy up and check ------------------------------------------------------------------------------------------
// New concepts go at the end of the source's own block. Groups that only held mislabelled pieces are dropped.
const EMPTIED=['FMA4731','FMA4771','FMA4785','FMA15747','FMA21385','FMA21386','FMA22954','FMA62504','FMA70839','FMA71562','FMA78121'];
const firstImported=atlas.concepts.findIndex(c=>!c.id.startsWith('FMA'));
atlas.concepts.splice(firstImported<0?atlas.concepts.length:firstImported,0,...created);
const empty=atlas.concepts.filter(c=>!c.elements.length).map(c=>c.id);
const unexpected=empty.filter(id=>!EMPTIED.includes(id));
if(unexpected.length)fail(`Unexpectedly empty: ${unexpected.join(', ')}`);
atlas.concepts=atlas.concepts.filter(c=>c.elements.length);
const byId=new Map(atlas.concepts.map(c=>[c.id,c]));
for(const p of atlas.parts){
 const c=byId.get(p.conceptId);
 if(!c)fail(`${p.id} "${p.name}" points to missing concept ${p.conceptId}`);
 if(!c.elements.includes(p.id))fail(`${p.id} "${p.name}" is not listed in its own concept ${p.conceptId}`);
}
for(const c of atlas.concepts){
 if(new Set(c.elements).size!==c.elements.length)fail(`${c.id} lists a piece twice`);
 for(const id of c.elements)if(!parts.has(id))fail(`${c.id} lists unknown piece ${id}`);
}
const out=JSON.stringify(atlas)+(raw.endsWith('\n')?'\n':'');
if(out!==raw)writeFileSync(file,out);
console.log(`Corrected ${applied} labels (${skipped} already correct), capitalised ${capitalised} names, added ${created.length} concepts and removed ${empty.length} emptied ones. ${atlas.parts.length} parts, ${atlas.concepts.length} concepts.`);
