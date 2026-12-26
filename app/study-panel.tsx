import {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Flame,
  GraduationCap,
  Play,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Target,
  Timer,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {
  DEFAULT_VISIBLE,
  EXPLANATIONS,
  SYSTEMS,
  explanation,
  type Atlas,
  type Concept,
  type SystemId,
  type View,
} from './anatomy';
import type {AnchorPoint, FocusPoint, PathwayRoute} from './anatomy';
import {getDossier, getOwnDossier} from './anatomy-dossier';
import {
  LESION_CASES,
  PATHWAYS,
  resolveClinicalTarget,
  type AnatomicalPathway,
  type LesionCase,
} from './clinical-cases';
import {LESSONS, resolveLessonStep, type LessonModule} from './lessons';
import {
  computeStudyStats,
  createCard,
  exportCardsToCsv,
  getAllCards,
  getQuizHistory,
  getStudyStreak,
  previewIntervalLabel,
  recordStudyActivity,
  saveCard,
  saveCardsBulk,
  saveQuizAttempt,
  scheduleCard,
  type QuizAttempt,
  type ReviewRating,
  type StudyCard,
} from './study-db';

export type StudyMode = 'lessons' | 'flashcards' | 'quiz' | 'clinical';

export interface StudyFocusRequest {
  selected: string[];
  visible: SystemId[];
  isolate: boolean;
  ghost?: boolean;
  view?: View;
  pathwayRoutes?: PathwayRoute[];
  lesionPoint?: AnchorPoint | null;
  focusPoint?: FocusPoint | null;
}

interface QuizQuestion {
  concept: Concept;
  system: SystemId;
  choices: Concept[];
}

const QUIZ_LABELS: Record<string, string> = {'pin-drop': 'Pin-Drop', 'visual-id': 'Visual ID', 'bell-ringer': 'OSCE 30s'};

interface Props {
  atlas: Atlas;
  /** Null while the panel is closed. It stays mounted so progress is kept. */
  mode: StudyMode | null;
  onChangeMode: (next: StudyMode) => void;
  selectedConcept: Concept | null;
  lastClickedPartId: string | null;
  clickSeq: number;
  onFocus: (req: StudyFocusRequest) => void;
  onConceal: (hidden: boolean) => void;
  onClose: () => void;
}

function getConceptSystem(atlas: Atlas, concept: Concept): SystemId {
  const firstId = concept.elements[0];
  const part = atlas.parts.find(p => p.id === firstId);
  return part?.system ?? 'skeletal';
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Catalogue groupings such as "Region of wall of heart" are not things a learner would be asked to name.
const GROUPING = /^(region|segment|cardinal segment|set|subdivision|zone|part|branch|trunk of branch) of /i;

// A description shared by several structures would make an unfair question, so those are left out.
const hasProfile = (name: string) =>
  getDossier(name) !== null ? getOwnDossier(name) !== null : EXPLANATIONS[name.toLowerCase()] !== undefined;

const capitalise = (name: string) =>
  name.charAt(0).toUpperCase() + name.slice(1).replace(/\bsegment ([ivx]+)$/, (_, n: string) => `segment ${n.toUpperCase()}`);

/** Blanks out the answer where a clinical description would give it away. */
function maskName(text: string, name: string): string {
  return name
    .replace(/^(left|right) /i, '')
    .split(/\s+/)
    .filter(w => w.length > 3 && !/^(gland|artery|vein|nerve|muscle|bone)$/i.test(w))
    .reduce((out, w) => out.replace(new RegExp(`\\b${w.slice(0, Math.max(4, w.length - 2))}\\w*`, 'gi'), '_____'), text);
}

/** Highlights a structure in place, inside a see-through skeleton, so its position can be used to name it. */
function showInContext(atlas: Atlas, elements: string[], system: SystemId): StudyFocusRequest {
  const ids = new Set(elements);
  const parts = atlas.parts.filter(p => ids.has(p.id));
  const low = [0, 1, 2].map(i => Math.min(...parts.map(p => p.bounds[0][i])));
  const high = [0, 1, 2].map(i => Math.max(...parts.map(p => p.bounds[1][i])));
  const centre = low.map((v, i) => (v + high[i]) / 2) as [number, number, number];
  const size = Math.hypot(...low.map((v, i) => high[i] - v));
  return {
    selected: elements,
    visible: [...new Set<SystemId>([system, 'skeletal'])],
    isolate: false,
    ghost: true,
    view: centre[2] < -0.05 ? 'back' : 'three-quarter',
    focusPoint: parts[0]
      ? {anchor: {part: parts[0].name, at: centre}, distance: Math.min(4, Math.max(0.8, size * 5))}
      : null,
  };
}

const WHOLE_BODY: StudyFocusRequest = {
  selected: [],
  visible: DEFAULT_VISIBLE,
  isolate: false,
  ghost: false,
  view: 'three-quarter',
};

function buildSystemDeckConcepts(
  atlas: Atlas,
  system: SystemId | 'all',
  limit = 15,
  accept: (c: Concept) => boolean = () => true
): Concept[] {
  const partMap = new Map(atlas.parts.map(p => [p.id, p]));
  const partConcepts = new Set(atlas.parts.map(p => p.conceptId));
  const partNames = new Set(atlas.parts.map(p => p.name.toLowerCase()));
  // Keep structures the model actually names, alone or as a left/right pair, not terms like "organ chamber".
  const named = (c: Concept) => {
    const name = c.name.toLowerCase();
    return (
      partConcepts.has(c.id) || partNames.has(name) || (partNames.has(`left ${name}`) && partNames.has(`right ${name}`))
    );
  };
  const eligible = atlas.concepts.filter(c => {
    if (c.elements.length === 0 || GROUPING.test(c.name) || !named(c) || !accept(c)) return false;
    if (system === 'all') return true;
    const p = partMap.get(c.elements[0]);
    return p?.system === system;
  });
  // Prefer single structures and left/right pairs over broad groupings, then mix systems evenly.
  const specific = eligible.filter(c => c.elements.length <= 2);
  const pool = specific.length >= 4 ? specific : eligible;
  const groups = new Map<SystemId, Concept[]>();
  for (const c of shuffle(pool)) {
    const sys = partMap.get(c.elements[0])?.system;
    if (sys) groups.set(sys, [...(groups.get(sys) ?? []), c]);
  }
  const picked: Concept[] = [];
  for (let i = 0; picked.length < Math.min(limit, pool.length); i++) {
    const round = [...groups.values()].flatMap(g => g[i] ?? []);
    if (round.length === 0) break;
    picked.push(...round);
  }
  return picked.slice(0, limit);
}

export default function StudyPanel({
  atlas,
  mode,
  onChangeMode,
  selectedConcept,
  lastClickedPartId,
  clickSeq,
  onFocus,
  onConceal,
  onClose,
}: Props) {
  const [activeLesson, setActiveLesson] = useState<LessonModule>(LESSONS[0]);
  const [stepIdx, setStepIdx] = useState(0);

  const [clinicalTab, setClinicalTab] = useState<'lesions' | 'pathways'>('lesions');
  const [activeLesion, setActiveLesion] = useState<LesionCase>(LESION_CASES[0]);
  const [activePathway, setActivePathway] = useState<AnatomicalPathway>(PATHWAYS[0]);
  const [pathwayStepIdx, setPathwayStepIdx] = useState(0);

  const [cards, setCards] = useState<StudyCard[]>([]);
  const [streak, setStreak] = useState(0);
  const [deckSystem, setDeckSystem] = useState<SystemId | 'all'>('all');
  const [cardStyle, setCardStyle] = useState<'visual-3d' | 'clinical-recall'>('visual-3d');
  const [flipped, setFlipped] = useState(false);

  const [quizType, setQuizType] = useState<'pin-drop' | 'visual-id' | 'bell-ringer'>('pin-drop');
  const [quizSystem, setQuizSystem] = useState<SystemId | 'all'>('all');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<QuizQuestion[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [stationSecLeft, setStationSecLeft] = useState(30);
  const [history, setHistory] = useState<QuizAttempt[]>([]);
  const [deckNotice, setDeckNotice] = useState('');
  const nextQuestionTimer = useRef(0);
  const body = useRef<HTMLDivElement>(null);
  const open = mode !== null;

  // Cards can be added from the details panel, so reload whenever the suite opens.
  useEffect(() => {
    if (!open) return;
    let active = true;
    Promise.all([getAllCards(), getStudyStreak(), getQuizHistory()]).then(
      ([loadedCards, loadedStreak, loadedHistory]) => {
        if (!active) return;
        setCards(loadedCards);
        setStreak(loadedStreak);
        setHistory(loadedHistory);
      }
    );
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(nextQuestionTimer.current), []);

  useEffect(() => {
    if (mode !== 'quiz' || questions.length === 0 || quizDone) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, questions.length, quizDone, startedAt]);

  useEffect(() => {
    if (mode !== 'quiz' || quizType !== 'bell-ringer' || questions.length === 0 || quizDone || feedback !== null) {
      return;
    }
    const id = window.setInterval(() => {
      setStationSecLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, quizType, questions, qIdx, quizDone, feedback]);

  useEffect(() => {
    if (stationSecLeft > 0 || feedback !== null || quizDone || !questions[qIdx]) return;
    advanceQuiz(false, questions[qIdx]);
  }, [stationSecLeft]);

  useEffect(() => {
    if (mode !== 'lessons') return;
    const step = activeLesson.steps[stepIdx];
    if (!step) return;
    const resolved = resolveLessonStep(atlas, step);
    onFocus({
      selected: resolved.elementIds,
      visible: step.systems,
      isolate: step.isolate,
      ghost: !step.isolate,
      view: step.view,
    });
  }, [mode, activeLesson, stepIdx, atlas]);

  useEffect(() => {
    if (mode !== 'clinical' || clinicalTab !== 'pathways') return;
    const step = activePathway.steps[pathwayStepIdx];
    if (!step) return;
    const ids = resolveClinicalTarget(atlas, step);
    onFocus({
      selected: ids,
      visible: step.systems,
      isolate: false,
      ghost: true,
      view: step.view,
      pathwayRoutes: activePathway.routes,
      focusPoint: {anchor: step.anchor, distance: step.distance},
    });
  }, [mode, clinicalTab, activePathway, pathwayStepIdx, atlas]);

  useEffect(() => {
    if (mode !== 'clinical' || clinicalTab !== 'lesions') return;
    onFocus({
      selected: resolveClinicalTarget(atlas, activeLesion),
      visible: activeLesion.systems,
      isolate: false,
      ghost: true,
      view: activeLesion.view,
      lesionPoint: activeLesion.anchor,
      focusPoint: {anchor: activeLesion.anchor, distance: activeLesion.distance},
    });
  }, [mode, clinicalTab, activeLesion, atlas]);

  // Show the current exam question, including after returning from another tab.
  useEffect(() => {
    const q = questions[qIdx];
    if (mode !== 'quiz' || quizDone || !q) return;
    onFocus(
      quizType === 'pin-drop'
        ? {
            // Isolating the whole system zooms to it, so small ones like the eyes are big enough to click.
            ...WHOLE_BODY,
            selected: atlas.parts.filter(p => p.system === q.system).map(p => p.id),
            visible: [q.system],
            isolate: true,
            view: 'front',
          }
        : showInContext(atlas, q.concept.elements, q.system)
    );
  }, [mode, questions, qIdx, quizDone]);

  useEffect(() => {
    body.current?.scrollTo({top: 0});
  }, [mode, clinicalTab, activeLesion, activePathway, pathwayStepIdx, activeLesson, stepIdx, qIdx]);

  const stats = useMemo(() => computeStudyStats(cards), [cards]);

  const dueQueue = useMemo(() => {
    const now = Date.now();
    return cards
      .filter(c => (deckSystem === 'all' || c.system === deckSystem) && c.due <= now)
      .filter(c => cardStyle === 'visual-3d' || hasProfile(c.name))
      .sort((a, b) => a.due - b.due);
  }, [cards, deckSystem, cardStyle]);

  const currentCard = dueQueue[0] ?? null;

  // Nothing to study yet: clear whatever the previous tab left highlighted.
  const idle = (mode === 'quiz' && questions.length === 0) || (mode === 'flashcards' && currentCard === null);
  useEffect(() => {
    if (idle) onFocus(WHOLE_BODY);
  }, [idle, mode]);

  useEffect(() => {
    if (mode !== 'flashcards' || !currentCard) return;
    setFlipped(false);
    // A recall card stays on the whole body until it is revealed.
    onFocus(cardStyle === 'visual-3d' ? showInContext(atlas, currentCard.elements, currentCard.system) : WHOLE_BODY);
  }, [mode, currentCard?.id, cardStyle]);

  const handleSeedDeck = async (sys: SystemId | 'all') => {
    const existingIds = new Set(cards.map(c => c.conceptId));
    const recall = cardStyle === 'clinical-recall';
    const newCards = buildSystemDeckConcepts(
      atlas,
      sys,
      12,
      c => !existingIds.has(c.id) && (!recall || hasProfile(c.name))
    ).map(c => createCard(c.id, c.name, getConceptSystem(atlas, c), c.elements));
    setDeckNotice(
      newCards.length === 0
        ? recall
          ? 'No more structures with a clinical profile in this system. Try All Systems or 3D Visual ID.'
          : 'Every structure in this system is already in your deck.'
        : ''
    );
    if (newCards.length === 0) return;
    await saveCardsBulk(newCards);
    setCards(await getAllCards());
  };

  const handleExportAnkiCsv = () => {
    if (cards.length === 0) return;
    const csv = exportCardsToCsv(cards);
    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `human-atlas-anki-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSelectedCard = async () => {
    if (!selectedConcept) return;
    const card = createCard(
      selectedConcept.id,
      selectedConcept.name,
      getConceptSystem(atlas, selectedConcept),
      selectedConcept.elements
    );
    await saveCard(card);
    setCards(await getAllCards());
  };

  const handleRevealCard = () => {
    setFlipped(true);
    if (currentCard && cardStyle === 'clinical-recall') {
      onFocus(showInContext(atlas, currentCard.elements, currentCard.system));
    }
  };

  const handleRateCard = async (rating: ReviewRating) => {
    if (!currentCard) return;
    const updated = scheduleCard(currentCard, rating);
    await saveCard(updated);
    await recordStudyActivity();
    const [refreshed, newStreak] = await Promise.all([getAllCards(), getStudyStreak()]);
    setCards(refreshed);
    setStreak(newStreak);
    setFlipped(false);
  };

  const startQuiz = () => {
    window.clearTimeout(nextQuestionTimer.current);
    const pool = buildSystemDeckConcepts(atlas, quizSystem, 40);
    const shuffled = shuffle(pool);
    const picked = shuffled.slice(0, Math.min(8, shuffled.length));
    const qs: QuizQuestion[] = picked.map(concept => {
      const system = getConceptSystem(atlas, concept);
      const own = new Set(concept.elements);
      // Wrong answers come from the same system and never share a piece with the right one.
      const used = new Set([concept.name.toLowerCase()]);
      const distractors: Concept[] = [];
      for (const c of [...buildSystemDeckConcepts(atlas, system, 24), ...shuffled]) {
        const name = c.name.toLowerCase();
        if (distractors.length === 3) break;
        if (used.has(name) || c.elements.some(id => own.has(id))) continue;
        used.add(name);
        distractors.push(c);
      }
      return {concept, system, choices: shuffle([concept, ...distractors])};
    });
    setQuestions(qs);
    setQIdx(0);
    setScore(0);
    setMissed([]);
    setFeedback(null);
    setQuizDone(false);
    setStartedAt(Date.now());
    setElapsedSec(0);
    setStationSecLeft(30);
  };

  const advanceQuiz = (wasCorrect: boolean, currentQ: QuizQuestion) => {
    const nextScore = wasCorrect ? score + 1 : score;
    const nextMissed = wasCorrect ? missed : [...missed, currentQ];
    setScore(nextScore);
    setMissed(nextMissed);
    setFeedback(wasCorrect ? 'correct' : 'wrong');

    if (!wasCorrect) {
      onFocus(showInContext(atlas, currentQ.concept.elements, currentQ.system));
    }

    nextQuestionTimer.current = window.setTimeout(() => {
      const nextIdx = qIdx + 1;
      if (nextIdx >= questions.length) {
        setQuizDone(true);
        const durationSec = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));
        const attempt: QuizAttempt = {
          id: `quiz:${Date.now()}`,
          timestamp: Date.now(),
          mode: quizType,
          system: quizSystem,
          score: nextScore,
          total: questions.length,
          durationSec,
          missedIds: nextMissed.map(m => m.concept.id),
        };
        saveQuizAttempt(attempt).then(() => getQuizHistory().then(setHistory));
        return;
      }
      setQIdx(nextIdx);
      setFeedback(null);
      setStationSecLeft(30);
    }, wasCorrect ? 950 : 2600);
  };

  useEffect(() => {
    if (
      mode !== 'quiz' ||
      quizType !== 'pin-drop' ||
      quizDone ||
      feedback !== null ||
      !lastClickedPartId ||
      clickSeq === 0
    ) {
      return;
    }
    const currentQ = questions[qIdx];
    if (!currentQ) return;
    const isHit = currentQ.concept.elements.includes(lastClickedPartId);
    advanceQuiz(isHit, currentQ);
  }, [clickSeq]);

  const currentStep = activeLesson.steps[stepIdx];
  const currentQuestion = questions[qIdx];
  const currentCardDossier = currentCard ? getDossier(currentCard.name) : null;
  const heatmapEntries = Object.entries(stats.bySystem).filter(([, v]) => v.total > 0);
  const currentPathStep = activePathway.steps[pathwayStepIdx];

  const endQuiz = () => {
    window.clearTimeout(nextQuestionTimer.current);
    setQuestions([]);
    setFeedback(null);
  };

  const testing =
    (mode === 'quiz' && questions.length > 0 && !quizDone && feedback === null) ||
    (mode === 'flashcards' && currentCard !== null && !flipped);
  useEffect(() => {
    onConceal(testing);
  }, [testing]);

  const lessonIdx = LESSONS.indexOf(activeLesson);
  const pathwayIdx = PATHWAYS.indexOf(activePathway);
  const caseIdx = LESION_CASES.indexOf(activeLesion);
  const lastStep = stepIdx >= activeLesson.steps.length - 1;
  const lastStation = pathwayStepIdx >= activePathway.steps.length - 1;
  const pickLesson = (l: LessonModule) => {
    setActiveLesson(l);
    setStepIdx(0);
  };
  const pickPathway = (p: AnatomicalPathway) => {
    setActivePathway(p);
    setPathwayStepIdx(0);
  };
  const nav =
    mode === 'lessons'
      ? {
          back: stepIdx > 0 ? () => setStepIdx(stepIdx - 1) : null,
          next: !lastStep
            ? () => setStepIdx(stepIdx + 1)
            : LESSONS[lessonIdx + 1]
              ? () => pickLesson(LESSONS[lessonIdx + 1])
              : null,
          label: lastStep && LESSONS[lessonIdx + 1] ? 'Next lesson' : 'Next',
        }
      : mode === 'clinical' && clinicalTab === 'pathways'
        ? {
            back: pathwayStepIdx > 0 ? () => setPathwayStepIdx(pathwayStepIdx - 1) : null,
            next: !lastStation
              ? () => setPathwayStepIdx(pathwayStepIdx + 1)
              : PATHWAYS[pathwayIdx + 1]
                ? () => pickPathway(PATHWAYS[pathwayIdx + 1])
                : null,
            label: lastStation && PATHWAYS[pathwayIdx + 1] ? 'Next pathway' : 'Next',
          }
        : mode === 'clinical'
          ? {
              back: caseIdx > 0 ? () => setActiveLesion(LESION_CASES[caseIdx - 1]) : null,
              next: LESION_CASES[caseIdx + 1] ? () => setActiveLesion(LESION_CASES[caseIdx + 1]) : null,
              label: 'Next case',
            }
          : null;

  if (!mode) return null;

  return (
    <aside
      className="study-panel glass"
      aria-label="Study suite"
    >
      <div className="study-header">
        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
          <GraduationCap size={17} />
          <strong style={{fontSize: 14, letterSpacing: '0.01em'}}>Study Studio</strong>
        </div>
        <Button variant="ghost" className="icon-button" onClick={onClose} aria-label="Close study panel">
          <X size={16} />
        </Button>
      </div>

      <div className="study-tabs" role="tablist" aria-label="Study modes">
        {([
          ['lessons', 'Lessons', BookOpen],
          ['clinical', 'Clinical', Stethoscope],
          ['flashcards', 'Cards', GraduationCap],
          ['quiz', 'Exam', Target],
        ] as const).map(([id, label, Icon]) => (
          <Button
            key={id}
            role="tab"
            aria-selected={mode === id}
            size="sm"
            variant={mode === id ? 'default' : 'ghost'}
            onClick={() => onChangeMode(id)}
          >
            <Icon size={13} /> {label}
          </Button>
        ))}
      </div>

      <div className="study-body" ref={body}>
        {mode === 'clinical' && (
          <>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6}}>
              <Button
                size="sm"
                variant={clinicalTab === 'lesions' ? 'default' : 'outline'}
                onClick={() => setClinicalTab('lesions')}
              >
                Lesion Simulator
              </Button>
              <Button size="sm" variant={clinicalTab === 'pathways' ? 'default' : 'outline'} onClick={() => setClinicalTab('pathways')}>
                Pathway Tracer
              </Button>
            </div>

            {clinicalTab === 'lesions' ? (
              <>
                <select
                  aria-label="Clinical case"
                  className="study-select"
                  value={activeLesion.id}
                  onChange={e => setActiveLesion(LESION_CASES.find(c => c.id === e.target.value) ?? activeLesion)}
                >
                  {LESION_CASES.map((c, i) => (
                    <option key={c.id} value={c.id}>
                      {i + 1}. {c.title}
                    </option>
                  ))}
                </select>
                <article className="study-card">
                  <span className="study-meta">
                    Case {caseIdx + 1} of {LESION_CASES.length}
                  </span>
                  <h3>{activeLesion.title}</h3>
                  <p>{activeLesion.presentation}</p>
                  <div className="study-callout">
                    <div className="study-callout-label">{activeLesion.localization}</div>
                    <p>{activeLesion.mechanism}</p>
                  </div>
                  {activeLesion.modelNote && <p className="study-note">Model note: {activeLesion.modelNote}</p>}
                </article>
              </>
            ) : (
              <>
                <select
                  aria-label="Pathway"
                  className="study-select"
                  value={activePathway.id}
                  onChange={e => pickPathway(PATHWAYS.find(p => p.id === e.target.value) ?? activePathway)}
                >
                  {PATHWAYS.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.category}: {p.name}
                    </option>
                  ))}
                </select>
                {currentPathStep && (
                  <article className="study-card">
                    <span className="study-meta">
                      Station {pathwayStepIdx + 1} of {activePathway.steps.length}
                    </span>
                    <h3>{currentPathStep.title}</h3>
                    <p>{currentPathStep.note}</p>
                    {currentPathStep.modelNote && <p className="study-note">Model note: {currentPathStep.modelNote}</p>}
                  </article>
                )}
              </>
            )}
          </>
        )}

        {mode === 'lessons' && (
          <>
            <select
              aria-label="Lesson"
              className="study-select"
              value={activeLesson.id}
              onChange={e => pickLesson(LESSONS.find(l => l.id === e.target.value) ?? activeLesson)}
            >
              {LESSONS.map(l => (
                <option key={l.id} value={l.id}>
                  {l.category}
                </option>
              ))}
            </select>
            {stepIdx === 0 && (
              <div className="study-intro">
                <strong>{activeLesson.title}</strong>
                <p>{activeLesson.description}</p>
              </div>
            )}
            {currentStep && (
              <article className="study-card">
                <span className="study-meta">
                  Step {stepIdx + 1} of {activeLesson.steps.length} · {activeLesson.durationMin} min lesson
                </span>
                <h3>{currentStep.title}</h3>
                <p>{currentStep.summary}</p>
                <div className="study-callout">
                  <div className="study-callout-label">Clinical correlation</div>
                  <p>{currentStep.clinicalRelevance}</p>
                </div>
              </article>
            )}
          </>
        )}

        {mode === 'flashcards' && (
          <>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6}}>
              <div className="study-surface" style={{padding: 8, borderRadius: 10, textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700}}>{stats.dueCount}</div>
                <div style={{fontSize: 11.5, opacity: 0.85}}>Due</div>
              </div>
              <div className="study-surface" style={{padding: 8, borderRadius: 10, textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3}}>
                  <Flame size={13} /> {streak}
                </div>
                <div style={{fontSize: 11.5, opacity: 0.85}}>Streak</div>
              </div>
              <div className="study-surface" style={{padding: 8, borderRadius: 10, textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700}}>{stats.totalReviews > 0 ? `${stats.retentionRate}%` : '–'}</div>
                <div style={{fontSize: 11.5, opacity: 0.85}}>Retention</div>
              </div>
              <div className="study-surface" style={{padding: 8, borderRadius: 10, textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700}}>{stats.masteredCount}</div>
                <div style={{fontSize: 11.5, opacity: 0.85}}>Mastered</div>
              </div>
            </div>

            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6}}>
              <Button size="sm" variant={cardStyle === 'visual-3d' ? 'default' : 'outline'} onClick={() => setCardStyle('visual-3d')}>
                3D Visual ID
              </Button>
              <Button size="sm" variant={cardStyle === 'clinical-recall' ? 'default' : 'outline'} onClick={() => setCardStyle('clinical-recall')}>
                Clinical Recall
              </Button>
            </div>

            <div style={{display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap'}}>
              <select
                aria-label="Filter flashcard system"
                className="study-select"
                style={{flex: 1}}
                value={deckSystem}
                onChange={e => {
                  setDeckSystem(e.target.value as SystemId | 'all');
                  setDeckNotice('');
                }}
              >
                <option value="all">All Systems ({cards.length})</option>
                {SYSTEMS.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({stats.bySystem[s.id]?.total ?? 0})
                  </option>
                ))}
              </select>
              <Button size="sm" variant="outline" onClick={() => handleSeedDeck(deckSystem)}>
                <Sparkles size={14} /> +12
              </Button>
              <Button size="sm" variant="outline" disabled={cards.length === 0} onClick={handleExportAnkiCsv} title="Export deck to Anki CSV">
                <Download size={14} /> Anki
              </Button>
            </div>

            {deckNotice && <p className="study-note" role="status">{deckNotice}</p>}

            {selectedConcept && !cards.some(c => c.conceptId === selectedConcept.id) && (
              <Button size="sm" variant="outline" className="study-wrap" onClick={handleAddSelectedCard}>
                + Add {selectedConcept.name} to deck
              </Button>
            )}

            {currentCard ? (
              <div className="study-surface-strong" style={{padding: 14, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <Badge variant="secondary">{cardStyle === 'visual-3d' ? '3D Visual ID' : 'Clinical Recall'}</Badge>
                  <span style={{fontSize: 11.5, opacity: 0.78}}>{dueQueue.length} due</span>
                </div>

                {cardStyle === 'visual-3d' ? (
                  <p style={{fontSize: 13.5, fontWeight: 600}}>
                    Name the structure highlighted on the 3D body.
                  </p>
                ) : (
                  <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                    <div style={{fontSize: 12, opacity: 0.78}}>Which structure matches this functional/clinical profile?</div>
                    <p style={{fontSize: 13, lineHeight: 1.5}}>
                      {maskName(
                        currentCardDossier
                          ? `${currentCardDossier.functionSummary} ${currentCardDossier.clinicalPearl}`
                          : explanation(currentCard.name, currentCard.system),
                        currentCard.name
                      )}
                    </p>
                  </div>
                )}

                {!flipped ? (
                  <Button onClick={handleRevealCard}>Reveal Answer & 3D Target</Button>
                ) : (
                  <>
                    <div className="study-callout">
                      <div style={{fontSize: 16, fontWeight: 700, marginBottom: 2}}>{capitalise(currentCard.name)}</div>
                      {currentCardDossier && (
                        <div style={{fontSize: 12, fontStyle: 'italic', opacity: 0.85, marginBottom: 4}}>
                          {currentCardDossier.latin} · {currentCardDossier.region}
                        </div>
                      )}
                      <div style={{fontSize: 11.5, opacity: 0.75, marginBottom: 6}}>
                        {currentCard.conceptId} · {SYSTEMS.find(s => s.id === currentCard.system)?.name}
                      </div>
                      <p style={{fontSize: 12.5, lineHeight: 1.45}}>
                        {currentCardDossier?.clinicalPearl ?? explanation(currentCard.name, currentCard.system)}
                      </p>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6}}>
                      {([
                        [1, 'Again', 'outline'],
                        [2, 'Hard', 'outline'],
                        [3, 'Good', 'default'],
                        [4, 'Easy', 'secondary'],
                      ] as const).map(([rating, label, variant]) => (
                        <Button
                          key={rating}
                          size="sm"
                          variant={variant}
                          onClick={() => handleRateCard(rating)}
                          style={{display: 'flex', flexDirection: 'column', height: 'auto', padding: '6px 4px', gap: 2}}
                        >
                          <span style={{fontSize: 12}}>{label}</span>
                          <span style={{fontSize: 11, opacity: 0.85}}>{previewIntervalLabel(currentCard, rating)}</span>
                        </Button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="study-surface" style={{padding: 16, borderRadius: 12, textAlign: 'center'}}>
                <p style={{fontSize: 13, marginBottom: 10}}>
                  {cards.length === 0
                    ? 'Generate 12 cards from any system to start spaced-repetition review.'
                    : cardStyle === 'clinical-recall'
                      ? 'No clinical recall cards are due. Add more structures that have a clinical profile.'
                      : 'All due cards reviewed for this system.'}
                </p>
                <Button size="sm" onClick={() => handleSeedDeck(deckSystem)}>
                  <Sparkles size={14} /> Generate Deck Cards
                </Button>
              </div>
            )}

            {heatmapEntries.length > 0 && (
              <div className="study-surface" style={{padding: 12, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 7}}>
                <div style={{fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.78}}>
                  System Mastery Heatmap
                </div>
                {heatmapEntries.map(([sysId, data]) => {
                  const sys = SYSTEMS.find(s => s.id === sysId);
                  const pct = Math.round((data.mastered / Math.max(1, data.total)) * 100);
                  return (
                    <div key={sysId} style={{display: 'flex', flexDirection: 'column', gap: 3}}>
                      <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 11.5}}>
                        <span>{sys?.name ?? sysId}</span>
                        <span>
                          {data.mastered}/{data.total} ({pct}%)
                        </span>
                      </div>
                      <div style={{height: 6, borderRadius: 999, background: 'rgba(148,163,184,0.2)', overflow: 'hidden'}}>
                        <div style={{height: '100%', width: `${pct}%`, background: sys?.color ?? '#38bdf8'}} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {mode === 'quiz' && (
          <>
            {questions.length === 0 || quizDone ? (
              <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                {quizDone && (
                  <div className="study-surface-strong" style={{padding: 14, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                      <Trophy size={18} />
                      <strong>
                        Score: {score} / {questions.length} ({Math.round((score / Math.max(1, questions.length)) * 100)}%)
                      </strong>
                    </div>
                    <div style={{fontSize: 12, opacity: 0.78}}>Completed in {elapsedSec}s</div>
                    {missed.length > 0 && (
                      <div style={{display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6}}>
                        <div style={{fontSize: 12, fontWeight: 600}}>Review the ones you missed:</div>
                        {missed.map(m => (
                          <Button
                            key={m.concept.id}
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              onFocus(showInContext(atlas, m.concept.elements, m.system))
                            }
                          >
                            {capitalise(m.concept.name)}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="study-surface-strong" style={{padding: 14, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 10}}>
                  <div style={{fontSize: 12.5, fontWeight: 600}}>Exam Mode</div>
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6}}>
                    <Button size="sm" variant={quizType === 'pin-drop' ? 'default' : 'outline'} onClick={() => setQuizType('pin-drop')}>
                      Pin-Drop
                    </Button>
                    <Button size="sm" variant={quizType === 'visual-id' ? 'default' : 'outline'} onClick={() => setQuizType('visual-id')}>
                      Visual ID
                    </Button>
                    <Button size="sm" variant={quizType === 'bell-ringer' ? 'default' : 'outline'} onClick={() => setQuizType('bell-ringer')}>
                      OSCE 30s
                    </Button>
                  </div>

                  <div style={{fontSize: 12.5, fontWeight: 600}}>System Scope</div>
                  <select
                    aria-label="Quiz system"
                    className="study-select"
                    value={quizSystem}
                    onChange={e => setQuizSystem(e.target.value as SystemId | 'all')}
                  >
                    <option value="all">All Systems</option>
                    {SYSTEMS.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <Button onClick={startQuiz}>
                    <Play size={15} /> Start 8-Station {quizType === 'bell-ringer' ? 'OSCE Bell-Ringer' : 'Practical Exam'}
                  </Button>
                </div>

                {history.length > 0 && (
                  <div className="study-surface" style={{padding: 12, borderRadius: 12}}>
                    <div style={{fontSize: 12, fontWeight: 600, marginBottom: 6}}>Recent Attempts</div>
                    {history.slice(0, 4).map(h => (
                      <div
                        key={h.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          padding: '3px 0',
                          borderBottom: '1px solid rgba(148,163,184,0.18)',
                        }}
                      >
                        <span>
                          {QUIZ_LABELS[h.mode] ?? h.mode} · {SYSTEMS.find(x => x.id === h.system)?.name ?? 'All systems'}
                        </span>
                        <strong>
                          {h.score}/{h.total} ({h.durationSec}s)
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              currentQuestion && (
                <div className="study-surface-strong" style={{padding: 14, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 12}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <Badge variant="secondary">
                      {quizType === 'bell-ringer' ? `Station ${qIdx + 1} / ${questions.length}` : `Q ${qIdx + 1} / ${questions.length}`}
                    </Badge>
                    <span style={{fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, color: quizType === 'bell-ringer' && stationSecLeft <= 8 ? 'var(--danger)' : undefined, fontWeight: quizType === 'bell-ringer' ? 700 : 500}}>
                      {quizType === 'bell-ringer' ? <><Timer size={13} /> {stationSecLeft}s left</> : <><Clock size={13} /> {elapsedSec}s</>} · Score {score}
                    </span>
                  </div>

                  {quizType === 'pin-drop' ? (
                    <>
                      <div style={{fontSize: 13, opacity: 0.82}}>Click this structure directly on the 3D body:</div>
                      <div style={{fontSize: 17, fontWeight: 700}}>{capitalise(currentQuestion.concept.name)}</div>
                      <div style={{fontSize: 13, opacity: 0.82}}>Drag to turn the body. Scroll or pinch to zoom in.</div>
                    </>
                  ) : (
                    <>
                      <div style={{fontSize: 13.5, fontWeight: 600}}>
                        {quizType === 'bell-ringer'
                          ? 'Name the highlighted structure before time runs out.'
                          : 'Which structure is highlighted on the body?'}
                      </div>
                      <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                        {currentQuestion.choices.map(ch => (
                          <Button
                            key={ch.id}
                            variant="outline"
                            disabled={feedback !== null}
                            onClick={() => advanceQuiz(ch.id === currentQuestion.concept.id, currentQuestion)}
                            className="study-wrap study-choice"
                            data-result={feedback && ch.id === currentQuestion.concept.id ? 'answer' : undefined}
                          >
                            {capitalise(ch.name)}
                          </Button>
                        ))}
                      </div>
                    </>
                  )}

                  {feedback && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: 10,
                        borderRadius: 10,
                        background:
                          feedback === 'correct'
                            ? 'rgba(16,185,129,0.2)'
                            : 'rgba(239,68,68,0.2)',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {feedback === 'correct' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      {feedback === 'correct' ? 'Correct' : `This is the ${currentQuestion.concept.name.toLowerCase()}`}
                    </div>
                  )}

                  <Button variant="ghost" size="sm" onClick={endQuiz}>
                    <RotateCcw size={14} /> End Exam
                  </Button>
                </div>
              )
            )}
          </>
        )}
      </div>

      {nav && (
        <div className="study-nav">
          <Button variant="outline" disabled={!nav.back} onClick={() => nav.back?.()}>
            <ChevronLeft size={16} /> Previous
          </Button>
          <Button disabled={!nav.next} onClick={() => nav.next?.()}>
            {nav.label} <ChevronRight size={16} />
          </Button>
        </div>
      )}
    </aside>
  );
}
