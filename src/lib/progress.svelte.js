// Everything the app remembers about you lives here, in this browser's
// localStorage. There is no account and no server. Progress → Back up copies
// it out as a file; Restore puts it back (for a new phone).
const KEY = 'e2e-progress-v1';

function blank() {
  return {
    lessons: {}, // lesson id -> { done, at }
    pages: {}, // page id -> time read
    pos: null, // where Continue goes: { kind: 'page'|'check'|'offer'|'quiz'|'done', lesson?, page?, unit? }
    checks: {}, // question id -> true/false (last answer)
    missed: {}, // question id -> { due, streak, misses } — missed questions coming back (missed.js)
    quizzes: {}, // unit id -> { best, last, passed, at, missed: [question ids] }
    exams: {}, // exam index -> { best, last, passed, at }
    cards: {}, // card id -> { due: 'YYYY-MM-DD', interval, reps, lapses }
    videos: {}, // youtube id -> { at }
    pendingChecks: [], // lessons finished by listening, whose questions are waiting
    results: {}, // 'check:1.4' / 'quiz:1' / 'pending' -> { right, total, missed, at } — shown until you move on
    listen: null, // { lesson, time } — where the audio stopped
    lastActive: 0, // when you last read or answered anything
    started: today(),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const data = { ...blank(), ...JSON.parse(raw) };
    // Earlier versions called lessons "bites" and planned timed sessions.
    if (data.bites) {
      for (const [id, b] of Object.entries(data.bites)) if (b?.done) data.lessons[id] = { done: true, at: b.at };
      delete data.bites;
    }
    delete data.session;
    delete data.pace;
    delete data.paceSamples;
    return data;
  } catch {
    return blank();
  }
}

export const progress = $state(load());

export function save() {
  localStorage.setItem(KEY, JSON.stringify(progress));
}

export function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return dayString(d);
}

export function dayString(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Whole calendar days since you were last here (0 = earlier today).
export function daysAway() {
  if (!progress.lastActive) return null;
  const a = new Date(progress.lastActive);
  a.setHours(0, 0, 0, 0);
  const b = new Date();
  b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86400000);
}

export function touch() {
  progress.lastActive = Date.now();
  save();
}

export function markPage(id) {
  if (progress.pages[id]) return;
  progress.pages[id] = Date.now();
  progress.lastActive = Date.now();
  save();
}

export function markLesson(id) {
  progress.lessons[id] = { done: true, at: Date.now() };
  progress.lastActive = Date.now();
  save();
}

export function lessonDone(id) {
  return !!progress.lessons[id]?.done;
}

// ---- backup ------------------------------------------------------------

export function exportProgress() {
  return JSON.stringify({ app: 'software-end-to-end', version: 2, saved: new Date().toISOString(), progress }, null, 2);
}

export function importProgress(text) {
  const data = JSON.parse(text);
  if (data.app !== 'software-end-to-end' || !data.progress) throw new Error("That file isn't a backup from this app.");
  localStorage.setItem(KEY, JSON.stringify(data.progress));
  const next = load();
  for (const k of Object.keys(progress)) delete progress[k];
  Object.assign(progress, next);
  save();
}

export function resetProgress() {
  const next = blank();
  for (const k of Object.keys(progress)) delete progress[k];
  Object.assign(progress, next);
  save();
}
