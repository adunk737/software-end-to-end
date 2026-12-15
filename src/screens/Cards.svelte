<script>
  import { dueCards, practiceCards, deckStats } from '../lib/cards.js';
  import { go } from '../lib/router.svelte.js';
  import CardDeck from '../lib/CardDeck.svelte';

  let { mode = '' } = $props();
  let stats = $derived(deckStats());
  // Fixed when the review opens, so rating a card doesn't reshuffle the list.
  const ids = mode === 'review' ? dueCards().map((c) => c.id) : mode === 'practice' ? practiceCards(10).map((c) => c.id) : [];
  let finished = $state(false);
</script>

<div class="screen" class:with-nav={!mode}>
  {#if mode}
    <div class="top"><button class="icon-btn" onclick={() => go('cards')} aria-label="Back">✕</button><span class="tt">{mode === 'review' ? 'Due cards' : 'Practice'}</span></div>
    {#if finished || !ids.length}
      <div class="score">✓</div>
      <div class="hello center">{ids.length ? 'All done' : 'Nothing due'}</div>
      <div class="bottom"><button class="btn" onclick={() => go('cards')}>Back</button></div>
    {:else}
      <CardDeck {ids} ondone={() => (finished = true)} />
    {/if}
  {:else}
    <div class="hello">Flashcards</div>
    <div class="small">Cards join your deck the day after you read their bite. Each one you know comes back less often.</div>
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
