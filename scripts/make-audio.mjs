// Records the course as audio with macOS's built-in voices (`say`), so the
// Listen screen can play it like a podcast — screen locked, lock-screen and
// steering-wheel controls.
//
//   pnpm audio                     record anything new or changed
//   VOICE="Ava (Premium)" pnpm audio   use a particular voice
//   pnpm audio --all               re-record everything (e.g. after a voice change)
//   pnpm audio --dry=1.4           print what lesson 1.4 would say, record nothing
//
// One file per lesson (public/audio/lessons/1.4.m4a) with the time each page
// starts, and one per flashcard (question, a pause, the answer). The manifest
// (src/generated/audio.json) is bundled into the app. Unchanged text isn't
// re-recorded: each entry stores a hash of what was spoken.
//
// Needs a Mac: `say` and `afconvert` ship with macOS. Run it after editing
// content and commit the results — CI only builds the app.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { marked } from 'marked';
import { buildCourse } from '../src/lib/parse.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'public/audio');
const MANIFEST = path.join(ROOT, 'src/generated/audio.json');
const RATE = 22050;
const PAGE_GAP = 1.0; // seconds of silence between pages
const CARD_PAUSE_MS = 3500; // time to answer in your head
const ALL = process.argv.includes('--all');
const DRY = process.argv.find((a) => a.startsWith('--dry='))?.slice(6); // --dry=1.4 prints what would be spoken

// ---- voice ---------------------------------------------------------------

function pickVoice() {
  if (process.env.VOICE) return process.env.VOICE;
  const list = execFileSync('say', ['-v', '?'], { encoding: 'utf8' })
    .split('\n')
    .map((l) => l.match(/^(.+?)\s{2,}(\w\w[_-]\w\w)/))
    .filter(Boolean)
    .map((m) => ({ name: m[1].trim(), lang: m[2] }))
    .filter((v) => v.lang.startsWith('en_US') || v.lang.startsWith('en-US'));
  return (
    list.find((v) => /premium/i.test(v.name))?.name ??
    list.find((v) => /enhanced/i.test(v.name))?.name ??
    list.find((v) => v.name === 'Samantha')?.name ??
    list[0]?.name
  );
}

// ---- text for speaking ----------------------------------------------------

function inline(tokens) {
  return (tokens ?? [])
    .map((t) => {
      if (t.type === 'text' || t.type === 'escape') return t.tokens ? inline(t.tokens) : t.text;
      if (t.type === 'codespan') return t.text;
      if (t.type === 'br') return '. ';
      if (t.tokens) return inline(t.tokens);
      return t.text ?? '';
    })
    .join('');
}

function sentence(s) {
  s = s.trim();
  if (!s) return '';
  return /[.!?:]$/.test(s) ? s : s + '.';
}

function blockText(t) {
  switch (t.type) {
    case 'heading':
      return sentence(inline(t.tokens));
    case 'paragraph':
      return inline(t.tokens);
    case 'list':
      return t.items.map((it) => sentence(it.tokens.map(blockText).join(' '))).join(' ');
    case 'list_item':
    case 'text':
      return t.tokens ? inline(t.tokens) : t.text;
    case 'table': {
      // A table read aloud: one sentence per row, naming each column.
      const head = t.header.map((h) => inline(h.tokens).trim());
      return t.rows
        .map((row) => {
          const cells = row.map((c) => inline(c.tokens).trim());
          if (!head[0]) return sentence(`${cells[0]}: ` + cells.slice(1).map((c, i) => `${head[i + 1]}, ${c}`).join('; '));
          return sentence(cells.map((c, i) => `${head[i]}, ${c}`).join('; '));
        })
        .join(' ');
    }
    case 'blockquote':
      return t.tokens.map(blockText).join(' ');
    case 'code':
      // Code read aloud symbol by symbol is noise; point at the screen instead.
      return 'There is an example of this on the screen.';
    case 'space':
    case 'hr':
      return '';
    default:
      return t.text ?? '';
  }
}

