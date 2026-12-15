<script>
  // Flip a card, say how well you knew it, and it's rescheduled.
  import { cardById, biteById } from './content.js';
  import { rateCard, nextIntervals, inDays } from './cards.js';

  let { ids, ondone } = $props();
  let i = $state(0);
  let flipped = $state(false);

  let card = $derived(cardById.get(ids[i]));
  let iv = $derived(card ? nextIntervals(card.id) : null);

  function rate(r) {
    rateCard(card.id, r);
    flipped = false;
    if (i + 1 >= ids.length) ondone();
    else i++;
  }
</script>

{#if card}
  <div class="small">Card {i + 1} of {ids.length}</div>
  <div class="prog"><i style="width:{(i / ids.length) * 100}%"></i></div>

  <div class="stack" style="margin:8px 0 14px;flex:1">
    <button class="face" onclick={() => (flipped = true)}>
      <small>Question</small>
      <div class="fq">{card.front}</div>
      {#if !flipped}<div class="small" style="margin-top:16px">Tap to see the answer</div>{/if}
    </button>
    {#if flipped}
      <div class="face back">
        <small>Answer</small>
        <div class="fa">{card.back}</div>
        <div class="small" style="margin-top:12px">From bite {card.bite} · {biteById.get(card.bite)?.title}</div>
      </div>
    {/if}
  </div>

  {#if flipped}
    <div class="small center" style="margin-bottom:8px">How well did you know it?</div>
    <div class="rate">
      <button class="r1" onclick={() => rate('missed')}>Missed<span>{inDays(iv.missed)}</span></button>
      <button class="r2" onclick={() => rate('got')}>Got it<span>{inDays(iv.got)}</span></button>
      <button class="r3" onclick={() => rate('easy')}>Easy<span>{inDays(iv.easy)}</span></button>
    </div>
  {:else}
    <button class="btn" onclick={() => (flipped = true)}>Show answer</button>
  {/if}
{/if}
