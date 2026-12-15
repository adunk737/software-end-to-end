<script>
  // Runs a planned session one step at a time. Where you are is saved after
  // every step, so closing the app and coming back resumes here.
  import { progress, save, markBite, recordPace } from '../lib/progress.svelte.js';
  import { biteById, unitById } from '../lib/content.js';
  import { pullForwardBite, ensureScheduled } from '../lib/cards.js';
  import { QUIZ_PASS } from '../lib/planner.js';
  import { go } from '../lib/router.svelte.js';
  import BiteView from '../lib/BiteView.svelte';
  import Questions from '../lib/Questions.svelte';
  import CardDeck from '../lib/CardDeck.svelte';

  let finished = $state(null); // summary once the last step is done
  let step = $derived(progress.session ? progress.session.steps[progress.session.index] : null);
  let expandedTo = $state(null);

  const tally = { bites: 0, cards: 0, right: 0, asked: 0, quiz: null };

  function elapsedMin() {
    return (Date.now() - (progress.session.stepStartedAt ?? Date.now())) / 60000;
  }

  function advance(plannedMin) {
    recordPace(plannedMin, elapsedMin());
    const sess = progress.session;
    sess.index += 1;
    sess.stepStartedAt = Date.now();
    expandedTo = null;
    if (sess.index >= sess.steps.length) {
      finished = { ...tally, minutes: Math.round((Date.now() - sess.startedAt) / 60000) };
      progress.session = null;
    }
    save();
    window.scrollTo(0, 0);
  }

  function biteDone() {
    const b = biteById.get(step.id);
    const version = expandedTo ?? step.version;
    markBite(b.id, version);
    ensureScheduled();
    tally.bites++;
    advance(b.minutes[version]);
  }

  function checkAnswer(q, ok) {
    progress.checks[q.id] = ok;
    tally.asked++;
    if (ok) tally.right++;
    else if (step.type === 'check') pullForwardBite(step.bite);
    else if (q.bite) pullForwardBite(String(q.bite));
    save();
  }

  function quizDone({ right, total }) {
    const pct = right / total;
    const prev = progress.quizzes[step.unit];
    progress.quizzes[step.unit] = {
      last: pct,
      best: Math.max(pct, prev?.best ?? 0),
      passed: !!prev?.passed || pct >= QUIZ_PASS,
      at: Date.now(),
    };
    tally.quiz = { unit: step.unit, right, total, passed: pct >= QUIZ_PASS };
    advance(step.minutes);
  }

  function cardsDone() {
    tally.cards += step.ids.length;
    advance(step.minutes);
  }

  function quit() {
    // Leaving keeps your place; the Today screen offers to resume.
    save();
    go('');
  }

  let pos = $derived(progress.session ? `Step ${progress.session.index + 1} of ${progress.session.steps.length}` : '');
</script>

<div class="screen">
  {#if finished}
    <div class="top"><button class="icon-btn" onclick={() => go('')} aria-label="Close">✕</button></div>
    <div class="score">✓</div>
    <div class="hello center">Session done</div>
    <div class="small center" style="margin-bottom:22px">{finished.minutes < 1 ? 'Under a minute' : finished.minutes === 1 ? '1 minute' : `${finished.minutes} minutes`}</div>
    <div class="stack">
      {#if finished.bites}<div class="pi"><div class="n ok">✓</div><div class="grow"><b>{finished.bites} bite{finished.bites === 1 ? '' : 's'} read</b><span>Their flashcards join your deck tomorrow</span></div></div>{/if}
      {#if finished.cards}<div class="pi"><div class="n ok">✓</div><div class="grow"><b>{finished.cards} flashcard{finished.cards === 1 ? '' : 's'} reviewed</b></div></div>{/if}
      {#if finished.asked && !finished.quiz}<div class="pi"><div class="n ok">✓</div><div class="grow"><b>{finished.right} of {finished.asked} questions right</b>{#if finished.right < finished.asked}<span>The ones you missed come back as flashcards tomorrow</span>{/if}</div></div>{/if}
      {#if finished.quiz}
        <div class="pi">
          <div class="n" class:ok={finished.quiz.passed}>{finished.quiz.passed ? '✓' : '!'}</div>
          <div class="grow"><b>Unit {finished.quiz.unit} quiz: {finished.quiz.right} / {finished.quiz.total}</b><span>{finished.quiz.passed ? 'Passed — the next unit is open' : 'Pass mark is 80%. Your flashcards will go over the misses; retake it any time.'}</span></div>
        </div>
      {/if}
    </div>
    <div class="bottom"><button class="btn" onclick={() => go('')}>Back to Today</button></div>
  {:else if !step}
    <div class="top"><button class="icon-btn" onclick={() => go('')} aria-label="Back">‹</button></div>
    <div class="note">No session in progress. Pick a time on the Today screen to start one.</div>
  {:else}
    <div class="row" style="margin-bottom:6px">
      <button class="icon-btn" onclick={quit} aria-label="Leave and keep my place">✕</button>
      <span class="small">{pos}</span>
    </div>

    {#key progress.session.index}
      {#if step.type === 'bite'}
        {@const b = biteById.get(step.id)}
        <BiteView bite={b} version={step.version} onexpand={() => (expandedTo = 'full')} />
        <div class="bottom"><button class="btn" onclick={biteDone}>Continue</button></div>
      {:else if step.type === 'check'}
        <Questions questions={biteById.get(step.bite).check} onanswer={checkAnswer} ondone={() => advance(step.minutes)} finishLabel="Continue" />
      {:else if step.type === 'quiz'}
        {@const u = unitById.get(step.unit)}
        <div class="tag">Unit {u.id} quiz</div>
        <Questions questions={u.quiz} onanswer={checkAnswer} ondone={quizDone} finishLabel="See my score" />
      {:else if step.type === 'cards'}
        <CardDeck ids={step.ids} ondone={cardsDone} />
      {/if}
    {/key}
  {/if}
</div>
