import {useEffect, useMemo, useState} from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {
  SYSTEMS,
  explanation,
  type Atlas,
  type Concept,
  type SystemId,
  type View,
} from './anatomy';
import {LESSONS, resolveLessonStep, type LessonModule} from './lessons';
import {
  computeStudyStats,
  createCard,
  getAllCards,
  getQuizHistory,
  getStudyStreak,
  recordStudyActivity,
  saveCard,
  saveCardsBulk,
  saveQuizAttempt,
  scheduleCard,
  type QuizAttempt,
  type ReviewRating,
  type StudyCard,
} from './study-db';

export type StudyMode = 'lessons' | 'flashcards' | 'quiz';

export interface StudyFocusRequest {
  selected: string[];
  visible: SystemId[];
  isolate: boolean;
  ghost?: boolean;
  view?: View;
}

interface QuizQuestion {
  concept: Concept;
  system: SystemId;
  choices: Concept[];
}

interface Props {
  atlas: Atlas;
  mode: StudyMode;
  selectedConcept: Concept | null;
  selectedSystem: SystemId | null;
  lastClickedPartId: string | null;
  clickSeq: number;
  onFocus: (req: StudyFocusRequest) => void;
  onClose: () => void;
}

function getConceptSystem(atlas: Atlas, concept: Concept): SystemId {
  const firstId = concept.elements[0];
  const part = atlas.parts.find(p => p.id === firstId);
  return part?.system ?? 'skeletal';
}

function buildSystemDeckConcepts(atlas: Atlas, system: SystemId | 'all', limit = 15): Concept[] {
  const partMap = new Map(atlas.parts.map(p => [p.id, p]));
  const eligible = atlas.concepts.filter(c => {
    if (c.elements.length === 0) return false;
    if (system === 'all') return true;
    const p = partMap.get(c.elements[0]);
    return p?.system === system;
  });
  return eligible.slice(0, limit);
}

