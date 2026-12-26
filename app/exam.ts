import type {Atlas, Part, SystemId} from './anatomy';

export type ExamLevel = 'easy' | 'medium' | 'hard';

export interface LevelRules {
  id: ExamLevel;
  name: string;
  blurb: string;
  nameBlurb: string;
  /** Wrong clicks allowed before the answer is shown. */
  findTries: number;
  nameTries: number;
  choices: number;
  seconds: number;
  /** How close to the structure a click may land, in screen pixels. */
  slack: number;
  /** Turns the body to a side where the target can be seen. */
  aim: boolean;
}

export const LEVELS: LevelRules[] = [
  {id: 'easy', name: 'Easy', blurb: 'Well-known structures, 3 clicks to find each one, and hints when you miss.', nameBlurb: 'Well-known structures, 3 answers to choose from and a second try.', findTries: 3, nameTries: 2, choices: 3, seconds: 45, slack: 14, aim: true},
  {id: 'medium', name: 'Medium', blurb: 'Standard course structures, 2 clicks each, and a hint after a miss.', nameBlurb: 'Standard course structures and 4 answers from the same area.', findTries: 2, nameTries: 1, choices: 4, seconds: 30, slack: 9, aim: true},
  {id: 'hard', name: 'Hard', blurb: 'Small details and close lookalikes. One click, no hints, and you turn the body yourself.', nameBlurb: 'Small details, 5 close lookalikes, and left and right count.', findTries: 1, nameTries: 1, choices: 5, seconds: 20, slack: 4, aim: false},
];

interface TopicDef {
  id: string;
  name: string;
  /** Both sides are far apart or tiny, so only one is shown and asked about. */
  solo?: boolean;
  /** Faint bones are shown behind so floating pieces have a reference. */
  bones?: boolean;
}

interface SectionDef {
  id: string;
  name: string;
  topics: TopicDef[];
}

export const SECTIONS: SectionDef[] = [
  {id: 'bones', name: 'Bones', topics: [
    {id: 'skull', name: 'Skull & jaw'}, {id: 'teeth', name: 'Teeth'}, {id: 'spine', name: 'Spine'}, {id: 'ribs', name: 'Ribs & sternum'},
    {id: 'arm', name: 'Shoulder & arm', solo: true}, {id: 'hand', name: 'Wrist & hand', solo: true}, {id: 'leg', name: 'Hip & leg'}, {id: 'foot', name: 'Ankle & foot', solo: true},
  ]},
  {id: 'muscles', name: 'Muscles', topics: [
    {id: 'face', name: 'Face & jaw'}, {id: 'throat', name: 'Neck & throat'}, {id: 'back', name: 'Back'}, {id: 'trunk', name: 'Chest & belly'}, {id: 'pelvis', name: 'Pelvic floor', bones: true},
    {id: 'arm', name: 'Shoulder & arm', solo: true, bones: true}, {id: 'hand', name: 'Forearm & hand', solo: true, bones: true}, {id: 'thigh', name: 'Hip & thigh', bones: true}, {id: 'leg', name: 'Lower leg', solo: true, bones: true}, {id: 'foot', name: 'Foot', solo: true, bones: true},
  ]},
  {id: 'neuro', name: 'Neuroanatomy', topics: [
    {id: 'cortex', name: 'Cortex'}, {id: 'deep', name: 'Deep brain'}, {id: 'stem', name: 'Brainstem & cerebellum'}, {id: 'nuclei', name: 'Brainstem nuclei'}, {id: 'ventricles', name: 'Ventricles & coverings'},
    {id: 'cord', name: 'Spinal cord & tracts'}, {id: 'cranial', name: 'Cranial nerves', bones: true}, {id: 'trunk', name: 'Trunk nerves', bones: true}, {id: 'arm', name: 'Arm nerves', solo: true, bones: true}, {id: 'leg', name: 'Leg nerves', solo: true, bones: true}, {id: 'arteries', name: 'Brain arteries'},
  ]},
  {id: 'heart', name: 'Heart', topics: [{id: 'chambers', name: 'Chambers'}, {id: 'valves', name: 'Valves'}, {id: 'coronary', name: 'Coronary vessels'}, {id: 'great', name: 'Great vessels'}]},
  {id: 'arteries', name: 'Arteries', topics: [
    {id: 'head', name: 'Head & neck', bones: true}, {id: 'chest', name: 'Chest', bones: true}, {id: 'lungs', name: 'Lungs'}, {id: 'abdomen', name: 'Abdomen & pelvis', bones: true}, {id: 'arm', name: 'Arm & hand', solo: true, bones: true}, {id: 'leg', name: 'Leg & foot', solo: true, bones: true},
  ]},
  {id: 'veins', name: 'Veins', topics: [
    {id: 'head', name: 'Head & neck', bones: true}, {id: 'chest', name: 'Chest', bones: true}, {id: 'lungs', name: 'Lungs'}, {id: 'abdomen', name: 'Abdomen & pelvis', bones: true}, {id: 'arm', name: 'Arm & hand', solo: true, bones: true}, {id: 'leg', name: 'Leg & foot', solo: true, bones: true},
  ]},
  {id: 'senses', name: 'Eyes & senses', topics: [{id: 'eye', name: 'Eyeball', solo: true}, {id: 'eyemuscles', name: 'Eye muscles', solo: true}, {id: 'tears', name: 'Tear ducts, eyelids & ear', bones: true}]},
  {id: 'airways', name: 'Lungs & airways', topics: [{id: 'nose', name: 'Nose & throat'}, {id: 'larynx', name: 'Voice box'}, {id: 'bronchi', name: 'Windpipe & bronchi'}, {id: 'lobes', name: 'Lung lobes'}]},
  {id: 'digestive', name: 'Digestive', topics: [{id: 'mouth', name: 'Mouth & salivary glands'}, {id: 'gut', name: 'Stomach & intestines'}, {id: 'liver', name: 'Liver, gallbladder & pancreas'}]},
  {id: 'urogenital', name: 'Urinary & reproductive', topics: [{id: 'urinary', name: 'Urinary', bones: true}, {id: 'reproductive', name: 'Reproductive', bones: true}]},
  {id: 'glands', name: 'Glands & lymph', topics: [{id: 'hormone', name: 'Hormone glands', bones: true}, {id: 'nodes', name: 'Lymph nodes', bones: true}, {id: 'immune', name: 'Spleen, thymus & tonsils', bones: true}]},
  {id: 'joints', name: 'Ligaments & cartilage', topics: [
    {id: 'head', name: 'Head & neck', bones: true}, {id: 'trunk', name: 'Spine & trunk', bones: true}, {id: 'arm', name: 'Shoulder & elbow', solo: true, bones: true}, {id: 'hand', name: 'Wrist & hand', solo: true, bones: true}, {id: 'hip', name: 'Hip & pelvis', bones: true}, {id: 'knee', name: 'Knee', solo: true, bones: true}, {id: 'foot', name: 'Ankle & foot', solo: true, bones: true},
  ]},
];

