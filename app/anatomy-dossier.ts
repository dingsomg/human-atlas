import type {Atlas, Part} from './anatomy';

export interface ClinicalDossier {
  latin: string;
  region: string;
  bloodSupply: string;
  innervation: string;
  functionSummary: string;
  clinicalPearl: string;
}

const DOSSIERS: Record<string, ClinicalDossier> = {
  brain: {
    latin: 'Encephalon',
    region: 'Cranial cavity',
    bloodSupply: 'Internal carotid arteries (ACA, MCA) & vertebrobasilar system (PCA) via Circle of Willis',
    innervation: 'Intrinsic CNS; meninges innervated by CN V and upper cervical nerves',
    functionSummary: 'Integrates cognition, language, executive function, perception, motor control, and homeostasis.',
    clinicalPearl: 'Watershed zones between ACA/MCA and MCA/PCA territories are selectively vulnerable to global hypotension.',
  },
  cerebellum: {
    latin: 'Cerebellum',
    region: 'Posterior cranial fossa',
    bloodSupply: 'SCA, AICA, and PICA branches of the vertebrobasilar system',
    innervation: 'Afferents via inferior/middle peduncles; efferents via superior cerebellar peduncle',
    functionSummary: 'Calibrates motor timing, balance, eye movements, and predictive error correction across cortico-cerebellar loops.',
    clinicalPearl: 'Lesions produce ipsilateral ataxia (double-crossed pathway), dysmetria, and intention tremor.',
  },
  brainstem: {
    latin: 'Truncus encephali',
    region: 'Posterior cranial fossa',
    bloodSupply: 'Paramedian and circumferential branches of vertebral and basilar arteries',
    innervation: 'Contains cranial nerve nuclei III–XII and ascending reticular activating system',
    functionSummary: 'Conduit for ascending/descending long tracts and central control of breathing, heart rate, and consciousness.',
    clinicalPearl: 'Crossed deficits (ipsilateral CN palsy + contralateral hemiparesis/sensory loss) localize to the brainstem.',
  },
  'spinal cord': {
    latin: 'Medulla spinalis',
    region: 'Vertebral canal (foramen magnum to L1–L2)',
    bloodSupply: 'Single anterior spinal artery & paired posterior spinal arteries; reinforced by artery of Adamkiewicz',
    innervation: '31 pairs of spinal nerves (8C, 12T, 5L, 5S, 1Co)',
    functionSummary: 'Transmits somatosensory and motor signals and mediates segmental spinal reflexes.',
    clinicalPearl: 'Anterior spinal artery occlusion causes bilateral motor and pain/temp loss while sparing dorsal-column vibration/proprioception.',
  },
  hippocampus: {
    latin: 'Hippocampus',
    region: 'Medial temporal lobe',
    bloodSupply: 'Anterior choroidal artery and branches of posterior cerebral artery (PCA)',
    innervation: 'Perforant path (entorhinal cortex) & fornix (mammillary bodies)',
    functionSummary: 'Consolidates declarative/episodic memories and encodes spatial cognitive maps.',
    clinicalPearl: 'CA1 pyramidal neurons are exquisitely sensitive to hypoxia; bilateral damage causes severe anterograde amnesia.',
  },
  thalamus: {
    latin: 'Thalamus',
    region: 'Diencephalon',
    bloodSupply: 'Thalamoperforating and thalamogeniculate branches of PCA',
    innervation: 'Reciprocal thalamocortical projections to virtually all neocortical areas',
    functionSummary: 'Primary relay and gating hub for all sensory modalities (except olfaction) and motor feedback loops.',
    clinicalPearl: 'VPL/VPM lacunar infarcts can cause Dejerine-Roussy syndrome (contralateral hemianesthesia followed by severe neuropathic pain).',
  },
  pituitary: {
    latin: 'Hypophysis',
    region: 'Sella turcica (sphenoid bone)',
    bloodSupply: 'Superior and inferior hypophyseal arteries (internal carotid); hypophyseal portal system',
    innervation: 'Supraoptic and paraventricular hypothalamic nuclei (posterior lobe)',
    functionSummary: 'Master endocrine gland secreting ACTH, TSH, LH, FSH, GH, Prolactin (anterior) and ADH/oxytocin (posterior).',
    clinicalPearl: 'Pituitary macroadenomas compress the overlying optic chiasm, classically causing bitemporal hemianopsia.',
  },
  'optic nerve': {
    latin: 'Nervus opticus (CN II)',
    region: 'Orbit & middle cranial fossa',
    bloodSupply: 'Central retinal artery and pial branches of the ophthalmic artery',
    innervation: 'Special somatic afferent (retinal ganglion cell axons, myelinated by oligodendrocytes)',
    functionSummary: 'Conveys visual information from the retina to the optic chiasm and lateral geniculate nucleus.',
    clinicalPearl: 'Because CN II is a CNS tract myelinated by oligodendrocytes, optic neuritis is a frequent first presentation of multiple sclerosis.',
  },
  'oculomotor nerve': {
    latin: 'Nervus oculomotorius (CN III)',
    region: 'Midbrain, cavernous sinus & orbit',
    bloodSupply: 'Vasa nervorum from posterior cerebral and internal carotid branches',
    innervation: 'Oculomotor nucleus (somatic motor) & Edinger-Westphal nucleus (parasympathetic)',
    functionSummary: 'Innervates SR, IR, MR, IO, levator palpebrae superioris, and pupillary sphincter.',
    clinicalPearl: 'PCom aneurysm compresses superficial parasympathetic fibers first ("blown pupil" + down-and-out eye + ptosis).',
  },
  'trigeminal nerve': {
    latin: 'Nervus trigeminus (CN V)',
    region: 'Pons, Meckel cave & face (V1–V3)',
    bloodSupply: 'Inferolateral trunk and meningeal branches of internal/external carotid',
    innervation: 'Principal sensory, spinal trigeminal, mesencephalic, and motor nuclei',
    functionSummary: 'Provides facial sensation (V1–V3) and motor innervation to muscles of mastication (V3).',
    clinicalPearl: 'Vascular compression at the root entry zone causes trigeminal neuralgia (lancinating facial pain).',
  },
  'facial nerve': {
    latin: 'Nervus facialis (CN VII)',
    region: 'Pontomedullary junction, facial canal & face',
    bloodSupply: 'Labyrinthine, petrosal, and stylomastoid arteries',
    innervation: 'Facial motor nucleus, superior salivatory nucleus, nucleus tractus solitarius',
    functionSummary: 'Drives muscles of facial expression, anterior 2/3 tongue taste, and lacrimal/salivary glands.',
    clinicalPearl: 'LMN lesion (Bell palsy) paralyzes the entire ipsilateral face including forehead; UMN lesion spares the forehead.',
  },
  'vagus nerve': {
    latin: 'Nervus vagus (CN X)',
    region: 'Cranial, cervical, thoracic, and abdominal cavities',
    bloodSupply: 'Vasa nervorum from posterior inferior cerebellar and cervical arterial branches',
    innervation: 'Nucleus ambiguus, dorsal motor nucleus of vagus, nucleus tractus solitarius',
    functionSummary: 'Provides primary parasympathetic outflow to thoracic/abdominal viscera plus laryngeal/pharyngeal motor control.',
    clinicalPearl: 'Left recurrent laryngeal nerve loops under the aortic arch; mediastinal masses or aneurysms cause hoarseness.',
  },
  'phrenic nerve': {
    latin: 'Nervus phrenicus',
    region: 'Neck & mediastinum (C3–C5)',
    bloodSupply: 'Pericardiacophrenic artery (branch of internal thoracic)',
    innervation: 'Anterior rami of C3, C4, and C5 spinal nerves',
    functionSummary: 'Sole motor supply to the diaphragm plus sensory supply to mediastinal pleura and pericardium.',
    clinicalPearl: '"C3, 4, 5 keeps the diaphragm alive." Unilateral injury causes paradoxical upward movement of the hemidiaphragm on inspiration.',
  },
  'sciatic nerve': {
    latin: 'Nervus ischiadicus',
    region: 'Gluteal region & posterior thigh (L4–S3)',
    bloodSupply: 'Inferior gluteal and profunda femoris perforating arteries',
    innervation: 'Tibial (L4–S3) and common fibular (L4–S2) divisions',
    functionSummary: 'Largest peripheral nerve; innervates posterior thigh and all muscles/skin below the knee (except saphenous territory).',
    clinicalPearl: 'Common fibular injury at the fibular neck causes foot drop (loss of dorsiflexion and eversion) and steppage gait.',
  },
  heart: {
    latin: 'Cor',
    region: 'Middle mediastinum',
    bloodSupply: 'Left (LAD, LCx) and right (RCA) coronary arteries; drained via coronary sinus',
    innervation: 'Cardiac plexus (sympathetic T1–T4 accelerates rate/contractility; vagus CN X slows SA/AV nodes)',
    functionSummary: 'Four-chambered muscular pump driving deoxygenated blood through pulmonary circulation and oxygenated blood systemically.',
    clinicalPearl: 'Inferior wall MI (RCA) commonly affects the AV node, producing bradycardia or heart block.',
  },
  aorta: {
    latin: 'Aorta',
    region: 'Thorax and retroperitoneal abdomen',
    bloodSupply: 'Vasa vasorum from intercostal and lumbar branches',
    innervation: 'Aortic arch baroreceptors via CN X (vagus nerve)',
    functionSummary: 'Primary systemic arterial conduit; elastic recoil maintains diastolic perfusion pressure.',
    clinicalPearl: 'Tearing chest pain radiating to the back with asymmetric arm blood pressures suggests acute aortic dissection.',
  },
  carotid: {
    latin: 'Arteria carotis',
    region: 'Neck & cranial base',
    bloodSupply: 'Vasa vasorum from cervical arterial twigs',
    innervation: 'Carotid sinus baroreceptors (CN IX) and carotid body chemoreceptors',
    functionSummary: 'Supplies oxygenated blood to the anterior cerebral circulation (ICA) and face/scalp (ECA).',
    clinicalPearl: 'Atherosclerotic plaques at the carotid bifurcation can embolize to the ophthalmic artery, causing amaurosis fugax.',
  },
  'superior vena cava': {
    latin: 'Vena cava superior',
    region: 'Superior and middle mediastinum',
    bloodSupply: 'Vasa vasorum from mediastinal branches',
    innervation: 'Autonomic fibres; vagal stretch receptors near the right atrium',
    functionSummary: 'Returns deoxygenated blood from the head, neck, upper limbs, and chest wall to the right atrium.',
    clinicalPearl: 'Obstruction (e.g., by lung cancer or lymphoma) causes facial swelling and plethora, Pemberton sign, and dilated chest-wall veins.',
  },
  'inferior vena cava': {
    latin: 'Vena cava inferior',
    region: 'Retroperitoneum, right of the abdominal aorta',
    bloodSupply: 'Vasa vasorum from lumbar branches',
    innervation: 'Autonomic fibres; vagal stretch receptors near the right atrium',
    functionSummary: 'Returns deoxygenated blood from the lower limbs, pelvis, and abdomen to the right atrium.',
    clinicalPearl: 'Clots from the deep leg veins travel through it to the lungs; a filter can be placed here when anticoagulation is contraindicated.',
  },
  trachea: {
    latin: 'Trachea',
    region: 'Neck and superior mediastinum (C6–T4/T5)',
    bloodSupply: 'Inferior thyroid and bronchial arteries',
    innervation: 'Recurrent laryngeal nerve (CN X) and sympathetic trunks',
    functionSummary: 'C-shaped hyaline cartilage rings maintain airway patency down to the carina.',
    clinicalPearl: 'The right main bronchus is wider, shorter, and more vertical than the left, making right-sided aspiration more common.',
  },
  lung: {
    latin: 'Pulmo',
    region: 'Thoracic pleural cavities',
    bloodSupply: 'Pulmonary arteries (gas exchange) and bronchial arteries (parenchymal nutrition)',
    innervation: 'Pulmonary plexus (parasympathetic bronchoconstriction; sympathetic bronchodilation)',
    functionSummary: 'Alveolar-capillary interface mediating O2 uptake and CO2 elimination.',
    clinicalPearl: 'Right lung has 3 lobes (horizontal + oblique fissures); left lung has 2 lobes plus the lingula and cardiac notch.',
  },
  diaphragm: {
    latin: 'Diaphragma',
    region: 'Thoracoabdominal boundary',
    bloodSupply: 'Pericardiacophrenic, musculophrenic, and inferior phrenic arteries',
    innervation: 'Phrenic nerves (C3, C4, C5) motor & central sensory; lower intercostal nerves peripheral sensory',
    functionSummary: 'Primary inspiratory muscle; contraction flattens the dome and creates negative intrathoracic pressure.',
    clinicalPearl: 'Diaphragmatic irritation can cause referred pain to the ipsilateral shoulder (Kehr sign) via shared C3–C5 dermatomes.',
  },
  esophagus: {
    latin: 'Oesophagus',
    region: 'Posterior mediastinum (C6–T11)',
    bloodSupply: 'Inferior thyroid, thoracic aortic esophageal branches, and left gastric artery',
    innervation: 'Vagus nerve (CN X) and esophageal myenteric plexus',
    functionSummary: 'Muscular tube propelling boluses from pharynx to stomach via coordinated peristalsis.',
    clinicalPearl: 'Portal hypertension dilates distal esophageal submucosal veins (left gastric -> azygos shunt), risking variceal hemorrhage.',
  },
  liver: {
    latin: 'Hepar',
    region: 'Right upper quadrant (subdiaphragmatic)',
    bloodSupply: 'Dual: ~75% hepatic portal vein (nutrient-rich) + ~25% proper hepatic artery (oxygen-rich)',
    innervation: 'Hepatic plexus (sympathetic celiac ganglion + parasympathetic CN X)',
    functionSummary: 'Metabolic hub for detoxification, bile synthesis, plasma protein production, and glucose homeostasis.',
    clinicalPearl: 'Portal hypertension opens portosystemic shunts (esophageal varices, caput medusae, hemorrhoids).',
  },
  gallbladder: {
    latin: 'Vesica biliaris',
    region: 'Right upper quadrant (inferior liver surface)',
    bloodSupply: 'Cystic artery (usually from right hepatic artery in Calot triangle)',
    innervation: 'Celiac plexus and vagus nerve; contracts in response to CCK',
    functionSummary: 'Stores and concentrates hepatic bile, releasing it into the duodenum to emulsify dietary lipids.',
    clinicalPearl: 'Inspiratory arrest on RUQ palpation (Murphy sign) indicates acute cholecystitis.',
  },
  stomach: {
    latin: 'Gaster',
    region: 'Left upper quadrant / epigastrium',
    bloodSupply: 'Celiac trunk branches (left/right gastric, gastroepiploic, short gastric arteries)',
    innervation: 'Vagus nerve (CN X) and celiac sympathetic plexus',
    functionSummary: 'Mechanical churning, HCl/pepsin digestion, and intrinsic factor secretion for vitamin B12 absorption.',
    clinicalPearl: 'Autoimmune parietal cell loss impairs intrinsic factor secretion, causing B12 deficiency and subacute combined degeneration.',
  },
  pancreas: {
    latin: 'Pancreas',
    region: 'Retroperitoneum (epigastrium & LUQ)',
    bloodSupply: 'Splenic, gastroduodenal, and superior mesenteric arterial arcades',
    innervation: 'Celiac and superior mesenteric plexuses + vagus nerve',
    functionSummary: 'Exocrine acini secrete digestive enzymes; endocrine islets of Langerhans secrete insulin, glucagon, and somatostatin.',
    clinicalPearl: 'Because the pancreas is retroperitoneal, acute pancreatitis classically radiates straight through to the mid-back.',
  },
  spleen: {
    latin: 'Splen (Lien)',
    region: 'Left upper quadrant (ribs 9–11)',
    bloodSupply: 'Splenic artery (from celiac trunk); drains into splenic vein -> portal vein',
    innervation: 'Celiac sympathetic plexus',
    functionSummary: 'Filters senescent erythrocytes and mounts adaptive immune responses against encapsulated bacteria.',
    clinicalPearl: 'Asplenic patients require vaccination against encapsulated organisms (S. pneumoniae, H. influenzae, N. meningitidis).',
  },
  kidney: {
    latin: 'Ren',
    region: 'Retroperitoneum (T12–L3)',
    bloodSupply: 'Renal arteries (direct branches of abdominal aorta); left renal vein crosses anterior to aorta',
    innervation: 'Renal autonomic plexus (T10–L1)',
    functionSummary: 'Regulates blood volume, electrolytes, acid-base balance, erythropoietin, and vitamin D activation.',
    clinicalPearl: 'The left renal vein can be compressed between the aorta and SMA ("nutcracker syndrome"), causing hematuria.',
  },
  adrenal: {
    latin: 'Glandula suprarenalis',
    region: 'Retroperitoneum (superior pole of kidney)',
    bloodSupply: 'Superior, middle, and inferior suprarenal arteries; right vein -> IVC, left vein -> left renal vein',
    innervation: 'Preganglionic sympathetic fibers (greater splanchnic nerve) directly to chromaffin cells',
    functionSummary: 'Cortex produces aldosterone, cortisol, and androgens; medulla secretes epinephrine and norepinephrine.',
    clinicalPearl: 'Pheochromocytoma of the adrenal medulla causes episodic headaches, diaphoresis, palpitations, and severe hypertension.',
  },
  'urinary bladder': {
    latin: 'Vesica urinaria',
    region: 'True pelvis (retropubic)',
    bloodSupply: 'Superior and inferior vesical arteries (internal iliac)',
    innervation: 'Pelvic splanchnic nerves (S2–S4) detrusor contraction; hypogastric (T11–L2) storage',
    functionSummary: 'Distensible muscular reservoir storing urine until coordinated micturition.',
    clinicalPearl: 'A suprapubic catheter can be placed directly above the pubic symphysis into a distended bladder without entering the peritoneum.',
  },
  thyroid: {
    latin: 'Glandula thyroidea',
    region: 'Anterior neck (C5–T1)',
    bloodSupply: 'Superior thyroid artery (ECA) and inferior thyroid artery (thyrocervical trunk)',
    innervation: 'Cervical sympathetic ganglia (vasomotor); closely related to recurrent laryngeal nerves',
    functionSummary: 'Synthesizes T3/T4 to regulate basal metabolic rate and calcitonin for calcium homeostasis.',
    clinicalPearl: 'During thyroidectomy, ligating the inferior thyroid artery risks injuring the adjacent recurrent laryngeal nerve.',
  },
  femur: {
    latin: 'Os femoris',
    region: 'Thigh (lower limb)',
    bloodSupply: 'Medial and lateral femoral circumflex arteries; nutrient branches of profunda femoris',
    innervation: 'Articular branches of femoral, obturator, and sciatic nerves (Hilton law)',
    functionSummary: 'Longest load-bearing bone linking hip (acetabulum) to knee (tibia/patella).',
    clinicalPearl: 'Displaced intracapsular femoral neck fractures jeopardize medial femoral circumflex retinacular vessels, risking avascular necrosis.',
  },
  humerus: {
    latin: 'Humerus',
    region: 'Arm (upper limb)',
    bloodSupply: 'Anterior/posterior circumflex humeral and profunda brachii arteries',
    innervation: 'Axillary, radial, and ulnar nerve relationships along surgical neck, spiral groove, and medial epicondyle',
    functionSummary: 'Articulates proximally at the glenohumeral joint and distally with the radius and ulna.',
    clinicalPearl: 'Midshaft humeral fractures injure the radial nerve in the spiral groove, causing wrist drop.',
  },
  clavicle: {
    latin: 'Clavicula',
    region: 'Shoulder girdle',
    bloodSupply: 'Suprascapular and thoracoacromial periosteal vessels',
    innervation: 'Supraclavicular nerves (C3–C4)',
    functionSummary: 'S-shaped strut linking the sternum to the acromion and transmitting upper-limb forces to the axial skeleton.',
    clinicalPearl: 'Most frequently fractured bone; middle-third fractures can threaten the underlying subclavian vessels and brachial plexus.',
  },
  tibia: {
    latin: 'Tibia',
    region: 'Anterior leg',
    bloodSupply: 'Nutrient artery from posterior tibial artery; sparse anteromedial soft-tissue coverage',
    innervation: 'Articular and periosteal branches of tibial and deep fibular nerves',
    functionSummary: 'Primary weight-bearing bone of the lower leg connecting knee to ankle.',
    clinicalPearl: 'Tibial shaft fractures carry high risk of anterior compartment syndrome (deep fibular nerve & anterior tibial artery).',
  },
};

