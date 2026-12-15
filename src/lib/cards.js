// Flashcard scheduling. Deliberately simple: three buttons, and the gap
// grows each time you know a card.
//   Missed → back tomorrow (and the gap starts over)
//   Got it → 4 days the first time, then ×2.5
//   Easy   → 10 days the first time, then ×4
import { progress, save, today, dayString } from './progress.svelte.js';
import { allCards, lessonById } from './content.js';

// A card joins your deck once you've finished the lesson it belongs to.
export function unlockedCards() {
  return allCards.filter((c) => progress.lessons[c.lesson]?.done);
}

// A card's schedule. Cards you haven't rated yet have no saved state; they're
// first due the day after you finished their lesson. Reading never writes,
// so this is safe inside the screens' reactive code.
export function stateOf(c) {
  const saved = progress.cards[c.id];
  if (saved) return saved;
  const at = progress.lessons[c.lesson]?.at ?? Date.now();
  const d = new Date(at);
  d.setDate(d.getDate() + 1);
  return { due: dayString(d), interval: 0, reps: 0, lapses: 0 };
}

// Kept for callers that used to need it; scheduling is now computed.
export function ensureScheduled() {}

const byDue = (a, b) => (stateOf(a).due < stateOf(b).due ? -1 : 1);

export function dueCards() {
  const t = today();
  return unlockedCards()
    .filter((c) => stateOf(c).due <= t)
    .sort(byDue);
}

// Cards you haven't been asked today, longest-ago first — for practice when
// nothing is due.
export function practiceCards(n) {
  const t = today();
  return unlockedCards()
    .filter((c) => stateOf(c).due > t)
    .sort(byDue)
    .slice(0, n);
}

// A few cards from the lessons you most recently finished — the warm-up after
// a few days away.
export function warmupCards(n = 3) {
  const done = Object.entries(progress.lessons)
    .filter(([, s]) => s.done)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id]) => id);
  const out = [];
  for (const id of done) {
    for (const c of lessonById.get(id)?.cards ?? []) {
      // Not ones you've already been asked today.
      if (out.length < n && progress.cards[c.id]?.last !== today()) out.push(c);
    }
    if (out.length >= n) break;
  }
  return out;
}

export function nextIntervals(id) {
  const s = progress.cards[id] ?? { interval: 0 };
  return {
    missed: 1,
    got: s.interval ? Math.max(4, Math.round(s.interval * 2.5)) : 4,
    easy: s.interval ? Math.max(10, Math.round(s.interval * 4)) : 10,
  };
}

export function rateCard(id, rating) {
  const s = progress.cards[id] ?? { due: today(), interval: 0, reps: 0, lapses: 0 };
  const iv = nextIntervals(id)[rating];
  progress.cards[id] = {
    due: today(iv),
    interval: rating === 'missed' ? 0 : iv,
    reps: s.reps + 1,
    lapses: s.lapses + (rating === 'missed' ? 1 : 0),
    last: today(),
  };
  progress.lastActive = Date.now();
  save();
}

// A wrong answer on a lesson's question brings that lesson's cards forward
// to tomorrow, so the idea comes round again soon.
export function pullForwardLesson(lessonId) {
  const lesson = lessonById.get(lessonId);
  if (!lesson) return;
  const tomorrow = today(1);
  for (const c of lesson.cards) {
    const s = stateOf(c);
    if (s.due > tomorrow) progress.cards[c.id] = { ...s, due: tomorrow };
  }
  save();
}

export function deckStats() {
  const cards = unlockedCards();
  const t = today();
  let due = 0,
    learned = 0;
  for (const c of cards) {
    const s = stateOf(c);
    if (s.due <= t) due++;
    if (s.interval >= 10) learned++;
  }
  return { total: cards.length, due, learned, upcoming: cards.length - due };
}

export function inDays(n) {
  if (n <= 1) return 'tomorrow';
  if (n < 30) return `in ${n} days`;
  const m = Math.round(n / 30);
  return m === 1 ? 'in a month' : `in ${m} months`;
}
