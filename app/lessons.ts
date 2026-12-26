import type {Atlas, Concept, SystemId, View} from './anatomy';

export interface LessonStep {
  id: string;
  title: string;
  targetQueries: string[];
  /** Show every listed structure together instead of the first match. */
  combine?: boolean;
  systems: SystemId[];
  view: View;
  isolate: boolean;
  summary: string;
  clinicalRelevance: string;
}

export interface LessonModule {
  id: string;
  title: string;
  category: string;
  durationMin: number;
  description: string;
  steps: LessonStep[];
}

export const LESSONS: LessonModule[] = [
  {
    id: 'neuroanatomy-core',
    title: 'Central Nervous System & Functional Neuroanatomy',
    category: 'Neuroanatomy',
    durationMin: 8,
    description:
      'Tour the major divisions of the human CNS—cerebrum, cerebellum, brainstem, and spinal cord—linking gross landmarks to clinical localization.',
    steps: [
      {
        id: 'neuro-brain',
        title: 'Cerebrum & Cortical Organization',
        targetQueries: ['brain', 'cerebrum', 'telencephalon', 'frontal lobe'],
        systems: ['nervous', 'skeletal'],
        view: 'three-quarter',
        isolate: true,
        summary:
          'The cerebral hemispheres govern executive control, language, praxis, and multimodal sensory integration across distinct frontal, parietal, temporal, and occipital networks.',
        clinicalRelevance:
          'Middle cerebral artery territory lesions produce contralateral hemiparesis/hemisensory loss (face and arm predominant) and aphasia (dominant) or hemispatial neglect (nondominant).',
      },
      {
        id: 'neuro-cerebellum',
        title: 'Cerebellum & Motor Timing',
        targetQueries: ['cerebellum', 'cerebellar hemisphere', 'vermis'],
        systems: ['nervous'],
        view: 'back',
        isolate: true,
        summary:
          'Positioned in the posterior cranial fossa beneath the tentorium cerebelli, the cerebellum calibrates movement precision, posture, oculomotor control, and cognitive-affective sequencing.',
        clinicalRelevance:
          'Hemispheric cerebellar lesions cause ipsilateral limb ataxia, dysmetria, and intention tremor; midline vermian lesions produce truncal and gait ataxia.',
      },
      {
        id: 'neuro-brainstem',
        title: 'Brainstem & Cranial Nerve Nuclei',
        targetQueries: ['brainstem', 'pons', 'medulla oblongata', 'midbrain'],
        systems: ['nervous'],
        view: 'side',
        isolate: true,
        summary:
          'The midbrain, pons, and medulla house cranial nerve nuclei III–XII, ascending sensory lemnisci, descending corticospinal fibers, and ascending arousal networks.',
        clinicalRelevance:
          'Crossed findings (ipsilateral cranial nerve palsy paired with contralateral long-tract weakness or sensory loss) localize pathology reliably to the brainstem.',
      },
      {
        id: 'neuro-spinal-cord',
        title: 'Spinal Cord & Long-Tract Pathways',
        targetQueries: ['spinal cord', 'cauda equina'],
        systems: ['nervous', 'skeletal'],
        view: 'back',
        isolate: false,
        summary:
          'Running within the vertebral canal, the spinal cord segregates dorsal-column proprioception/vibration, anterolateral pain/temperature, and lateral corticospinal motor tracts.',
        clinicalRelevance:
          'Hemisection (Brown-Séquard syndrome) produces ipsilateral UMN weakness and dorsal-column loss with contralateral pain/temperature loss starting 1–2 levels below the lesion.',
      },
    ],
  },
  {
    id: 'cranial-nerves-sensory',
    title: 'Cranial Nerves & Special Sensory Pathways',
    category: 'Neuropsychology',
    durationMin: 7,
    description:
      'Examine the primary cranial nerve trunks and sensory end-organs responsible for vision, facial sensation, audition, and autonomic regulation.',
    steps: [
      {
        id: 'cn-optic',
        title: 'Visual Pathway & Optic Apparatus',
        targetQueries: ['optic nerve', 'eyeball', 'eye'],
        systems: ['nervous', 'sensory'],
        view: 'front',
        isolate: true,
        summary:
          'Retinal ganglion axons form CN II, decussating nasal hemiretinal fibers at the optic chiasm before synapsing in the lateral geniculate nucleus of the thalamus.',
        clinicalRelevance:
          'Prechiasmal lesions cause monocular vision loss; chiasmal compression (e.g., pituitary adenoma) yields bitemporal hemianopsia; retrochiasmal lesions produce homonymous field cuts.',
      },
      {
        id: 'cn-trigeminal',
        title: 'Trigeminal Nerve (CN V)',
        targetQueries: ['trigeminal nerve', 'mandibular nerve', 'maxillary nerve'],
        systems: ['nervous'],
        view: 'three-quarter',
        isolate: true,
        summary:
          'Dividing into ophthalmic (V1), maxillary (V2), and mandibular (V3) branches, CN V mediates facial somatosensation and innervates the muscles of mastication.',
        clinicalRelevance:
          'Loss of the corneal blink reflex with intact facial motor closure indicates an afferent V1 deficit; vascular compression at the root entry zone drives trigeminal neuralgia.',
      },
      {
        id: 'cn-eye-movement',
        title: 'Eye Movement Nerves (CN III & IV)',
        targetQueries: ['branch of oculomotor nerve', 'trochlear nerve'],
        combine: true,
        systems: ['nervous', 'sensory'],
        view: 'three-quarter',
        isolate: true,
        summary:
          'CN III supplies most extraocular muscles, the levator palpebrae superioris, and parasympathetic fibers to the pupil. CN IV supplies the superior oblique.',
        clinicalRelevance:
          'A complete CN III palsy gives ptosis with a down-and-out eye; a dilated pupil raises concern for compression, such as a posterior communicating artery aneurysm. CN IV palsy causes vertical diplopia that is worse looking down.',
      },
    ],
  },
  {
    id: 'cardiopulmonary',
    title: 'Cardiopulmonary Circulation & Gas Exchange',
    category: 'Cardiopulmonary',
    durationMin: 6,
    description:
      'Trace deoxygenated and oxygenated blood flow through the heart, great vessels, conducting airways, and diaphragm.',
    steps: [
      {
        id: 'cp-heart',
        title: 'Four-Chambered Heart',
        targetQueries: ['heart', 'left ventricle', 'right ventricle'],
        systems: ['cardiac', 'arterial', 'venous'],
        view: 'front',
        isolate: true,
        summary:
          'The right heart pumps venous return into the low-pressure pulmonary circuit while the thick-walled left ventricle generates high systemic arterial perfusion pressure.',
        clinicalRelevance:
          'Left ventricular systolic failure backs pressure into pulmonary veins causing pulmonary edema, whereas right ventricular failure produces systemic venous congestion.',
      },
      {
        id: 'cp-aorta',
        title: 'Aorta & Systemic Arterial Tree',
        targetQueries: ['aorta', 'arch of aorta', 'thoracic aorta'],
        systems: ['arterial', 'cardiac'],
        view: 'three-quarter',
        isolate: true,
        summary:
          'The elastic wall of the aorta dampens systolic pulse pressure (Windkessel effect) and gives rise to the coronary, carotid, subclavian, visceral, and iliac branches.',
        clinicalRelevance:
          'Intimal tears in the ascending aorta (Stanford Type A dissection) require emergent surgical repair due to risk of cardiac tamponade or coronary occlusion.',
      },
      {
        id: 'cp-trachea-diaphragm',
        title: 'Tracheobronchial Tree & Diaphragm',
        targetQueries: ['trachea', 'diaphragm', 'lung'],
        systems: ['respiratory', 'muscular'],
        view: 'front',
        isolate: false,
        summary:
          'Cartilage-reinforced airways conduct inspired air to alveoli as phrenic-nerve-driven diaphragmatic contraction lowers intrathoracic pressure.',
        clinicalRelevance:
          'C3–C5 cervical spinal cord injury impairs phrenic nerve output ("C3, 4, 5 keeps the diaphragm alive"), risking ventilator-dependent respiratory failure.',
      },
    ],
  },
  {
    id: 'musculoskeletal',
    title: 'Axial & Appendicular Musculoskeletal Architecture',
    category: 'Musculoskeletal',
    durationMin: 6,
    description:
      'Review primary load-bearing skeletal structures and their biomechanical relationships.',
    steps: [
      {
        id: 'msk-skull',
        title: 'Neurocranium & Viscerocranium',
        targetQueries: ['skull', 'cranium', 'mandible'],
        systems: ['skeletal'],
        view: 'three-quarter',
        isolate: true,
        summary:
          'Fused cranial sutures protect the encephalon and house the cranial fossae, foramina for cranial nerves, and the dural venous sinuses.',
        clinicalRelevance:
          'Trauma at the pterion risks lacerating the middle meningeal artery, causing a rapid lens-shaped epidural hematoma.',
      },
      {
        id: 'msk-femur',
        title: 'Femur & Lower-Limb Weight Transfer',
        targetQueries: ['femur', 'left femur', 'right femur'],
        systems: ['skeletal', 'muscular'],
        view: 'front',
        isolate: true,
        summary:
          'The femur transmits pelvic loads across an angled femoral neck to the knee joint while providing broad attachment ridges (linea aspera) for thigh musculature.',
        clinicalRelevance:
          'Intracapsular femoral neck fractures can disrupt medial femoral circumflex arterial branches, leading to avascular necrosis of the femoral head.',
      },
    ],
  },
  {
    id: 'visceral-organs',
    title: 'Abdominal Viscera & Metabolic-Renal Axis',
    category: 'Organ Systems',
    durationMin: 6,
    description:
      'Explore hepatic, pancreatic, splenic, and renal anatomy and their integrated physiological roles.',
    steps: [
      {
        id: 'visc-liver',
        title: 'Liver & Portal Venous Processing',
        targetQueries: ['liver'],
        systems: ['digestive', 'venous'],
        view: 'front',
        isolate: true,
        summary:
          'Receiving dual blood supply from the hepatic artery and portal vein, the liver governs xenobiotic detoxification, gluconeogenesis, bile synthesis, and plasma protein production.',
        clinicalRelevance:
          'Hepatic encephalopathy arises when impaired hepatocellular clearance allows ammonia and neurotoxins to cross the blood-brain barrier, altering mental status and causing asterixis.',
      },
      {
        id: 'visc-pancreas-spleen',
        title: 'Pancreas & Spleen',
        targetQueries: ['pancreas', 'spleen'],
        systems: ['digestive', 'endocrine', 'lymphatic'],
        view: 'front',
        isolate: true,
        summary:
          'The retroperitoneal pancreas couples exocrine acinar digestion with endocrine islet hormone secretion (insulin, glucagon), adjacent to the splenic hilum.',
        clinicalRelevance:
          'Pancreatic head masses frequently compress the common bile duct, presenting as painless obstructive jaundice.',
      },
      {
        id: 'visc-kidneys',
        title: 'Kidneys & Urinary Tract',
        targetQueries: ['kidney', 'left kidney', 'right kidney', 'urinary bladder'],
        systems: ['urinary'],
        view: 'back',
        isolate: true,
        summary:
          'The kidneys maintain systemic homeostasis via glomerular filtration, tubular reabsorption/secretion, erythropoietin release, and renin-angiotensin-aldosterone signaling.',
        clinicalRelevance:
          'Renal parenchymal or renovascular disease elevates systemic blood pressure and accelerates cerebrovascular small-vessel pathology.',
      },
    ],
  },
  {
    id: 'upper-limb',
    title: 'Shoulder, Arm & Hand',
    category: 'Upper Limb',
    durationMin: 8,
    description:
      'Work from the shoulder girdle to the wrist, linking muscles and bones to common injuries.',
    steps: [
      {
        id: 'upper-limb-1',
        title: 'Shoulder Girdle',
        targetQueries: ['clavicle', 'scapula', 'humerus'],
        combine: true,
        systems: ['skeletal'],
        view: 'front',
        isolate: true,
        summary:
          'The clavicle and scapula link the arm to the trunk. The shallow glenoid lets the humerus move widely at the cost of stability.',
        clinicalRelevance:
          'Most shoulder dislocations are anterior and can injure the axillary nerve, weakening the deltoid and numbing the lateral shoulder.',
      },
      {
        id: 'upper-limb-2',
        title: 'Rotator Cuff',
        targetQueries: ['supraspinatus', 'infraspinatus', 'teres minor', 'subscapularis'],
        combine: true,
        systems: ['muscular', 'skeletal'],
        view: 'back',
        isolate: true,
        summary:
          'Four muscles hold the humeral head in the glenoid. Supraspinatus helps start abduction, infraspinatus and teres minor rotate externally, and subscapularis rotates internally.',
        clinicalRelevance:
          'Supraspinatus is the most commonly torn tendon, causing pain and weakness with abduction.',
      },
      {
        id: 'upper-limb-3',
        title: 'Biceps & Triceps',
        targetQueries: ['short head of biceps brachii', 'long head of biceps brachii', 'long head of triceps brachii', 'medial head of triceps brachii', 'lateral head of triceps brachii'],
        combine: true,
        systems: ['muscular', 'skeletal'],
        view: 'front',
        isolate: true,
        summary:
          'Biceps flexes the elbow and supinates the forearm (musculocutaneous nerve). Triceps extends the elbow (radial nerve).',
        clinicalRelevance:
          'The biceps reflex tests mainly C5–C6 and the triceps reflex mainly C7.',
      },
      {
        id: 'upper-limb-4',
        title: 'Forearm & Wrist',
        targetQueries: ['radius', 'ulna', 'carpal bone'],
        combine: true,
        systems: ['skeletal'],
        view: 'front',
        isolate: true,
        summary:
          'The radius rotates around the ulna in pronation and carries most of the load at the wrist. Eight carpal bones form two rows.',
        clinicalRelevance:
          'A fall on an outstretched hand can fracture the distal radius or the scaphoid.',
      },
    ],
  },
  {
    id: 'lower-limb',
    title: 'Hip, Knee & Ankle',
    category: 'Lower Limb',
    durationMin: 10,
    description:
      'Follow the load path from the pelvis to the foot, with the muscles that move each joint.',
    steps: [
      {
        id: 'lower-limb-1',
        title: 'Hip Bones & Sacrum',
        targetQueries: ['hip bone', 'sacrum'],
        combine: true,
        systems: ['skeletal'],
        view: 'front',
        isolate: true,
        summary:
          'The sacrum passes body weight to the hip bones through the sacroiliac joints, then to the femurs at the acetabula.',
        clinicalRelevance:
          'Unstable pelvic ring fractures can cause life-threatening bleeding.',
      },
      {
        id: 'lower-limb-2',
        title: 'Gluteal Muscles',
        targetQueries: ['gluteus maximus', 'gluteus medius'],
        combine: true,
        systems: ['muscular', 'skeletal'],
        view: 'back',
        isolate: true,
        summary:
          'Gluteus maximus extends the hip. Gluteus medius abducts it and keeps the pelvis level during single-leg stance.',
        clinicalRelevance:
          'Superior gluteal nerve injury gives a Trendelenburg sign: the pelvis drops on the side opposite the weak hip.',
      },
      {
        id: 'lower-limb-3',
        title: 'Quadriceps & Patella',
        targetQueries: ['rectus femoris', 'vastus lateralis', 'vastus medialis', 'vastus intermedius', 'patella'],
        combine: true,
        systems: ['muscular', 'skeletal'],
        view: 'front',
        isolate: true,
        summary:
          'The quadriceps extend the knee through the patella and patellar ligament and are supplied by the femoral nerve.',
        clinicalRelevance:
          'The knee-jerk reflex tests mainly L3–L4.',
      },
      {
        id: 'lower-limb-4',
        title: 'Hamstrings',
        targetQueries: ['long head of biceps femoris', 'short head of biceps femoris', 'semitendinosus', 'semimembranosus'],
        combine: true,
        systems: ['muscular', 'skeletal'],
        view: 'back',
        isolate: true,
        summary:
          'The hamstrings flex the knee, and all except the short head of biceps femoris also extend the hip. The sciatic nerve divisions supply them.',
        clinicalRelevance:
          'Strains are common in sprinting, when the muscles are loaded while lengthening.',
      },
      {
        id: 'lower-limb-5',
        title: 'Calf & Achilles Tendon',
        targetQueries: ['head of gastrocnemius', 'soleus', 'calcaneal tendon', 'calcaneus'],
        combine: true,
        systems: ['muscular', 'connective', 'skeletal'],
        view: 'back',
        isolate: true,
        summary:
          'Gastrocnemius and soleus join the calcaneal tendon to plantarflex the ankle through the tibial nerve.',
        clinicalRelevance:
          'A complete Achilles rupture gives a positive Thompson test. The ankle reflex tests mainly S1.',
      },
    ],
  },
  {
    id: 'thorax-airway',
    title: 'Airway, Lungs & Coronary Supply',
    category: 'Thorax',
    durationMin: 8,
    description:
      'Trace air from the larynx to the lungs, then the vessels that supply the heart.',
    steps: [
      {
        id: 'thorax-airway-1',
        title: 'Laryngeal Cartilages & Trachea',
        targetQueries: ['laryngeal cartilage', 'trachea'],
        combine: true,
        systems: ['skeletal', 'respiratory'],
        view: 'front',
        isolate: true,
        summary:
          'The thyroid and cricoid cartilages protect the airway above the trachea. The cricoid is the only complete ring.',
        clinicalRelevance:
          'Emergency cricothyrotomy enters through the median cricothyroid ligament.',
      },
      {
        id: 'thorax-airway-2',
        title: 'Lungs',
        targetQueries: ['left lung', 'right lung'],
        combine: true,
        systems: ['respiratory'],
        view: 'front',
        isolate: true,
        summary:
          'The right lung has three lobes and the left has two. Gas exchange happens in the alveoli.',
        clinicalRelevance:
          'Aspirated objects in adults more often enter the right main bronchus because it is wider and more vertical.',
      },
      {
        id: 'thorax-airway-3',
        title: 'Rib Cage',
        targetQueries: ['rib cage'],
        combine: true,
        systems: ['skeletal'],
        view: 'front',
        isolate: true,
        summary:
          'The ribs, costal cartilages, and sternum protect the chest and expand it during breathing.',
        clinicalRelevance:
          'Several adjacent ribs each broken in two or more places can cause a flail chest with paradoxical movement.',
      },
      {
        id: 'thorax-airway-4',
        title: 'Coronary Arteries',
        targetQueries: ['left coronary artery', 'right coronary artery'],
        combine: true,
        systems: ['arterial', 'cardiac'],
        view: 'front',
        isolate: true,
        summary:
          'The left coronary artery supplies most of the left ventricle. The right usually supplies the right ventricle and, in most people, the inferior wall.',
        clinicalRelevance:
          'Occlusion of the anterior interventricular (LAD) branch causes anterior infarction.',
      },
    ],
  },
  {
    id: 'gi-tract',
    title: 'Digestive Tract from Mouth to Rectum',
    category: 'Abdomen',
    durationMin: 8,
    description:
      'Follow food through the gut and connect each segment to its job.',
    steps: [
      {
        id: 'gi-tract-1',
        title: 'Esophagus & Stomach',
        targetQueries: ['esophagus', 'stomach'],
        combine: true,
        systems: ['digestive'],
        view: 'front',
        isolate: true,
        summary:
          'The esophagus passes through the diaphragm at about T10. The stomach stores, mixes, and acidifies food.',
        clinicalRelevance:
          'Reflux can cause Barrett metaplasia of the distal esophagus.',
      },
      {
        id: 'gi-tract-2',
        title: 'Duodenum',
        targetQueries: ['duodenum'],
        combine: true,
        systems: ['digestive'],
        view: 'front',
        isolate: true,
        summary:
          'Bile and pancreatic enzymes enter the second part of the duodenum. Most of it is retroperitoneal.',
        clinicalRelevance:
          'A posterior duodenal ulcer can erode the gastroduodenal artery.',
      },
      {
        id: 'gi-tract-3',
        title: 'Jejunum & Ileum',
        targetQueries: ['jejunum', 'ileum'],
        combine: true,
        systems: ['digestive'],
        view: 'front',
        isolate: true,
        summary:
          'The jejunum absorbs most nutrients. The terminal ileum absorbs vitamin B12 and bile salts.',
        clinicalRelevance:
          'Crohn disease often involves the terminal ileum and can lead to B12 deficiency.',
      },
      {
        id: 'gi-tract-4',
        title: 'Colon, Appendix & Rectum',
        targetQueries: ['ascending colon', 'transverse colon', 'descending colon', 'appendix', 'rectum'],
        combine: true,
        systems: ['digestive'],
        view: 'front',
        isolate: true,
        summary:
          'The colon absorbs water and electrolytes. The midgut blood supply changes to hindgut near the splenic flexure.',
        clinicalRelevance:
          'The splenic flexure is a watershed area at risk of ischemia during low blood flow.',
      },
    ],
  },
  {
    id: 'pelvis-endocrine',
    title: 'Urinary Tract, Male Pelvis & Glands',
    category: 'Pelvis & Endocrine',
    durationMin: 8,
    description:
      'Cover the ureters, bladder, male reproductive organs, and glands modeled in this atlas.',
    steps: [
      {
        id: 'pelvis-endocrine-1',
        title: 'Ureters & Bladder',
        targetQueries: ['ureter', 'urinary bladder'],
        combine: true,
        systems: ['urinary'],
        view: 'front',
        isolate: true,
        summary:
          'The ureters move urine by peristalsis and enter the bladder at an angle, which limits backflow.',
        clinicalRelevance:
          'Stones often lodge at the ureteropelvic junction, the pelvic brim, or the bladder wall.',
      },
      {
        id: 'pelvis-endocrine-2',
        title: 'Prostate & Testes',
        targetQueries: ['prostate', 'testis'],
        combine: true,
        systems: ['reproductive', 'urinary'],
        view: 'front',
        isolate: true,
        summary:
          'The prostate surrounds the first part of the urethra. The testes make sperm and testosterone.',
        clinicalRelevance:
          'Benign enlargement narrows the urethra, while most cancers begin in the peripheral zone.',
      },
      {
        id: 'pelvis-endocrine-3',
        title: 'Adrenal Glands',
        targetQueries: ['adrenal gland', 'kidney'],
        combine: true,
        systems: ['endocrine', 'urinary'],
        view: 'back',
        isolate: true,
        summary:
          'The adrenal cortex makes cortisol, aldosterone, and androgens. The medulla releases catecholamines.',
        clinicalRelevance:
          'A pheochromocytoma can cause episodes of headache, sweating, and fast heartbeat with high blood pressure.',
      },
      {
        id: 'pelvis-endocrine-4',
        title: 'Thymus & Spleen',
        targetQueries: ['thymus', 'spleen'],
        combine: true,
        systems: ['lymphatic', 'endocrine'],
        view: 'front',
        isolate: true,
        summary:
          'T cells mature in the thymus, which shrinks after puberty. The spleen filters blood and responds to blood-borne microbes.',
        clinicalRelevance:
          'People without a spleen face higher risk from encapsulated bacteria and need vaccination.',
      },
    ],
  },
];

export function resolveLessonStep(
  atlas: Atlas,
  step: LessonStep
): {concept: Concept | null; elementIds: string[]} {
  const matches = step.targetQueries
    .map(q => atlas.concepts.find(c => c.name.toLowerCase() === q && c.elements.length > 0))
    .filter((c): c is Concept => c !== undefined);
  if (step.combine) {
    return {concept: matches[0] ?? null, elementIds: [...new Set(matches.flatMap(c => c.elements))]};
  }
  if (matches[0]) return {concept: matches[0], elementIds: matches[0].elements};
  for (const q of step.targetQueries) {
    const partial = atlas.concepts.find(
      c => c.name.toLowerCase().includes(q) && c.elements.length > 0
    );
    if (partial) {
      return {concept: partial, elementIds: partial.elements};
    }
  }
  return {concept: null, elementIds: []};
}
