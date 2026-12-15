// Turns "I have N minutes" into a session. Estimates are scaled by your pace
// (how long things really take you vs. the estimate), so the plan fits the
// time you actually have.
import { progress } from './progress.svelte.js';
import { readyUnits, allBites, allVideos } from './content.js';
import { dueCards, practiceCards, unlockedCards } from './cards.js';

export const CARD_MIN = 0.35; // ~20 seconds a card
export const CHECK_Q_MIN = 0.6; // a quick-check question
export const QUIZ_Q_MIN = 0.75; // a unit-quiz question
export const QUIZ_PASS = 0.8;

export const TIMES = [
  { min: 2, label: '2 min', hint: 'Flashcards only' },
  { min: 5, label: '5 min', hint: 'One short bite' },
  { min: 10, label: '10 min', hint: 'Cards + bite + check' },
  { min: 20, label: '20 min', hint: 'Two bites or a quiz' },
  { min: 45, label: '45+ min', hint: "Catch up, a unit quiz, or an exam when you're ready", wide: true },
];

export const DRIVE_TIMES = [10, 20, 30, 45];

const coreDone = (u) => u.bites.filter((b) => b.level === 'core').every((b) => progress.bites[b.id]?.done);
const quizPassed = (u) => !u.quiz.length || !!progress.quizzes[u.id]?.passed;

// The unit you're on: the first one with core bites left or a quiz to pass.
export function currentUnit() {
  return readyUnits.find((u) => !coreDone(u) || !quizPassed(u)) ?? null;
}

export function unitProgress(u) {
  const core = u.bites.filter((b) => b.level === 'core');
  const done = core.filter((b) => progress.bites[b.id]?.done).length;
  return { done, total: core.length, quiz: progress.quizzes[u.id] ?? null, complete: done === core.length && quizPassed(u) };
}

function checkMin(bite) {
  return bite.check.length * CHECK_Q_MIN;
}

// What's left to read beyond the core path: deeper bites, and the full
// versions of bites you read short.
export function goDeeper() {
  const items = [];
  for (const b of allBites) {
    const s = progress.bites[b.id];
    if (b.level === 'deeper' && !s?.done) {
      // Only offer deeper bites from units you've reached.
      if (unitReached(b.unit) && (!b.after || progress.bites[b.after]?.done)) items.push({ type: 'bite', id: b.id, version: 'full', minutes: b.minutes.full, deeper: true });
    } else if (s?.done && s.version === 'short' && b.hasFull) {
      items.push({ type: 'bite', id: b.id, version: 'full', minutes: b.minutes.full, upgrade: true });
    }
  }
  return items;
}

function unitReached(unitId) {
  const cur = currentUnit();
  return !cur || unitId <= cur.id;
}

function coreQueue() {
  const q = [];
  for (const u of readyUnits) {
    for (const b of u.bites) if (b.level === 'core' && !progress.bites[b.id]?.done) q.push({ type: 'bite', bite: b });
    if (u.quiz.length && !quizPassed(u)) q.push({ type: 'quiz', unit: u });
    // Stop at the first unfinished unit: the next unit waits for this one.
    if (!coreDone(u) || !quizPassed(u)) break;
  }
  return q;
}

