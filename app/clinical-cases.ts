import type {AnchorPoint, Atlas, PathwayRoute, SystemId, View} from './anatomy';

interface ClinicalTarget {
  targetQuery: string;
  /** Exact part ids, used when a concept covers both sides or the wrong extent. */
  partIds?: string[];
  systems: SystemId[];
  view: View;
  /** Measured position on the atlas geometry, in metres (+x is the subject's left). */
  anchor: AnchorPoint;
  distance: number;
  /** Shown to the learner when the atlas does not model the structure itself. */
  modelNote?: string;
}

export interface PathwayStep extends ClinicalTarget {
  title: string;
  note: string;
}

export interface AnatomicalPathway {
  id: string;
  name: string;
  category: string;
  routes: PathwayRoute[];
  steps: PathwayStep[];
}

export interface LesionCase extends ClinicalTarget {
  id: string;
  title: string;
  presentation: string;
  localization: string;
  mechanism: string;
}

const at = (part: string, x: number, y: number, z: number): AnchorPoint => ({part, at: [x, y, z]});

// Station points, shared by the pathway steps and the drawn routes.
const LV = at('Cavity of left ventricle', 0.0407, 1.3, 0.02);
const ARCH = at('Arch of aorta', 0.0167, 1.3836, 0.0002);
const CAROTID = at('Left common carotid artery', 0.0189, 1.4499, 0.0083);
const KIDNEY = at('Left kidney', 0.05, 1.116, -0.018);
const CORTEX = at('Left precentral gyrus', 0.032, 1.672, -0.028);
const MEDULLA = at('Medulla oblongata', 0.0039, 1.565, -0.0332);
const CORD = at('Fifth cervical vertebra', -0.004, 1.476, -0.033);
const LUMBAR = at('First lumbar vertebra', -0.004, 1.125, -0.035);
const STOMACH = at('Left gastric vein', 0.0191, 1.1901, 0.046);
const CONFLUENCE = at('Pre-hepatic portal vein', -0.0107, 1.1432, 0.0273);
const PORTA = at('Trunk of right portal vein', -0.022, 1.1871, 0.0405);
const GALLBLADDER = at('Gallbladder', -0.0496, 1.15, 0.0528);

const PORTAL_VEIN = [
  CONFLUENCE,
  at('Pre-hepatic portal vein', -0.0133, 1.16, 0.0317),
  at('Pre-hepatic portal vein', -0.0163, 1.1792, 0.0387),
  PORTA,
];