export const topicKey = (section: string, topic: string) => `${section}/${topic}`;
const TOPICS = new Map(SECTIONS.flatMap(s => s.topics.map(t => [topicKey(s.id, t.id), {section: s, topic: t}] as const)));
export const topicName = (key: string) => {
  const t = TOPICS.get(key);
  return t ? `${t.section.name} · ${t.topic.name}` : '';
};

type Side = 'left' | 'right' | '';

export interface ExamItem {
  key: string;
  name: string;
  /** Everyday name, offered as help on the easy level. */
  common?: string;
  topics: string[];
  level: 1 | 2 | 3;
  system: SystemId;
  paired: boolean;
  parts: Part[];
}

export interface ExamChoice {
  key: string;
  name: string;
}

export interface ExamQuestion {
  key: string;
  item: ExamItem;
  name: string;
  common?: string;
  topic: string;
  system: SystemId;
  /** The pieces that count as the answer. */
  elements: string[];
  /** Everything clickable on screen while looking for it. */
  pool: string[];
  /** Faint bones shown for orientation. They cannot be clicked. */
  backdrop: string[];
  choices: ExamChoice[];
}

const LARYNX = /^(arytenoid|corniculate|cricoid|cuneiform|thyroid) cartilage$|^epiglottis$/;
const EYE_MUSCLE = /^((inferior|superior|medial|lateral) rectus|(inferior|superior) oblique|levator palpebrae superioris)$/;
const BRAIN_ARTERY = /cerebr|cerebell|communicating|basilar|callos|choroid|spinal artery|parietal artery|frontobasal|(lateral|medial) occipital|precuneal|thalam|pontine|central sulcus|(post|pre)central|prefrontal|polar temporal|splenial|^vertebral artery|internal carotid|angular gyrus|paracentral|anterior temporal|vermian/;
const CORONARY = /coronary|interventricular|cardiac vein|conus artery|ventricular branch|^marginal (vein|branch)|vein of (left )?ventricle/;

const inBrain = (y: number) => y > 1.45;

function limbOf(name: string, c: number[]): 'arm' | 'leg' | 'head' | 'chest' | 'abdomen' {
  const x = Math.abs(c[0]);
  const y = c[1];
  if (/\baxillary|brachial|humer|scapul|acromial|basilic|cephalic|cubital|antebrach|thoracodorsal|palmar|pollicis|\bhand\b/.test(name)) return 'arm';
  if (/femoral|genicular|popliteal|saphenous|tibial|plantar|\bfoot\b|pedis|patellar|fibular/.test(name)) return 'leg';
  if (y < 1.42 && x > 0.16) return 'arm';
  if (y < 0.8) return 'leg';
  if (y > 1.42 || /jugular|carotid|thyroid|vertebral|cervical/.test(name)) return 'head';
  return y > 1.2 || /thoracic|azygos|intercostal|phrenic|subclavian|brachiocephalic|bronchial/.test(name) ? 'chest' : 'abdomen';
}

