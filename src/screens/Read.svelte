<script>
  // Reading a bite straight from the course list, outside a session. Always
  // the full version; finishing it counts the same as in a session.
  import { biteById } from '../lib/content.js';
  import { progress, markBite } from '../lib/progress.svelte.js';
  import { ensureScheduled } from '../lib/cards.js';
  import { back } from '../lib/router.svelte.js';
  import BiteView from '../lib/BiteView.svelte';
  import Questions from '../lib/Questions.svelte';

  let { id } = $props();
  let b = $derived(biteById.get(id));
  let checking = $state(false);
  let done = $state(false);

  function finishReading() {
    markBite(b.id, 'full');
    ensureScheduled();
    if (b.check.length) checking = true;
    else back('course');
  }

  function answered(q, ok) {
    progress.checks[q.id] = ok;
  }
</script>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => back('course')} aria-label="Back">‹</button><span class="small">Unit {b?.unit}</span></div>
  {#if !b}
    <div class="note">That bite doesn't exist.</div>
  {:else if done}
    <div class="score">✓</div>
    <div class="hello center">Done</div>
    <div class="bottom"><button class="btn" onclick={() => back('course')}>Back</button></div>
  {:else if checking}
    <Questions questions={b.check} onanswer={answered} ondone={() => (done = true)} finishLabel="Finish" />
  {:else}
    <BiteView bite={b} version="full" />
    <div class="bottom">
      <button class="btn" onclick={finishReading}>{progress.bites[b.id]?.done ? (b.check.length ? 'Check myself again' : 'Done') : b.check.length ? 'Done — quick check' : 'Done'}</button>
    </div>
  {/if}
</div>
