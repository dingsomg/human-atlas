import type {Atlas, SystemId, View} from './anatomy';

export interface PathwayStep {
  title: string;
  targetQuery: string;
  systems: SystemId[];
  view: View;
  note: string;
}

export interface AnatomicalPathway {
  id: string;
  name: string;
  category: string;
  steps: PathwayStep[];
}

export interface LesionCase {
  id: string;
  title: string;
  presentation: string;
  targetQuery: string;
  systems: SystemId[];
  view: View;
  localization: string;
  mechanism: string;
}

export const PATHWAYS: AnatomicalPathway[] = [
  {
    id: 'systemic-arterial',
    name: 'Systemic Arterial Flow',
    category: 'Vascular',
    steps: [
      {title: '1. Left Ventricle & Heart', targetQuery: 'heart', systems: ['cardiac', 'arterial'], view: 'three-quarter', note: 'Oxygenated blood is ejected through the aortic valve into the ascending aorta.'},
      {title: '2. Aortic Arch & Descending Aorta', targetQuery: 'aorta', systems: ['cardiac', 'arterial'], view: 'front', note: 'Elastic recoil maintains diastolic perfusion pressure as branches supply head, arms, and trunk.'},
      {title: '3. Carotid Cerebral Supply', targetQuery: 'carotid', systems: ['arterial', 'nervous'], view: 'three-quarter', note: 'Internal carotid arteries ascend to the Circle of Willis to perfuse the anterior brain.'},
      {title: '4. Renal Perfusion', targetQuery: 'kidney', systems: ['arterial', 'urinary'], view: 'back', note: 'Renal arteries branch directly off the abdominal aorta, receiving ~20–25% of cardiac output.'},
    ],
  },
  {
    id: 'motor-corticospinal',
    name: 'Corticospinal Motor Tract',
    category: 'Neuro',
    steps: [
      {title: '1. Cerebral Cortex', targetQuery: 'brain', systems: ['nervous', 'skeletal'], view: 'three-quarter', note: 'Upper motor neurons originate in primary motor cortex (precentral gyrus) and descend via the internal capsule.'},
      {title: '2. Brainstem & Pyramidal Decussation', targetQuery: 'brainstem', systems: ['nervous'], view: 'side', note: 'Fibers traverse the cerebral peduncles and pons, then ~85–90% decussate in the caudal medulla.'},
      {title: '3. Spinal Cord', targetQuery: 'spinal cord', systems: ['nervous', 'skeletal'], view: 'back', note: 'Lateral corticospinal fibers synapse onto lower motor neurons in the ventral horn.'},
      {title: '4. Sciatic Peripheral Output', targetQuery: 'sciatic nerve', systems: ['nervous', 'muscular'], view: 'back', note: 'Peripheral motor axons travel via lumbosacral roots (L4–S3) to drive lower-limb musculature.'},
    ],
  },
  {
    id: 'hepatobiliary-portal',
    name: 'Portal & Hepatobiliary Axis',
    category: 'GI',
    steps: [
      {title: '1. Stomach', targetQuery: 'stomach', systems: ['digestive', 'venous'], view: 'front', note: 'Digests food and drains nutrient-rich venous blood toward the portal system.'},
      {title: '2. Spleen & Pancreas', targetQuery: 'pancreas', systems: ['digestive', 'lymphatic'], view: 'front', note: 'Splenic vein joins the superior mesenteric vein posterior to the pancreatic neck to form the portal vein.'},
      {title: '3. Liver', targetQuery: 'liver', systems: ['digestive', 'venous'], view: 'three-quarter', note: 'Receives ~75% of its blood via the portal vein for first-pass metabolism and bile production.'},
      {title: '4. Gallbladder', targetQuery: 'gallbladder', systems: ['digestive'], view: 'front', note: 'Concentrates bile and contracts in response to CCK to emulsify fats in the duodenum.'},
    ],
  },
];

