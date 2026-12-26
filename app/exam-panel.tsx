import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Check, ChevronRight, Clock, MousePointerClick, Play, Search, Tag, Timer, Trophy, X, type LucideIcon} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {SYSTEMS, type Atlas, type QuizFocus, type QuizMarks} from './anatomy';
import {
  LEVELS,
  SECTIONS,
  buildQuestion,
  capitalise,
  directionHint,
  examItems,
  matchingItems,
  pickItems,
  pieceName,
  topicKey,
  topicName,
  type ExamFilter,
  type ExamItem,
  type ExamLevel,
  type ExamQuestion,
} from './exam';
import {saveQuizAttempt, type QuizAttempt} from './study-db';
import type {StudyFocusRequest} from './study-panel';

type ExamMode = 'find' | 'name' | 'timed';

const MODES: {id: ExamMode; name: string; Icon: LucideIcon; saved: QuizAttempt['mode']}[] = [
  {id: 'find', name: 'Click to find', Icon: MousePointerClick, saved: 'pin-drop'},
  {id: 'name', name: 'Name it', Icon: Tag, saved: 'visual-id'},
  {id: 'timed', name: 'Timed', Icon: Timer, saved: 'bell-ringer'},
];
const LENGTHS = [8, 15, 25];
const MAX_PICKS = 20;
const LEVEL_RANK: Record<ExamLevel, number> = {easy: 1, medium: 2, hard: 3};

interface Station {
  question: ExamQuestion;
  find: boolean;
}

interface Run {
  id: number;
  mode: ExamMode;
  level: ExamLevel;
  scope: string;
  stations: Station[];
}

interface Options {
  atlas: Atlas;
  /** False while another study tab is open, which pauses the exam. */
  active: boolean;
  lastClickedPartId: string | null;
  clickSeq: number;
  onFocus: (req: StudyFocusRequest) => void;
  onSaved: () => void;
}

