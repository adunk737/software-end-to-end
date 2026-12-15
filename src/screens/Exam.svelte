<script>
  import { progress, save } from '../lib/progress.svelte.js';
  import { examList, drawQuestions, recordExam, EXAM_PASS } from '../lib/exams.js';
  import { recordAnswer } from '../lib/path.js';
  import { pullForwardLesson } from '../lib/cards.js';
  import { go } from '../lib/router.svelte.js';
  import Questions from '../lib/Questions.svelte';
  import Results from '../lib/Results.svelte';

  let { n } = $props();
  const e = examList()[n];
  let questions = $state(null);
  let key = 'exam:' + n;
  let best = $derived(progress.exams?.[n]);

  function start() {
    delete progress.results[key];
    save();
    questions = drawQuestions(e);
  }

  function answered(q, ok) {
    recordAnswer(q, ok);
    if (!ok && q.lesson) pullForwardLesson(q.lesson);
  }

  function done(r) {
    recordExam(n, r);
    questions = null;
  }

  function close() {
    delete progress.results[key];
    save();
    go('course');
  }
</script>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => go('course')} aria-label="Back">‹</button><span class="tt">{e?.title ?? 'Exam'}</span></div>
  {#if !e}
    <div class="note">No such exam.</div>
  {:else if !e.ready}
    <div class="note">The {e.title.toLowerCase()} opens once Units 1–{e.after} are all written.</div>
  {:else if questions}
    <Questions {questions} onanswer={answered} ondone={done} />
  {:else if progress.results[key]}
    {@const r = progress.results[key]}
    <Results result={r} title={r.right / r.total >= EXAM_PASS ? 'Passed' : 'Not yet'} sub={r.right / r.total >= EXAM_PASS ? `${Math.round((r.right / r.total) * 100)}%` : `${Math.round((r.right / r.total) * 100)}% — the pass mark is ${Math.round(EXAM_PASS * 100)}%. Every miss comes back in Review; retake it whenever you like, with fresh questions.`} nextLabel="Done" onnext={close} />
  {:else}
    <div class="hello" style="margin-top:6px">{e.title}</div>
    <div class="note" style="margin-top:12px">
      {e.questions} questions drawn from the quizzes of Units 1–{e.after}, spread evenly across them — about {Math.round(e.questions * 0.75)} minutes. Pass at {Math.round(EXAM_PASS * 100)}%. Each sitting draws a fresh set. If you leave partway, that sitting is dropped and next time starts fresh.{#if best} Your best so far: {Math.round(best.best * 100)}%.{/if}
    </div>
    <div class="bottom"><button class="btn" onclick={start}>{best ? 'Take it again' : 'Start the ' + e.title.toLowerCase()}</button></div>
  {/if}
</div>
