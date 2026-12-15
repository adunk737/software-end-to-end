// The midterm (after Unit 10) and the final (after Unit 21). Each sitting
// draws a fresh set from the unit quizzes it covers, spread evenly across
// the units, so a retake isn't the same test. Optional, like everything
// else; misses come back in Review like any other question.
import { progress, save } from './progress.svelte.js';
import { exams, units } from './content.js';

export const EXAM_PASS = 0.8;

export function examList() {
  return exams.map((e, i) => {
    const covered = units.filter((u) => u.id <= Number(e.after));
    return {
      ...e,
      n: i,
      units: covered,
      // Open once every unit it covers has been written.
      ready: covered.length > 0 && covered.every((u) => u.ready && u.quiz.length),
      questions: Number(e.questions ?? 40),
    };
  });
}

// You're "due" an exam once you've finished every core lesson it covers.
export function examDue(e) {
  return e.ready && e.units.every((u) => u.lessons.filter((l) => l.level === 'core').every((l) => progress.lessons[l.id]?.done)) && !progress.exams?.[e.n]?.passed;
}

function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

// Round-robin across units so every unit is represented, then shuffle.
export function drawQuestions(e) {
  const pools = e.units.map((u) => shuffle(u.quiz));
  const out = [];
  while (out.length < e.questions && pools.some((p) => p.length)) {
    for (const p of pools) if (p.length && out.length < e.questions) out.push(p.pop());
  }
  return shuffle(out);
}

export function recordExam(n, r) {
  progress.exams ??= {};
  const pct = r.right / r.total;
  const prev = progress.exams[n];
  progress.exams[n] = { last: pct, best: Math.max(pct, prev?.best ?? 0), passed: !!prev?.passed || pct >= EXAM_PASS, at: Date.now() };
  progress.results['exam:' + n] = { ...r, at: Date.now() };
  save();
}
