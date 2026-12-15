<script>
  import { dueCards, practiceCards, warmupCards, deckStats } from '../lib/cards.js';
  import { go } from '../lib/router.svelte.js';
  import CardDeck from '../lib/CardDeck.svelte';

  let { mode = '' } = $props();
  let stats = $derived(deckStats());
  // Fixed when the screen opens, so rating a card doesn't reshuffle the list.
  // Coming back from "Take me back" re-opens it with what's left.
  const ids = (mode === 'review' ? dueCards() : mode === 'practice' ? practiceCards(10) : mode === 'warmup' ? warmupCards(3) : []).map((c) => c.id);
  let finished = $state(false);
  const titles = { review: 'Due cards', practice: 'Practice', warmup: 'Warm-up' };

  function done() {
    if (mode === 'warmup') location.replace('#/learn');
    else finished = true;
  }
</script>

<div class="screen" class:with-nav={!mode}>
  {#if mode}
    <div class="top">
      <button class="icon-btn" onclick={() => (mode === 'warmup' ? location.replace('#/learn') : go('cards'))} aria-label="Close">✕</button>
      <span class="tt">{titles[mode] ?? ''}</span>
      {#if mode === 'warmup'}<button class="small" style="margin-left:auto" onclick={() => location.replace('#/learn')}>Skip ›</button>{/if}
    </div>
    {#if finished || !ids.length}
      <div class="score">✓</div>
      <div class="hello center">{ids.length ? 'All done' : 'Nothing left here'}</div>
      <div class="bottom"><button class="btn" onclick={() => (mode === 'warmup' ? location.replace('#/learn') : go(''))}>{mode === 'warmup' ? 'Continue' : 'Home'}</button></div>
    {:else}
      <CardDeck {ids} ondone={done} />
    {/if}
  {:else}
    <div class="hello">Flashcards</div>
    <div class="small">Cards join your deck the day after you finish their lesson. Each one you know comes back less often. Reviewing is never required to keep going.</div>
    <div class="stat-grid" style="margin-top:16px">
      <div class="stat"><b>{stats.due}</b><span>Due now</span></div>
      <div class="stat"><b>{stats.total}</b><span>In your deck</span></div>
      <div class="stat"><b>{stats.learned}</b><span>Well known (10+ day gap)</span></div>
      <div class="stat"><b>{stats.upcoming}</b><span>Waiting for later</span></div>
    </div>
    <div class="bottom stack">
      <button class="btn" disabled={!stats.due} onclick={() => go('cards/review')}>Review {stats.due} due</button>
      <button class="btn ghost" disabled={!stats.total} onclick={() => go('cards/practice')}>Practise anyway</button>
    </div>
  {/if}
</div>
