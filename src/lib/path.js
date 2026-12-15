// Your place in the course. Continue always goes to `progress.pos`; finishing
// a step moves it on. The path is: each core lesson's pages → its check
// questions (skippable) → any "go deeper" side trips (skippable) → the next
// lesson … and at the end of a unit, its quiz (also skippable for now).
import { progress, save, markLesson } from './progress.svelte.js';
import { readyUnits, lessonById, cardById, unitById } from './content.js';
import { bestPage } from './words.js';
import { ensureScheduled } from './cards.js';
import { noteAnswer } from './missed.js';

export const QUIZ_PASS = 0.8;

const core = (u) => u.lessons.filter((l) => l.level === 'core');
const quizPassed = (u) => !u.quiz.length || !!progress.quizzes[u.id]?.passed;

export function unitProgress(u) {
  const c = core(u);
  const done = c.filter((l) => progress.lessons[l.id]?.done).length;
  return { done, total: c.length, quiz: progress.quizzes[u.id] ?? null, complete: done === c.length && quizPassed(u) };
}

// Deeper lessons that open after this one and haven't been read.
export function offersFor(lessonId) {
  const l = lessonById.get(lessonId);
  if (!l) return [];
  return unitById.get(l.unit).lessons.filter((d) => d.level === 'deeper' && d.after === lessonId && !progress.lessons[d.id]?.done);
}

function firstUnread() {
  for (const u of readyUnits) {
    for (const l of core(u)) if (!progress.lessons[l.id]?.done) return { kind: 'page', lesson: l.id, page: 1 };
    if (!quizPassed(u) && u.quiz.length && !progress.quizzes[u.id]) return { kind: 'quiz', unit: u.id };
  }
  return { kind: 'done' };
}

export function currentPos() {
  const p = progress.pos;
  if (p && (p.kind === 'done' || p.kind === 'quiz' || lessonById.has(p.lesson))) {
    // "done" is only final if nothing new has been written since.
    if (p.kind === 'done') {
      const f = firstUnread();
      if (f.kind !== 'done') return f;
    }
    return p;
  }
  return firstUnread();
}

function nextAfterLesson(lessonId) {
  const l = lessonById.get(lessonId);
  const u = unitById.get(l.unit);
  const list = core(u);
  const i = list.findIndex((x) => x.id === lessonId);
  for (const n of list.slice(i + 1)) if (!progress.lessons[n.id]?.done) return { kind: 'page', lesson: n.id, page: 1 };
  if (u.quiz.length && !quizPassed(u)) return { kind: 'quiz', unit: u.id };
  return nextUnit(u.id);
}

function nextUnit(unitId) {
  const later = readyUnits.filter((u) => u.id > unitId);
  for (const u of later) {
    const l = core(u).find((x) => !progress.lessons[x.id]?.done);
    if (l) return { kind: 'page', lesson: l.id, page: 1 };
  }
  return { kind: 'done' };
}

function setPos(p) {
  progress.pos = p;
  progress.lastActive = Date.now();
  save();
  return p;
}

export function finishLesson(lessonId) {
  markLesson(lessonId);
  ensureScheduled();
}

// Move on from where you are. Returns the new position.
export function advance() {
  const p = currentPos();
  if (p.kind === 'page') {
    const l = lessonById.get(p.lesson);
    if (p.page < l.pages.length) return setPos({ ...p, page: p.page + 1 });
    finishLesson(l.id);
    if (l.check.length) return setPos({ kind: 'check', lesson: l.id });
    if (offersFor(l.id).length) return setPos({ kind: 'offer', lesson: l.id });
    return setPos(nextAfterLesson(l.id));
  }
  if (p.kind === 'check') {
    if (offersFor(p.lesson).length) return setPos({ kind: 'offer', lesson: p.lesson });
    return setPos(nextAfterLesson(p.lesson));
  }
  if (p.kind === 'offer') return setPos(nextAfterLesson(p.lesson));
  if (p.kind === 'quiz') return setPos(nextUnit(p.unit));
  return p;
}