/** The section and topic a piece belongs to. The first one is where it is shown. */
function classify(name: string, system: SystemId, c: number[]): string[] {
  const x = Math.abs(c[0]);
  const y = c[1];
  if (LARYNX.test(name)) return ['airways/larynx'];
  switch (system) {
    case 'skeletal':
      if (/tooth/.test(name)) return ['bones/teeth'];
      if (/alar cartilage/.test(name)) return ['airways/nose'];
      if (/vertebra|^atlas$|^axis$|disk|sacrum|coccyx/.test(name)) return ['bones/spine'];
      if (/\brib\b|costal cartilage|sternum|manubrium|xiphoid/.test(name)) return ['bones/ribs'];
      if (y > 1.5) return ['bones/skull'];
      if (/metacarpal|finger|thumb/.test(name) || (x > 0.2 && y < 0.89)) return ['bones/hand'];
      if (/clavicle|scapula|humerus|radius|ulna/.test(name)) return ['bones/arm'];
      return y < 0.075 ? ['bones/foot'] : ['bones/leg'];
    case 'muscular':
      if (EYE_MUSCLE.test(name)) return ['senses/eyemuscles'];
      if (/buccinator|corrugator|depressor (anguli|labii|septi)|frontalis|^occipitalis|levator (anguli|labii)|mentalis|^nasalis|orbicularis|procerus|risorius|temporoparietalis|zygomaticus|masseter|temporalis|pterygoid/.test(name)) return ['muscles/face'];
      if (/coccygeus|anal sphincter|puborectalis|perineal/.test(name)) return ['muscles/pelvis'];
      if (/capitis posterior|obliquus capitis|splenius|spinalis|longissimus|iliocostalis|multifidus|rotator|intertransvers|interspinales|levatores|trapezius|latissimus|rhomboid|levator scapulae|serratus posterior|quadratus lumborum/.test(name)) return ['muscles/back'];
      if (/intercostal|pectoralis|diaphragm|(external|internal) oblique|abdominis|pyramidalis|serratus anterior|subclavius|transversus/.test(name)) return ['muscles/trunk'];
      if (y > 1.4 && !/deltoid|spinatus|subscapularis|teres/.test(name)) return ['muscles/throat'];
      if (y > 1.1 && x > 0.08) return ['muscles/arm'];
      if (x > 0.17 && y > 0.7) return ['muscles/hand'];
      if (y > 0.5) return ['muscles/thigh'];
      return y < 0.07 ? ['muscles/foot'] : ['muscles/leg'];
    case 'nervous':
      if (/brachial plexus|subclavian nerve|scapular nerve|pectoral nerve|long thoracic|thoracodorsal|\baxillary|radial|ulnar|median nerve|musculocutaneous|interosseous nerve|brachial cutaneous/.test(name)) return ['neuro/arm'];
      if (/femoral|fibular|tibial|sural|saphenous|plantar|sciatic|gluteal|obturator|pudendal|piriformis|quadratus|genitofemoral|\bilio|of foot/.test(name)) return ['neuro/leg'];
      if (/intercostal nerves|sympathetic trunk/.test(name)) return ['neuro/trunk'];
      if (/spinal cord|corticospinal|spinothalamic|spinocerebellar|rubrospinal|tectospinal|vestibulospinal|reticulospinal|posterolateral tract|fasciculus|roots of spinal|spinal ganglia|cauda equina/.test(name)) return ['neuro/cord'];
      if (/gyrus|gyri|lobule|\blobe\b|^insula$|white matter of cerebral/.test(name)) return ['neuro/cortex'];
      if (/ventric|aqueduct|choroid plexus|falx|tentorium|dura mater/.test(name)) return ['neuro/ventricles'];
      if (/caudate nucleus|putamen|pallidus|capsule|amygdala|hippocamp|fornix|commissure|callosum|habenula|mammillary|geniculate|septum|stria |lamina terminalis|tuber cinereum|thalam|interpeduncular/.test(name)) return ['neuro/deep'];
      if (/nucleus|nuclei/.test(name)) return ['neuro/nuclei'];
      if (/midbrain|^pons$|medulla oblongata|cerebellum|colliculus/.test(name)) return ['neuro/stem'];
      return ['neuro/cranial'];
    case 'cardiac':
      return /^(wall of )?(ventricle|atrium)$/.test(name) ? ['heart/chambers'] : ['heart/valves'];
    case 'arterial':
    case 'venous': {
      const section = system === 'arterial' ? 'arteries' : 'veins';
      if (CORONARY.test(name) && y > 1.2 && y < 1.4) return ['heart/coronary'];
      if (/hepat|portal/.test(name)) return [topicKey(section, 'abdomen')];
      if (/segmental|lingular|lobar|pulmonary/.test(name) && y > 1.2 && x < 0.16) return [`${section}/lungs`, ...(/pulmonary (artery|vein|trunk)$/.test(name) ? ['heart/great'] : [])];
      if (system === 'arterial' && inBrain(y) && BRAIN_ARTERY.test(name)) return ['neuro/arteries', 'arteries/head'];
      const region = topicKey(section, limbOf(name, c));
      return /^(ascending aorta|arch of aorta|descending thoracic aorta|superior vena cava|inferior vena cava|brachiocephalic (artery|vein))$/.test(name) ? [region, 'heart/great'] : [region];
    }
    case 'sensory':
      return /lacrimal|tarsal|ear$/.test(name) ? ['senses/tears'] : ['senses/eye'];
    case 'respiratory':
      if (/bronch|trachea/.test(name)) return ['airways/bronchi'];
      return /lobe/.test(name) ? ['airways/lobes'] : ['airways/nose'];
    case 'digestive':
      if (/pharynx/.test(name)) return ['airways/nose', 'digestive/mouth'];
      if (/gingiva|tongue|palate|parotid|sublingual|submandibular|uvula/.test(name)) return ['digestive/mouth'];
      return /liver|hepat|gallbladder|cystic duct|pancrea/.test(name) ? ['digestive/liver'] : ['digestive/gut'];
    case 'urinary':
      return ['urogenital/urinary'];
    case 'reproductive':
      return ['urogenital/reproductive'];
    case 'endocrine':
      return ['glands/hormone'];
    case 'lymphatic':
      return /lymph node/.test(name) ? ['glands/nodes'] : ['glands/immune'];
    case 'connective':
      if (/dura mater/.test(name)) return ['neuro/ventricles'];
      if (/omentum|mesenter/.test(name)) return ['digestive/gut'];
      if (y > 1.45) return ['joints/head'];
      if (x > 0.2 && y < 0.95) return ['joints/hand'];
      if (x > 0.1 && y > 0.95) return ['joints/arm'];
      if (y > 1.05 || /linea alba|supraspinous|longitudinal/.test(name)) return ['joints/trunk'];
      if (y > 0.6) return ['joints/hip'];
      return y > 0.35 ? ['joints/knee'] : ['joints/foot'];
    default:
      return [];
  }
}

/** Catalogue artefacts: groupings, duplicates of a whole organ, and pieces whose name is too uncertain to mark answers against. */
const SKIP = /^(prevertebral lymph nodes|perforating branches of plantar metatarsal artery|region of|parenchyma of pancreas|pancreatic duct tree|triradiate cartilage|white matter of cerebral hemisphere|descending aorta|intervertebral disk$)/;

