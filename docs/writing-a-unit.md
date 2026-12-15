# Writing a unit

How every unit of *Software, end to end* is written. Units 1–3
(`content/units/01-…` to `03-…`) are the worked examples. Read at least one
whole unit before writing, and match it.

## Who it's for

One reader: a non-programmer who runs HR and payroll systems at a healthcare
company. Every day they work with developers and an AI coding assistant on
**PayrollHub**, their company's internal Go + SvelteKit app. The goal is
understanding how software works end to end. It is not learning to program.
Write so they could follow what a developer is doing, and why, without ever
writing code themselves. The baseline is a solid entry-level college course
for non-majors.

## Voice

- Plain, warm, exact. Short sentences. Explain every term the first time it
  appears; the lesson that teaches a term is the only place it is defined.
- Concrete before abstract: an everyday example, then the idea, then the
  general rule.
- **US spelling and usage** (color, recognize, behavior, center, period).
- No filler ("In this lesson we will…"), no hype, no exclamation marks.
- Never invent facts, statistics, dates or quotes. Where something is
  disputed or approximate, say so ("about", "roughly", "is still argued
  about"). If you aren't sure a fact is true, leave it out.

## Files

```
content/units/NN-slug/
  unit.yaml
  bites/N.1-slug.md … bites/N.13-slug.md
```

`NN-slug` is the unit number, two digits, plus a slug of the title, e.g.
`04-the-internet`. Lesson ids are `N.M`, and each file name starts with its id.

### A unit has

- **8 core lessons**, `N.1`–`N.8`, in teaching order. Each is about 350–550
  words.
- **5 side trips**, `N.9`–`N.13`: optional, about 250–400 words, each
  building on one core lesson.

### Core lesson front matter

```yaml
---
id: "4.3"
title: "Short title"
recap: "One or two sentences summing up the whole lesson. Shown as 'Previously' and in 'Where you were'."
minutes: { full: 6 }          # roughly words ÷ 180, rounded up, plus 1
check:                        # exactly 3
  - q: "Question?"
    options: ["…", "…", "…", "…"]   # 3–4 options, one right
    answer: 1                        # index of the right option, from 0
    why: "Why that's right, in one or two sentences."
cards:                        # 2–3 flashcards
  - front: "Question side"
    back: "Answer side, one or two sentences."
---
```

Use double-quoted YAML strings. Inside them, use single quotes, or escape
double quotes as `\"`. Vary which option index is the answer; don't always use 1.

### Core lesson body

```markdown
The opening page: the core idea, about 120–200 words.

<!-- full -->

### A section heading
A section, 50–150 words. Each ### section becomes its own page in the app
(a section under 40 words is merged into the one before, so keep them above
that).

### Another section
…

<!-- app -->
The "In your app" page, 50–120 words: the same idea, shown in PayrollHub.
```

- Two to four `###` sections after `<!-- full -->`.
- Tables, short lists and bold key terms are welcome. Keep code blocks rare
  and tiny (audio skips them and says "there's an example on screen"). When
  you include code, make it readable to a non-programmer and explain it in
  the text.
- Don't use `#` or `##` headings, images or HTML.

### Side trip front matter

```yaml
---
id: "4.9"
title: "…"
level: deeper
after: "4.2"           # the core lesson it builds on
recap: "…"
minutes: { full: 5 }
cards:                 # 1–2
  - front: "…"
    back: "…"
---
```

A side trip has no `check`, no `<!-- full -->` and no `<!-- app -->`. It is
one body, which may use `###` sections.

## "In your app": PayrollHub examples must be true

PayrollHub's code is at `~/workspaces/payrollhub-ops`. **Read it, never change
it.** Its `CLAUDE.md` is the best overview. Every claim you make about
PayrollHub must be something you checked in the code or in that file:
file names, table names, environment variables, commands, how a feature
works. Say it plainly and correctly. If you can't find a true example for a
lesson, either:
- use a general example and say so ("an app like PayrollHub would…"), or
- use this course app itself (its code is in `src/`).

Don't invent a feature. Don't name people. Don't include secrets, real
employee data, internal host names other than `hr.internal.cascadeshealthcare.com`
and `ops.internal.cascadeshealthcare.com`, or anything that looks like a
credential.

## unit.yaml

```yaml
id: 4
title: The internet                # exactly as in content/course.yaml
summary: …                         # exactly as in content/course.yaml
intro: >-
  Two or three sentences on what the unit covers and why it matters.

terms:                             # 18–28 key terms
  - term: DNS
    lesson: "4.3"                  # the lesson that teaches it
    match: ["DNS"]                 # optional: exact words to link
    exact: true                    # optional: match case (for acronyms that are also words)
    def: "One or two sentences."

videos:                            # 8–12
  - id: 11-char-youtube-id
    title: "…"
    channel: "…"
    minutes: 6                     # real length, rounded
    audio: good                    # good = makes sense with the screen off; watch = needs the screen
    order: 1
    covers: ["4.3"]

quiz:                              # 13 questions across all 8 core lessons
  - q: "…"
    options: ["…", "…", "…", "…"]
    answer: 2
    bite: "4.3"                    # which core lesson it tests
    why: "…"
```

**Terms.** A term is linked on pages in *later* lessons, everywhere in the
course, so:
- a term name must be unique across the whole course. Run the checker; it
  lists clashes;
- `match` must not catch other meanings. "log" would also match "log in",
  so the term uses `match: ["logs"]`;
- only define terms your unit teaches. If a term belongs to another unit
  (see the list below), leave it to that unit.

**Videos.** Find them with `/tmp/ytsearch.sh "query"`, which prints id, title,
channel and length. Before using one, confirm it exists:
`curl -s "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json"`.
Prefer well-known educational channels: CrashCourse, Computerphile, TED-Ed,
Code.org (CodeAI), Fireship, ByteByteGo, Tom Scott, freeCodeCamp, Branch
Education, Harvard CS50, IBM Technology. At least 4 must be `audio: good`.
A video id may appear only once in the whole course.

**Quiz.** It tests understanding, not trivia. Prefer "what would happen
if…" and "why…" over "what is the name of…".

## Checking

`node scripts/check-content.js` (run from the repo root, with
`export PATH=/opt/homebrew/bin:$PATH`) must pass before you finish. Then
read every lesson you wrote once more as the reader would.

Don't record audio, commit, or change anything outside your own unit
folders. The maintainer does those.

## Which unit owns which ideas

1 computers · 2 data · 3 OS and terminal · 4 the internet (IP, DNS, TCP,
HTTP, HTTPS/TLS, ports, URLs) · 5 the web (browser, HTML, CSS, JavaScript,
DOM, cookies, single-page apps) · 6 what code is (source, compile vs
interpret, runtimes, syntax, bugs, debugging) · 7 reading code (variables,
types, conditions, loops, functions, collections, errors) · 8 data
structures and algorithms (arrays, maps, sets, stacks, queues, trees,
graphs, search, sort, Big-O) · 9 programming styles (static vs dynamic
types, OOP, functional, memory management and GC, concurrency, null,
generics) · 10 tour of languages · 11 databases (tables, SQL, keys, joins,
indexes, transactions, migrations, NoSQL, backups) · 12 web apps end to end
(frontend/backend, API, REST, endpoints, HTTP methods and status codes,
authentication vs authorization, sessions, tokens/JWT) · 13 system design
(monolith vs services, caching layers, queues, background jobs,
integrations, retries, idempotency, scaling) · 14 developer tools (git,
commits, branches, merges, conflicts, GitHub, pull requests, code review,
editors) · 15 testing and quality (unit/integration/e2e tests, CI checks,
linting, type checking, flaky tests, coverage) · 16 shipping and running
(builds, containers, Docker, images, registries, CI/CD, deploys, rollbacks,
environments, monitoring, incidents) · 17 security (authentication,
passwords and salting, MFA, encryption, phishing, injection, XSS, CSRF,
audit logs, HIPAA basics, ransomware) · 18 how teams work (requirements,
mockups, tickets, backlogs, agile, estimation, tech debt, documentation,
releases) · 19 data and reporting (analytics vs transactions, ETL,
warehouses, star schema, facts and dimensions, dashboards, KPIs, data
quality) · 20 AI and coding assistants (LLMs, training, tokens, context
windows, prompts, hallucination, tools, MCP, agents, reviewing AI work) ·
21 capstone (one PayrollHub feature traced from click to database and back,
plus how a change gets to production).

Terms already defined in Units 1–3 are listed by running the checker, or in
each `unit.yaml`.
