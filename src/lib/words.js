// Small word helpers shared by the build (parse.js) and the app (path.js),
// kept apart from parse.js so the app doesn't bundle the Markdown and YAML
// parsers.
const STOP = new Set('the and that this with from your have what when they them then than into only just more most very each which their there will would about other these those some like does been were also because while where after before every being could should over such much many even here make made well back still both same take takes them its it’s isn’t don’t can’t'.split(' '));
export function tokens(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/<[^>]+>/g, ' ')
      .match(/[a-z]{4,}/g)
      ?.filter((w) => !STOP.has(w)) ?? [],
  );
}


// Which page of a lesson best explains a flashcard or question: the page
// sharing the most distinctive words with it.
export function bestPage(lesson, text) {
  if (!lesson) return null;
  const t = tokens(text);
  let best = lesson.pages[0];
  let score = -1;
  for (const p of lesson.pages) {
    p.tokens ??= tokens(p.html ?? p.md ?? '');
    let s = 0;
    for (const w of t) if (p.tokens.has(w)) s++;
    if (s > score) {
      score = s;
      best = p;
    }
  }
  return best;
}
