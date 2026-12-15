<script>
  // Multiple-choice questions, one at a time, with the reason shown after
  // every answer. Used for quick checks and unit quizzes. Options are
  // shuffled each time so you learn the answer, not its position.
  let { questions, onanswer = () => {}, ondone, finishLabel = 'Done', onprogress = () => {} } = $props();

  function shuffle(q) {
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  const orders = questions.map(shuffle);
  let i = $state(0);
  let picked = $state(null);
  let right = $state(0);

  let q = $derived(questions[i]);
  let order = $derived(orders[i]);
  let correct = $derived(picked !== null && picked === q.answer);

  function choose(idx) {
    if (picked !== null) return;
    picked = idx;
    if (idx === q.answer) right++;
    onanswer(q, idx === q.answer);
  }

  function next() {
    if (i + 1 >= questions.length) {
      ondone({ right, total: questions.length });
      return;
    }
    i++;
    picked = null;
    onprogress(i / questions.length);
  }

  const letters = 'ABCDEF';
</script>

<div class="small">Question {i + 1} of {questions.length}</div>
<div class="prog"><i style="width:{((i + (picked !== null ? 1 : 0)) / questions.length) * 100}%"></i></div>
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
  <div class="bottom"><button class="btn" onclick={next}>{i + 1 >= questions.length ? finishLabel : 'Next question'}</button></div>
{/if}
