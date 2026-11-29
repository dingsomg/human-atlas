import type {Atlas, Part, SystemId} from './anatomy';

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
    clinicalPearl: 'Lesions produce ipsilateral ataxia (double-crossed pathway) and cerebellar cognitive affective syndrome.',
  },
  brainstem: {
    latin: 'Truncus encephali',
    region: 'Posterior cranial fossa',
    bloodSupply: 'Paramedian and circumferential branches of vertebral and basilar arteries',
    innervation: 'Contains cranial nerve nuclei III–XII and ascending reticular activating system',
    functionSummary: 'Conduit for all ascending/descending long tracts and central control of breathing, heart rate, and consciousness.',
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
  'optic nerve': {
    latin: 'Nervus opticus (CN II)',
    region: 'Orbit & middle cranial fossa',
    bloodSupply: 'Central retinal artery and pial branches of the ophthalmic artery',
    innervation: 'Special somatic afferent (retinal ganglion cell axons, myelinated by oligodendrocytes)',
    functionSummary: 'Conveys visual information from the retina to the optic chiasm and lateral geniculate nucleus.',
    clinicalPearl: 'Because CN II is a CNS tract myelinated by oligodendrocytes, optic neuritis is a frequent first presentation of multiple sclerosis.',
  },
  'vagus nerve': {
    latin: 'Nervus vagus (CN X)',
    region: 'Cranial, cervical, thoracic, and abdominal cavities',
    bloodSupply: 'Vasa nervorum from posterior inferior cerebellar and cervical arterial branches',
    innervation: 'Nucleus ambiguus, dorsal motor nucleus of vagus, nucleus tractus solitarius',
    functionSummary: 'Provides primary parasympathetic outflow to thoracic/abdominal viscera plus laryngeal/pharyngeal motor control.',
    clinicalPearl: 'Recurrent laryngeal nerve injury causes hoarseness; left nerve loops under the aortic arch and is vulnerable to mediastinal masses.',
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
  trachea: {
    latin: 'Trachea',
    region: 'Neck and superior mediastinum (C6–T4/T5)',
    bloodSupply: 'Inferior thyroid and bronchial arteries',
    innervation: 'Recurrent laryngeal nerve (CN X) and sympathetic trunks',
    functionSummary: 'C-shaped hyaline cartilage rings maintain airway patency down to the carina.',
    clinicalPearl: 'The right main bronchus is wider, shorter, and more vertical than the left, making right-sided aspiration more common.',
  },
  diaphragm: {
    latin: 'Diaphragma',
    region: 'Thoracoabdominal boundary',
    bloodSupply: 'Pericardiacophrenic, musculophrenic, and inferior phrenic arteries',
    innervation: 'Phrenic nerves (C3, C4, C5) motor & central sensory; lower intercostal nerves peripheral sensory',
    functionSummary: 'Primary inspiratory muscle; contraction flattens the dome and creates negative intrathoracic pressure.',
    clinicalPearl: 'Diaphragmatic irritation can cause referred pain to the ipsilateral shoulder (Kehr sign) via shared C3–C5 dermatomes.',
  },
  liver: {
    latin: 'Hepar',
    region: 'Right upper quadrant (subdiaphragmatic)',
    bloodSupply: 'Dual: ~75% hepatic portal vein (nutrient-rich) + ~25% proper hepatic artery (oxygen-rich)',
    innervation: 'Hepatic plexus (sympathetic celiac ganglion + parasympathetic CN X)',
    functionSummary: 'Metabolic hub for detoxification, bile synthesis, plasma protein production, and glucose homeostasis.',
    clinicalPearl: 'Portal hypertension opens portosystemic shunts (esophageal varices, caput medusae, hemorrhoids).',
  },
  stomach: {
    latin: 'Gaster',
    region: 'Left upper quadrant / epigastrium',
    bloodSupply: 'Celiac trunk branches (left/right gastric, gastroepiploic, short gastric arteries)',
    innervation: 'Vagus nerve (CN X) and celiac sympathetic plexus',
    functionSummary: 'Mechanical churning, HCl/pepsin digestion, and intrinsic factor secretion for vitamin B12 absorption.',
    clinicalPearl: 'Autoimmune parietal cell loss impairs intrinsic factor secretion, causing B12 deficiency and subacute combined degeneration of the spinal cord.',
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
  femur: {
    latin: 'Os femoris',
    region: 'Thigh (lower limb)',
    bloodSupply: 'Medial and lateral femoral circumflex arteries; nutrient branches of profunda femoris',
    innervation: 'Articular branches of femoral, obturator, and sciatic nerves (Hilton law)',
    functionSummary: 'Longest load-bearing bone linking hip (acetabulum) to knee (tibia/patella).',
    clinicalPearl: 'Displaced intracapsular femoral neck fractures jeopardize medial femoral circumflex retinacular vessels, risking avascular necrosis.',
  },
};

export function getDossier(name: string, system: SystemId): ClinicalDossier | null {
  const key = name.toLowerCase().trim();
  if (DOSSIERS[key]) return DOSSIERS[key];
  for (const [k, v] of Object.entries(DOSSIERS)) {
    if (key.includes(k)) return v;
  }
  void system;
  return null;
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