/** Whole structures the atlas stores in several pieces. They are asked about on the easy level. */
const GROUPS: {name: string; topic: string; test: RegExp; common?: string; system: SystemId}[] = [
  {name: 'Sternum', common: 'breastbone', topic: 'bones/ribs', system: 'skeletal', test: /^(body of sternum|manubrium|xiphoid process)$/},
  {name: 'Costal cartilages', common: 'cartilage joining the ribs to the breastbone', topic: 'bones/ribs', system: 'skeletal', test: /costal cartilage$/},
  {name: 'Ribs', topic: 'bones/ribs', system: 'skeletal', test: / rib$/},
  {name: 'Cervical vertebrae', common: 'neck bones', topic: 'bones/spine', system: 'skeletal', test: /cervical vertebra$|^atlas$|^axis$/},
  {name: 'Thoracic vertebrae', common: 'mid-back bones', topic: 'bones/spine', system: 'skeletal', test: /thoracic vertebra$/},
  {name: 'Lumbar vertebrae', common: 'lower-back bones', topic: 'bones/spine', system: 'skeletal', test: /lumbar vertebra$/},
  {name: 'Carpal bones', common: 'wrist bones', topic: 'bones/hand', system: 'skeletal', test: /^(capitate|hamate|lunate|pisiform|scaphoid|trapezium|trapezoid|triquetral)$/},
  {name: 'Metacarpal bones', common: 'palm bones', topic: 'bones/hand', system: 'skeletal', test: /metacarpal bone$/},
  {name: 'Phalanges of the hand', common: 'finger bones', topic: 'bones/hand', system: 'skeletal', test: /phalanx of (thumb|.*finger)$/},
  {name: 'Metatarsal bones', common: 'long bones of the foot', topic: 'bones/foot', system: 'skeletal', test: /metatarsal bone$/},
  {name: 'Phalanges of the foot', common: 'toe bones', topic: 'bones/foot', system: 'skeletal', test: /phalanx of .*toe$/},
  {name: 'Incisors', common: 'front teeth', topic: 'bones/teeth', system: 'skeletal', test: /incisor tooth$/},
  {name: 'Canines', common: 'pointed teeth', topic: 'bones/teeth', system: 'skeletal', test: /canine tooth$/},
  {name: 'Premolars', topic: 'bones/teeth', system: 'skeletal', test: /premolar tooth$/},
  {name: 'Molars', common: 'back teeth', topic: 'bones/teeth', system: 'skeletal', test: / molar tooth$/},
  {name: 'Deltoid', common: 'shoulder cap muscle', topic: 'muscles/arm', system: 'muscular', test: /part of deltoid$/},
  {name: 'Biceps brachii', common: 'front of the upper arm', topic: 'muscles/arm', system: 'muscular', test: /head of biceps brachii$/},
  {name: 'Triceps brachii', common: 'back of the upper arm', topic: 'muscles/arm', system: 'muscular', test: /head of triceps brachii$/},
  {name: 'Trapezius', topic: 'muscles/back', system: 'muscular', test: /part of trapezius$/},
  {name: 'Pectoralis major', common: 'main chest muscle', topic: 'muscles/trunk', system: 'muscular', test: /part of pectoralis major$/},
  {name: 'Quadriceps femoris', common: 'front of the thigh', topic: 'muscles/thigh', system: 'muscular', test: /^(rectus femoris|vastus (lateralis|medialis|intermedius))$/},
  {name: 'Hamstrings', common: 'back of the thigh', topic: 'muscles/thigh', system: 'muscular', test: /^(semimembranosus|semitendinosus|(long|short) head of biceps femoris)$/},
  {name: 'Gastrocnemius', common: 'main calf muscle', topic: 'muscles/leg', system: 'muscular', test: /head of gastrocnemius$/},
  {name: 'Frontal lobe', topic: 'neuro/cortex', system: 'nervous', test: /^((superior|middle|inferior) frontal|orbital|precentral) gyrus$/},
  {name: 'Parietal lobe', topic: 'neuro/cortex', system: 'nervous', test: /^(postcentral|angular|supramarginal) gyrus$|^superior parietal lobule$/},
  {name: 'Temporal lobe', topic: 'neuro/cortex', system: 'nervous', test: /temporal gyrus$/},
  {name: 'Mitral valve', common: 'valve between the left atrium and ventricle', topic: 'heart/valves', system: 'cardiac', test: /leaflet of mitral valve$/},
  {name: 'Tricuspid valve', common: 'valve between the right atrium and ventricle', topic: 'heart/valves', system: 'cardiac', test: /leaflet of tricuspid valve$/},
  {name: 'Aortic valve', topic: 'heart/valves', system: 'cardiac', test: /cusp of aortic valve$/},
  {name: 'Pulmonary valve', topic: 'heart/valves', system: 'cardiac', test: /cusp of pulmonary valve$/},
  {name: 'Papillary muscles', common: 'small muscles that anchor the valves', topic: 'heart/valves', system: 'cardiac', test: /papillary muscle/},
  {name: 'Liver', topic: 'digestive/liver', system: 'digestive', test: /^hepatovenous segment|^caudate lobe of liver$/},
  {name: 'Jejunum', common: 'middle part of the small intestine', topic: 'digestive/gut', system: 'digestive', test: /part of jejunum$/},
  {name: 'Ileum', common: 'last part of the small intestine', topic: 'digestive/gut', system: 'digestive', test: /part of ileum$/},
  {name: 'Thymus', topic: 'glands/immune', system: 'lymphatic', test: /lobe of thymus$/},
];

