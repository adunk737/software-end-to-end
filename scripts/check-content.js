// Checks every unit before it ships: answers point at a real option, ids are
// unique, bites have the parts they need. `pnpm check`; CI runs it too.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const root = path.resolve('content');
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);

function checkQuestions(where, qs) {
  (qs ?? []).forEach((q, i) => {
    const w = `${where} q${i + 1}`;
    if (!q.q) err(w, 'no question text');
    if (!Array.isArray(q.options) || q.options.length < 2) err(w, 'needs at least 2 options');
    else if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) err(w, `answer ${q.answer} is not an option index`);
    if (!q.why) err(w, 'no "why" explanation');
  });
}

const course = YAML.parse(fs.readFileSync(path.join(root, 'course.yaml'), 'utf8'));
const outlineIds = new Set(course.parts.flatMap((p) => p.units.map((u) => Number(u.id))));

const seenBites = new Set();
const allTerms = new Set();
const seenVideos = new Set();
let bites = 0, cards = 0, questions = 0;

for (const dir of fs.readdirSync(path.join(root, 'units')).sort()) {
  const ud = path.join(root, 'units', dir);
  const unit = YAML.parse(fs.readFileSync(path.join(ud, 'unit.yaml'), 'utf8'));
  if (!outlineIds.has(Number(unit.id))) err(dir, `unit id ${unit.id} isn't in course.yaml`);
  checkQuestions(`${dir} quiz`, unit.quiz);
  questions += unit.quiz?.length ?? 0;
  for (const v of unit.videos ?? []) {
    if (!/^[\w-]{11}$/.test(v.id)) err(dir, `video id "${v.id}" doesn't look like a YouTube id`);
    if (seenVideos.has(v.id)) err(dir, `video ${v.id} listed twice`);
    seenVideos.add(v.id);
    if (!v.minutes) err(dir, `video ${v.id} has no minutes`);
    if (!['good', 'watch'].includes(v.audio)) err(dir, `video ${v.id} audio must be good or watch`);
  }
  for (const f of fs.readdirSync(path.join(ud, 'bites')).filter((f) => f.endsWith('.md'))) {
    const src = fs.readFileSync(path.join(ud, 'bites', f), 'utf8');
    const m = src.match(/^---\n([\s\S]*?)\n---\n/);
    if (!m) { err(f, 'no front matter'); continue; }
    let d;
    try { d = YAML.parse(m[1]); } catch (e) { err(f, 'front matter: ' + e.message); continue; }
    const id = String(d.id);
    if (!f.startsWith(id + '-')) err(f, `file name should start with its id ${id}`);
    if (!id.startsWith(unit.id + '.')) err(f, `id ${id} isn't in unit ${unit.id}`);
    if (seenBites.has(id)) err(f, `duplicate bite id ${id}`);
    seenBites.add(id);
    if (!d.title) err(f, 'no title');
    if (!d.recap) err(f, 'needs a one- or two-sentence recap (used in "Previously" and "Where you were")');
    if (!d.minutes?.full) err(f, 'minutes.full (the lesson length) is required');
    if (d.level !== 'deeper') {
      if (!(d.check?.length >= 2)) err(f, 'core bites need at least 2 check questions');
      if (!/<!--\s*app\s*-->/.test(src)) err(f, 'core bites need an "In your app" part');
    }
    if (!(d.cards?.length >= 1)) err(f, 'needs at least one flashcard');
    for (const c of d.cards ?? []) if (!c.front || !c.back) err(f, 'a card is missing front or back');
    checkQuestions(f, d.check);
    bites++; cards += d.cards?.length ?? 0; questions += d.check?.length ?? 0;
  }
  for (const q of unit.quiz ?? []) if (q.bite && !seenBites.has(String(q.bite))) err(`${dir} quiz`, `points at lesson ${q.bite}, which doesn't exist`);
  const seenTerms = new Set();
  for (const t of unit.terms ?? []) {
    if (!t.term || !t.def) err(`${dir} terms`, 'a term needs term and def');
    if (!seenBites.has(String(t.lesson))) err(`${dir} terms`, `"${t.term}" points at lesson ${t.lesson}, which doesn't exist`);
    if (seenTerms.has(t.term?.toLowerCase()) || allTerms.has(t.term?.toLowerCase())) err(`${dir} terms`, `"${t.term}" is already a term (here or in an earlier unit)`);
    seenTerms.add(t.term?.toLowerCase());
  }
  for (const t of seenTerms) allTerms.add(t);
}

if (errors.length) {
  console.error(errors.map((e) => '✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`✓ content ok — ${bites} lessons, ${cards} flashcards, ${questions} questions, ${seenVideos.size} videos`);
