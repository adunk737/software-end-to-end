// Flashcard scheduling. Deliberately simple: three buttons, and the gap
// grows each time you know a card.
//   Missed → back tomorrow (and the gap starts over)
//   Got it → 4 days the first time, then ×2.5
//   Easy   → 10 days the first time, then ×4
import { progress, save, today } from './progress.svelte.js';
import { allCards, biteById } from './content.js';

const DAY = 86400000;

function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / DAY);
}

// A card joins your deck once you've finished the bite it belongs to.
export function unlockedCards() {
  return allCards.filter((c) => progress.bites[c.bite]?.done);
}

export function ensureScheduled() {
  let changed = false;
  for (const c of unlockedCards()) {
    if (!progress.cards[c.id]) {
      // New cards are first due the day after you learn them.
      progress.cards[c.id] = { due: today(1), interval: 0, reps: 0, lapses: 0 };
      changed = true;
    }
  }
  if (changed) save();
}

export function dueCards() {
  ensureScheduled();
  const t = today();
  return unlockedCards()
    .filter((c) => progress.cards[c.id].due <= t)
    .sort((a, b) => (progress.cards[a.id].due < progress.cards[b.id].due ? -1 : 1));
}

// When nothing is due, a 2-minute session still has something to do: the
// cards you've seen longest ago.
export function practiceCards(n) {
  ensureScheduled();
  return unlockedCards()
    .slice()
    .sort((a, b) => (progress.cards[a.id].due < progress.cards[b.id].due ? -1 : 1))
    .slice(0, n);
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
  };
  save();
}

// A wrong answer on a bite's check question brings that bite's cards forward
// to tomorrow, so the idea comes round again soon.
export function pullForwardBite(biteId) {
  const bite = biteById.get(biteId);
  if (!bite) return;
  const tomorrow = today(1);
  for (const c of bite.cards) {
    const s = progress.cards[c.id];
    if (s && s.due > tomorrow) s.due = tomorrow;
  }
  save();
}

export function deckStats() {
  ensureScheduled();
  const cards = unlockedCards();
  const t = today();
  let due = 0,
    learned = 0;
  for (const c of cards) {
    const s = progress.cards[c.id];
    if (s.due <= t) due++;
    if (s.interval >= 10) learned++;
  }
  return { total: cards.length, due, learned, upcoming: cards.length - due, daysTo: (d) => daysBetween(t, d) };
}

export function inDays(n) {
  if (n <= 1) return 'tomorrow';
  if (n < 30) return `in ${n} days`;
  const m = Math.round(n / 30);
  return m === 1 ? 'in a month' : `in ${m} months`;
}