const EASY = new Set(
  ('frontal bone|parietal bone|occipital bone|temporal bone|mandible|maxilla|nasal bone|clavicle|scapula|humerus|radius|ulna|femur|patella|tibia|fibula|hip bone|sacrum|atlas|axis|calcaneus|talus|' +
    'masseter|temporalis|orbicularis oculi|orbicularis oris|frontalis|sternocleidomastoid|platysma|latissimus dorsi|rectus abdominis|external oblique|diaphragm|serratus anterior|gluteus maximus|sartorius|soleus|tibialis anterior|brachialis|zygomaticus major|buccinator|rhomboid major|levator scapulae|brachioradialis|' +
    'occipital lobe|cerebellum|midbrain|pons|medulla oblongata|thalamus|hypothalamus|hippocampus|amygdala|corpus callosum|lateral ventricle|third ventricle|fourth ventricle|falx cerebri|optic nerve|olfactory nerve|optic chiasm|vagus nerve|facial nerve|trigeminal nerve|sciatic nerve|femoral nerve|tibial nerve|common fibular nerve|median nerve|ulnar nerve|radial nerve|musculocutaneous nerve|sympathetic trunk|intercostal nerves|cauda equina|white matter of spinal cord|spinal ganglia|basilar artery|internal carotid artery|vertebral artery|' +
    'left atrium|right atrium|left ventricle|right ventricle|ascending aorta|arch of aorta|descending thoracic aorta|abdominal aorta|superior vena cava|inferior vena cava|pulmonary trunk|left pulmonary artery|right pulmonary artery|common carotid artery|external carotid artery|subclavian artery|axillary artery|brachial artery|radial artery|ulnar artery|common iliac artery|renal artery|femoral artery|popliteal artery|anterior tibial artery|posterior tibial artery|' +
    'internal jugular vein|external jugular vein|subclavian vein|axillary vein|cephalic vein|basilic vein|renal vein|hepatic portal vein|common iliac vein|femoral vein|popliteal vein|great saphenous vein|small saphenous vein|superior sagittal sinus|transverse sinus|' +
    'cornea|iris|lens|sclera|optic part of retina|vitreous body|lacrimal gland|external ear|lateral rectus|medial rectus|superior rectus|inferior rectus|' +
    'trachea|left main bronchus|right main bronchus|thyroid cartilage|cricoid cartilage|epiglottis|nasopharynx|upper lobe of left lung|lower lobe of left lung|upper lobe of right lung|middle lobe of right lung|lower lobe of right lung|' +
    'tongue|parotid gland|submandibular gland|soft palate|esophagus|stomach|duodenum|ascending colon|transverse colon|descending colon|sigmoid colon|rectum|appendix|gallbladder|pancreas|' +
    'kidney|ureter|urinary bladder|urethra|prostate|testis|epididymis|seminal vesicle|deferent duct|thyroid gland|adrenal gland|pituitary gland|pineal body|spleen|palatine tonsil|' +
    'calcaneal tendon|iliotibial tract|anterior cruciate ligament|posterior cruciate ligament|medial meniscus|lateral meniscus|medial collateral ligament of knee|lateral collateral ligament of knee|plantar aponeurosis|palmar aponeurosis|inguinal ligament|linea alba|pubic symphysis|deltoid ligament of ankle|glenoid labrum|flexor retinaculum of wrist|greater omentum|interosseous membrane of forearm|interosseous membrane of leg|nuchal ligament|articular disc of temporomandibular joint').split('|')
);

/** Small or detailed names that would normally be hard but are part of a standard course. */
const STANDARD = new Set(
  ('caudate nucleus|accessory nerve|optic tract|abductor hallucis|teres minor|pectoralis minor|gluteus minimus|rhomboid minor|red nucleus|lateral corticospinal tract|anterior corticospinal tract|lateral spinothalamic tract|gracile fasciculus|cuneate fasciculus|anterior horn of spinal cord|posterior horn of spinal cord|posterior spinocerebellar tract|facial motor nucleus|hypoglossal nucleus|oculomotor nucleus|dorsal nucleus of vagus nerve|solitary nucleus|nucleus ambiguus|vestibular nuclei|anterior commissure|anterior roots of spinal nerves|posterior roots of spinal nerves|roots of brachial plexus|posterior cord of brachial plexus|cavernous sinus|sigmoid sinus|straight sinus|' +
    'anterior communicating artery|posterior communicating artery|left coronary artery|right coronary artery|circumflex branch of left coronary artery|anterior interventricular branch of left coronary artery|posterior interventricular branch of right coronary artery|deep palmar arch|plantar arch|perforating femoral arteries|' +
    'common hepatic duct|cystic duct|pancreatic duct|parotid duct|submandibular duct|nasolacrimal duct|lacrimal sac|choroid|uvula of palate|caudate lobe of liver|superior parathyroid gland|inferior parathyroid gland|abductor digiti minimi of hand|flexor digiti minimi brevis of hand|' +
    'central axillary lymph nodes|apical axillary lymph nodes|parasternal lymph nodes|submandibular lymph nodes|submental lymph nodes|jugulodigastric lymph node|pre-aortic lymph nodes|supraclavicular lymph nodes|cubital lymph nodes|deep popliteal lymph nodes|superficial popliteal lymph nodes|occipital lymph nodes|superomedial superficial inguinal lymph nodes|proximal deep inguinal lymph node|paratracheal thoracic lymph nodes|inferior tracheobronchial lymph nodes|obturator lymph nodes|medial external iliac lymph nodes|' +
    'anterior talofibular ligament|calcaneofibular ligament|posterior talofibular ligament|iliofemoral ligament|ischiofemoral ligament|pubofemoral ligament|ligament of head of femur|acetabular labrum|sacrotuberous ligament|sacrospinous ligament|annular ligament of radius|medial collateral ligament of elbow|lateral collateral ligament of elbow|coraco-acromial ligament|conoid ligament|trapezoid ligament|transverse humeral ligament|subacromial bursa|suprapatellar bursa|prepatellar bursa|infrapatellar fat pad|anterior longitudinal ligament|posterior longitudinal ligament|ligamenta flava|supraspinous ligament|interspinous ligaments|vocal ligament|thyrohyoid membrane|plantar calcaneonavicular ligament|long plantar ligament|inferior extensor retinaculum of ankle|superior extensor retinaculum of ankle|flexor retinaculum of ankle|extensor retinaculum of wrist|epicranial aponeurosis|lesser omentum|iliolumbar ligament|obturator membrane|transverse ligament of knee|oblique popliteal ligament|scapholunate interosseous ligament|sphenomandibular ligament|stylohyoid ligament|spinal dura mater|articular disc of sternoclavicular joint|costoclavicular ligament|radial collateral ligament of wrist joint|ulnar collateral ligament of wrist joint').split('|')
);

