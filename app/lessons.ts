import type {Atlas, Concept, SystemId, View} from './anatomy';

export interface LessonStep {
  id: string;
  title: string;
  targetQueries: string[];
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
        id: 'cn-vagus',
        title: 'Vagus Nerve (CN X) & Autonomic Output',
        targetQueries: ['vagus nerve', 'left vagus nerve', 'right vagus nerve'],
        systems: ['nervous', 'cardiac'],
        view: 'front',
        isolate: true,
        summary:
          'CN X exits the jugular foramen to supply pharyngeal/laryngeal musculature and provide dominant parasympathetic regulation of heart rate, bronchial tone, and gut motility.',
        clinicalRelevance:
          'Unilateral vagal injury produces hoarseness, dysphagia, and uvular deviation away from the lesioned side.',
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
];

export function resolveLessonStep(
  atlas: Atlas,
  step: LessonStep
): {concept: Concept | null; elementIds: string[]} {
  for (const q of step.targetQueries) {
    const exact = atlas.concepts.find(c => c.name.toLowerCase() === q);
    if (exact && exact.elements.length > 0) {
      return {concept: exact, elementIds: exact.elements};
    }
  }
  for (const q of step.targetQueries) {
    const partial = atlas.concepts.find(
      c => c.name.toLowerCase().includes(q) && c.elements.length > 0
    );
    if (partial) {
      return {concept: partial, elementIds: partial.elements};
    }
  }
  const fallbackPart = atlas.parts.find(p => step.systems.includes(p.system));
  if (fallbackPart) {
    return {
      concept: {id: fallbackPart.conceptId, name: fallbackPart.name, elements: [fallbackPart.id]},
      elementIds: [fallbackPart.id],
    };
  }
  return {concept: null, elementIds: []};
}