export default function StudyPanel({
  atlas,
  mode,
  selectedConcept,
  selectedSystem,
  lastClickedPartId,
  clickSeq,
  onFocus,
  onClose,
}: Props) {
  // Lessons state
  const [activeLesson, setActiveLesson] = useState<LessonModule>(LESSONS[0]);
  const [stepIdx, setStepIdx] = useState(0);

  // Flashcards state
  const [cards, setCards] = useState<StudyCard[]>([]);
  const [streak, setStreak] = useState(0);
  const [deckSystem, setDeckSystem] = useState<SystemId | 'all'>('all');
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizType, setQuizType] = useState<'pin-drop' | 'visual-id'>('pin-drop');
  const [quizSystem, setQuizSystem] = useState<SystemId | 'all'>('nervous');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [missed, setMissed] = useState<QuizQuestion[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [quizDone, setQuizDone] = useState(false);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [history, setHistory] = useState<QuizAttempt[]>([]);

  useEffect(() => {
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
  }, []);

  // Live timer during quiz
  useEffect(() => {
    if (mode !== 'quiz' || questions.length === 0 || quizDone) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, questions.length, quizDone, startedAt]);

  // Trigger 3D focus whenever active lesson step changes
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

  const stats = useMemo(() => computeStudyStats(cards), [cards]);

  const dueQueue = useMemo(() => {
    const now = Date.now();
    return cards
      .filter(c => (deckSystem === 'all' || c.system === deckSystem) && c.due <= now)
      .sort((a, b) => a.due - b.due);
  }, [cards, deckSystem]);

  const currentCard = dueQueue[0] ?? null;

  // Focus 3D viewport on current flashcard structure
  useEffect(() => {
    if (mode !== 'flashcards' || !currentCard) return;
    setFlipped(false);
    onFocus({
      selected: currentCard.elements,
      visible: [currentCard.system],
      isolate: true,
      ghost: false,
      view: 'three-quarter',
    });
  }, [mode, currentCard?.id]);

  const handleSeedDeck = async (sys: SystemId | 'all') => {
    const existingIds = new Set(cards.map(c => c.conceptId));
    const concepts = buildSystemDeckConcepts(atlas, sys, 12);
    const newCards = concepts
      .filter(c => !existingIds.has(c.id))
      .map(c => createCard(c.id, c.name, getConceptSystem(atlas, c), c.elements));
    if (newCards.length === 0) return;
    await saveCardsBulk(newCards);
    const refreshed = await getAllCards();
    setCards(refreshed);
  };

  const handleAddSelectedCard = async () => {
    if (!selectedConcept || !selectedSystem) return;
    const card = createCard(
      selectedConcept.id,
      selectedConcept.name,
      selectedSystem,
      selectedConcept.elements
    );
    await saveCard(card);
    setCards(await getAllCards());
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

  // Start quiz
  const startQuiz = () => {
    const pool = buildSystemDeckConcepts(atlas, quizSystem, 40);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const picked = shuffled.slice(0, Math.min(8, shuffled.length));
    const qs: QuizQuestion[] = picked.map(concept => {
      const distractors = shuffled
        .filter(c => c.id !== concept.id)
        .slice(0, 3);
      const choices = [concept, ...distractors].sort(() => Math.random() - 0.5);
      return {concept, system: getConceptSystem(atlas, concept), choices};
    });
    setQuestions(qs);
    setQIdx(0);
    setScore(0);
    setMissed([]);
    setFeedback(null);
    setQuizDone(false);
    setStartedAt(Date.now());
    setElapsedSec(0);

    if (qs[0]) {
      const first = qs[0];
      if (quizType === 'visual-id') {
        onFocus({
          selected: first.concept.elements,
          visible: [first.system],
          isolate: true,
          ghost: false,
          view: 'three-quarter',
        });
      } else {
        onFocus({
          selected: [],
          visible: [first.system],
          isolate: false,
          ghost: false,
          view: 'front',
        });
      }
    }
  };

  const advanceQuiz = (wasCorrect: boolean, currentQ: QuizQuestion) => {
    const nextScore = wasCorrect ? score + 1 : score;
    const nextMissed = wasCorrect ? missed : [...missed, currentQ];
    setScore(nextScore);
    setMissed(nextMissed);
    setFeedback(wasCorrect ? 'correct' : 'wrong');

    if (!wasCorrect) {
      onFocus({
        selected: currentQ.concept.elements,
        visible: [currentQ.system],
        isolate: true,
        ghost: false,
      });
    }

    window.setTimeout(() => {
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
      const nextQ = questions[nextIdx];
      if (quizType === 'visual-id') {
        onFocus({
          selected: nextQ.concept.elements,
          visible: [nextQ.system],
          isolate: true,
          ghost: false,
          view: 'three-quarter',
        });
      } else {
        onFocus({
          selected: [],
          visible: [nextQ.system],
          isolate: false,
          ghost: false,
        });
      }
    }, 950);
  };

  // Pin-drop 3D click evaluation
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

  return (
    <aside
      className="glass"
      aria-label="Study suite"
      style={{
        position: 'fixed',
        top: 76,
        right: 16,
        bottom: 92,
        width: 'min(390px, calc(100vw - 32px))',
        zIndex: 35,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 18,
        padding: 16,
        overflow: 'hidden',
        boxShadow: '0 20px 50px rgba(15, 23, 42, 0.16)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 12,
          borderBottom: '1px solid rgba(148,163,184,0.22)',
          marginBottom: 12,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
          {mode === 'lessons' && <BookOpen size={17} />}
          {mode === 'flashcards' && <GraduationCap size={17} />}
          {mode === 'quiz' && <Target size={17} />}
          <strong style={{fontSize: 14, letterSpacing: '0.02em'}}>
            {mode === 'lessons'
              ? '3D Clinical Lessons'
              : mode === 'flashcards'
                ? 'Spaced-Repetition Deck'
                : '3D Practical Exam'}
          </strong>
        </div>
        <Button variant="ghost" className="icon-button" onClick={onClose} aria-label="Close study panel">
          <X size={16} />
        </Button>
      </div>

      <div style={{flex: 1, overflowY: 'auto', paddingRight: 2, display: 'flex', flexDirection: 'column', gap: 12}}>
        {mode === 'lessons' && (
          <>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 6}}>
              {LESSONS.map(l => (
                <Button
                  key={l.id}
                  variant={activeLesson.id === l.id ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => {
                    setActiveLesson(l);
                    setStepIdx(0);
                  }}
                >
                  {l.category}
                </Button>
              ))}
            </div>

            <div style={{padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.55)'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6}}>
                <Badge variant="secondary">
                  Step {stepIdx + 1} / {activeLesson.steps.length}
                </Badge>
                <span style={{fontSize: 12, opacity: 0.7}}>{activeLesson.durationMin} min</span>
              </div>
              <h3 style={{fontSize: 15, fontWeight: 600, marginBottom: 6}}>{activeLesson.title}</h3>
              <p style={{fontSize: 12.5, opacity: 0.8, lineHeight: 1.45}}>{activeLesson.description}</p>
            </div>

            {currentStep && (
              <div style={{padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.78)', display: 'flex', flexDirection: 'column', gap: 10}}>
                <h4 style={{fontSize: 15, fontWeight: 700}}>{currentStep.title}</h4>
                <p style={{fontSize: 13, lineHeight: 1.55}}>{currentStep.summary}</p>
                <div style={{padding: 10, borderRadius: 10, background: 'rgba(15,118,110,0.08)', borderLeft: '3px solid #0f766e'}}>
                  <div style={{fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4, color: '#0f766e'}}>
                    Clinical Correlation
                  </div>
                  <p style={{fontSize: 12.5, lineHeight: 1.5}}>{currentStep.clinicalRelevance}</p>
                </div>
              </div>
            )}

            <div style={{display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 'auto', paddingTop: 8}}>
              <Button
                variant="outline"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx(i => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} /> Previous
              </Button>
              <Button
                disabled={stepIdx >= activeLesson.steps.length - 1}
                onClick={() => setStepIdx(i => Math.min(activeLesson.steps.length - 1, i + 1))}
              >
                Next <ChevronRight size={16} />
              </Button>
            </div>
          </>
        )}

        {mode === 'flashcards' && (
          <>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6}}>
              <div style={{padding: 8, borderRadius: 10, background: 'rgba(255,255,255,0.65)', textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700}}>{stats.dueCount}</div>
                <div style={{fontSize: 10.5, opacity: 0.7}}>Due</div>
              </div>
              <div style={{padding: 8, borderRadius: 10, background: 'rgba(255,255,255,0.65)', textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3}}>
                  <Flame size={13} /> {streak}
                </div>
                <div style={{fontSize: 10.5, opacity: 0.7}}>Streak</div>
              </div>
              <div style={{padding: 8, borderRadius: 10, background: 'rgba(255,255,255,0.65)', textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700}}>{stats.retentionRate}%</div>
                <div style={{fontSize: 10.5, opacity: 0.7}}>Retention</div>
              </div>
              <div style={{padding: 8, borderRadius: 10, background: 'rgba(255,255,255,0.65)', textAlign: 'center'}}>
                <div style={{fontSize: 16, fontWeight: 700}}>{stats.masteredCount}</div>
                <div style={{fontSize: 10.5, opacity: 0.7}}>Mastered</div>
              </div>
            </div>

            <div style={{display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap'}}>
              <select
                aria-label="Filter flashcard system"
                value={deckSystem}
                onChange={e => setDeckSystem(e.target.value as SystemId | 'all')}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid rgba(148,163,184,0.35)',
                  background: 'rgba(255,255,255,0.85)',
                  fontSize: 12.5,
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
                <Sparkles size={14} /> +12 Cards
              </Button>
            </div>

            {selectedConcept && selectedSystem && (
              <Button size="sm" variant="ghost" onClick={handleAddSelectedCard}>
                + Add selected ({selectedConcept.name}) to deck
              </Button>
            )}

            {currentCard ? (
              <div style={{padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.82)', display: 'flex', flexDirection: 'column', gap: 12}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <Badge variant="secondary">3D Visual ID</Badge>
                  <span style={{fontSize: 11.5, opacity: 0.7}}>
                    {dueQueue.length} due in deck
                  </span>
                </div>
                <p style={{fontSize: 13.5, fontWeight: 600}}>
                  Identify the isolated structure highlighted in the 3D viewport.
                </p>

                {!flipped ? (
                  <Button onClick={() => setFlipped(true)}>Reveal Answer</Button>
                ) : (
                  <>
                    <div style={{padding: 12, borderRadius: 10, background: 'rgba(15,118,110,0.08)'}}>
                      <div style={{fontSize: 16, fontWeight: 700, marginBottom: 4}}>
                        {currentCard.name}
                      </div>
                      <div style={{fontSize: 11.5, opacity: 0.7, marginBottom: 6}}>
                        {currentCard.conceptId} · {SYSTEMS.find(s => s.id === currentCard.system)?.name}
                      </div>
                      <p style={{fontSize: 12.5, lineHeight: 1.45}}>
                        {explanation(currentCard.name, currentCard.system)}
                      </p>
                    </div>
                    <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6}}>
                      <Button size="sm" variant="outline" onClick={() => handleRateCard(1)}>
                        Again
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleRateCard(2)}>
                        Hard
                      </Button>
                      <Button size="sm" onClick={() => handleRateCard(3)}>
                        Good
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => handleRateCard(4)}>
                        Easy
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div style={{padding: 16, borderRadius: 12, background: 'rgba(255,255,255,0.65)', textAlign: 'center'}}>
                <p style={{fontSize: 13, marginBottom: 10}}>
                  {cards.length === 0
                    ? 'No cards in your spaced-repetition deck yet. Generate 12 real BodyParts3D cards to begin.'
                    : 'All due cards reviewed for this filter.'}
                </p>
                <Button size="sm" onClick={() => handleSeedDeck(deckSystem)}>
                  <Sparkles size={14} /> Generate Deck Cards
                </Button>
              </div>
            )}
          </>
        )}

        {mode === 'quiz' && (
          <>
            {questions.length === 0 || quizDone ? (
              <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
                {quizDone && (
                  <div style={{padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.82)', display: 'flex', flexDirection: 'column', gap: 8}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                      <Trophy size={18} />
                      <strong>
                        Score: {score} / {questions.length} ({Math.round((score / Math.max(1, questions.length)) * 100)}%)
                      </strong>
                    </div>
                    <div style={{fontSize: 12, opacity: 0.75}}>Completed in {elapsedSec}s</div>
                    {missed.length > 0 && (
                      <div style={{display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6}}>
                        <div style={{fontSize: 12, fontWeight: 600}}>Click a missed structure to fly camera:</div>
                        {missed.map(m => (
                          <Button
                            key={m.concept.id}
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              onFocus({
                                selected: m.concept.elements,
                                visible: [m.system],
                                isolate: true,
                                ghost: false,
                              })
                            }
                          >
                            Review: {m.concept.name}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div style={{padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.75)', display: 'flex', flexDirection: 'column', gap: 10}}>
                  <div style={{fontSize: 12.5, fontWeight: 600}}>Exam Mode</div>
                  <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6}}>
                    <Button
                      size="sm"
                      variant={quizType === 'pin-drop' ? 'default' : 'outline'}
                      onClick={() => setQuizType('pin-drop')}
                    >
                      3D Pin-Drop
                    </Button>
                    <Button
                      size="sm"
                      variant={quizType === 'visual-id' ? 'default' : 'outline'}
                      onClick={() => setQuizType('visual-id')}
                    >
                      Visual ID
                    </Button>
                  </div>

                  <div style={{fontSize: 12.5, fontWeight: 600}}>System Scope</div>
                  <select
                    aria-label="Quiz system"
                    value={quizSystem}
                    onChange={e => setQuizSystem(e.target.value as SystemId | 'all')}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid rgba(148,163,184,0.35)',
                      background: 'rgba(255,255,255,0.9)',
                      fontSize: 12.5,
                    }}
                  >
                    <option value="all">All Systems</option>
                    {SYSTEMS.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <Button onClick={startQuiz}>
                    <Play size={15} /> Start 8-Question Practical Exam
                  </Button>
                </div>

                {history.length > 0 && (
                  <div style={{padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.55)'}}>
                    <div style={{fontSize: 12, fontWeight: 600, marginBottom: 6}}>Recent Attempts</div>
                    {history.slice(0, 4).map(h => (
                      <div
                        key={h.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 12,
                          padding: '3px 0',
                          borderBottom: '1px solid rgba(148,163,184,0.16)',
                        }}
                      >
                        <span>
                          {h.mode} · {h.system}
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
                <div style={{padding: 14, borderRadius: 14, background: 'rgba(255,255,255,0.84)', display: 'flex', flexDirection: 'column', gap: 12}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <Badge variant="secondary">
                      Q {qIdx + 1} / {questions.length}
                    </Badge>
                    <span style={{fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4}}>
                      <Clock size={13} /> {elapsedSec}s · Score {score}
                    </span>
                  </div>

                  {quizType === 'pin-drop' ? (
                    <>
                      <div style={{fontSize: 13, opacity: 0.75}}>Click this structure directly on the 3D body:</div>
                      <div style={{fontSize: 17, fontWeight: 700}}>{currentQuestion.concept.name}</div>
                    </>
                  ) : (
                    <>
                      <div style={{fontSize: 13.5, fontWeight: 600}}>
                        Which structure is isolated in the 3D viewport?
                      </div>
                      <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                        {currentQuestion.choices.map(ch => (
                          <Button
                            key={ch.id}
                            variant="outline"
                            disabled={feedback !== null}
                            onClick={() => advanceQuiz(ch.id === currentQuestion.concept.id, currentQuestion)}
                            style={{justifyContent: 'flex-start', textAlign: 'left'}}
                          >
                            {ch.name}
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
                            ? 'rgba(16,185,129,0.14)'
                            : 'rgba(239,68,68,0.14)',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {feedback === 'correct' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                      {feedback === 'correct'
                        ? 'Correct!'
                        : `Target was ${currentQuestion.concept.name}`}
                    </div>
                  )}

                  <Button variant="ghost" size="sm" onClick={() => setQuestions([])}>
                    <RotateCcw size={14} /> End Exam
                  </Button>
                </div>
              )
            )}
          </>
        )}
      </div>
    </aside>
  );
}