const DETAIL =
  /branch|tributary|segment|division|perforating|collateral|recurrent|digital|phalanx|lingular|sesamoid|interspin|intertransv|rotator|lumbrical|interosse|levatores|cutaneous|nucleus|nuclei|tract$|fasciculus|lymph node|disk|choroidal|sulcus|ciliary|taenia|suspensory|concha|minimi|part of|head of|papillary|cusp|leaflet|costal cartilage|\bducts?\b|commissure|stria|lamina|canaliculus|plexus|ethmoidal|trunks? of|roots of|metatarsal|metacarpal|circumflex|suprarenal|epigastric|network|arch of|sinus|cartilage$|raphe|minimus|brevis of|terminalis|salivatory|chorda|ganglion|interpeduncular|foramen|choroid plexus|crico|arytenoid|constrictor|pharyngeus|veli|vocalis|septi|procerus|minor$|cutaneous|accessory|pancreatic|vesical|cecal|rectal|pudendal|sacral/;

const COMMON: Record<string, string> = {
  clavicle: 'collarbone', scapula: 'shoulder blade', patella: 'kneecap', mandible: 'lower jaw', maxilla: 'upper jaw', tibia: 'shin bone', fibula: 'thin outer bone of the lower leg',
  calcaneus: 'heel bone', talus: 'ankle bone', humerus: 'upper arm bone', femur: 'thigh bone', radius: 'forearm bone on the thumb side', ulna: 'forearm bone on the little-finger side',
  sacrum: 'triangular bone at the base of the spine', atlas: 'first neck bone', axis: 'second neck bone', 'frontal bone': 'forehead', 'occipital bone': 'back of the skull',
  masseter: 'chewing muscle in the cheek', frontalis: 'forehead muscle', sternocleidomastoid: 'long muscle on the side of the neck', 'orbicularis oculi': 'ring around the eye', 'orbicularis oris': 'ring around the mouth',
  'latissimus dorsi': 'wide muscle of the lower back', 'rectus abdominis': 'the "six-pack"', 'gluteus maximus': 'buttock muscle', soleus: 'deep calf muscle', diaphragm: 'main breathing muscle',
  'calcaneal tendon': 'Achilles tendon', trachea: 'windpipe', sclera: 'white of the eye', iris: 'coloured part of the eye', cornea: 'clear front of the eye', 'thyroid cartilage': "Adam's apple", esophagus: 'food pipe',
  'common fibular nerve': 'common peroneal nerve', 'fibular artery': 'peroneal artery', 'deep femoral artery': 'profunda femoris artery', 'deferent duct': 'vas deferens', 'urinary bladder': 'bladder', 'optic part of retina': 'light-sensing lining of the eye', 'vitreous body': 'gel inside the eye', 'pineal body': 'pineal gland',
  'anterior interventricular branch of left coronary artery': 'left anterior descending artery (LAD)',
  'cauda equina': 'nerve roots below the end of the spinal cord', 'medulla oblongata': 'lowest part of the brainstem', 'vagus nerve': 'cranial nerve X', 'facial nerve': 'cranial nerve VII', 'trigeminal nerve': 'cranial nerve V', 'optic nerve': 'cranial nerve II', 'olfactory nerve': 'cranial nerve I',
};

/** "Lower first secondary molar tooth" is what everyone calls the lower first molar. */
const tidy = (name: string) => name.replace(/ secondary (.+) tooth$/, ' $1').replace(/^wall of ventricle$/, 'wall of the ventricles');

export const capitalise = (name: string) =>
  name.charAt(0).toUpperCase() + name.slice(1).replace(/\bsegment ([ivx]+)$/, (_, n: string) => `segment ${n.toUpperCase()}`);

/** Name of a single clicked piece, written to fit in the middle of a sentence. No piece name starts with a person's name or an abbreviation. */
export const pieceName = (name: string) =>
  tidy(name.charAt(0).toLowerCase() + name.slice(1))
    .replace(/\b(set|cavity) of /, '')
    .replace(/\bsegment ([ivx]+)$/, (_, n: string) => `segment ${n.toUpperCase()}`);

const centreOf = (p: Part) => p.bounds[0].map((v, i) => (v + p.bounds[1][i]) / 2);
const sideOf = (name: string): Side => (/\bleft\b/i.test(name) ? 'left' : /\bright\b/i.test(name) ? 'right' : '');
const stripSide = (name: string) => name.replace(/\b(left|right)\b ?/gi, '').replace(/\s+/g, ' ').trim();

/** Organs whose left and right halves are different structures, so the side always stays in the name. */
const SIDE_MATTERS = /coronary|\bgastric|gastro-|gastroepiploic|colic|hepat|pulmonary|bronch|portal|lung|brachiocephalic|liver|\bmarginal/;

