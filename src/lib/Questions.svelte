<script>
  // Multiple-choice questions, one at a time, with the reason after every
  // answer. The parent shows the results (Results.svelte).
  // Used for "check yourself" and unit quizzes. Options are shuffled so you
  // learn the answer, not its position.
  let { questions, onanswer = () => {}, ondone } = $props();

  function shuffle(q) {
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  // Fixed for this run through; the parent re-mounts us for a new set.
  const qs = [...questions];
  const orders = qs.map(shuffle);
  let i = $state(0);
  let picked = $state(null);
  let missed = $state([]);
  let finished = $state(false);

  let q = $derived(qs[i]);
  let order = $derived(orders[i]);
  let correct = $derived(picked !== null && picked === q.answer);

  function choose(idx) {
    if (picked !== null) return;
    picked = idx;
    if (idx !== q.answer) missed.push(q);
    onanswer(q, idx === q.answer);
  }

  function next() {
    if (i + 1 >= qs.length) {
      finished = true;
      ondone({ right: qs.length - missed.length, total: qs.length, missed: missed.map((m) => m.id) });
      return;
    }
    i++;
    picked = null;
  }

  const letters = 'ABCDEF';
</script>

{#if !finished}
  <div class="small">Question {i + 1} of {qs.length}</div>
  <div class="prog"><i style="width:{((i + (picked !== null ? 1 : 0)) / qs.length) * 100}%"></i></div>
  <div class="q">{q.q}</div>

  {#each order as idx, pos}
    <button
      class="opt"
      class:right={picked !== null && idx === q.answer}
      class:wrong={picked === idx && idx !== q.answer}
      onclick={() => choose(idx)}
    >
      <span class="l">{picked !== null && idx === q.answer ? '✓' : picked === idx ? '✕' : letters[pos]}</span>{q.options[idx]}
    </button>
  {/each}

  {#if picked !== null}
    <div class="why" class:bad={!correct}>
      {#if correct}<b class="ok">Right.</b>{:else}<b class="bad">Not quite — it's {letters[order.indexOf(q.answer)]}.</b>{/if}
      {q.why}
    </div>
    <div class="bottom"><button class="btn" onclick={next}>{i + 1 >= qs.length ? 'See how I did' : 'Next question'}</button></div>
  {/if}
{/if}
