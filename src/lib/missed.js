// Questions you got wrong come back. A missed question is asked again the
// next day (in Review, after the flashcards). Right twice in a row — the
// second time four days later — and it's retired. Wrong again and it starts
// over. Never required: Review is always optional.
import { progress, save, today } from './progress.svelte.js';
import { questionById } from './content.js';

export function noteAnswer(q, ok) {
  progress.missed ??= {};
  const m = progress.missed[q.id];
  if (!ok) {
    progress.missed[q.id] = { due: today(1), streak: 0, misses: (m?.misses ?? 0) + 1 };
  } else if (m) {
    // Answered right — wherever it was asked — moves it along.
    if (m.streak + 1 >= 2) delete progress.missed[q.id];
    else progress.missed[q.id] = { ...m, streak: m.streak + 1, due: today(4) };
  }
  save();
}

export function dueQuestions() {
  const t = today();
  return Object.entries(progress.missed ?? {})
    .filter(([id, m]) => m.due <= t && questionById.has(id))
    .sort((a, b) => (a[1].due < b[1].due ? -1 : 1))
    .map(([id]) => questionById.get(id));
}

export function missedCount() {
  return Object.keys(progress.missed ?? {}).filter((id) => questionById.has(id)).length;
}