export function plan(minutes) {
  const p = progress.pace || 1;
  const steps = [];
  let left = minutes;
  const notes = [];

  const due = dueCards();
  const cardCost = CARD_MIN * p;

  if (minutes <= 2) {
    const cards = due.length ? due : practiceCards(6);
    if (!cards.length) {
      return { steps, total: 0, notes: ['Flashcards unlock as you finish bites. Try 5 minutes to read your first one.'] };
    }
    const n = Math.max(1, Math.min(cards.length, Math.floor(minutes / cardCost)));
    const ids = cards.slice(0, n).map((c) => c.id);
    steps.push({ type: 'cards', ids, minutes: round(n * CARD_MIN), practice: !due.length });
    return finish(steps, notes, due.length ? [] : ['Nothing is due, so this is extra practice on the cards you saw longest ago.']);
  }

  // Cards first, for sessions of 10 minutes or more: up to a third of the time.
  if (minutes >= 10 && due.length) {
    const n = Math.min(due.length, Math.max(1, Math.floor((minutes / 3) / cardCost)));
    steps.push({ type: 'cards', ids: due.slice(0, n).map((c) => c.id), minutes: round(n * CARD_MIN) });
    left -= n * cardCost;
  }

  for (const item of coreQueue()) {
    if (item.type === 'bite') {
      const b = item.bite;
      const ck = checkMin(b);
      const withCheck = minutes >= 10 && b.check.length;
      const opts = [];
      if (b.hasFull) opts.push({ version: 'full', cost: (b.minutes.full + (withCheck ? ck : 0)) * p });
      opts.push({ version: 'short', cost: (b.minutes.short + (withCheck ? ck : 0)) * p });
      const pick = opts.find((o) => o.cost <= left + 0.25);
      if (!pick) break;
      steps.push({ type: 'bite', id: b.id, version: pick.version, minutes: b.minutes[pick.version] });
      if (withCheck) steps.push({ type: 'check', bite: b.id, minutes: round(ck) });
      left -= pick.cost;
    } else {
      const cost = item.unit.quiz.length * QUIZ_Q_MIN * p;
      if (cost > left + 0.5) {
        if (!steps.some((s) => s.type === 'bite')) notes.push(`Unit ${item.unit.id}'s quiz is next. It takes about ${Math.ceil(cost)} minutes — pick 20 or more to take it.`);
        break;
      }
      steps.push({ type: 'quiz', unit: item.unit.id, minutes: round(item.unit.quiz.length * QUIZ_Q_MIN) });
      left -= cost;
      break; // one quiz per session
    }
  }

  // Time left over goes to going deeper.
  for (const d of goDeeper()) {
    const cost = d.minutes * p;
    if (cost <= left + 0.25) {
      steps.push(d);
      left -= cost;
    }
    if (left < 3) break;
  }

  if (!steps.length) {
    if (!currentUnit() && !goDeeper().length) notes.push("You've finished everything written so far. New units will appear here as they're added.");
    else notes.push('Nothing fits in that time. Try a longer session.');
  }
  if (p < 0.92 || p > 1.08) {
    const pct = Math.round(Math.abs(1 - p) * 100);
    notes.push(`Planned at your pace: you've been taking about ${pct}% ${p < 1 ? 'less' : 'more'} time than the estimates.`);
  }
  return finish(steps, notes);
}

function finish(steps, notes, extra = []) {
  const total = round(steps.reduce((a, s) => a + s.minutes * (progress.pace || 1), 0));
  return { steps, total, notes: [...extra, ...notes] };
}

function round(n) {
  return Math.round(n * 2) / 2;
}

// Driving: unlistened videos, the unit you're on first, audio-friendly
// first, filled to the length of the drive.
export function drivePlan(minutes) {
  const cur = currentUnit();
  const pool = allVideos
    .filter((v) => !progress.videos[v.id])
    .filter((v) => v.audio !== 'watch')
    .sort((a, b) => {
      const ua = a.unit === cur?.id ? 0 : 1;
      const ub = b.unit === cur?.id ? 0 : 1;
      if (ua !== ub) return ua - ub;
      if (a.unit !== b.unit) return a.unit - b.unit;
      return (a.order ?? 0) - (b.order ?? 0);
    });
  const picked = [];
  let left = minutes;
  for (const v of pool) {
    if (v.minutes <= left + 1.5) {
      picked.push(v);
      left -= v.minutes;
    }
  }
  if (!picked.length && pool.length) picked.push(pool.reduce((a, b) => (a.minutes < b.minutes ? a : b)));
  return { videos: picked, total: Math.round(picked.reduce((a, v) => a + v.minutes, 0)), remaining: pool.length - picked.length };
}

export function hasAnyCards() {
  return unlockedCards().length > 0;
}