/** Named structures that share an entry under a different heading. */
const DOSSIER_ALIASES: [RegExp, string][] = [
  [/^(common|internal|external) carotid artery$/, 'carotid'],
  [/^(ascending aorta|arch of aorta|descending aorta|descending thoracic aorta|thoracic aorta|abdominal aorta)$/, 'aorta'],
  [/^(superior|inferior) branch of (left |right )?oculomotor nerve$/, 'oculomotor nerve'],
];

const dossierKey = (name: string) => name.toLowerCase().trim().replace(/^(left|right) /, '');

/** The entry written for this structure alone, not one it shares with others. */
export function getOwnDossier(name: string): ClinicalDossier | null {
  const key = dossierKey(name);
  return DOSSIERS[key] ?? DOSSIERS[key.replace(/ gland$/, '')] ?? null;
}

/**
 * Matches whole structures only. A partial match would give the hypothalamus the
 * thalamus entry, or tibialis anterior the tibia entry.
 */
export function getDossier(name: string): ClinicalDossier | null {
  const direct = getOwnDossier(name);
  if (direct) return direct;
  const key = dossierKey(name);
  const alias = DOSSIER_ALIASES.find(([pattern]) => pattern.test(key));
  return alias ? DOSSIERS[alias[1]] : null;
}

