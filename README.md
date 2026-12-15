# Software, end to end

A self-paced course on how software works — from the CPU up to databases,
deploys and AI coding assistants — built to fit into small pockets of the day.
It's about **understanding**, not learning to program: by the end you should be
able to follow what a developer (or an AI assistant) is doing and why.

**Open it on your phone:** https://adunk737.github.io/software-end-to-end/
then Share → **Add to Home Screen**. It works offline after the first visit.

## How it works

- **One button: Continue.** It opens exactly where you stopped, down to the
  page. Lessons are split into short pages, so you can stop anywhere and
  pick up there next time. Nothing is sized to a time slot.
- **Coming back after a break**, Continue first shows what you need to get
  going again: nothing (same day), where you were (1–3 days), that plus a
  three-card warm-up (4+ days), or the unit so far with re-read links (2+
  weeks).
- **Flashcards and quizzes are optional** and never block the course. Miss a
  card and "Take me back" opens the page that explained it; quiz results list
  the page to re-read for every miss.
- **Key terms are tappable** on every page after the lesson that teaches them,
  with a link back to where they were explained. Each lesson opens with a
  one-line "Previously".
- **Listen** (for the car) plays the lessons as audio from your Continue point,
  page by page, moving your place along — screen locked, with lock-screen and
  steering-wheel controls and 1–1.75× speed. Also hands-free flashcards
  (question, pause, answer) and the unit videos.
- **Progress** is kept on the phone (no account). Progress → Back up saves it
  as a file; Restore puts it back on a new phone.

## The course

21 units in five parts — Foundations, Networks, Code, Building software, The
wider picture — with a midterm after Unit 10 and a final after Unit 21. Each
unit has core lessons (the baseline, and what the quizzes test) and optional
side trips. The outline is `content/course.yaml`; a unit shows as "Soon"
until its folder exists.

## Adding or editing content

Everything is plain text under `content/`, editable straight on GitHub:

```
content/course.yaml                         the outline
content/units/01-how-a-computer-works/
  unit.yaml                                 videos + the unit quiz
  bites/1.4-memory-vs-storage.md            one lesson per file
```

A lesson is Markdown with YAML at the top:

```markdown
---
id: "1.4"
title: "Memory vs storage"
recap: "One or two sentences — used for Previously and Where you were."
minutes: { full: 6 }
check:                       # 2–3 quick-check questions (core bites)
  - q: "…?"
    options: ["…", "…", "…", "…"]
    answer: 1                # index into options, from 0
    why: "…"
cards:
  - front: "…"
    back: "…"
---
The opening page.

<!-- full -->
### A section
Each ### section becomes its own page (very short ones join the page before).

<!-- app -->
The same idea in PayrollHub.
```

Side trips add `level: deeper` and `after: "1.3"` (the lesson they build on),
and need no check questions or "In your app" part. Key terms live in
`unit.yaml` under `terms:`.

Videos in `unit.yaml` carry their real length and `audio: good` (works with the
screen off — used for Driving) or `audio: watch` (needs the screen).

`pnpm check` validates every file; the publish workflow runs it too, so a
mistake blocks the deploy rather than breaking the app.

## Audio

Lessons and flashcards are recorded with macOS's built-in voices:

```
pnpm audio                          # record anything new or changed
VOICE="Ava (Premium)" pnpm audio --all   # re-record everything in a new voice
pnpm audio --dry=1.4                # print what lesson 1.4 would say
```

It needs a Mac (`say` and `afconvert`). Commit the files in `public/audio`
and `src/generated/audio.json` — the publish workflow only builds the app.
For a natural voice, download one marked "(Premium)" in System Settings →
Accessibility → Spoken Content → System voice → Manage Voices; the script
picks a Premium voice automatically when one is installed.

## Running it locally

```
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # → dist/
```

Built with Svelte 5 and Vite. No server, no database, no tracking.