export const LESION_CASES: LesionCase[] = [
  {
    id: 'ataxia',
    title: 'Ipsilateral Ataxia & Intention Tremor',
    presentation: '62M presents with wide-based gait, dysmetria on finger-to-nose, and nystagmus on the right side.',
    targetQuery: 'cerebellum',
    systems: ['nervous'],
    view: 'back',
    localization: 'Right Cerebellar Hemisphere',
    mechanism: 'Because cerebellar pathways double-cross (via superior cerebellar peduncle and pyramidal decussation), hemisphere lesions cause ipsilateral limb ataxia.',
  },
  {
    id: 'kehr-sign',
    title: 'Referred Left Shoulder Pain (Kehr Sign)',
    presentation: '28F after blunt abdominal trauma develops left upper quadrant tenderness and sharp left shoulder tip pain.',
    targetQuery: 'diaphragm',
    systems: ['muscular', 'lymphatic', 'digestive'],
    view: 'front',
    localization: 'Diaphragm / Splenic Subcapsular Irritation',
    mechanism: 'Blood irritating the left hemidiaphragm activates phrenic sensory fibers (C3–C5), referring pain to supraclavicular dermatomes (C3–C4).',
  },
  {
    id: 'hoarseness',
    title: 'Hoarseness with Mediastinal Mass',
    presentation: '68M smoker develops progressive hoarseness and a widened mediastinum on chest radiograph.',
    targetQuery: 'vagus nerve',
    systems: ['nervous', 'arterial', 'respiratory'],
    view: 'three-quarter',
    localization: 'Left Recurrent Laryngeal Nerve (CN X)',
    mechanism: 'The left recurrent laryngeal nerve loops beneath the aortic arch, making it vulnerable to aortic aneurysms or mediastinal tumors.',
  },
  {
    id: 'aortic-dissection',
    title: 'Tearing Chest Pain Radiating to Back',
    presentation: '59M with uncontrolled hypertension has sudden severe tearing chest pain and a 25 mmHg BP gap between arms.',
    targetQuery: 'aorta',
    systems: ['arterial', 'cardiac'],
    view: 'three-quarter',
    localization: 'Thoracic Aorta',
    mechanism: 'Intimal tear allows pulsatile blood to dissect through the tunica media, compromising arch branch perfusion.',
  },
  {
    id: 'pancreatitis',
    title: 'Epigastric Pain Radiating to Mid-Back',
    presentation: '45M presents with severe epigastric pain relieved by leaning forward and elevated serum lipase.',
    targetQuery: 'pancreas',
    systems: ['digestive'],
    view: 'front',
    localization: 'Pancreas (Retroperitoneum)',
    mechanism: 'Because the pancreas is secondarily retroperitoneal, inflammatory irritation of the celiac plexus radiates directly to the back.',
  },
  {
    id: 'asa-occlusion',
    title: 'Bilateral Motor & Pain Loss, Spared Vibration',
    presentation: '71M post-aortic repair develops bilateral lower-limb paralysis and loss of pain/temperature, with intact proprioception.',
    targetQuery: 'spinal cord',
    systems: ['nervous', 'skeletal'],
    view: 'back',
    localization: 'Anterior 2/3 of Spinal Cord (Anterior Spinal Artery)',
    mechanism: 'Occluding the anterior spinal artery (or artery of Adamkiewicz) infarcts corticospinal and spinothalamic tracts while sparing posterior columns.',
  },
  {
    id: 'nutcracker',
    title: 'Left Flank Pain & Hematuria',
    presentation: '24F with low BMI develops intermittent gross hematuria and left flank discomfort.',
    targetQuery: 'kidney',
    systems: ['urinary', 'arterial', 'venous'],
    view: 'front',
    localization: 'Left Kidney / Left Renal Vein',
    mechanism: 'The left renal vein is compressed between the abdominal aorta and superior mesenteric artery ("nutcracker syndrome").',
  },
  {
    id: 'hip-avn',
    title: 'Shortened, Externally Rotated Leg After Fall',
    presentation: '78F falls on her hip and cannot bear weight; X-ray shows a displaced intracapsular femoral neck fracture.',
    targetQuery: 'femur',
    systems: ['skeletal', 'arterial'],
    view: 'front',
    localization: 'Proximal Femur (Femoral Neck)',
    mechanism: 'Disruption of medial femoral circumflex retinacular arteries puts the femoral head at high risk for avascular necrosis.',
  },
];

export function resolveClinicalTarget(atlas: Atlas, query: string): string[] {
  const q = query.toLowerCase().trim();
  const exactConcept = atlas.concepts.find(c => c.name.toLowerCase() === q);
  if (exactConcept && exactConcept.elements.length > 0) return exactConcept.elements;
  const partialConcept = atlas.concepts.find(c => c.name.toLowerCase().includes(q));
  if (partialConcept && partialConcept.elements.length > 0) return partialConcept.elements;
  const matchingParts = atlas.parts.filter(p => p.name.toLowerCase().includes(q)).slice(0, 6);
  return matchingParts.map(p => p.id);
}
