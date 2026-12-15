<script>
  // What you see when you tap Continue, depending on how long you've been
  // away. Same day: straight back in. 1–3 days: where you were. 4–13 days:
  // that, plus a short warm-up. 2+ weeks: the unit so far, with re-read links.
  import { daysAway, progress } from '../lib/progress.svelte.js';
  import { currentPos, previousCore } from '../lib/path.js';
  import { lessonById, unitById } from '../lib/content.js';
  import { warmupCards } from '../lib/cards.js';
  import { firstSentences } from '../lib/text.js';
  import { go } from '../lib/router.svelte.js';

  const days = daysAway();
  const pos = currentPos();
  const onPage = pos.kind === 'page';
  const straightIn = !onPage || days === null || days < 1;
  if (straightIn) location.replace('#/learn');

  const lesson = onPage ? lessonById.get(pos.lesson) : null;
  const unit = lesson ? unitById.get(lesson.unit) : null;
  const page = lesson ? lesson.pages[pos.page - 1] : null;
  const prevPage = lesson && pos.page > 1 ? lesson.pages[pos.page - 2] : null;
  const prevLesson = lesson && pos.page === 1 ? previousCore(lesson.id) : null;
  const warm = days >= 4 ? warmupCards(3) : [];
  const doneInUnit = unit ? unit.lessons.filter((l) => l.level === 'core' && progress.lessons[l.id]?.done) : [];

  function warmUp() {
    go('cards/warmup');
  }
</script>

{#if !straightIn}
  <div class="screen">
    <div class="top"><button class="icon-btn" onclick={() => go('')} aria-label="Back">‹</button></div>
    <div class="small">{days === 1 ? 'Yesterday' : `${days} days ago`}</div>
    <div class="hello">{days >= 14 ? 'Welcome back' : 'Where you were'}</div>

    {#if days >= 14 && doneInUnit.length}
      <div class="small" style="margin:12px 0 8px">Unit {unit.id} so far · {unit.title}</div>
      <div class="stack">
        {#each doneInUnit as l}
          <button class="pi" onclick={() => go(`read/${l.id}/1`)}>
            <div class="n ok">✓</div>
            <div class="grow"><b>{l.id} {l.title}</b><span>{l.recap}</span></div>
            <div class="m">Re-read</div>
          </button>
        {/each}
      </div>
    {/if}

    <div class="card" style="margin-top:14px">
      <div class="small" style="margin-bottom:6px">Up next</div>
      <b style="font-size:16px">{lesson.id} {lesson.title}</b>
      <div class="small" style="margin-top:2px">Page {pos.page} of {lesson.pages.length}{page.title ? ' · ' + page.title : ''}</div>
      {#if prevPage}
        <div class="recap"><b>Last page{prevPage.title && prevPage.kind !== 'app' ? `, ${prevPage.title}` : ''}:</b> {firstSentences(prevPage.html, 2)}</div>
      {:else if prevLesson}
        <div class="recap"><b>Last lesson, {prevLesson.title}:</b> {prevLesson.recap}</div>
      {/if}
    </div>

    <div class="bottom stack">
      {#if warm.length}
        <div class="small center">A quick warm-up on what you read last — {warm.length} cards, about a minute.</div>
        <button class="btn" onclick={warmUp}>Warm up first</button>
        <button class="btn quiet" onclick={() => location.replace('#/learn')}>Skip — just continue</button>
      {:else}
        <button class="btn" onclick={() => location.replace('#/learn')}>Continue</button>
      {/if}
    </div>
  </div>
{/if}
