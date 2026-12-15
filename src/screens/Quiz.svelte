<script>
  // Taking (or retaking) a unit quiz from the unit page or the home screen.
  import { unitById } from '../lib/content.js';
  import { progress, save } from '../lib/progress.svelte.js';
  import { pullForwardLesson } from '../lib/cards.js';
  import { recordQuiz, recordAnswer, QUIZ_PASS } from '../lib/path.js';
  import { go } from '../lib/router.svelte.js';
  import Questions from '../lib/Questions.svelte';
  import Results from '../lib/Results.svelte';

  let { unit } = $props();
  let u = $derived(unitById.get(unit));
  let key = $derived('quiz:' + unit);
  let asking = $state(false);
  let q = $derived(progress.quizzes[unit]);

  function answered(question, ok) {
    recordAnswer(question, ok);
    if (!ok && question.lesson) pullForwardLesson(question.lesson);
  }

  function done(r) {
    recordQuiz(unit, r);
    asking = false;
  }

  function close() {
    delete progress.results[key];
    save();
    go('unit/' + unit);
  }
</script>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => go('unit/' + unit)} aria-label="Back">‹</button><span class="tt">Unit {unit} quiz</span></div>
  {#if !u?.quiz.length}
    <div class="note">This unit has no quiz yet.</div>
  {:else if asking}
    <Questions questions={u.quiz} onanswer={answered} ondone={done} />
  {:else if progress.results[key]}
    {@const r = progress.results[key]}
    <Results result={r} title={r.right / r.total >= QUIZ_PASS ? 'Passed' : 'Not yet'} sub={r.right / r.total >= QUIZ_PASS ? '' : `Pass mark is ${Math.round(QUIZ_PASS * 100)}%. Re-read what you missed, then try again.`} nextLabel="Done" onnext={close}>
      {#if r.right / r.total < QUIZ_PASS}<button class="btn quiet" onclick={() => { delete progress.results[key]; asking = true; }}>Retake now</button>{/if}
    </Results>
  {:else}
    <div class="hello" style="margin-top:6px">{u.title}</div>
    <div class="note" style="margin-top:12px">{u.quiz.length} questions on the whole unit, about {Math.ceil(u.quiz.length * 0.75)} minutes. Pass at {Math.round(QUIZ_PASS * 100)}%.{#if q} Your best so far: {Math.round(q.best * 100)}%.{/if}</div>
    <div class="bottom"><button class="btn" onclick={() => (asking = true)}>{q ? 'Retake the quiz' : 'Take the quiz'}</button></div>
  {/if}
</div>