// Back one page (never past the start of the lesson you're on).
export function stepBack() {
  const p = currentPos();
  if (p.kind === 'page' && p.page > 1) setPos({ ...p, page: p.page - 1 });
}

// When listening, the audio has moved you along the lessons directly.
export function setListenPos(lessonId, page) {
  const p = currentPos();
  if (p.kind === 'page' && p.lesson === lessonId && p.page >= page) return;
  setPos({ kind: 'page', lesson: lessonId, page });
}

export function afterListenedLesson(lessonId) {
  finishLesson(lessonId);
  const l = lessonById.get(lessonId);
  if (l.check.length && !progress.pendingChecks.includes(lessonId)) progress.pendingChecks.push(lessonId);
  return setPos(nextAfterLesson(lessonId));
}

// Words for a position, for the home screen.
export function describePos(p) {
  if (p.kind === 'page') {
    const l = lessonById.get(p.lesson);
    const pg = l.pages[p.page - 1];
    return { unit: l.unit, title: `${l.id} ${l.title}`, sub: `Page ${p.page} of ${l.pages.length}${pg.title ? ' · ' + pg.title : ''}` };
  }
  if (p.kind === 'check') {
    const l = lessonById.get(p.lesson);
    return { unit: l.unit, title: `${l.id} ${l.title}`, sub: 'Check yourself — or skip ahead' };
  }
  if (p.kind === 'offer') {
    const l = lessonById.get(p.lesson);
    return { unit: l.unit, title: `${l.id} ${l.title}`, sub: 'Finished — an optional side trip is next' };
  }
  if (p.kind === 'quiz') {
    const u = unitById.get(p.unit);
    return { unit: u.id, title: `Unit ${u.id} quiz`, sub: `${u.quiz.length} questions · or skip it for now` };
  }
  return { unit: null, title: "You're up to date", sub: "You've finished every unit written so far." };
}

// The page that explains a card or question — for "Take me back".
export function pageFor(item) {
  const l = lessonById.get(item.lesson);
  if (!l) return null;
  const text = item.front ? `${item.front} ${item.back}` : `${item.q} ${item.options?.[item.answer] ?? ''} ${item.why ?? ''}`;
  const p = bestPage(l, text);
  return { lesson: l, page: p };
}

export function pageForCard(id) {
  const c = cardById.get(id);
  return c ? pageFor(c) : null;
}

// Back to the start of a lesson on the path (from the unit page).
export function jumpTo(lessonId) {
  return setPos({ kind: 'page', lesson: lessonId, page: 1 });
}

export { setPos };

export function recordQuiz(unitId, result) {
  const pct = result.right / result.total;
  const prev = progress.quizzes[unitId];
  progress.quizzes[unitId] = {
    last: pct,
    best: Math.max(pct, prev?.best ?? 0),
    passed: !!prev?.passed || pct >= QUIZ_PASS,
    at: Date.now(),
    missed: result.missed,
  };
  progress.results['quiz:' + unitId] = { ...result, at: Date.now() };
  progress.lastActive = Date.now();
  save();
}

export function recordAnswer(q, ok) {
  progress.checks[q.id] = ok;
  noteAnswer(q, ok);
  progress.lastActive = Date.now();
  save();
}

// The lesson before this one on the core path (for "Previously").
export function previousCore(lessonId) {
  const l = lessonById.get(lessonId);
  if (!l || l.level !== 'core') return null;
  const all = readyUnits.flatMap((u) => core(u));
  const i = all.findIndex((x) => x.id === lessonId);
  return i > 0 ? all[i - 1] : null;
}

// Where listening starts: the page you're on, or the next lesson if you're
// between lessons (checks, side trips and quizzes wait for the screen).
export function listenStart() {
  const p = currentPos();
  if (p.kind === 'page') return { lesson: p.lesson, page: p.page };
  if (p.kind === 'check' || p.kind === 'offer') {
    const n = nextAfterLesson(p.lesson);
    if (n.kind === 'page') return { lesson: n.lesson, page: 1 };
    return null;
  }
  if (p.kind === 'quiz') {
    const n = nextUnit(p.unit);
    return n.kind === 'page' ? { lesson: n.lesson, page: 1 } : null;
  }
  return null;
}
