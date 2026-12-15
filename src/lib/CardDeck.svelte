<script>
  // Flip a card, say how well you knew it, and it's rescheduled. Miss one and
  // you're offered the page that explains it.
  import { cardById, lessonById } from './content.js';
  import { rateCard, nextIntervals, inDays } from './cards.js';
  import { pageForCard } from './path.js';
  import { go } from './router.svelte.js';

  let { ids, ondone } = $props();
  const list = [...ids];
  let i = $state(0);
  let flipped = $state(false);
  let missedNow = $state(false);

  let card = $derived(cardById.get(list[i]));
  let iv = $derived(card ? nextIntervals(card.id) : null);
  let where = $derived(card ? pageForCard(card.id) : null);

  function nextCard() {
    flipped = false;
    missedNow = false;
    if (i + 1 >= list.length) ondone();
    else i++;
  }

  function rate(r) {
    rateCard(card.id, r);
    if (r === 'missed' && where) missedNow = true;
    else nextCard();
  }

  function takeMeBack() {
    // The card is already rescheduled; coming back picks up with the rest.
    go(`read/${where.lesson.id}/${where.page.n}`);
  }
</script>

{#if card}
  <div class="small">Card {i + 1} of {list.length}</div>
  <div class="prog"><i style="width:{(i / list.length) * 100}%"></i></div>

  <div class="stack" style="margin:8px 0 14px">
    <button class="face" onclick={() => (flipped = true)}>
      <small>Question</small>
      <div class="fq">{card.front}</div>
      {#if !flipped}<div class="small" style="margin-top:16px">Tap to see the answer</div>{/if}
    </button>
    {#if flipped}
      <div class="face back">
        <small>Answer</small>
        <div class="fa">{card.back}</div>
        <div class="small" style="margin-top:12px">From {card.lesson} · {lessonById.get(card.lesson)?.title}</div>
      </div>
    {/if}
  </div>

  <div class="bottom">
    {#if missedNow}
      <div class="small center" style="margin-bottom:8px">It'll come back tomorrow.</div>
      <div class="stack">
        <button class="btn" onclick={takeMeBack}>Take me back to where this was explained</button>
        <button class="btn quiet" onclick={nextCard}>{i + 1 >= list.length ? 'Done' : 'Next card'}</button>
      </div>
    {:else if flipped}
      <div class="small center" style="margin-bottom:8px">How well did you know it?</div>
      <div class="rate">
        <button class="r1" onclick={() => rate('missed')}>Missed<span>{inDays(iv.missed)}</span></button>
        <button class="r2" onclick={() => rate('got')}>Got it<span>{inDays(iv.got)}</span></button>
        <button class="r3" onclick={() => rate('easy')}>Easy<span>{inDays(iv.easy)}</span></button>
      </div>
    {:else}
      <button class="btn" onclick={() => (flipped = true)}>Show answer</button>
    {/if}
  </div>
{/if}
