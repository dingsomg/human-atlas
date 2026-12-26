export type SystemId = 'skeletal'|'muscular'|'arterial'|'venous'|'nervous'|'digestive'|'respiratory'|'urinary'|'reproductive'|'lymphatic'|'endocrine'|'integumentary'|'connective'|'sensory'|'cardiac';
export const SYSTEMS: {id:SystemId;name:string;color:string;description:string}[] = [
 {id:'skeletal',name:'Skeleton',color:'#e2d9ba',description:'Bones form the supporting framework of the body, protect organs, and provide attachment points for muscles. Their internal tissue also stores minerals and produces blood cells.'},
 {id:'muscular',name:'Muscles',color:'#a85b50',description:'Skeletal muscles generate movement by pulling on their attachments. Together with tendons, they move joints, stabilize posture, and produce heat.'},
 {id:'cardiac',name:'Heart',color:'#b96760',description:'The heart is a muscular pump with four chambers. Its valves direct blood forward through the pulmonary and systemic circuits.'},
 {id:'sensory',name:'Sensory organs',color:'#b0c8ce',description:'These structures contribute to special senses, including sight, hearing, and balance. Their specialized tissues detect stimuli and work with the nervous system to convey information.'},
 {id:'arterial',name:'Arteries',color:'#c05245',description:'The heart drives blood through the circulation. Arteries carry blood away from the heart to supply tissues or, in the pulmonary circuit, to the lungs.'},
 {id:'venous',name:'Veins',color:'#527c9f',description:'Veins return blood toward the heart. Superficial and deep networks collect blood from the tissues; the pulmonary veins bring oxygenated blood back from the lungs.'},
 {id:'nervous',name:'Nervous system',color:'#d8b565',description:'The brain, spinal cord, and peripheral nerves carry and process signals. They support sensation, movement, coordination, and automatic regulation of body functions.'},
 {id:'respiratory',name:'Respiratory',color:'#b98991',description:'The airways conduct air to the lungs, where oxygen and carbon dioxide move between air and blood. Breathing depends on pressure changes produced by respiratory muscles.'},
 {id:'digestive',name:'Digestive',color:'#b8916b',description:'The digestive tract breaks down food, absorbs nutrients and water, and moves waste onward. Accessory organs contribute bile and digestive enzymes.'},
 {id:'urinary',name:'Urinary',color:'#b47961',description:'The kidneys filter blood and regulate fluid, electrolyte, and acid–base balance. Urine travels through the ureters to the bladder and exits through the urethra.'},
 {id:'lymphatic',name:'Lymphatic',color:'#879f7c',description:'Lymphatic vessels return excess tissue fluid to the circulation. Lymph nodes and other lymphoid organs support immune surveillance and responses.'},
 {id:'endocrine',name:'Endocrine',color:'#c5a09a',description:'Endocrine organs release hormones into the blood to coordinate processes such as metabolism, growth, stress responses, and reproduction.'},
 {id:'reproductive',name:'Reproductive',color:'#bda098',description:'The male reproductive structures represented here contribute to sperm production, maturation, transport, and the production of sex hormones.'},
 {id:'integumentary',name:'Body surface',color:'#ba9b7d',description:'The body surface provides an outer anatomical reference. The integumentary system forms a protective barrier and contributes to sensation and temperature regulation.'},
 {id:'connective',name:'Connective tissue',color:'#aec3bb',description:'Cartilage, ligaments, and other connective tissues support, connect, and separate structures. Their roles include stabilizing joints and distributing mechanical loads.'},
];
export interface Part {id:string;name:string;conceptId:string;system:SystemId;chunk:number;positions:number;normals:number;indices:number;vertexCount:number;indexCount:number;bounds:[number[],number[]]}
export interface Concept {id:string;name:string;elements:string[]}
export interface Atlas {version:string;sex?:'male';source?:string;scope?:string;parts:Part[];concepts:Concept[];chunks:{url:string;bytes:number;gzip?:string;gzipBytes?:number}[];triangles:number}
export type View = 'three-quarter'|'front'|'back'|'side'|'right'|'top'|'bottom';
export type StudioTheme = 'dark'|'light';
export interface ClippingState {sagittal:number|null;coronal:number|null;transverse:number|null}
/** A point in atlas space, tied to a named part so it follows that part when the body is exploded. */
export interface AnchorPoint {part:string;at:[number,number,number]}
export interface FocusPoint {anchor:AnchorPoint;distance:number}
/** One continuous direction of flow. Branching pathways use several routes. */
export interface PathwayRoute {color:string;points:AnchorPoint[];stations:AnchorPoint[]}
/** The exam question on screen. A new key makes the scene look for a good side to show it from. */
export interface QuizFocus {key:string;/** True when the learner has to click the structure, false when it is highlighted for naming. */find:boolean;elements:string[];/** Faint bones for orientation, which cannot be clicked. */backdrop:string[];/** How far from the structure a click may land, in pixels. */slack:number;/** Turns the body to a side where the structure can be seen. */aim:boolean}
/** Colours pieces red or green after an answer. `reveal` fades everything else. */
export interface QuizMarks {right:string[];wrong:string[];reveal:boolean}
export interface SceneState {quiz?:QuizFocus|null;marks?:QuizMarks|null;inspectorOpen?:boolean;studyOpen?:boolean;/** Hides hover names and labels while the learner is being tested. */concealNames?:boolean;explode:number;visible:SystemId[];selected:string[];hiddenIds?:string[];isolate:boolean;ghost?:boolean;showLabels?:boolean;measureMode?:boolean;snapshotSeq?:number;theme?:StudioTheme;clipping?:ClippingState;pathwayRoutes?:PathwayRoute[];lesionPoint?:AnchorPoint|null;focusPoint?:FocusPoint|null;view:View;rotate:boolean;reset:number}
export const DEFAULT_VISIBLE:SystemId[] = ['cardiac','sensory','skeletal','muscular','arterial','venous','nervous','respiratory','digestive','urinary','lymphatic','endocrine','reproductive','connective'];
export const DEFAULT_CLIPPING:ClippingState = {sagittal:null,coronal:null,transverse:null};
export const EXPLANATIONS:Record<string,string> = {
 'heart':'A muscular pump in the chest. Its right side sends blood to the lungs; its left side sends blood through the systemic circulation.',
 'liver':'A large organ beneath the right side of the diaphragm. It processes absorbed nutrients, produces bile, and synthesizes many proteins carried in the blood.',
 'brain':'The central organ of the nervous system. Its interconnected regions support perception, movement, memory, language, and the regulation of bodily functions.',
 'cerebellum':'A hindbrain structure posterior to the pons and medulla. It coordinates motor timing, posture, balance, and procedural motor learning via closed loops with the cerebral cortex.',
 'brainstem':'The midbrain, pons, and medulla oblongata connecting the forebrain to the spinal cord. It houses cranial nerve nuclei (III–XII) and autonomic centers for respiration and cardiovascular tone.',
 'spinal cord':'The cylindrical CNS tract extending from the foramen magnum to L1–L2. Ascending dorsal/anterolateral tracts convey somatosensation while descending corticospinal tracts drive voluntary movement.',
 'hippocampus':'A medial temporal lobe archicortical formation essential for episodic memory consolidation and spatial cognitive mapping; early vulnerability is a hallmark of Alzheimer pathology.',
 'thalamus':'A paired diencephalic relay and gating hub that routes virtually all sensory (except olfaction) and motor feedback signals to specific neocortical areas.',
 'optic nerve':'Cranial nerve II, a myelinated CNS white-matter tract carrying retinal ganglion cell axons to the optic chiasm and lateral geniculate nucleus.',
 'vagus nerve':'Cranial nerve X, providing the principal parasympathetic outflow to thoracic and abdominal viscera along with pharyngeal, laryngeal, and visceral sensory fibers.',
 'stomach':'A muscular chamber between the esophagus and small intestine. It stores and mixes food with acid and enzymes before releasing it into the duodenum.',
 'spleen':'A lymphoid organ in the upper left abdomen. It filters blood, removes aging blood cells, and participates in immune responses.',
 'pancreas':'An abdominal organ with digestive and endocrine roles. It supplies enzymes to the small intestine and releases hormones including insulin and glucagon.',
 'urinary bladder':'A muscular reservoir in the pelvis that stores urine arriving from the kidneys through the ureters.',
 'trachea':'The main airway connecting the larynx to the bronchi. Its cartilage supports keep the airway open during breathing.',
 'diaphragm':'A broad muscle separating the chest and abdomen. When it contracts, it increases chest volume and helps draw air into the lungs.',
 'aorta':'The largest systemic artery, originating from the left ventricle and distributing oxygenated blood through its ascending, arch, thoracic, and abdominal segments.',
 'kidney':'Paired retroperitoneal organs that filter plasma via nephrons to regulate extracellular fluid volume, osmolarity, electrolyte balance, and arterial pressure.',
 'femur':'The longest and strongest bone of the human body, articulating proximally with the acetabulum and distally with the tibia and patella.',
};
export function explanation(name:string,system:SystemId){return EXPLANATIONS[name.toLowerCase()] ?? SYSTEMS.find(s=>s.id===system)?.description ?? '';}
