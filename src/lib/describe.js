import { biteById, unitById } from './content.js';

// One line of words for a session step, used on the plan and the resume card.
export function describe(s) {
  if (s.type === 'cards') return { title: s.practice ? 'Flashcard practice' : 'Flashcards', sub: `${s.ids.length} ${s.practice ? 'to practise' : 'due'}` };
  if (s.type === 'check') return { title: 'Quick check', sub: `${biteById.get(s.bite)?.check.length ?? 0} questions` };
  if (s.type === 'quiz') {
    const u = unitById.get(s.unit);
    return { title: `Unit ${u.id} quiz`, sub: `${u.quiz.length} questions · pass at 80%` };
  }
  const b = biteById.get(s.id);
  if (!b) return { title: 'A bite', sub: '' };
  let sub = s.version === 'full' ? (b.html.app ? 'Full version, with "In your app"' : 'Full version') : 'Short version';
  if (s.deeper) sub = 'Go deeper';
  if (s.upgrade) sub = 'The full version of one you read short';
  return { title: `${b.id} ${b.title}`, sub };
}
