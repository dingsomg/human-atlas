// Corrects structures that the source import filed under the wrong body system.
// Run after regenerating public/models/atlas.json: node scripts/correct-systems.mjs
import {readFileSync,writeFileSync} from 'node:fs';
const file='public/models/atlas.json';
const RULES={
 cardiac:/papillary muscle of (left|right) ventricle$/,
 muscular:/^(fibularis (brevis|longus|tertius)|levator scapulae|subscapularis|tibialis (anterior|posterior)|tensor fasciae latae|(inferior|middle|superior) pharyngeal constrictor|palatopharyngeus|salpingopharyngeus|stylopharyngeus)$/,
 nervous:/^((third|fourth|lateral) ventricle|interventricular foramen|choroid plexus of cerebral hemisphere)$/,
 connective:/^(iliotibial tract|flexor retinaculum of (left|right) wrist)$/,
 skeletal:/^(lacrimal bone|inferior nasal concha)$/,
 digestive:/^gingiva of (upper|lower) jaw$/,
};
const raw=readFileSync(file,'utf8'),atlas=JSON.parse(raw);
let changed=0;
for(const part of atlas.parts){
 const name=part.name.toLowerCase().replace(/^(left|right) /,'');
 for(const [system,rule] of Object.entries(RULES))if(rule.test(name)&&part.system!==system){part.system=system;changed++;}
}
writeFileSync(file,JSON.stringify(atlas)+(raw.endsWith('\n')?'\n':''));
console.log(`Corrected ${changed} structures.`);