const SAY_AS = [
  [/10¹²/g, '10 to the power of 12'],
  [/(^|\s)\*(?=\s|$|[.,;])/g, '$1star'],
  [/~\s?/g, 'about '],
  [/(\d)\s?ns\b/g, '$1 nanoseconds'],
  [/(\d)\s?GHz\b/g, '$1 gigahertz'],
  [/(\d)\s?MHz\b/g, '$1 megahertz'],
  [/\bKB\b/g, 'kilobytes'],
  [/\bMB\b/g, 'megabytes'],
  [/\bGB\b/g, 'gigabytes'],
  [/\bTB\b/g, 'terabytes'],
  [/\bKiB, MiB, GiB, TiB\b/g, 'K I B, M I B, G I B and T I B'],
  [/\bvs\.?\b/g, 'versus'],
  [/(\d)–(\d)/g, '$1 to $2'],
  [/→/g, ' then '],
  [/×/g, ' times '],
  [/\s[—–]\s/g, ', '],
  [/[—–]/g, ', '],
  [/\(([^)]*)\)/g, ', $1,'],
  [/"/g, ''],
  [/\s+,/g, ','],
  [/,\s*,/g, ','],
  [/,\s*\./g, '.'],
  [/,\s*;/g, ';'],
  [/,\s*:/g, ':'],
  [/\s{2,}/g, ' '],
];

function speakable(md) {
  let s = marked.lexer(md).map(blockText).filter(Boolean).join(' ');
  for (const [re, to] of SAY_AS) s = s.replace(re, to);
  return s.trim();
}

// ---- audio ----------------------------------------------------------------

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-audio-'));

function sayToPcm(text, voice) {
  const txt = path.join(tmp, 'in.txt');
  const wav = path.join(tmp, 'out.wav');
  fs.writeFileSync(txt, text);
  execFileSync('say', ['-v', voice, '-f', txt, '-o', wav, '--file-format=WAVE', `--data-format=LEI16@${RATE}`]);
  return readPcm(wav);
}

function readPcm(file) {
  const b = fs.readFileSync(file);
  let i = 12;
  while (i < b.length) {
    const id = b.toString('ascii', i, i + 4);
    const size = b.readUInt32LE(i + 4);
    if (id === 'fmt ') {
      const ch = b.readUInt16LE(i + 10);
      const rate = b.readUInt32LE(i + 12);
      if (ch !== 1 || rate !== RATE) throw new Error(`unexpected WAV format ${ch}ch ${rate}Hz`);
    }
    if (id === 'data') return b.subarray(i + 8, i + 8 + size);
    i += 8 + size + (size % 2);
  }
  throw new Error('no data chunk in ' + file);
}

const silence = (sec) => Buffer.alloc(Math.round(sec * RATE) * 2);
const seconds = (pcm) => pcm.length / 2 / RATE;

function writeM4a(pcm, outFile) {
  const wav = path.join(tmp, 'joined.wav');
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(wav, Buffer.concat([h, pcm]));
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync('afconvert', [wav, outFile, '-f', 'm4af', '-d', 'aac', '-b', '48000']);
}

const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

// ---- course -----------------------------------------------------------------

function loadCourse() {
  const unitsDir = path.join(ROOT, 'content/units');
  return buildCourse({
    course: fs.readFileSync(path.join(ROOT, 'content/course.yaml'), 'utf8'),
    units: fs.readdirSync(unitsDir).sort().map((dir) => ({
      dir,
      unit: fs.readFileSync(path.join(unitsDir, dir, 'unit.yaml'), 'utf8'),
      bites: fs
        .readdirSync(path.join(unitsDir, dir, 'bites'))
        .filter((f) => f.endsWith('.md'))
        .map((f) => ({ path: f, src: fs.readFileSync(path.join(unitsDir, dir, 'bites', f), 'utf8') })),
    })),
  });
}

