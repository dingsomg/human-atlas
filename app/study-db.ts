import type {ClippingState, SystemId, View} from './anatomy';

export type ReviewRating = 1 | 2 | 3 | 4;

export interface StudyCard {
  id: string;
  conceptId: string;
  name: string;
  system: SystemId;
  elements: string[];
  due: number;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  lastReviewed: number | null;
}

export interface QuizAttempt {
  id: string;
  timestamp: number;
  mode: 'pin-drop' | 'visual-id' | 'bell-ringer';
  system: SystemId | 'all';
  level?: 'easy' | 'medium' | 'hard';
  /** What was tested, such as "Bones" or "Whole body". */
  scope?: string;
  score: number;
  total: number;
  durationSec: number;
  missedIds: string[];
}

export interface StudyDay {
  date: string;
  reviews: number;
}

export interface StructureNote {
  conceptId: string;
  text: string;
  updatedAt: number;
}

export interface SavedScene {
  id: string;
  name: string;
  createdAt: number;
  visible: SystemId[];
  hiddenIds: string[];
  selected: string[];
  isolate: boolean;
  ghost: boolean;
  clipping: ClippingState;
  view: View;
}

export interface StudyBackup {
  version: number;
  exportedAt: number;
  cards: StudyCard[];
  quizHistory: QuizAttempt[];
  activity: StudyDay[];
  notes: StructureNote[];
  scenes: SavedScene[];
}

export interface StudyStats {
  totalCards: number;
  dueCount: number;
  masteredCount: number;
  totalReviews: number;
  retentionRate: number;
  bySystem: Record<string, {total: number; mastered: number; due: number}>;
}

const DB_NAME = 'human-atlas-study-v1';
const DB_VERSION = 3;

function openStudyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('cards')) {
        db.createObjectStore('cards', {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains('quizHistory')) {
        db.createObjectStore('quizHistory', {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains('activity')) {
        db.createObjectStore('activity', {keyPath: 'date'});
      }
      if (!db.objectStoreNames.contains('notes')) {
        db.createObjectStore('notes', {keyPath: 'conceptId'});
      }
      if (!db.objectStoreNames.contains('scenes')) {
        db.createObjectStore('scenes', {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open study database.'));
  });
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openStudyDb().then(
    db =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error(`IndexedDB error in ${storeName}`));
        tx.oncomplete = () => db.close();
      })
  );
}

export function createCard(
  conceptId: string,
  name: string,
  system: SystemId,
  elements: string[]
): StudyCard {
  return {
    id: `card:${conceptId}`,
    conceptId,
    name,
    system,
    elements,
    due: Date.now(),
    interval: 0,
    ease: 2.5,
    reps: 0,
    lapses: 0,
    lastReviewed: null,
  };
}

export function scheduleCard(card: StudyCard, rating: ReviewRating, now = Date.now()): StudyCard {
  const dayMs = 24 * 60 * 60 * 1000;
  let {interval, ease, reps, lapses} = card;

  if (rating === 1) {
    reps = 0;
    lapses += 1;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
    return {
      ...card,
      reps,
      lapses,
      interval,
      ease,
      lastReviewed: now,
      due: now + 10 * 60 * 1000,
    };
  }

  if (reps === 0) {
    interval = rating === 2 ? 1 : rating === 3 ? 2 : 4;
  } else if (reps === 1) {
    interval = rating === 2 ? 3 : rating === 3 ? 6 : 10;
  } else {
    const mult = rating === 2 ? 1.2 : rating === 3 ? ease : ease * 1.3;
    interval = Math.max(1, Math.round(interval * mult));
  }

  ease = Math.max(
    1.3,
    ease + (0.1 - (4 - rating) * (0.08 + (4 - rating) * 0.02))
  );
  reps += 1;

  return {
    ...card,
    reps,
    lapses,
    interval,
    ease,
    lastReviewed: now,
    due: now + interval * dayMs,
  };
}

export function previewIntervalLabel(card: StudyCard, rating: ReviewRating): string {
  const next = scheduleCard(card, rating, 0);
  if (next.interval === 0) return '10m';
  if (next.interval < 30) return `${next.interval}d`;
  const months = Math.round((next.interval / 30) * 10) / 10;
  return `${months}mo`;
}

export function exportCardsToCsv(cards: StudyCard[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = ['Front (Structure)', 'Back (System & Atlas ID)', 'Tags'];
  const rows = cards.map(c => [
    esc(c.name),
    esc(`${c.system} · ${c.conceptId}`),
    esc(`human-atlas ${c.system}`),
  ]);
  return [header.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export async function exportStudyBackupJson(): Promise<string> {
  const [cards, quizHistory, activity, notes, scenes] = await Promise.all([
    runTx<StudyCard[]>('cards', 'readonly', s => s.getAll()).catch(() => []),
    runTx<QuizAttempt[]>('quizHistory', 'readonly', s => s.getAll()).catch(() => []),
    runTx<StudyDay[]>('activity', 'readonly', s => s.getAll()).catch(() => []),
    runTx<StructureNote[]>('notes', 'readonly', s => s.getAll()).catch(() => []),
    runTx<SavedScene[]>('scenes', 'readonly', s => s.getAll()).catch(() => []),
  ]);
  const backup: StudyBackup = {
    version: DB_VERSION,
    exportedAt: Date.now(),
    cards,
    quizHistory,
    activity,
    notes,
    scenes,
  };
  return JSON.stringify(backup, null, 2);
}

export async function importStudyBackupJson(raw: string): Promise<void> {
  const parsed = JSON.parse(raw) as Partial<StudyBackup>;
  const db = await openStudyDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['cards', 'quizHistory', 'activity', 'notes', 'scenes'], 'readwrite');
    for (const c of parsed.cards ?? []) tx.objectStore('cards').put(c);
    for (const q of parsed.quizHistory ?? []) tx.objectStore('quizHistory').put(q);
    for (const a of parsed.activity ?? []) tx.objectStore('activity').put(a);
    for (const n of parsed.notes ?? []) tx.objectStore('notes').put(n);
    for (const s of parsed.scenes ?? []) tx.objectStore('scenes').put(s);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to import study backup'));
    };
  });
}