export function useExam({atlas, active, lastClickedPartId, clickSeq, onFocus, onSaved}: Options) {
  const items = useMemo(() => examItems(atlas), [atlas]);
  const [mode, setMode] = useState<ExamMode>('find');
  const [level, setLevel] = useState<ExamLevel>('easy');
  /** Chosen sections and the topics ticked in each. An empty list means every topic in that section. */
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  const [picks, setPicks] = useState<string[]>([]);
  const [length, setLength] = useState(LENGTHS[0]);

  const [run, setRun] = useState<Run | null>(null);
  const [idx, setIdx] = useState(0);
  /** Pieces clicked or answers tried so far on this question. */
  const [wrong, setWrong] = useState<string[]>([]);
  const [hint, setHint] = useState('');
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [outcomes, setOutcomes] = useState<{right: boolean; first: boolean}[]>([]);
  const [done, setDone] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const nextTimer = useRef(0);
  const shown = useRef('');

  const filter = useMemo<ExamFilter>(
    () => ({
      topics: SECTIONS.flatMap(s => {
        const ticked = chosen[s.id];
        return ticked ? s.topics.filter(t => ticked.length === 0 || ticked.includes(t.id)).map(t => topicKey(s.id, t.id)) : [];
      }),
      picks,
    }),
    [chosen, picks]
  );
  const matches = useMemo(() => matchingItems(items, filter), [items, filter]);
  const scope = useMemo(() => {
    if (picks.length > 0) return `${picks.length} chosen structure${picks.length === 1 ? '' : 's'}`;
    const sections = SECTIONS.filter(s => chosen[s.id]);
    if (sections.length === 0) return 'Whole body';
    if (sections.length > 2) return `${sections.length} sections`;
    return sections
      .map(s => {
        const ticked = s.topics.filter(t => chosen[s.id].includes(t.id));
        return ticked.length === 0 ? s.name : `${s.name}: ${ticked.length > 2 ? `${ticked.length} topics` : ticked.map(t => t.name).join(', ')}`;
      })
      .join(' + ');
  }, [chosen, picks]);

  const station = run && !done ? run.stations[idx] : null;
  const rules = LEVELS.find(l => l.id === (run?.level ?? level))!;
  const tries = station ? (station.find ? rules.findTries : rules.nameTries) : 0;
  const testing = active && station !== null && result === null;

  const clearQuestion = () => {
    window.clearTimeout(nextTimer.current);
    setWrong([]);
    setHint('');
    setResult(null);
    setTimedOut(false);
  };

  const begin = (list: ExamItem[], from: ExamFilter, label: string, as: ExamMode, at: ExamLevel) => {
    if (list.length === 0) return;
    clearQuestion();
    setRun({
      id: Date.now(),
      mode: as,
      level: at,
      scope: label,
      stations: list.map((item, i) => {
        const find = as === 'find' || (as === 'timed' && i % 2 === 0);
        return {find, question: buildQuestion(atlas, items, item, from, at, find)};
      }),
    });
    setIdx(0);
    setOutcomes([]);
    setDone(false);
    setElapsed(0);
    setSecondsLeft(LEVELS.find(l => l.id === at)!.seconds);
  };

  const start = () => begin(pickItems(matches, filter, level, length), filter, scope, mode, level);

  const missed = run ? run.stations.filter((_, i) => outcomes[i] && !outcomes[i].right).map(s => s.question) : [];
  const practiseMissed = () => {
    if (!run) return;
    const keys = missed.map(q => q.key);
    const again: ExamFilter = {topics: [], picks: keys};
    begin(pickItems(matchingItems(items, again), again, run.level, keys.length), again, 'Missed structures', run.mode, run.level);
  };

  const end = () => {
    clearQuestion();
    setRun(null);
    setDone(false);
  };

  const next = () => {
    if (!run) return;
    clearQuestion();
    if (idx + 1 >= run.stations.length) {
      setDone(true);
      return;
    }
    setIdx(idx + 1);
    setSecondsLeft(rules.seconds);
  };
  // The delayed move to the next question has to use the newest version of `next`.
  const latestNext = useRef(next);
  latestNext.current = next;

  const finish = (right: boolean) => {
    if (!run) return;
    setResult(right ? 'right' : 'wrong');
    setHint('');
    setOutcomes(o => [...o, {right, first: right && wrong.length === 0}]);
    // A right answer moves on by itself. A miss waits, so there is time to look, unless the clock is running.
    if (right || run.mode === 'timed') nextTimer.current = window.setTimeout(() => latestNext.current(), right ? 1200 : 2800);
  };

  const miss = (key: string, note: string) => {
    if (wrong.includes(key)) return;
    setWrong([...wrong, key]);
    if (wrong.length + 1 >= tries) finish(false);
    setHint(note);
  };

  const answer = (key: string) => {
    if (!station || station.find || result) return;
    if (key === station.question.key) finish(true);
    else miss(key, wrong.length + 1 < tries ? 'Not that one.' : '');
  };

  useEffect(() => () => window.clearTimeout(nextTimer.current), []);

  useEffect(() => {
    if (!testing || !station?.find || clickSeq === 0 || !lastClickedPartId) return;
    const part = atlas.parts.find(p => p.id === lastClickedPartId);
    if (!part) return;
    if (station.question.elements.includes(part.id)) {
      finish(true);
      return;
    }
    const last = wrong.length + 1 >= tries;
    const direction = !last && rules.id !== 'hard' ? ` ${directionHint(atlas, part.id, station.question.elements)}` : '';
    miss(part.id, `You clicked the ${pieceName(part.name)}.${direction}`);
  }, [clickSeq]);

  useEffect(() => {
    if (!testing) return;
    const id = window.setInterval(() => {
      setElapsed(s => s + 1);
      if (run?.mode === 'timed') setSecondsLeft(s => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [testing, run, idx]);

  useEffect(() => {
    if (!testing || run?.mode !== 'timed' || secondsLeft > 0) return;
    setTimedOut(true);
    finish(false);
  }, [secondsLeft]);

  // Show the current question, including after returning from another tab.
  useEffect(() => {
    if (!active || !run || !station) {
      shown.current = '';
      return;
    }
    const {question, find} = station;
    const key = `${run.id}:${idx}`;
    const quiz: QuizFocus = {key, find, elements: question.elements, backdrop: question.backdrop, slack: rules.slack, aim: rules.aim};
    const marks: QuizMarks = {right: result ? question.elements : [], wrong: find ? wrong : [], reveal: result === 'wrong'};
    onFocus({selected: question.pool, visible: [], isolate: true, quiz, marks, view: shown.current === key ? undefined : 'front'});
    shown.current = key;
  }, [active, run, idx, done, wrong, result]);

  useEffect(() => {
    if (!done || !run) return;
    saveQuizAttempt({
      id: `quiz:${run.id}`,
      timestamp: Date.now(),
      mode: MODES.find(m => m.id === run.mode)!.saved,
      system: 'all',
      level: run.level,
      scope: run.scope,
      score: outcomes.filter(o => o.right).length,
      total: run.stations.length,
      durationSec: Math.max(1, elapsed),
      missedIds: missed.map(q => q.key),
    }).then(onSaved);
  }, [done]);

  return {
    items, mode, setMode, level, setLevel, chosen, setChosen, picks, setPicks, length, setLength, matches, scope, start,
    run, idx, station, rules, tries, wrong, hint, result, timedOut, outcomes, done, elapsed, secondsLeft, missed, testing,
    answer, giveUp: () => finish(false), next, end, practiseMissed,
  };
}

export type Exam = ReturnType<typeof useExam>;

const clock = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function SetupHeading({title, note}: {title: string; note?: string}) {
  return (
    <div className="exam-heading">
      <h3>{title}</h3>
      {note && <span>{note}</span>}
    </div>
  );
}

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Keeps anything scrolled into view clear of the floating Start bar, with room to spare when the bar is about to grow. */
const clearStartBar = (bar: HTMLElement | null, room = 0) => {
  const body = bar?.closest<HTMLElement>('.study-body');
  if (bar && body) body.style.scrollPaddingBottom = `${bar.offsetHeight + 12 + room}px`;
};

function PickSearch({exam}: {exam: Exam}) {
  const {items, picks, setPicks} = exam;
  const [term, setTerm] = useState('');
  const text = term.toLowerCase().trim();
  const found = useMemo(() => {
    if (text.length < 2) return [];
    const rank = (i: ExamItem) => (i.name.toLowerCase().startsWith(text) || i.common?.toLowerCase().startsWith(text) ? 0 : 1);
    return items
      .filter(i => !picks.includes(i.key) && (i.name.toLowerCase().includes(text) || i.common?.toLowerCase().includes(text)))
      .sort((a, b) => rank(a) - rank(b) || a.level - b.level || a.name.length - b.name.length)
      .slice(0, 6);
  }, [items, picks, text]);
  const full = picks.length >= MAX_PICKS;
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const none = useRef<HTMLParagraphElement>(null);

  // Matches open below the box, so bring them up clear of the Start bar. On a short screen they don't all fit, and then
  // the box stays in view and the matches show as far as there is room.
  useEffect(() => {
    const list = results.current ?? none.current;
    const box = input.current;
    const body = box?.closest<HTMLElement>('.study-body');
    if (!list || !box || !body) return;
    list.scrollIntoView({block: 'nearest', behavior: 'instant'});
    const room = box.getBoundingClientRect().top - body.getBoundingClientRect().top - 6;
    if (room < 0) body.scrollBy({top: room, behavior: 'instant'});
  }, [found, text]);

  /** Adds a structure and leaves the box in view, ready for the next name. */
  const pick = (key: string) => {
    setPicks([...picks, key]);
    setTerm('');
    requestAnimationFrame(() => {
      input.current?.scrollIntoView({block: 'nearest'});
      if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({preventScroll: true});
    });
  };

  return (
    <details
      className="exam-exact"
      open={picks.length > 0 || undefined}
      onToggle={e => {
        // Opened by hand with nothing chosen yet: show the box, and with a mouse go straight to typing.
        if (!e.currentTarget.open || picks.length > 0) return;
        if (window.matchMedia('(pointer: fine)').matches) input.current?.focus();
        else input.current?.scrollIntoView({block: 'nearest'});
      }}
    >
      <summary>
        <Search size={14} /> Or choose exact structures
      </summary>
      {picks.length > 0 && (
        <div className="exam-chips">
          {picks.map(key => {
            const name = capitalise(items.find(i => i.key === key)?.name ?? key);
            return (
              <Button key={key} size="sm" variant="outline" className="exam-chip is-on" onClick={() => setPicks(picks.filter(k => k !== key))} aria-label={`Remove ${name}`}>
                {name} <X size={13} />
              </Button>
            );
          })}
        </div>
      )}
      <input
        ref={input}
        className="study-select"
        type="search"
        value={term}
        disabled={full}
        onChange={e => setTerm(e.target.value)}
        placeholder={full ? `${MAX_PICKS} is the most you can choose` : 'Try femur, hippocampus or aorta'}
        aria-label="Search for a structure to test"
      />
      {!full && found.length > 0 && (
        <div className="exam-found" ref={results}>
          {found.map(i => (
            <Button
              key={i.key}
              variant="ghost"
              className="study-wrap"
              onClick={() => pick(i.key)}
            >
              <span>{capitalise(i.name)}</span>
              <small>{topicName(i.topics[0])}</small>
            </Button>
          ))}
        </div>
      )}
      {text.length > 1 && !full && found.length === 0 && <p className="exam-note" ref={none}>Nothing matches “{term.trim()}”.</p>}
    </details>
  );
}

export function ExamSetup({exam, history, onShow}: {exam: Exam; history: QuizAttempt[]; onShow: (q: ExamQuestion) => void}) {
  const {items, mode, setMode, level, setLevel, chosen, setChosen, picks, setPicks, length, setLength, matches, scope, run, done, outcomes, missed, elapsed} = exam;
  const totals = useMemo(() => Object.fromEntries(SECTIONS.map(s => [s.id, items.filter(i => i.topics.some(t => t.startsWith(`${s.id}/`))).length])), [items]);
  const rules = LEVELS.find(l => l.id === level)!;
  const exact = picks.length > 0;
  const total = exact ? matches.length : Math.min(length, matches.length);
  const atLevel = matches.filter(i => i.level === LEVEL_RANK[level]).length;
  const score = outcomes.filter(o => o.right).length;
  const first = outcomes.filter(o => o.first).length;
  const picked = SECTIONS.filter(s => chosen[s.id]);
  const bar = useRef<HTMLDivElement>(null);
  const topicBoxes = useRef<Record<string, HTMLDivElement | null>>({});
  const opened = useRef('');
  /** The topic chip just ticked, and how tall the Start bar was before that. */
  const used = useRef<HTMLElement | null>(null);
  const barHeight = useRef(0);

  // The Start bar floats over the list, so anything scrolled into view has to stop above it.
  useEffect(() => {
    const el = bar.current;
    const body = el?.closest<HTMLElement>('.study-body');
    if (!el || !body) return;
    const watch = new ResizeObserver(() => clearStartBar(el));
    watch.observe(el);
    clearStartBar(el);
    return () => {
      watch.disconnect();
      body.style.scrollPaddingBottom = '';
    };
  }, []);

  // If the bar still grows over the topics just used, the list moves up by as much, but never so far that the chip
  // just ticked leaves through the top.
  useLayoutEffect(() => {
    const el = bar.current;
    const body = el?.closest<HTMLElement>('.study-body');
    const chip = used.current;
    used.current = null;
    if (!el || !body) return;
    const grew = el.offsetHeight - barHeight.current;
    barHeight.current = el.offsetHeight;
    const box = chip?.closest('.exam-topics');
    if (!chip || !box || grew <= 0) return;
    const covered = box.getBoundingClientRect().bottom + 12 - el.getBoundingClientRect().top;
    const spare = chip.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
    const move = Math.min(covered, grew, spare);
    if (move > 0) body.scrollBy({top: move, behavior: calmMotion() ? 'auto' : 'smooth'});
  });

  // A section's topics open below the grid, often under the fold.
  useEffect(() => {
    const box = topicBoxes.current[opened.current];
    opened.current = '';
    if (!box) return;
    // Choosing a section can add a line to the Start bar, and its resize callback runs after this. Ticking a topic next
    // can add a note and another line, so the topics stop that much higher and nothing has to move under the pointer.
    clearStartBar(bar.current, 64);
    box.scrollIntoView({block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth'});
    // The extra room is for this one move only. Where it ends was settled by the call above.
    clearStartBar(bar.current);
  }, [chosen]);

  const toggleSection = (id: string) => {
    const rest = {...chosen};
    if (rest[id]) delete rest[id];
    else {
      rest[id] = [];
      opened.current = id;
    }
    setChosen(rest);
  };
  const toggleTopic = (section: (typeof SECTIONS)[number], id: string, chip: HTMLElement) => {
    const now = chosen[section.id];
    const ticked = now.includes(id) ? now.filter(t => t !== id) : [...now, id];
    used.current = chip;
    // Ticking every topic is the same as asking for the whole section.
    setChosen({...chosen, [section.id]: ticked.length === section.topics.length ? [] : ticked});
  };

  const wholeSection = (id: string, chip: HTMLElement) => {
    used.current = chip;
    setChosen({...chosen, [id]: []});
  };

  return (
    <>
      {done && run && (
        <section className="exam-card exam-results" aria-label="Exam result">
          <div className="exam-score">
            <Trophy size={20} />
            <strong>
              {score} / {run.stations.length}
            </strong>
            <span>{Math.round((score / run.stations.length) * 100)}%</span>
          </div>
          <p className="exam-note">
            {run.scope} · {LEVELS.find(l => l.id === run.level)!.name} · {clock(elapsed)}
            {first < score ? ` · ${first} on the first try` : ''}
          </p>
          {missed.length > 0 && (
            <>
              <SetupHeading title="Missed" note="Tap one to see it" />
              <div className="exam-chips">
                {missed.map(q => (
                  <Button key={q.key} size="sm" variant="outline" className="exam-chip" onClick={() => onShow(q)}>
                    {capitalise(q.name)}
                  </Button>
                ))}
              </div>
              <Button onClick={exam.practiseMissed}>Practise the ones you missed</Button>
            </>
          )}
        </section>
      )}

      <section className="exam-card" aria-label="Exam setup">
        <SetupHeading title="How to test" />
        <div className="exam-row">
          {MODES.map(({id, name, Icon}) => (
            <Button key={id} size="sm" variant={mode === id ? 'default' : 'outline'} aria-pressed={mode === id} onClick={() => setMode(id)}>
              <Icon size={14} /> {name}
            </Button>
          ))}
        </div>
        <p className="exam-note">
          {mode === 'find'
            ? 'You get a name and click that structure on the body.'
            : mode === 'name'
              ? 'A structure lights up and you choose its name.'
              : `Finding and naming in turns, with ${rules.seconds} seconds for each.`}
        </p>

        <SetupHeading title="Difficulty" />
        <div className="exam-row">
          {LEVELS.map(l => (
            <Button key={l.id} size="sm" variant={level === l.id ? 'default' : 'outline'} aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>
              {l.name}
            </Button>
          ))}
        </div>
        <p className="exam-note">{mode === 'name' ? rules.nameBlurb : rules.blurb}</p>

        {!exact && (
          <>
            <SetupHeading title="What to test" note={picked.length === 0 ? 'Whole body' : undefined} />
            <div className="exam-sections">
              {SECTIONS.map(s => (
                <Button key={s.id} variant="outline" className={`exam-section ${chosen[s.id] ? 'is-on' : ''}`} aria-pressed={Boolean(chosen[s.id])} onClick={() => toggleSection(s.id)}>
                  <span>{s.name}</span>
                  {chosen[s.id] ? <Check size={14} /> : <small>{totals[s.id]}</small>}
                </Button>
              ))}
            </div>
            {picked.map(s => (
              <div
                key={s.id}
                className="exam-topics"
                ref={el => {
                  topicBoxes.current[s.id] = el;
                }}
              >
                <span>{s.name}</span>
                <div className="exam-chips">
                  <Button size="sm" variant="outline" className={`exam-chip ${chosen[s.id].length === 0 ? 'is-on' : ''}`} aria-pressed={chosen[s.id].length === 0} onClick={e => wholeSection(s.id, e.currentTarget)}>
                    All
                  </Button>
                  {s.topics.map(t => (
                    <Button key={t.id} size="sm" variant="outline" className={`exam-chip ${chosen[s.id].includes(t.id) ? 'is-on' : ''}`} aria-pressed={chosen[s.id].includes(t.id)} onClick={e => toggleTopic(s, t.id, e.currentTarget)}>
                      {t.name}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}
        <PickSearch exam={exam} />

      </section>

      {history.length > 0 && (
        <section className="exam-card" aria-label="Recent attempts">
          <SetupHeading title="Recent attempts" />
          {history.slice(0, 4).map(h => (
            <div key={h.id} className="exam-attempt">
              <span>
                {MODES.find(m => m.saved === h.mode)?.name} · {h.scope ?? SYSTEMS.find(x => x.id === h.system)?.name ?? 'Whole body'}
                {h.level ? ` · ${LEVELS.find(l => l.id === h.level)?.name}` : ''}
              </span>
              <strong>
                {h.score}/{h.total}
              </strong>
            </div>
          ))}
        </section>
      )}

      <div className="exam-start" ref={bar}>
        {!exact && atLevel < total && (
          <p className="exam-note">
            {atLevel === 0 ? 'There are no' : `Only ${atLevel}`} {level} structures here, so {level === 'easy' ? 'harder' : level === 'hard' ? 'easier' : 'other'} ones make up the rest.
          </p>
        )}
        <div className="exam-scope">
          <span>
            {scope}
            {exact && <button type="button" className="exam-clear" onClick={() => setPicks([])}>Clear</button>}
            {!exact && picked.length > 0 && <button type="button" className="exam-clear" onClick={() => setChosen({})}>Clear</button>}
          </span>
          {!exact && (
            <div className="exam-lengths" role="group" aria-label="Number of questions">
              <small>Questions</small>
              {LENGTHS.map(n => (
                <Button key={n} size="sm" variant={length === n ? 'default' : 'outline'} aria-pressed={length === n} onClick={() => setLength(n)}>
                  {n}
                </Button>
              ))}
            </div>
          )}
        </div>
        <Button onClick={exam.start} disabled={total === 0}>
          <Play size={15} /> Start {count(total, 'question')}
        </Button>
      </div>
    </>
  );
}

/** The question and what just happened. Shown over the body on wide screens and inside the panel on phones. */
function Prompt({exam}: {exam: Exam}) {
  const {station, result, hint, timedOut, wrong, tries, rules} = exam;
  if (!station) return null;
  const {question, find} = station;
  const name = capitalise(question.name);
  const left = tries - wrong.length;
  const showCommon = question.common && (result !== null || (find && rules.id === 'easy'));
  return (
    <>
      <span className="exam-ask">{find ? 'Click on this structure' : 'Name the highlighted structure'}</span>
      {(find || result) && (
        <strong className="exam-target">
          {name}
          {showCommon && <small> ({question.common})</small>}
        </strong>
      )}
      <div className="exam-feedback" role="status" data-result={result ?? (hint ? 'miss' : undefined)}>
        {result === 'right'
          ? 'Correct.'
          : result === 'wrong'
            ? `${timedOut ? 'Time’s up. ' : hint ? `${hint} ` : ''}The answer is in green.`
            : hint
              ? `${hint} ${count(left, find ? 'click' : 'try').replace('trys', 'tries')} left.`
              : find
                ? `${count(left, 'click')} · drag to turn, scroll or pinch to zoom`
                : `Choose its name from the list${left > 1 ? ` · ${left} tries` : ''}`}
      </div>
    </>
  );
}

export function ExamBanner({exam}: {exam: Exam}) {
  if (!exam.station) return null;
  return (
    <div className="quiz-banner glass" data-result={exam.result ?? undefined}>
      <Prompt exam={exam} />
    </div>
  );
}

export function ExamRun({exam, hidden}: {exam: Exam; hidden: number}) {
  const {run, idx, station, result, wrong, outcomes, elapsed, secondsLeft, answer} = exam;
  if (!run || !station) return null;
  const {question, find} = station;
  const timed = run.mode === 'timed';
  const last = idx + 1 >= run.stations.length;
  return (
    <section className="exam-run" aria-label="Exam question">
      <div className="exam-status">
        <span>
          Question {idx + 1} of {run.stations.length}
        </span>
        <span className={timed && secondsLeft <= 8 ? 'is-urgent' : ''}>
          {timed ? <Timer size={14} /> : <Clock size={14} />} {timed ? `${secondsLeft}s left` : clock(elapsed)}
        </span>
        <span>{outcomes.filter(o => o.right).length} right</span>
      </div>
      <div className="exam-steps" aria-hidden="true">
        {run.stations.map((s, i) => (
          <i key={s.question.key} data-state={outcomes[i] ? (outcomes[i].right ? 'right' : 'wrong') : i === idx ? 'now' : undefined} />
        ))}
      </div>
      <div className="exam-inline">
        <Prompt exam={exam} />
      </div>
      {!find && (
        <div className="exam-choices">
          {question.choices.map(c => (
            <Button
              key={c.key}
              variant="outline"
              disabled={result !== null || wrong.includes(c.key)}
              onClick={() => answer(c.key)}
              className="study-wrap study-choice"
              data-result={result && c.key === question.key ? 'answer' : wrong.includes(c.key) ? 'wrong' : undefined}
            >
              {capitalise(c.name)}
            </Button>
          ))}
        </div>
      )}
      {find && hidden > 0 && <p className="exam-note">{count(hidden, 'covering piece')} hidden so you can reach it.</p>}
      <div className="exam-actions">
        <Button variant="ghost" size="sm" onClick={exam.end}>
          End exam
        </Button>
        {result ? (
          <Button key="next" size="sm" onClick={exam.next} autoFocus>
            {last ? 'See result' : 'Next question'} <ChevronRight size={15} />
          </Button>
        ) : (
          <Button key="show" variant="outline" size="sm" onClick={exam.giveUp}>
            Show answer
          </Button>
        )}
      </div>
    </section>
  );
}