/** Different catalogue names for the same structure, so a click on either piece counts. */
const SAME: Record<string, string> = {
  'celiac artery': 'celiac trunk',
  'marginal colic artery': 'marginal artery of colon',
  'pre-hepatic portal vein': 'hepatic portal vein',
  'perforating arteries': 'perforating femoral arteries',
  // The same vessel or duct is stored twice under two catalogue names.
  'caudate lobe tributary of left hepatic biliary tree': 'left duct of caudate lobe of liver',
  'ileal artery': 'ileal branch of inferior branch of ileocolic artery',
};
const cleanName = (name: string) => {
  const plain = name.toLowerCase().replace(/^set of /, '').replace(/(?<!hepatic artery) proper$/, '').replace(/^(cavity|trunk) of /, '');
  return SAME[plain] ?? plain;
};

function buildItems(atlas: Atlas): ExamItem[] {
  // Pieces that share a full name are one structure.
  const byName = new Map<string, Part[]>();
  for (const p of atlas.parts) {
    if (p.system === 'integumentary') continue;
    const key = `${p.system}|${cleanName(p.name)}`;
    byName.set(key, [...(byName.get(key) ?? []), p]);
  }
  const middle = (parts: Part[]) => {
    const cs = parts.map(centreOf);
    return [0, 1, 2].map(i => cs.reduce((sum, c) => sum + c[i], 0) / cs.length);
  };
  const merged = new Map<string, {name: string; system: SystemId; paired: boolean; parts: Part[]}>();
  for (const [key, parts] of byName) {
    const [system, name] = key.split('|') as [SystemId, string];
    const side = sideOf(name);
    const twin = side && byName.get(`${system}|${side === 'left' ? name.replace(/\bleft\b/g, 'right') : name.replace(/\bright\b/g, 'left')}`);
    let paired = false;
    if (twin && !SIDE_MATTERS.test(name) && system !== 'cardiac' && system !== 'digestive' && system !== 'respiratory') {
      const a = middle(parts);
      const b = middle(twin);
      paired = Math.abs(a[0] + b[0]) < 0.06 && Math.abs(a[1] - b[1]) < 0.09 && Math.abs(a[2] - b[2]) < 0.05;
    }
    // Glands are filed under digestion but come as true pairs, and the two vagus nerves run differently.
    if (twin && /gland|(parotid|submandibular) duct|vagus/.test(name)) paired = true;
    const base = paired ? stripSide(name) : name;
    const id = `${system}|${base}`;
    const item = merged.get(id) ?? {name: base, system, paired, parts: []};
    item.parts.push(...parts);
    merged.set(id, item);
  }
  const items: ExamItem[] = [];
  for (const [key, m] of merged) {
    if (SKIP.test(stripSide(m.name)) || SKIP.test(m.name)) continue;
    // Averaging both sides would put paired limbs on the midline, so position is read from one side.
    const leftHalf = m.parts.filter(p => centreOf(p)[0] > -0.012);
    const topics = classify(stripSide(m.name), m.system, middle(leftHalf.length ? leftHalf : m.parts));
    if (topics.length === 0) continue;
    const plain = m.name.replace(/^wall of /, '');
    const level = EASY.has(m.name) ? 1 : STANDARD.has(m.name) ? 2 : DETAIL.test(plain) || m.system === 'connective' ? 3 : 2;
    items.push({key, name: capitalise(tidy(m.name)), common: COMMON[m.name], topics, level, system: m.system, paired: m.paired, parts: m.parts});
  }
  for (const g of GROUPS) {
    const parts = atlas.parts.filter(p => p.system === g.system && g.test.test(stripSide(p.name).toLowerCase()));
    const paired = parts.some(p => sideOf(p.name) === 'left') && parts.some(p => sideOf(p.name) === 'right') && !/valve|liver|thymus|papillary/i.test(g.name);
    if (parts.length) items.push({key: `group|${g.name}`, name: g.name, common: g.common, topics: [g.topic], level: 1, system: g.system, paired, parts});
  }
  return items;
}

const cache = new WeakMap<Atlas, ExamItem[]>();
export function examItems(atlas: Atlas): ExamItem[] {
  let items = cache.get(atlas);
  if (!items) cache.set(atlas, (items = buildItems(atlas)));
  return items;
}

export interface ExamFilter {
  /** Topic keys such as "bones/skull". An empty list means the whole body. */
  topics: string[];
  /** Exact structures. When there are any, only these are asked. */
  picks: string[];
}

export function matchingItems(items: ExamItem[], filter: ExamFilter): ExamItem[] {
  if (filter.picks.length > 0) return filter.picks.flatMap(k => items.find(i => i.key === k) ?? []);
  if (filter.topics.length === 0) return items;
  const wanted = new Set(filter.topics);
  return items.filter(i => i.topics.some(t => wanted.has(t)));
}

export function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const RANK: Record<ExamLevel, number[]> = {easy: [1, 2, 3], medium: [2, 1, 3], hard: [3, 2, 1]};

/** Picks structures at the chosen level, taking turns between topics, and tops up from the next level when it runs short. */
export function pickItems(matches: ExamItem[], filter: ExamFilter, level: ExamLevel, count: number): ExamItem[] {
  if (filter.picks.length > 0) return shuffle(matches);
  const picked: ExamItem[] = [];
  const used = new Set<string>();
  for (const rank of RANK[level]) {
    const groups = new Map<string, ExamItem[]>();
    for (const item of shuffle(matches.filter(i => i.level === rank))) {
      const topic = filter.topics.length ? item.topics.find(t => filter.topics.includes(t))! : item.topics[0];
      // With no filter, sections take turns so nerves or arteries do not crowd out the rest.
      const group = filter.topics.length ? topic : topic.split('/')[0];
      groups.set(group, [...(groups.get(group) ?? []), item]);
    }
    const lists = shuffle([...groups.values()]);
    for (let i = 0; picked.length < count && lists.some(l => l[i]); i++) {
      for (const list of lists) {
        const item = list[i];
        if (!item || picked.length >= count || used.has(item.name.toLowerCase()) || item.parts.some(p => used.has(p.id))) continue;
        used.add(item.name.toLowerCase());
        item.parts.forEach(p => used.add(p.id));
        picked.push(item);
      }
    }
    if (picked.length >= count) break;
  }
  return shuffle(picked);
}