export interface SpatialNeighbor {
  part: Part;
  distanceCm: number;
}

export function findSpatialNeighbors(
  atlas: Atlas,
  selectedIds: string[],
  limit = 6
): SpatialNeighbor[] {
  if (selectedIds.length === 0) return [];
  const selectedSet = new Set(selectedIds);
  const selectedParts = atlas.parts.filter(p => selectedSet.has(p.id));
  if (selectedParts.length === 0) return [];

  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const p of selectedParts) {
    cx += (p.bounds[0][0] + p.bounds[1][0]) * 0.5;
    cy += (p.bounds[0][1] + p.bounds[1][1]) * 0.5;
    cz += (p.bounds[0][2] + p.bounds[1][2]) * 0.5;
  }
  cx /= selectedParts.length;
  cy /= selectedParts.length;
  cz /= selectedParts.length;

  const seenNames = new Set(selectedParts.map(p => p.name.toLowerCase()));
  const scored: SpatialNeighbor[] = [];

  for (const p of atlas.parts) {
    if (selectedSet.has(p.id) || p.system === 'integumentary') continue;
    const lower = p.name.toLowerCase();
    if (seenNames.has(lower)) continue;
    const px = (p.bounds[0][0] + p.bounds[1][0]) * 0.5;
    const py = (p.bounds[0][1] + p.bounds[1][1]) * 0.5;
    const pz = (p.bounds[0][2] + p.bounds[1][2]) * 0.5;
    const dist = Math.hypot(px - cx, py - cy, pz - cz);
    scored.push({part: p, distanceCm: Math.round(dist * 1000) / 10});
  }

  scored.sort((a, b) => a.distanceCm - b.distanceCm);
  const unique: SpatialNeighbor[] = [];
  for (const item of scored) {
    const lower = item.part.name.toLowerCase();
    if (seenNames.has(lower)) continue;
    seenNames.add(lower);
    unique.push(item);
    if (unique.length >= limit) break;
  }
  return unique;
}
