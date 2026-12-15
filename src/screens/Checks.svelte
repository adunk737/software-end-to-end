<script>
  // "Check yourself" questions for lessons you finished by listening —
  // waiting here, optional, one lesson at a time.
  import { lessonById } from '../lib/content.js';
  import { progress, save } from '../lib/progress.svelte.js';
  import { pullForwardLesson } from '../lib/cards.js';
  import { recordAnswer } from '../lib/path.js';
  import { go } from '../lib/router.svelte.js';
  import Questions from '../lib/Questions.svelte';
  import Results from '../lib/Results.svelte';

  let id = $derived(progress.pendingChecks[0]);
  let lesson = $derived(id ? lessonById.get(id) : null);
  let asking = $state(false);
  const key = 'pending';

  function answered(q, ok) {
    recordAnswer(q, ok);
    if (!ok) pullForwardLesson(q.lesson);
  }

  function done(r) {
    progress.results[key] = { ...r, at: Date.now() };
    save();
    asking = false;
  }

  function next() {
    delete progress.results[key];
    progress.pendingChecks.shift();
    save();
  }

  function skipAll() {
    progress.pendingChecks = [];
    delete progress.results[key];
    save();
    go('');
  }
</script>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => go('')} aria-label="Back">‹</button><span class="tt">What you heard</span></div>
  {#if !lesson}
    <div class="score">✓</div>
    <div class="hello center">All caught up</div>
    <div class="bottom"><button class="btn" onclick={() => go('')}>Home</button></div>
  {:else if progress.results[key]}
    <Results result={progress.results[key]} title={lesson.title} onnext={next} nextLabel={progress.pendingChecks.length > 1 ? 'Next lesson' : 'Done'} />
  {:else if asking}
    {#key id}<Questions questions={lesson.check} onanswer={answered} ondone={done} />{/key}
  {:else}
    <span class="tag">Lesson {lesson.id}</span>
    <div class="hello" style="margin-top:10px">{lesson.title}</div>
    <div class="small">{lesson.check.length} questions · {progress.pendingChecks.length} lesson{progress.pendingChecks.length === 1 ? '' : 's'} waiting</div>
    <div class="bottom stack">
      <button class="btn" onclick={() => (asking = true)}>Check myself</button>
      <button class="btn quiet" onclick={next}>Skip this one</button>
      <button class="btn ghost" onclick={skipAll}>Skip them all</button>
    </div>
  {/if}
</div>
