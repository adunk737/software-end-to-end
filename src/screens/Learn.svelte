<script>
  // The course path: whatever is next — a page, a lesson's check questions,
  // an optional side trip, a unit quiz. Every step saves as you go.
  import { progress, save, markPage } from '../lib/progress.svelte.js';
  import { currentPos, advance, stepBack, offersFor, previousCore, recordQuiz, recordAnswer, QUIZ_PASS } from '../lib/path.js';
  import { lessonById, unitById } from '../lib/content.js';
  import { pullForwardLesson } from '../lib/cards.js';
  import { go } from '../lib/router.svelte.js';
  import PageView from '../lib/PageView.svelte';
  import Questions from '../lib/Questions.svelte';
  import Results from '../lib/Results.svelte';

  let pos = $derived(currentPos());
  let lesson = $derived(pos.lesson ? lessonById.get(pos.lesson) : null);
  let page = $derived(pos.kind === 'page' ? lesson.pages[pos.page - 1] : null);
  let prev = $derived(lesson ? previousCore(lesson.id) : null);
  let asking = $state(false);

  function next() {
    markPage(page.id);
    advance();
    asking = false;
    window.scrollTo(0, 0);
  }

  function back() {
    stepBack();
    window.scrollTo(0, 0);
  }

  function answered(q, ok) {
    recordAnswer(q, ok);
    if (!ok && q.lesson) pullForwardLesson(q.lesson);
  }

  function checkDone(r) {
    progress.results['check:' + pos.lesson] = { ...r, at: Date.now() };
    save();
    asking = false;
  }

  function moveOn(key) {
    if (key) delete progress.results[key];
    asking = false;
    advance();
    window.scrollTo(0, 0);
  }

  function quizDone(r) {
    recordQuiz(pos.unit, r);
    asking = false;
  }
</script>

<div class="screen">
  <div class="row" style="margin-bottom:8px">
    <button class="icon-btn" onclick={() => go('')} aria-label="Home — your place is saved">✕</button>
    {#if page}<span class="small">Page {pos.page} of {lesson.pages.length}</span>{/if}
  </div>

  {#key JSON.stringify(pos)}
    {#if pos.kind === 'page'}
      <div class="dots">{#each lesson.pages as p}<i class:on={p.n <= pos.page}></i>{/each}</div>
      <PageView {lesson} {page} previously={pos.page === 1 && prev ? prev.recap : ''} />
      <div class="bottom btn-row">
        {#if pos.page > 1}<button class="btn quiet" style="flex:0 0 30%" onclick={back}>Back</button>{/if}
        <button class="btn" onclick={next}>{pos.page < lesson.pages.length ? 'Next' : 'Finish lesson'}</button>
      </div>

    {:else if pos.kind === 'check'}
      {@const key = 'check:' + pos.lesson}
      {#if progress.results[key]}
        <Results result={progress.results[key]} title="Lesson done" onnext={() => moveOn(key)} />
      {:else if asking}
        <Questions questions={lesson.check} onanswer={answered} ondone={checkDone} />
      {:else}
        <div class="score">✓</div>
        <div class="hello center">{lesson.title}</div>
        <div class="small center">Lesson finished. Its flashcards join your deck tomorrow.</div>
        <div class="bottom stack">
          <div class="small center">Check yourself? {lesson.check.length} questions on what you just read.</div>
          <button class="btn" onclick={() => (asking = true)}>Check myself</button>
          <button class="btn quiet" onclick={() => moveOn()}>Skip — keep going</button>
        </div>
      {/if}

    {:else if pos.kind === 'offer'}
      <span class="tag deeper">Optional side trip</span>
      <div class="hello" style="margin-top:10px">Want to go deeper?</div>
      <div class="small">Not needed for the quizzes — just more on what you've read.</div>
      <div class="stack" style="margin-top:14px">
        {#each offersFor(pos.lesson) as d}
          <button class="pi" onclick={() => go(`read/${d.id}/1`)}>
            <div class="n dim">+</div>
            <div class="grow"><b>{d.title}</b><span>{d.recap}</span></div>
            <div class="m">{d.minutes} min</div>
          </button>
        {/each}
      </div>
      <div class="bottom"><button class="btn" onclick={() => moveOn()}>{offersFor(pos.lesson).length ? 'Skip — keep going' : 'Keep going'}</button></div>

    {:else if pos.kind === 'quiz'}
      {@const u = unitById.get(pos.unit)}
      {@const key = 'quiz:' + pos.unit}
      {#if progress.results[key]}
        {@const r = progress.results[key]}
        <Results result={r} title={r.right / r.total >= QUIZ_PASS ? 'Passed' : 'Not yet'} sub={r.right / r.total >= QUIZ_PASS ? `Unit ${u.id} done.` : 'Pass mark is 80%. Re-read what you missed and retake it from the unit page any time.'} onnext={() => moveOn(key)} />
      {:else if asking}
        <div class="tag" style="margin-bottom:8px">Unit {u.id} quiz</div>
        <Questions questions={u.quiz} onanswer={answered} ondone={quizDone} />
      {:else}
        <span class="tag">End of unit {u.id}</span>
        <div class="hello" style="margin-top:10px">Unit {u.id} quiz</div>
        <div class="note" style="margin-top:12px">{u.quiz.length} questions on the whole unit, about {Math.ceil(u.quiz.length * 0.75)} minutes. Pass at 80%. Take it now, or later from the unit page — it won't hold you up.</div>
        <div class="bottom stack">
          <button class="btn" onclick={() => (asking = true)}>Take the quiz</button>
          <button class="btn quiet" onclick={() => moveOn()}>Later</button>
        </div>
      {/if}

    {:else}
      <div class="score">✓</div>
      <div class="hello center">You're up to date</div>
      <div class="small center">You've finished every unit written so far. New units appear here as they're added.</div>
      <div class="bottom"><button class="btn quiet" onclick={() => go('')}>Home</button></div>
    {/if}
  {/key}
</div>