function lessonScript(lesson) {
  return lesson.pages.map((p, i) => {
    let t = speakable(p.md);
    // A section page opens with its heading, read as a short sentence.
    if (p.kind === 'app') t = 'In your app. ' + t;
    if (i === 0) t = `Lesson ${lesson.id}. ${sentence(speakable(lesson.title.replace(/'/g, '')))} ` + t;
    return t;
  });
}

function main() {
  if (DRY) {
    const l = loadCourse().lessons.find((x) => x.id === DRY);
    lessonScript(l).forEach((t, i) => console.log(`--- page ${i + 1}\n${t}\n`));
    for (const c of l.cards) console.log(`card: ${speakable(c.front)} [pause] ${speakable(c.back)}`);
    return;
  }
  const voice = pickVoice();
  if (!voice) throw new Error('No English voice found. Install one in System Settings → Accessibility → Spoken Content.');
  const course = loadCourse();
  const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
  manifest.lessons ??= {};
  manifest.cards ??= {};
  manifest.voice = voice;
  console.log(`Voice: ${voice}`);

  let made = 0;
  const keepLessons = new Set();
  for (const lesson of course.lessons.filter((l) => l.level === 'core')) {
    keepLessons.add(lesson.id);
    const script = lessonScript(lesson);
    const h = hash(voice + '\n' + script.join('\n---\n'));
    const file = `lessons/${lesson.id}.m4a`;
    if (!ALL && manifest.lessons[lesson.id]?.hash === h && fs.existsSync(path.join(OUT, file))) continue;
    const parts = [];
    const starts = [];
    let at = 0;
    script.forEach((text, i) => {
      if (i) {
        parts.push(silence(PAGE_GAP));
        at += PAGE_GAP;
      }
      starts.push(Math.round(at * 10) / 10);
      const pcm = sayToPcm(text, voice);
      parts.push(pcm);
      at += seconds(pcm);
    });
    writeM4a(Buffer.concat(parts), path.join(OUT, file));
    manifest.lessons[lesson.id] = { file, seconds: Math.round(at * 10) / 10, pages: starts, hash: h };
    made++;
    console.log(`  lesson ${lesson.id}  ${Math.round(at / 60)} min  ${starts.length} pages`);
  }

  const keepCards = new Set();
  for (const lesson of course.lessons) {
    for (const c of lesson.cards) {
      keepCards.add(c.id);
      const text = `${speakable(c.front)} [[slnc ${CARD_PAUSE_MS}]] ${speakable(c.back)}`;
      const h = hash(voice + '\n' + text);
      const file = `cards/${c.id.replace('#', '-')}.m4a`;
      if (!ALL && manifest.cards[c.id]?.hash === h && fs.existsSync(path.join(OUT, file))) continue;
      const pcm = sayToPcm(text, voice);
      writeM4a(Buffer.concat([pcm, silence(1.2)]), path.join(OUT, file));
      manifest.cards[c.id] = { file, seconds: Math.round(seconds(pcm) * 10) / 10, hash: h };
      made++;
    }
  }

  // Forget (and delete) audio for lessons and cards that no longer exist.
  for (const [id, e] of Object.entries(manifest.lessons)) if (!keepLessons.has(id)) { fs.rmSync(path.join(OUT, e.file), { force: true }); delete manifest.lessons[id]; }
  for (const [id, e] of Object.entries(manifest.cards)) if (!keepCards.has(id)) { fs.rmSync(path.join(OUT, e.file), { force: true }); delete manifest.cards[id]; }

  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  fs.rmSync(tmp, { recursive: true, force: true });
  const total = Object.values(manifest.lessons).reduce((a, l) => a + l.seconds, 0);
  console.log(`${made} file(s) recorded · ${Object.keys(manifest.lessons).length} lessons (${Math.round(total / 60)} min) · ${Object.keys(manifest.cards).length} cards`);
}

main();
