// Everything the app remembers about you lives here, in this browser's
// localStorage. There is no account and no server. Progress → Back up copies
// it out as a file; Restore puts it back (for a new phone).
const KEY = 'e2e-progress-v1';

function blank() {
  return {
    bites: {}, // id -> { done, version: 'short'|'full', at }
    checks: {}, // question id -> true/false (last answer)
    quizzes: {}, // unit id -> { best, last, passed, at }
    cards: {}, // card id -> { due: 'YYYY-MM-DD', interval, reps, lapses }
    videos: {}, // youtube id -> { at }
    pace: 1, // your minutes ÷ the estimate, smoothed
    paceSamples: 0,
    session: null, // the session in progress, so it can be resumed
    started: today(),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...blank(), ...JSON.parse(raw) } : blank();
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
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// ---- bites -------------------------------------------------------------

export function markBite(id, version) {
  const prev = progress.bites[id];
  // Reading the full version later upgrades a short one; never the reverse.
  const v = prev?.version === 'full' ? 'full' : version;
  progress.bites[id] = { done: true, version: v, at: Date.now() };
  save();
}

export function biteDone(id) {
  return !!progress.bites[id]?.done;
}

// ---- pace --------------------------------------------------------------

// Called after each timed step with what it was planned at and what it took.
// Ignores steps left open far longer than planned (you put the phone down).
export function recordPace(plannedMin, actualMin) {
  if (!plannedMin || actualMin <= 0) return;
  const ratio = actualMin / plannedMin;
  if (ratio > 3 || ratio < 0.2) return;
  const weight = progress.paceSamples < 5 ? 1 / (progress.paceSamples + 1) : 0.2;
  progress.pace = Math.min(2, Math.max(0.5, progress.pace * (1 - weight) + ratio * weight));
  progress.paceSamples += 1;
  save();
}

// ---- backup ------------------------------------------------------------

export function exportProgress() {
  return JSON.stringify({ app: 'software-end-to-end', version: 1, saved: new Date().toISOString(), progress }, null, 2);
}

export function importProgress(text) {
  const data = JSON.parse(text);
  if (data.app !== 'software-end-to-end' || !data.progress) throw new Error("That file isn't a backup from this app.");
  const next = { ...blank(), ...data.progress };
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
