// Turns the raw files under content/ into the course the app reads. Pure: it
// takes strings and returns data, so the app (via Vite) and the audio script
// (via Node) build exactly the same lessons and pages.
import YAML from 'yaml';
import { marked } from 'marked';

marked.setOptions({ gfm: true, breaks: false });

const WORDS_PER_MIN = 180;
const MIN_PAGE_WORDS = 40; // a section shorter than this joins the page before it

export function splitFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  return { data: YAML.parse(m[1]) ?? {}, body: m[2] };
}

const wordCount = (md) => (md.match(/[A-Za-z0-9’']+/g) ?? []).length;

// A lesson file is: intro  <!-- full -->  sections (### headings)  <!-- app -->  "In your app".
// Pages: the intro is page 1, each ### section is a page (short ones fold
// into the page before), and "In your app" is the last page.
function buildPages(lessonId, body) {
  const [main, app = ''] = body.split(/<!--\s*app\s*-->/);
  const [intro, more = ''] = main.split(/<!--\s*full\s*-->/);
  const pages = [];
  const push = (title, md, kind = 'text') => pages.push({ title, md: md.trim(), kind });

  push(null, intro);
  const sections = more.split(/^(?=### )/m).map((s) => s.trim()).filter(Boolean);
  for (const s of sections) {
    const m = s.match(/^### (.+)\n([\s\S]*)$/);
    const title = m ? m[1].trim() : null;
    const last = pages[pages.length - 1];
    if (wordCount(s) < MIN_PAGE_WORDS && last && last.kind === 'text') last.md += '\n\n' + s;
    else push(title, s);
  }
  if (app.trim()) push('In your app', app, 'app');

  return pages.map((p, i) => ({
    ...p,
    id: `${lessonId}#p${i + 1}`,
    n: i + 1,
    words: wordCount(p.md),
    minutes: Math.max(1, Math.round(wordCount(p.md) / WORDS_PER_MIN)),
  }));
}

const STOP = new Set('the and that this with from your have what when they them then than into only just more most very each which their there will would about other these those some like does been were also because while where after before every being could should over such much many even here make made well back still both same take takes them its it’s isn’t don’t can’t'.split(' '));
function tokens(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/<[^>]+>/g, ' ')
      .match(/[a-z]{4,}/g)
      ?.filter((w) => !STOP.has(w)) ?? [],
  );
}

function naturalCompare(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Wraps the first mention of each known term on a page in a tappable span.
// Only terms introduced in an EARLIER lesson are linked — a term is never a
// link on the page that teaches it.
function linkTerms(html, terms) {
  if (!terms.length) return html;
  const done = new Set();
  return html
    .split(/(<[^>]+>)/)
    .map((part, i, arr) => {
      if (part.startsWith('<')) return part;
      // Leave headings and code alone.
      const prevTag = arr.slice(0, i).reverse().find((p) => p.startsWith('<')) ?? '';
      if (/^<(h\d|code|a)\b/i.test(prevTag)) return part;
      // Find every term's first match in the original text, then wrap the
      // ones that don't overlap, so one replacement can't be re-matched.
      const hits = [];
      for (const t of terms) {
        if (done.has(t.key)) continue;
        const re = new RegExp(`\\b(${t.match.map(escapeRe).join('|')})\\b`, t.exact ? '' : 'i');
        const m = part.match(re);
        if (m) hits.push({ t, start: m.index, end: m.index + m[0].length });
      }
      hits.sort((a, b) => a.start - b.start || b.end - a.end);
      let out = '';
      let at = 0;
      for (const h of hits) {
        if (h.start < at || done.has(h.t.key)) continue;
        done.add(h.t.key);
        out += part.slice(at, h.start) + `<button class="term" data-term="${h.t.key}">${part.slice(h.start, h.end)}</button>`;
        at = h.end;
      }
      return out + part.slice(at);
    })
    .join('');
}

// files: { course: string, units: [{ dir, unit: string, bites: [{ path, src }] }] }
export function buildCourse(files) {
  const outline = YAML.parse(files.course ?? 'parts: []');
  const unitsById = new Map();

  for (const f of files.units) {
    const u = YAML.parse(f.unit);
    const lessons = f.bites
      .map(({ path, src }) => {
        const { data, body } = splitFrontMatter(src);
        const id = String(data.id);
        return {
          id,
          path,
          unit: Number(u.id),
          title: data.title,
          level: data.level === 'deeper' ? 'deeper' : 'core',
          after: data.after ? String(data.after) : null,
          recap: data.recap ?? '',
          minutes: data.minutes?.full ?? data.minutes?.short ?? 5,
          pages: buildPages(id, body),
          check: (data.check ?? []).map((q, i) => ({ ...q, id: `${id}#q${i + 1}`, lesson: id })),
          cards: (data.cards ?? []).map((c, i) => ({ ...c, id: `${id}#c${i + 1}`, lesson: id })),
        };
      })
      .sort((a, b) => naturalCompare(a.id, b.id));

    unitsById.set(Number(u.id), {
      ...u,
      id: Number(u.id),
      lessons,
      terms: (u.terms ?? []).map((t) => ({ ...t, lesson: String(t.lesson), key: t.term.toLowerCase(), match: t.match ?? [t.term, t.term + 's'] })),
      videos: (u.videos ?? []).map((v) => ({ ...v, unit: Number(u.id) })),
      quiz: (u.quiz ?? []).map((q, i) => ({ ...q, id: `u${u.id}#q${i + 1}`, lesson: q.bite ? String(q.bite) : null })),
    });
  }

  const parts = (outline.parts ?? []).map((part) => ({
    title: part.title,
    units: (part.units ?? []).map((u) => {
      const full = unitsById.get(Number(u.id));
      return full ? { ...u, ...full, ready: true } : { ...u, id: Number(u.id), ready: false, lessons: [], videos: [], quiz: [], terms: [] };
    }),
  }));

  const units = parts.flatMap((p) => p.units);
  const lessons = units.flatMap((u) => u.lessons);
  // Reading order for linking terms: every lesson's position in the course.
  const orderOf = new Map(lessons.map((l, i) => [l.id, i]));
  const terms = units.flatMap((u) => u.terms);

  for (const l of lessons) {
    const known = terms.filter((t) => (orderOf.get(t.lesson) ?? Infinity) < orderOf.get(l.id));
    for (const p of l.pages) {
      p.html = linkTerms(marked.parse(p.md), known);
      p.tokens = tokens(p.md);
    }
  }

  return { parts, units, lessons, terms, exams: outline.exams ?? [] };
}

// Which page of a lesson best explains a flashcard or question: the page
// sharing the most distinctive words with it.
export function bestPage(lesson, text) {
  if (!lesson) return null;
  const t = tokens(text);
  let best = lesson.pages[0];
  let score = -1;
  for (const p of lesson.pages) {
    let s = 0;
    for (const w of t) if (p.tokens.has(w)) s++;
    if (s > score) {
      score = s;
      best = p;
    }
  }
  return best;
}