export const PATHWAYS: AnatomicalPathway[] = [
  {
    id: 'systemic-arterial',
    name: 'Systemic Arterial Flow',
    category: 'Vascular',
    routes: [
      {
        color: '#f43f5e',
        stations: [LV, ARCH, CAROTID],
        points: [
          LV,
          at('Cavity of left ventricle', 0.0302, 1.32, 0.0197),
          at('Ascending aorta', 0.0096, 1.3402, 0.0263),
          at('Arch of aorta', 0.0052, 1.3721, 0.03),
          ARCH,
          at('Left common carotid artery', 0.0171, 1.3984, 0.0011),
          at('Left common carotid artery', 0.0152, 1.42, 0.0027),
          CAROTID,
          at('Left internal carotid artery', 0.0352, 1.5209, 0.0055),
          at('Left internal carotid artery', 0.026, 1.5603, 0.0046),
          at('Left internal carotid artery', 0.0151, 1.5811, -0.0032),
          at('Left internal carotid artery', 0.0136, 1.6, 0.006),
          at('Left internal carotid artery', 0.0133, 1.6124, 0.0103),
        ],
      },
      {
        color: '#f43f5e',
        stations: [KIDNEY],
        points: [
          ARCH,
          at('Arch of aorta', 0.0218, 1.3815, -0.0152),
          at('Arch of aorta', 0.0237, 1.3747, -0.0296),
          at('Descending thoracic aorta', 0.019, 1.3411, -0.0402),
          at('Descending thoracic aorta', 0.0176, 1.3, -0.0382),
          at('Descending thoracic aorta', 0.0113, 1.2619, -0.0253),
          at('Descending thoracic aorta', 0.0105, 1.2204, -0.0169),
          at('Abdominal aorta', 0.0101, 1.1989, -0.0063),
          at('Abdominal aorta', 0.0138, 1.1705, 0.0053),
          at('Abdominal aorta', 0.0098, 1.1404, 0.0129),
          at('Trunk of left renal artery', 0.0079, 1.1216, 0.0146),
          at('Trunk of left renal artery', 0.0198, 1.1202, 0.0102),
          at('Trunk of left renal artery', 0.0348, 1.1189, 0.0037),
          KIDNEY,
        ],
      },
    ],
    steps: [
      {title: '1. Left Ventricle & Heart', targetQuery: 'heart', systems: ['cardiac', 'arterial'], view: 'three-quarter', anchor: LV, distance: 1.2, note: 'Oxygenated blood is ejected through the aortic valve into the ascending aorta.'},
      {title: '2. Aortic Arch & Descending Aorta', targetQuery: 'aorta', systems: ['cardiac', 'arterial'], view: 'front', anchor: ARCH, distance: 1.2, note: 'Elastic recoil maintains diastolic perfusion pressure as branches supply head, arms, and trunk.'},
      {title: '3. Carotid Cerebral Supply', targetQuery: 'left common carotid artery', partIds: ['FJ3483', 'FJ1682M'], systems: ['arterial', 'nervous'], view: 'three-quarter', anchor: CAROTID, distance: 1.2, note: 'Internal carotid arteries ascend to the Circle of Willis to perfuse the anterior brain.'},
      {title: '4. Renal Perfusion', targetQuery: 'left kidney', systems: ['arterial', 'urinary'], view: 'back', anchor: KIDNEY, distance: 1.2, note: 'Renal arteries branch directly off the abdominal aorta, receiving ~20–25% of cardiac output.'},
    ],
  },
  {
    id: 'motor-corticospinal',
    name: 'Corticospinal Motor Tract',
    category: 'Neuro',
    routes: [
      {
        color: '#facc15',
        stations: [CORTEX, MEDULLA, CORD, LUMBAR],
        points: [
          CORTEX,
          at('Left internal capsule', 0.0204, 1.65, -0.012),
          at('Peduncle of midbrain', 0.012, 1.615, -0.011),
          at('Pons', 0.0099, 1.595, -0.0165),
          MEDULLA,
          at('Axis', -0.004, 1.534, -0.038),
          at('Third cervical vertebra', -0.004, 1.508, -0.036),
          CORD,
          at('Seventh cervical vertebra', -0.004, 1.444, -0.039),
          at('Second thoracic vertebra', -0.004, 1.406, -0.054),
          at('Fourth thoracic vertebra', -0.004, 1.363, -0.071),
          at('Sixth thoracic vertebra', -0.004, 1.311, -0.078),
          at('Eighth thoracic vertebra', -0.004, 1.26, -0.071),
          at('Tenth thoracic vertebra', -0.004, 1.206, -0.059),
          at('Eleventh thoracic vertebra', -0.004, 1.178, -0.052),
          LUMBAR,
        ],
      },
    ],
    steps: [
      {title: '1. Cerebral Cortex', targetQuery: 'left precentral gyrus', systems: ['nervous', 'skeletal'], view: 'three-quarter', anchor: CORTEX, distance: 0.9, note: 'Upper motor neurons originate in primary motor cortex (precentral gyrus) and descend via the internal capsule.'},
      {title: '2. Brainstem & Pyramidal Decussation', targetQuery: 'brainstem', systems: ['nervous'], view: 'side', anchor: MEDULLA, distance: 0.9, note: 'Fibers traverse the cerebral peduncles and pons, then ~85–90% decussate in the caudal medulla.'},
      {title: '3. Spinal Cord', targetQuery: 'fifth cervical vertebra', systems: ['nervous', 'skeletal'], view: 'back', anchor: CORD, distance: 1.2, note: 'Lateral corticospinal fibers synapse onto lower motor neurons in the ventral horn, mostly via interneurons.', modelNote: 'the atlas includes only a short upper-cervical piece of the cord, so the route follows the vertebral canal.'},
      {title: '4. Lumbosacral Cord & Sciatic Output', targetQuery: 'first lumbar vertebra', systems: ['nervous', 'skeletal'], view: 'back', anchor: LUMBAR, distance: 1.6, note: 'Peripheral motor axons travel via lumbosacral roots (L4–S3) to drive lower-limb musculature.', modelNote: 'the sciatic nerve is not in this atlas. The route stops near L1, where the adult cord usually ends.'},
    ],
  },
  {
    id: 'hepatobiliary-portal',
    name: 'Portal & Hepatobiliary Axis',
    category: 'GI',
    routes: [
      {
        color: '#60a5fa',
        stations: [CONFLUENCE, PORTA],
        points: [
          at('Spleen', 0.09, 1.1568, -0.0051),
          at('Splenic vein', 0.0707, 1.1579, 0.0017),
          at('Splenic vein', 0.0502, 1.1533, 0.001),
          at('Splenic vein', 0.03, 1.147, 0.0118),
          at('Splenic vein', 0.0103, 1.1418, 0.0202),
          at('Splenic vein', -0.004, 1.136, 0.0215),
          ...PORTAL_VEIN,
        ],
      },
      {
        color: '#60a5fa',
        stations: [],
        points: [
          at('Superior mesenteric vein', -0.0131, 1.0632, 0.0365),
          at('Superior mesenteric vein', -0.0109, 1.0991, 0.0438),
          at('Superior mesenteric vein', -0.0091, 1.1296, 0.0224),
          CONFLUENCE,
        ],
      },
      {
        color: '#60a5fa',
        stations: [STOMACH],
        points: [
          STOMACH,
          at('Left gastric vein', 0.0133, 1.2, 0.0388),
          at('Left gastric vein', 0.0107, 1.2077, 0.0327),
          at('Pre-hepatic portal vein', -0.0133, 1.16, 0.0317),
        ],
      },
      {
        color: '#4ade80',
        stations: [GALLBLADDER],
        points: [
          at('Right hepatic duct', -0.0295, 1.1836, 0.0455),
          at('Common hepatic duct', -0.0231, 1.1797, 0.0416),
          at('Common hepatic duct', -0.021, 1.1647, 0.0355),
          at('Cystic duct', -0.0243, 1.1631, 0.0315),
          at('Cystic duct', -0.0275, 1.1672, 0.035),
          at('Gallbladder', -0.0371, 1.165, 0.0388),
          GALLBLADDER,
        ],
      },
    ],
    steps: [
      {title: '1. Stomach', targetQuery: 'stomach', systems: ['digestive', 'venous'], view: 'front', anchor: STOMACH, distance: 0.8, note: 'Digests food and drains nutrient-rich venous blood toward the portal system.'},
      {title: '2. Spleen & Pancreas', targetQuery: 'pancreas', systems: ['digestive', 'lymphatic'], view: 'front', anchor: CONFLUENCE, distance: 0.8, note: 'Splenic vein joins the superior mesenteric vein posterior to the pancreatic neck to form the portal vein.'},
      {title: '3. Liver', targetQuery: 'liver', systems: ['digestive', 'venous'], view: 'three-quarter', anchor: PORTA, distance: 0.8, note: 'Receives ~75% of its blood via the portal vein for first-pass metabolism and bile production.'},
      {title: '4. Gallbladder', targetQuery: 'gallbladder', systems: ['digestive'], view: 'front', anchor: GALLBLADDER, distance: 0.8, note: 'Concentrates bile and contracts in response to CCK to emulsify fats in the duodenum.'},
    ],
  },
  {
    id: 'arm-arterial',
    name: 'Arm Arterial Supply',
    category: 'Upper Limb',
    routes: [
      {
        color: '#f43f5e',
        stations: [at('Left subclavian artery', 0.043, 1.432, 0.001), at('Left axillary artery', 0.117, 1.397, -0.006), at('Left brachial artery', 0.184, 1.227, -0.022), at('Left radial artery', 0.258, 0.986, -0.012)],
        points: [
          at('Arch of aorta', 0.0218, 1.3815, -0.0152),
          at('Left subclavian artery', 0.022, 1.397, -0.008),
          at('Left subclavian artery', 0.043, 1.432, 0.001),
          at('Left axillary artery', 0.080, 1.415, 0.003),
          at('Left axillary artery', 0.117, 1.397, -0.006),
          at('Left axillary artery', 0.144, 1.356, -0.016),
          at('Left brachial artery', 0.148, 1.345, -0.017),
          at('Left brachial artery', 0.167, 1.288, -0.023),
          at('Left brachial artery', 0.184, 1.227, -0.022),
          at('Left brachial artery', 0.194, 1.161, -0.014),
          at('Left brachial artery', 0.214, 1.104, -0.015),
          at('Left radial artery', 0.254, 1.044, -0.007),
          at('Left radial artery', 0.258, 0.986, -0.012),
          at('Left radial artery', 0.267, 0.928, 0.018),
          at('Left radial artery', 0.278, 0.875, 0.021),
        ],
      },
    ],
    steps: [
      {title: '1. Subclavian Artery', targetQuery: 'left subclavian artery', systems: ['arterial', 'skeletal'], view: 'front', anchor: at('Left subclavian artery', 0.043, 1.432, 0.001), distance: 0.8, note: 'The left subclavian artery arises directly from the aortic arch.'},
      {title: '2. Axillary Artery', targetQuery: 'axillary artery', systems: ['arterial', 'skeletal'], view: 'front', anchor: at('Left axillary artery', 0.117, 1.397, -0.006), distance: 0.8, note: 'The subclavian becomes the axillary artery at the lateral border of the first rib.'},
      {title: '3. Brachial Artery', targetQuery: 'brachial artery', systems: ['arterial', 'skeletal'], view: 'front', anchor: at('Left brachial artery', 0.184, 1.227, -0.022), distance: 0.9, note: 'It becomes the brachial artery at the lower border of teres major. Blood pressure is usually measured here.'},
      {title: '4. Radial Artery', targetQuery: 'radial artery', systems: ['arterial', 'skeletal'], view: 'front', anchor: at('Left radial artery', 0.258, 0.986, -0.012), distance: 0.9, note: 'The brachial artery divides near the elbow. The radial branch gives the pulse at the wrist.'},
    ],
  },
  {
    id: 'leg-venous',
    name: 'Leg Venous Return',
    category: 'Lower Limb',
    routes: [
      {
        color: '#60a5fa',
        stations: [at('Left great saphenous vein', 0.032, 0.463, -0.047), at('Left femoral vein', 0.038, 0.877, 0.041), at('Left common iliac vein', -0.009, 1.041, 0.017), at('Cavity of right atrium', -0.016, 1.310, 0.023)],
        points: [
          at('Left great saphenous vein', 0.077, 0.076, 0.025),
          at('Left great saphenous vein', 0.027, 0.254, -0.050),
          at('Left great saphenous vein', 0.032, 0.463, -0.047),
          at('Left great saphenous vein', 0.017, 0.667, -0.008),
          at('Left great saphenous vein', 0.031, 0.849, 0.040),
          at('Left femoral vein', 0.038, 0.877, 0.041),
          at('Left external iliac vein', 0.047, 0.908, 0.014),
          at('Left external iliac vein', 0.048, 0.933, -0.024),
          at('Left external iliac vein', 0.036, 0.958, -0.026),
          at('Left common iliac vein', 0.020, 0.981, -0.015),
          at('Left common iliac vein', 0.002, 1.012, 0.005),
          at('Left common iliac vein', -0.009, 1.041, 0.017),
          at('Inferior vena cava', -0.011, 1.063, 0.021),
          at('Inferior vena cava', -0.004, 1.097, 0.021),
          at('Inferior vena cava', -0.012, 1.137, 0.015),
          at('Inferior vena cava', -0.020, 1.197, 0.014),
          at('Inferior vena cava', -0.017, 1.222, 0.013),
          at('Inferior vena cava', -0.015, 1.266, 0.015),
          at('Cavity of right atrium', -0.016, 1.310, 0.023),
        ],
      },
    ],
    steps: [
      {title: '1. Great Saphenous Vein', targetQuery: 'great saphenous vein', systems: ['venous', 'skeletal'], view: 'front', anchor: at('Left great saphenous vein', 0.032, 0.463, -0.047), distance: 1.6, note: 'This superficial vein runs from the medial foot to the groin and is often used for bypass grafts.'},
      {title: '2. Femoral Vein', targetQuery: 'femoral vein', systems: ['venous', 'skeletal'], view: 'front', anchor: at('Left femoral vein', 0.038, 0.877, 0.041), distance: 1, note: 'The saphenous joins the femoral vein just below the inguinal ligament. It is a deep vein, so clots here are deep vein thrombosis.'},
      {title: '3. Inferior Vena Cava', targetQuery: 'inferior vena cava', systems: ['venous', 'skeletal'], view: 'front', anchor: at('Left common iliac vein', -0.009, 1.041, 0.017), distance: 1, note: 'The common iliac veins join near L5 to form the inferior vena cava.'},
      {title: '4. Right Atrium', targetQuery: 'right atrium', systems: ['venous', 'cardiac'], view: 'front', anchor: at('Cavity of right atrium', -0.016, 1.310, 0.023), distance: 0.8, note: 'Blood enters the right atrium, then the lungs. This is how a leg clot becomes a pulmonary embolism.'},
    ],
  },
  {
    id: 'airway',
    name: 'Air to the Lungs',
    category: 'Thorax',
    routes: [
      {
        color: '#a5f3fc',
        stations: [at('Trachea', -0.001, 1.446, -0.001), at('Left main bronchus', 0.067, 1.302, -0.034)],
        points: [
          at('Trachea', -0.001, 1.470, 0.002),
          at('Trachea', -0.001, 1.446, -0.001),
          at('Trachea', -0.001, 1.418, -0.005),
          at('Trachea', 0, 1.391, -0.011),
          at('Left main bronchus', 0.037, 1.356, -0.018),
          at('Left main bronchus', 0.044, 1.337, -0.024),
          at('Left main bronchus', 0.057, 1.318, -0.030),
          at('Left main bronchus', 0.067, 1.302, -0.034),
        ],
      },
      {
        color: '#a5f3fc',
        stations: [at('Right main bronchus proper', -0.046, 1.285, -0.035)],
        points: [
          at('Trachea', 0, 1.391, -0.011),
          at('Right main bronchus proper', -0.021, 1.373, -0.016),
          at('Right main bronchus proper', -0.030, 1.329, -0.020),
          at('Right main bronchus proper', -0.040, 1.306, -0.029),
          at('Right main bronchus proper', -0.046, 1.285, -0.035),
        ],
      },
    ],
    steps: [
      {title: '1. Trachea', targetQuery: 'trachea', systems: ['respiratory', 'skeletal'], view: 'front', anchor: at('Trachea', -0.001, 1.446, -0.001), distance: 0.7, note: 'Air passes the larynx into the trachea, which is held open by C-shaped cartilage rings.'},
      {title: '2. Left Main Bronchus', targetQuery: 'left main bronchus', systems: ['respiratory'], view: 'front', anchor: at('Left main bronchus', 0.067, 1.302, -0.034), distance: 0.7, note: 'The left bronchus is longer, narrower, and more horizontal, passing under the aortic arch.'},
      {title: '3. Right Main Bronchus', targetQuery: 'right lung', systems: ['respiratory'], view: 'front', anchor: at('Right main bronchus proper', -0.046, 1.285, -0.035), distance: 0.8, note: 'The right bronchus is wider and more vertical, so inhaled objects tend to go this way.'},
    ],
  },
  {
    id: 'urine-flow',
    name: 'Kidney to Urethra',
    category: 'Pelvis',
    routes: [
      {
        color: '#facc15',
        stations: [KIDNEY, at('Left ureter', 0.029, 1.020, 0.016), at('Urinary bladder', -0.001, 0.888, -0.012), at('Urethra', -0.001, 0.829, 0.076)],
        points: [
          KIDNEY,
          at('Left ureter', 0.053, 1.087, -0.011),
          at('Left ureter', 0.029, 1.020, 0.016),
          at('Left ureter', 0.032, 0.961, -0.005),
          at('Left ureter', 0.031, 0.904, -0.030),
          at('Urinary bladder', -0.001, 0.888, -0.012),
          at('Urethra', -0.001, 0.870, -0.019),
          at('Urethra', -0.001, 0.850, 0.025),
          at('Urethra', -0.001, 0.829, 0.076),
          at('Urethra', -0.001, 0.807, 0.081),
          at('Urethra', -0.001, 0.788, 0.083),
        ],
      },
    ],
    steps: [
      {title: '1. Kidney', targetQuery: 'left kidney', systems: ['urinary'], view: 'front', anchor: KIDNEY, distance: 0.9, note: 'The kidneys filter about 180 L of fluid a day and reabsorb nearly all of it.'},
      {title: '2. Ureter', targetQuery: 'ureter', systems: ['urinary', 'skeletal'], view: 'front', anchor: at('Left ureter', 0.029, 1.020, 0.016), distance: 0.9, note: 'Peristalsis moves urine down the ureter, which crosses the iliac vessels at the pelvic brim.'},
      {title: '3. Bladder', targetQuery: 'urinary bladder', systems: ['urinary', 'skeletal'], view: 'front', anchor: at('Urinary bladder', -0.001, 0.888, -0.012), distance: 0.7, note: 'Parasympathetic fibers from S2–S4 contract the detrusor muscle to empty the bladder.'},
      {title: '4. Urethra', targetQuery: 'urethra', systems: ['urinary', 'reproductive'], view: 'side', anchor: at('Urethra', -0.001, 0.829, 0.076), distance: 0.7, note: 'The male urethra passes through the prostate, pelvic floor, and penis.'},
    ],
  },
];

