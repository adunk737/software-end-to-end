<script>
  import { dueCards, practiceCards, warmupCards, deckStats, pullForwardLesson } from '../lib/cards.js';
  import { dueQuestions, missedCount } from '../lib/missed.js';
  import { recordAnswer } from '../lib/path.js';
  import { progress, save } from '../lib/progress.svelte.js';
  import { go } from '../lib/router.svelte.js';
  import CardDeck from '../lib/CardDeck.svelte';
  import Questions from '../lib/Questions.svelte';
  import Results from '../lib/Results.svelte';

  let { mode = '' } = $props();
  let stats = $derived(deckStats());
  let qDue = $derived(dueQuestions().length);
  let qAll = $derived(missedCount());

  // Fixed when the screen opens, so answering doesn't reshuffle the list.
  // Coming back from "Take me back" re-opens it with what's left.
  const ids = (mode === 'review' ? dueCards() : mode === 'practice' ? practiceCards(10) : mode === 'warmup' ? warmupCards(3) : []).map((c) => c.id);
  const questions = mode === 'review' || mode === 'questions' ? dueQuestions() : [];
  const resultKey = 'review';
  // Review = due flashcards, then missed questions coming back.
  let phase = $state(mode === 'questions' ? 'questions' : ids.length ? 'cards' : questions.length ? 'questions' : 'done');
  if (progress.results[resultKey] && (mode === 'review' || mode === 'questions')) phase = 'results';
  const titles = { review: 'Review', practice: 'Practice', warmup: 'Warm-up', questions: 'Questions to revisit' };

  function cardsDone() {
    if (mode === 'warmup') return location.replace('#/learn');
    phase = mode === 'review' && questions.length ? 'questions' : 'done';
  }

  function answered(q, ok) {
    recordAnswer(q, ok);
    if (!ok && q.lesson) pullForwardLesson(q.lesson);
  }

  function questionsDone(r) {
    progress.results[resultKey] = { ...r, at: Date.now() };
    save();
    phase = 'results';
  }

  function finish() {
    delete progress.results[resultKey];
    save();
    go('');
  }
</script>

<div class="screen" class:with-nav={!mode}>
  {#if mode}
    <div class="top">
      <button class="icon-btn" onclick={() => (mode === 'warmup' ? location.replace('#/learn') : go('cards'))} aria-label="Close">✕</button>
      <span class="tt">{titles[mode] ?? ''}</span>
      {#if mode === 'warmup'}<button class="small" style="margin-left:auto" onclick={() => location.replace('#/learn')}>Skip ›</button>{/if}
    </div>
    {#if phase === 'cards'}
      <CardDeck {ids} ondone={cardsDone} />
    {:else if phase === 'questions'}
      <div class="tag" style="margin-bottom:8px">Questions you missed before</div>
      <Questions {questions} onanswer={answered} ondone={questionsDone} />
    {:else if phase === 'results'}
      <Results result={progress.results[resultKey]} title="Revisited" sub="Right twice in a row and a question is done. Misses come back tomorrow." nextLabel="Done" onnext={finish} />
    {:else}
      <div class="score">✓</div>
      <div class="hello center">{ids.length || questions.length ? 'All done' : 'Nothing due'}</div>
      <div class="bottom"><button class="btn" onclick={() => (mode === 'warmup' ? location.replace('#/learn') : go(''))}>{mode === 'warmup' ? 'Continue' : 'Home'}</button></div>
    {/if}
  {:else}
    <div class="hello">Review</div>
    <div class="small">Flashcards join your deck the day after you finish their lesson. Questions you miss come back the next day. Both are optional and never hold up the course.</div>
    <div class="stat-grid" style="margin-top:16px">
      <div class="stat"><b>{stats.due}</b><span>Cards due now</span></div>
      <div class="stat"><b>{qDue}</b><span>Questions to revisit now</span></div>
      <div class="stat"><b>{stats.learned}/{stats.total}</b><span>Cards well known (10+ day gap)</span></div>
      <div class="stat"><b>{qAll}</b><span>Missed questions still in play</span></div>
    </div>
    <div class="bottom stack">
      <button class="btn" disabled={!stats.due && !qDue} onclick={() => go('cards/review')}>Review {stats.due + qDue} due</button>
      <button class="btn ghost" disabled={!stats.total} onclick={() => go('cards/practice')}>Practice flashcards anyway</button>
    </div>
  {/if}
</div>