export async function getAllCards(): Promise<StudyCard[]> {
  try {
    return await runTx<StudyCard[]>('cards', 'readonly', store => store.getAll());
  } catch {
    return [];
  }
}

export async function saveCard(card: StudyCard): Promise<void> {
  await runTx('cards', 'readwrite', store => store.put(card));
}

export async function saveCardsBulk(cards: StudyCard[]): Promise<void> {
  const db = await openStudyDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('cards', 'readwrite');
    const store = tx.objectStore('cards');
    for (const c of cards) store.put(c);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to save cards'));
    };
  });
}

export async function getStructureNote(conceptId: string): Promise<string> {
  try {
    const note = await runTx<StructureNote | undefined>('notes', 'readonly', s => s.get(conceptId));
    return note?.text ?? '';
  } catch {
    return '';
  }
}

export async function saveStructureNote(conceptId: string, text: string): Promise<void> {
  await runTx('notes', 'readwrite', s =>
    s.put({conceptId, text, updatedAt: Date.now()})
  );
}

export async function getSavedScenes(): Promise<SavedScene[]> {
  try {
    const all = await runTx<SavedScene[]>('scenes', 'readonly', s => s.getAll());
    return all.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export async function saveSceneBookmark(scene: SavedScene): Promise<void> {
  await runTx('scenes', 'readwrite', s => s.put(scene));
}

export async function deleteSceneBookmark(id: string): Promise<void> {
  await runTx('scenes', 'readwrite', s => s.delete(id));
}

export async function recordStudyActivity(): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const existing = await runTx<StudyDay | undefined>('activity', 'readonly', s => s.get(today)).catch(
    () => undefined
  );
  await runTx('activity', 'readwrite', s =>
    s.put({date: today, reviews: (existing?.reviews ?? 0) + 1})
  );
}

export async function getStudyStreak(): Promise<number> {
  try {
    const days = await runTx<StudyDay[]>('activity', 'readonly', s => s.getAll());
    const set = new Set(days.filter(d => d.reviews > 0).map(d => d.date));
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 365; i++) {
      const iso = cursor.toISOString().slice(0, 10);
      if (set.has(iso)) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  } catch {
    return 0;
  }
}

export async function saveQuizAttempt(attempt: QuizAttempt): Promise<void> {
  await runTx('quizHistory', 'readwrite', store => store.put(attempt));
}

export async function getQuizHistory(): Promise<QuizAttempt[]> {
  try {
    const all = await runTx<QuizAttempt[]>('quizHistory', 'readonly', store => store.getAll());
    return all.sort((a, b) => b.timestamp - a.timestamp);
  } catch {
    return [];
  }
}

export function computeStudyStats(cards: StudyCard[], now = Date.now()): StudyStats {
  const bySystem: Record<string, {total: number; mastered: number; due: number}> = {};
  let dueCount = 0;
  let masteredCount = 0;
  let totalReviews = 0;
  let totalLapses = 0;

  for (const c of cards) {
    const entry = bySystem[c.system] ?? {total: 0, mastered: 0, due: 0};
    entry.total += 1;
    if (c.due <= now) {
      dueCount += 1;
      entry.due += 1;
    }
    if (c.interval >= 14) {
      masteredCount += 1;
      entry.mastered += 1;
    }
    bySystem[c.system] = entry;
    totalReviews += c.reps + c.lapses;
    totalLapses += c.lapses;
  }

  const retentionRate =
    totalReviews > 0 ? Math.round(((totalReviews - totalLapses) / totalReviews) * 100) : 100;

  return {
    totalCards: cards.length,
    dueCount,
    masteredCount,
    totalReviews,
    retentionRate,
    bySystem,
  };
}
