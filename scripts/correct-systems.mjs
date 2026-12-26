// Corrects structures that the source import filed under the wrong body system.
// Run after regenerating public/models/atlas.json: node scripts/correct-systems.mjs. Safe to run again later.
import {readFileSync,writeFileSync} from 'node:fs';
const file='public/models/atlas.json';
const RULES={
 cardiac:/papillary muscle of (left|right) ventricle$/,
 muscular:/^(fibularis (brevis|longus|tertius)|levator scapulae|subscapularis|tibialis (anterior|posterior)|tensor fasciae latae|(inferior|middle|superior) pharyngeal constrictor|palatopharyngeus|salpingopharyngeus|stylopharyngeus)$/,
 nervous:/^((third|fourth|lateral) ventricle|interventricular foramen|choroid plexus of cerebral hemisphere)$/,
 connective:/^(iliotibial tract|flexor retinaculum of (left|right) wrist)$/,
 skeletal:/^(lacrimal bone|inferior nasal concha)$/,
 digestive:/^(gingiva of (upper|lower) jaw|hepatovenous segment [ivx]+)$/,
};
const raw=readFileSync(file,'utf8'),atlas=JSON.parse(raw);
let changed=0;
for(const part of atlas.parts){
 const name=part.name.toLowerCase().replace(/^(left|right) /,'');
 for(const [system,rule] of Object.entries(RULES))if(rule.test(name)&&part.system!==system){part.system=system;changed++;}
}
// The source leaves several brain structures out of the groups that contain them.
const add=(concept,parts)=>{const c=atlas.concepts.find(c=>c.name.toLowerCase()===concept);if(!c)return;const have=new Set(c.elements);for(const p of parts)if(!have.has(p.id)){c.elements.push(p.id);have.add(p.id);added++;}};
let added=0;
// Only the BodyParts3D pieces: imported pieces (ids starting with ZA) bring their own groups, and many of them are nerves and tracts outside the brain.
const nervous=atlas.parts.filter(p=>p.system==='nervous'&&!p.id.startsWith('ZA'));
const outside=/nerve|ganglion|tentorium|spinal cord/i,isLeft=p=>p.bounds[0][0]+p.bounds[1][0]>0;
const orbital=nervous.filter(p=>/orbital gyrus/i.test(p.name)),temporal=nervous.filter(p=>/superior temporal gyrus/i.test(p.name));
for(const c of ['brain','neuraxis','nervous system'])add(c,nervous.filter(p=>!outside.test(p.name)));
for(const c of ['forebrain','telencephalon'])add(c,[...orbital,...temporal]);
for(const [side,test] of [['left',isLeft],['right',p=>!isLeft(p)]]){
 add(`${side} cerebral hemisphere`,[...orbital,...temporal].filter(test));
 add(`${side} frontal lobe`,orbital.filter(test));
 add(`${side} temporal lobe`,temporal.filter(test));
}
writeFileSync(file,JSON.stringify(atlas)+(raw.endsWith('\n')?'\n':''));
console.log(`Corrected ${changed} structures and completed ${added} group memberships.`);