const withSide = (name: string, side: Side) => (side ? `${capitalise(side)} ${name.charAt(0).toLowerCase()}${name.slice(1)}` : name);

export function buildQuestion(atlas: Atlas, items: ExamItem[], item: ExamItem, filter: ExamFilter, level: ExamLevel, find: boolean): ExamQuestion {
  const rules = LEVELS.find(l => l.id === level)!;
  const topic = (filter.topics.length && item.topics.find(t => filter.topics.includes(t))) || item.topics[0];
  const def = TOPICS.get(topic)!.topic;
  const side: Side = Math.random() < 0.5 ? 'left' : 'right';
  const onSide = (p: Part) => {
    const s = sideOf(p.name);
    if (s) return s === side;
    const x = centreOf(p)[0];
    return Math.abs(x) < 0.012 || x > 0 === (side === 'left');
  };
  const oneSide = (parts: Part[]) => {
    const kept = parts.filter(onSide);
    return kept.length ? kept : parts;
  };
  const inTopic = items.filter(i => i.topics.includes(topic));
  const poolParts = [...new Map(inTopic.flatMap(i => i.parts).map(p => [p.id, p])).values()].filter(p => !def.solo || onSide(p) || item.parts.includes(p));
  // Hard mode asks for one side by name whenever both are on screen.
  const named = item.paired && !def.solo && level === 'hard';
  const elements = item.paired && (def.solo || named || !find) ? oneSide(item.parts) : item.parts;
  const name = named ? withSide(item.name, side) : item.name;
  const own = new Set(item.parts.map(p => p.id));
  const pool = def.solo && item.paired ? poolParts.filter(p => onSide(p) || !own.has(p.id)) : poolParts;

  const target = centreOf(elements[0]);
  const near = (i: ExamItem) => Math.min(...i.parts.map(p => Math.hypot(...centreOf(p).map((v, k) => v - target[k]))));
  const others = items.filter(i => i !== item && i.name.toLowerCase() !== item.name.toLowerCase() && !i.parts.some(p => own.has(p.id)));
  const section = topic.split('/')[0];
  const same = others.filter(i => i.topics.includes(topic));
  const wide = others.filter(i => i.topics.some(t => t.startsWith(`${section}/`)));
  const ordered =
    level === 'hard'
      ? [...[...same].sort((a, b) => near(a) - near(b)), ...shuffle(wide)]
      : level === 'medium'
        ? [...shuffle(same.filter(i => i.level <= 2)), ...shuffle(same), ...shuffle(wide.filter(i => i.level <= 2)), ...shuffle(wide), ...shuffle(others)]
        : [...shuffle(wide.filter(i => i.level === 1)), ...shuffle(others.filter(i => i.level === 1))];
  const choices: ExamChoice[] = [{key: item.key, name}];
  if (named) choices.push({key: `${item.key}|other`, name: withSide(item.name, side === 'left' ? 'right' : 'left')});
  const taken = new Set(choices.map(c => c.name.toLowerCase()));
  const covered = new Set<string>();
  for (const other of ordered) {
    if (choices.length >= rules.choices) break;
    const label = named && other.paired ? withSide(other.name, side) : other.name;
    // Two answers must never describe the same piece.
    if (taken.has(label.toLowerCase()) || other.parts.some(p => covered.has(p.id))) continue;
    taken.add(label.toLowerCase());
    other.parts.forEach(p => covered.add(p.id));
    choices.push({key: other.key, name: label});
  }

  let backdrop: string[] = [];
  if (def.bones) {
    const low = [0, 1, 2].map(i => Math.min(...pool.map(p => p.bounds[0][i])) - 0.02);
    const high = [0, 1, 2].map(i => Math.max(...pool.map(p => p.bounds[1][i])) + 0.02);
    backdrop = atlas.parts
      .filter(p => p.system === 'skeletal' && !LARYNX.test(stripSide(p.name).toLowerCase()) && (!def.solo || onSide(p)) && centreOf(p).every((v, i) => v > low[i] && v < high[i]))
      .map(p => p.id);
  }
  return {key: item.key, item, name, common: item.common, topic, system: item.system, elements: elements.map(p => p.id), pool: pool.map(p => p.id), backdrop, choices: shuffle(choices)};
}

/** Where the answer lies compared with the piece that was clicked. */
export function directionHint(atlas: Atlas, clickedId: string, elements: string[]): string {
  const byId = new Map(atlas.parts.map(p => [p.id, p]));
  const clicked = byId.get(clickedId);
  if (!clicked) return '';
  const from = centreOf(clicked);
  let best: number[] | null = null;
  for (const id of elements) {
    const p = byId.get(id);
    if (!p) continue;
    // Measured to the nearest edge, so long structures do not mislead.
    const delta = from.map((v, i) => Math.min(Math.max(v, p.bounds[0][i]), p.bounds[1][i]) - v);
    if (!best || Math.hypot(...delta) < Math.hypot(...best)) best = delta;
  }
  if (!best) return '';
  const size = best.map(Math.abs);
  const axis = size.indexOf(Math.max(...size));
  if (size[axis] < 0.008) return 'You are very close.';
  const far = size[axis] > 0.15 ? 'much ' : '';
  if (axis === 1) return best[1] > 0 ? `Look ${far}higher up.` : `Look ${far}lower down.`;
  if (axis === 0) return `Look further towards the body’s ${best[0] > 0 ? 'left' : 'right'} side.`;
  return `Look further towards the ${best[2] > 0 ? 'front' : 'back'} of the body.`;
}
