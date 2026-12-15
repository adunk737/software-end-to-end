<script>
  // Taking (or retaking) a unit quiz from the unit page.
  import { unitById } from '../lib/content.js';
  import { progress, save } from '../lib/progress.svelte.js';
  import { pullForwardBite } from '../lib/cards.js';
  import { QUIZ_PASS } from '../lib/planner.js';
  import { go } from '../lib/router.svelte.js';
  import Questions from '../lib/Questions.svelte';

  let { unit } = $props();
  let u = $derived(unitById.get(unit));
  let result = $state(null);

  function answered(q, ok) {
    progress.checks[q.id] = ok;
    if (!ok && q.bite) pullForwardBite(String(q.bite));
    save();
  }

  function done({ right, total }) {
    const pct = right / total;
    const prev = progress.quizzes[unit];
    progress.quizzes[unit] = { last: pct, best: Math.max(pct, prev?.best ?? 0), passed: !!prev?.passed || pct >= QUIZ_PASS, at: Date.now() };
    save();
    result = { right, total, passed: pct >= QUIZ_PASS };
  }
</script>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => go('unit/' + unit)} aria-label="Back">‹</button><span class="tt">Unit {unit} quiz</span></div>
  {#if result}
    <div class="score">{result.right}/{result.total}</div>
    <div class="hello center">{result.passed ? 'Passed' : 'Not yet'}</div>
    <div class="small center">{result.passed ? 'The next unit is open.' : `The pass mark is ${Math.round(QUIZ_PASS * 100)}%. Your flashcards will go over what you missed — retake it any time.`}</div>
    <div class="bottom"><button class="btn" onclick={() => go('unit/' + unit)}>Back to the unit</button></div>
  {:else if u?.quiz.length}
    <Questions questions={u.quiz} onanswer={answered} ondone={done} finishLabel="See my score" />
  {:else}
    <div class="note">This unit has no quiz yet.</div>
  {/if}
</div>
