export type QuizRecord = { at: number; total: number; correct: number; subjects: string[] };

export type Progress = {
  known: Record<string, true>;
  saved: Record<string, true>;
  lastSubject: string | null;
  quizHistory: QuizRecord[];
};

const KEY = 'bisdeck:v1';
/** Pre-rename key, read once so saved progress survives the PrepDeck → BisDeck rename. */
const LEGACY_KEY = 'prepdeck:v1';
const EMPTY: Progress = { known: {}, saved: {}, lastSubject: null, quizHistory: [] };

let cache: Progress | null = null;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function read(): Progress {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY) ?? window.localStorage.getItem(LEGACY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (isRecord(parsed)) {
      cache = {
        known: isRecord(parsed.known) ? (parsed.known as Progress['known']) : {},
        saved: isRecord(parsed.saved) ? (parsed.saved as Progress['saved']) : {},
        lastSubject: typeof parsed.lastSubject === 'string' ? parsed.lastSubject : null,
        quizHistory: Array.isArray(parsed.quizHistory) ? (parsed.quizHistory as QuizRecord[]) : [],
      };
      return cache;
    }
  } catch {
    cache = EMPTY;
  }
  cache = EMPTY;
  return cache;
}

function write(next: Progress) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    cache = next;
  }
  listeners.forEach((listener) => listener());
}

function toggle(map: Record<string, true>, id: string) {
  const next = { ...map };
  if (next[id]) delete next[id];
  else next[id] = true;
  return next;
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const getSnapshot = read;
export const getServerSnapshot = () => EMPTY;

export function toggleKnown(id: string) {
  const current = read();
  write({ ...current, known: toggle(current.known, id) });
}

export function toggleSaved(id: string) {
  const current = read();
  write({ ...current, saved: toggle(current.saved, id) });
}

export function setLastSubject(id: string) {
  const current = read();
  if (current.lastSubject !== id) write({ ...current, lastSubject: id });
}

export function addQuizResult(record: QuizRecord) {
  const current = read();
  write({ ...current, quizHistory: [record, ...current.quizHistory].slice(0, 20) });
}

export function resetProgress() {
  write(EMPTY);
}
