// Loads the course from content/ at build time. Nothing here is fetched at
// run time: every lesson, question and card is bundled into the app, which is
// why it works offline.
//
//   content/course.yaml                     the outline: parts, units, exams
//   content/units/<NN-slug>/unit.yaml       one unit: videos and its quiz
//   content/units/<NN-slug>/bites/*.md      one bite per file (YAML front
//                                           matter + Markdown body)
import YAML from 'yaml';
import { marked } from 'marked';

const courseRaw = import.meta.glob('/content/course.yaml', { query: '?raw', import: 'default', eager: true });
const unitRaw = import.meta.glob('/content/units/*/unit.yaml', { query: '?raw', import: 'default', eager: true });
const biteRaw = import.meta.glob('/content/units/*/bites/*.md', { query: '?raw', import: 'default', eager: true });

marked.setOptions({ gfm: true, breaks: false });

function splitFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  return { data: YAML.parse(m[1]) ?? {}, body: m[2] };
}

// A bite body has up to three parts, split by HTML comments:
//   short text  <!-- full -->  the rest of the full version  <!-- app -->  "In your app"
function parseBite(path, src) {
  const { data, body } = splitFrontMatter(src);
  const [main, app = ''] = body.split(/<!--\s*app\s*-->/);
  const [short, more = ''] = main.split(/<!--\s*full\s*-->/);
  const id = String(data.id);
  return {
    id,
    path,
    title: data.title,
    level: data.level === 'deeper' ? 'deeper' : 'core',
    // A deeper bite opens once the core bite it builds on is read.
    after: data.after ? String(data.after) : null,
    minutes: { short: data.minutes?.short ?? 3, full: data.minutes?.full ?? data.minutes?.short ?? 5 },
    hasFull: more.trim().length > 0 || app.trim().length > 0,
    html: { short: marked.parse(short.trim()), more: marked.parse(more.trim()), app: marked.parse(app.trim()) },
    check: (data.check ?? []).map((q, i) => ({ ...q, id: `${id}#q${i + 1}` })),
    cards: (data.cards ?? []).map((c, i) => ({ ...c, id: `${id}#c${i + 1}`, bite: id })),
  };
}

function naturalId(a, b) {
  const pa = a.id.split('.').map(Number);
  const pb = b.id.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

const outline = YAML.parse(Object.values(courseRaw)[0] ?? 'parts: []');

const unitsById = new Map();
for (const [path, src] of Object.entries(unitRaw)) {
  const dir = path.replace(/\/unit\.yaml$/, '');
  const u = YAML.parse(src);
  const bites = Object.entries(biteRaw)
    .filter(([p]) => p.startsWith(dir + '/bites/'))
    .map(([p, s]) => parseBite(p, s))
    .sort(naturalId);
  unitsById.set(Number(u.id), {
    ...u,
    id: Number(u.id),
    bites,
    videos: (u.videos ?? []).map((v) => ({ ...v, unit: Number(u.id) })),
    quiz: (u.quiz ?? []).map((q, i) => ({ ...q, id: `u${u.id}#q${i + 1}` })),
  });
}

// The outline lists every unit, written or not. A unit is "ready" once its
// folder exists; the rest show as coming soon.
export const parts = (outline.parts ?? []).map((part) => ({
  title: part.title,
  units: (part.units ?? []).map((u) => {
    const full = unitsById.get(Number(u.id));
    return full ? { ...u, ...full, ready: true } : { ...u, id: Number(u.id), ready: false, bites: [], videos: [], quiz: [] };
  }),
}));

export const exams = outline.exams ?? [];
export const units = parts.flatMap((p) => p.units);
export const readyUnits = units.filter((u) => u.ready);
export const allBites = readyUnits.flatMap((u) => u.bites.map((b) => ({ ...b, unit: u.id })));
export const allCards = allBites.flatMap((b) => b.cards.map((c) => ({ ...c, unit: b.unit })));
export const allVideos = readyUnits.flatMap((u) => u.videos);

export const biteById = new Map(allBites.map((b) => [b.id, b]));
export const cardById = new Map(allCards.map((c) => [c.id, c]));
export const unitById = new Map(units.map((u) => [u.id, u]));
