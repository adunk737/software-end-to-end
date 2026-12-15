# Software, end to end

A self-paced course on how software works — from the CPU up to databases,
deploys and AI coding assistants — built to fit into small pockets of the day.
It's about **understanding**, not learning to program: by the end you should be
able to follow what a developer (or an AI assistant) is doing and why.

**Open it on your phone:** https://adunk737.github.io/software-end-to-end/
then Share → **Add to Home Screen**. It works offline after the first visit.

## How it works

- **Tell it how much time you have** — 2, 5, 10, 20 or 45+ minutes — and it
  builds a session to fit: flashcards that are due, the next bite, a quick
  check, the unit quiz when you're ready. It learns your pace and plans with it.
- **Bites** are 3–6 minute lessons. Each has a short version and a full one;
  short sessions get the short version and the rest waits in "Go deeper".
- **"In your app"** ends most bites by showing the same idea in PayrollHub.
- **Flashcards** come back on a schedule: missed → tomorrow, got it → 4 days,
  easy → 10 days, and the gap grows each time.
- **Driving** builds a YouTube playlist of audio-friendly videos to fit your
  drive.
- **Progress** is kept on the phone (no account). Progress → Back up saves it
  as a file; Restore puts it back on a new phone.

## The course

21 units in five parts — Foundations, Networks, Code, Building software, The
wider picture — with a midterm after Unit 10 and a final after Unit 21. Each
unit has core bites (the baseline, and all the quizzes test) and optional "Go
deeper" bites. The outline is `content/course.yaml`; a unit shows as "Soon"
until its folder exists.

## Adding or editing content

Everything is plain text under `content/`, editable straight on GitHub:

```
content/course.yaml                         the outline
content/units/01-how-a-computer-works/
  unit.yaml                                 videos + the unit quiz
  bites/1.4-memory-vs-storage.md            one bite per file
```

A bite is Markdown with YAML at the top:

```markdown
---
id: "1.4"
title: "Memory vs storage"
minutes: { short: 3, full: 6 }
check:                       # 2–3 quick-check questions (core bites)
  - q: "…?"
    options: ["…", "…", "…", "…"]
    answer: 1                # index into options, from 0
    why: "…"
cards:
  - front: "…"
    back: "…"
---
The short version.

<!-- full -->
The rest of the full version.

<!-- app -->
The same idea in PayrollHub.
```

"Go deeper" bites add `level: deeper` and `after: "1.3"` (the core bite they
build on), and need no check questions or "In your app" part.

Videos in `unit.yaml` carry their real length and `audio: good` (works with the
screen off — used for Driving) or `audio: watch` (needs the screen).

`pnpm check` validates every file; the publish workflow runs it too, so a
mistake blocks the deploy rather than breaking the app.

## Running it locally

```
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # → dist/
```

Built with Svelte 5 and Vite. No server, no database, no tracking.