export const LESION_CASES: LesionCase[] = [
  {
    id: 'ataxia',
    title: 'Ipsilateral Ataxia & Intention Tremor',
    presentation: '62M presents with wide-based gait, dysmetria on finger-to-nose, and nystagmus on the right side.',
    targetQuery: 'cerebellum',
    partIds: ['FJ1830'],
    anchor: at('Cerebellum', -0.03, 1.592, -0.06),
    distance: 0.55,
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
    anchor: at('Diaphragm', 0.07, 1.2475, 0),
    distance: 0.9,
    systems: ['muscular', 'lymphatic', 'digestive'],
    view: 'front',
    localization: 'Diaphragm / Splenic Subcapsular Irritation',
    mechanism: 'Blood irritating the left hemidiaphragm activates phrenic sensory fibers (C3–C5), referring pain to supraclavicular dermatomes (C3–C4).',
  },
  {
    id: 'hoarseness',
    title: 'Hoarseness with Mediastinal Mass',
    presentation: '68M smoker develops progressive hoarseness and a widened mediastinum on chest radiograph.',
    targetQuery: 'arch of aorta',
    anchor: at('Arch of aorta', 0.0218, 1.367, -0.0152),
    distance: 0.7,
    modelNote: 'the vagus and recurrent laryngeal nerves are not in this atlas. The beacon marks where the nerve loops under the aortic arch, and the arch is highlighted.',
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
    anchor: ARCH,
    distance: 0.8,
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
    anchor: at('Pancreas', 0.0202, 1.1324, 0.0259),
    distance: 0.7,
    systems: ['digestive'],
    view: 'front',
    localization: 'Pancreas (Retroperitoneum)',
    mechanism: 'Because the pancreas is secondarily retroperitoneal, inflammatory irritation of the celiac plexus radiates directly to the back.',
  },
  {
    id: 'asa-occlusion',
    title: 'Bilateral Motor & Pain Loss, Spared Vibration',
    presentation: '71M post-aortic repair develops bilateral lower-limb paralysis and loss of pain/temperature, with intact proprioception.',
    targetQuery: 'tenth thoracic vertebra',
    anchor: at('Tenth thoracic vertebra', -0.0008, 1.206, -0.0585),
    distance: 0.8,
    modelNote: 'the thoracic cord is not in this atlas. The beacon sits in the vertebral canal near T10 as a representative level, and that vertebra is highlighted.',
    systems: ['nervous', 'skeletal'],
    view: 'back',
    localization: 'Anterior 2/3 of Spinal Cord (Anterior Spinal Artery)',
    mechanism: 'Occluding the anterior spinal artery (or artery of Adamkiewicz) infarcts corticospinal and spinothalamic tracts while sparing posterior columns.',
  },
  {
    id: 'nutcracker',
    title: 'Left Flank Pain & Hematuria',
    presentation: '24F with low BMI develops intermittent gross hematuria and left flank discomfort.',
    targetQuery: 'left kidney',
    partIds: ['FJ3145', 'FJ3477', 'FJ3478'],
    anchor: at('Left renal vein', 0.004, 1.1093, 0.0283),
    distance: 0.7,
    systems: ['urinary', 'arterial', 'venous'],
    view: 'front',
    localization: 'Left Kidney / Left Renal Vein',
    mechanism: 'The left renal vein is compressed between the abdominal aorta and superior mesenteric artery ("nutcracker syndrome").',
  },
  {
    id: 'hip-avn',
    title: 'Shortened, Externally Rotated Leg After Fall',
    presentation: '78F falls on her hip and cannot bear weight; X-ray shows a displaced intracapsular femoral neck fracture.',
    targetQuery: 'left femur',
    anchor: at('Left femur', 0.1034, 0.885, -0.0222),
    distance: 0.8,
    modelNote: 'the case does not give a side. The left femur is shown as an example.',
    systems: ['skeletal', 'arterial'],
    view: 'front',
    localization: 'Proximal Femur (Femoral Neck)',
    mechanism: 'Disruption of medial femoral circumflex retinacular arteries puts the femoral head at high risk for avascular necrosis.',
  },
  {
    id: 'rotator-cuff',
    title: 'Shoulder Pain & Weak Abduction',
    presentation: '55M painter cannot start lifting his left arm out to the side and has pain when reaching overhead.',
    targetQuery: 'left supraspinatus',
    anchor: at('Left supraspinatus', 0.154, 1.419, -0.033),
    distance: 0.7,
    systems: ['skeletal', 'muscular'],
    view: 'front',
    localization: 'Left Supraspinatus Tendon',
    mechanism: 'The tendon passes under the acromion, where wear and impingement can tear it.',
  },
  {
    id: 'wrist-drop',
    title: 'Wrist Drop After Arm Fracture',
    presentation: '32F breaks the middle of her left humerus and cannot extend her wrist or fingers.',
    targetQuery: 'left humerus',
    anchor: at('Left humerus', 0.198, 1.255, -0.034),
    distance: 0.8,
    modelNote: 'the radial nerve is not in this atlas. The beacon marks its course along the humerus.',
    systems: ['skeletal'],
    view: 'back',
    localization: 'Left Radial Nerve at the Humeral Shaft',
    mechanism: 'The radial nerve runs along the back of the humeral shaft in the radial groove. Triceps strength is often spared because its branches leave higher up.',
  },
  {
    id: 'scaphoid',
    title: 'Wrist Pain in the Snuffbox',
    presentation: '21M falls on his outstretched left hand and has tenderness in the anatomical snuffbox.',
    targetQuery: 'left scaphoid',
    anchor: at('Left scaphoid', 0.261, 0.882, 0.019),
    distance: 0.45,
    systems: ['skeletal', 'arterial'],
    view: 'front',
    localization: 'Left Scaphoid Bone',
    mechanism: 'Blood mostly enters at the distal end, so a fracture can leave the proximal part without supply and cause avascular necrosis.',
  },
  {
    id: 'appendicitis',
    title: 'Pain Moving to the Right Lower Abdomen',
    presentation: '19F has pain that began around the navel and moved to the right lower quadrant, with nausea and fever.',
    targetQuery: 'appendix',
    anchor: at('Appendix', -0.054, 0.953, 0.001),
    distance: 0.7,
    systems: ['digestive', 'skeletal'],
    view: 'front',
    localization: 'Appendix',
    mechanism: 'Early visceral pain is referred to the T10 area. Once the parietal peritoneum is inflamed, pain becomes sharp and local.',
  },
  {
    id: 'ureteric-stone',
    title: 'Severe Flank Pain to the Groin',
    presentation: '40M has waves of left flank pain spreading to the groin, with blood in the urine.',
    targetQuery: 'left ureter',
    anchor: at('Left ureter', 0.032, 0.961, -0.005),
    distance: 0.8,
    systems: ['urinary', 'skeletal'],
    view: 'front',
    localization: 'Left Ureter at the Pelvic Brim',
    mechanism: 'A stone stretches the ureter and triggers strong peristalsis. Pain follows T11–L2 fibers toward the groin.',
  },
  {
    id: 'inferior-mi',
    title: 'Chest Pain with Inferior ST Elevation',
    presentation: '63M has chest pressure, a slow heart rate, and ST elevation in leads II, III, and aVF.',
    targetQuery: 'right coronary artery',
    anchor: at('Trunk of right coronary artery', -0.020, 1.284, 0.049),
    distance: 0.6,
    systems: ['arterial', 'cardiac'],
    view: 'front',
    localization: 'Right Coronary Artery',
    mechanism: 'It usually supplies the inferior wall and the AV node, which explains the slow heart rate.',
  },
  {
    id: 'foot-drop',
    title: 'Foot Drop After a Knee-Side Injury',
    presentation: '26M is hit on the outer side of his left knee and now cannot lift his foot. The top of the foot is numb.',
    targetQuery: 'left fibula',
    anchor: at('Left fibula', 0.107, 0.420, -0.035),
    distance: 0.7,
    modelNote: 'the common fibular nerve is not in this atlas. The beacon marks the fibular neck, where it is exposed.',
    systems: ['skeletal', 'muscular'],
    view: 'side',
    localization: 'Left Common Fibular Nerve at the Fibular Neck',
    mechanism: 'The nerve wraps around the fibular neck close to the skin, so direct blows and tight casts can injure it.',
  },
  {
    id: 'achilles',
    title: 'Sudden Pop Behind the Ankle',
    presentation: '38M feels a pop while sprinting and cannot push off with his left foot. Squeezing the calf does not move the foot.',
    targetQuery: 'left calcaneal tendon',
    anchor: at('Left calcaneal tendon', 0.053, 0.071, -0.064),
    distance: 0.6,
    systems: ['skeletal', 'muscular', 'connective'],
    view: 'back',
    localization: 'Left Calcaneal (Achilles) Tendon',
    mechanism: 'Ruptures often occur 2–6 cm above the heel, an area with relatively poor blood supply.',
  },
];

export function resolveClinicalTarget(atlas: Atlas, target: Pick<ClinicalTarget, 'targetQuery' | 'partIds'>): string[] {
  if (target.partIds) return target.partIds;
  return atlas.concepts.find(c => c.name.toLowerCase() === target.targetQuery)?.elements ?? [];
}
