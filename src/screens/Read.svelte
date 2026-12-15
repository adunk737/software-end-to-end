<script>
  // Reading a page outside the path: from the course list, a tapped term,
  // "Take me back", or a side trip. Your place on the path doesn't move;
  // the back arrow returns to wherever you came from.
  import { lessonById } from '../lib/content.js';
  import { progress, markPage } from '../lib/progress.svelte.js';
  import { finishLesson, previousCore } from '../lib/path.js';
  import { back, go } from '../lib/router.svelte.js';
  import PageView from '../lib/PageView.svelte';

  let { id, n = 1 } = $props();
  let lesson = $derived(lessonById.get(id));
  let page = $derived(lesson?.pages[Math.min(Math.max(1, n), lesson.pages.length) - 1]);
  let last = $derived(lesson && page.n === lesson.pages.length);
  let prev = $derived(lesson ? previousCore(lesson.id) : null);

  $effect(() => {
    if (page) markPage(page.id);
  });

  function finish() {
    if (!progress.lessons[lesson.id]?.done) finishLesson(lesson.id);
    back('course');
  }
</script>

<div class="screen">
  <div class="top">
    <button class="icon-btn" onclick={() => back('course')} aria-label="Back to where I was">‹</button>
    <span class="small">{lesson ? `Page ${page.n} of ${lesson.pages.length}` : ''}</span>
  </div>
  {#if !lesson}
    <div class="note">That lesson doesn't exist.</div>
  {:else}
    <div class="dots">{#each lesson.pages as p}<i class:on={p.n <= page.n}></i>{/each}</div>
    <PageView {lesson} {page} previously={page.n === 1 && prev ? prev.recap : ''} />
    <div class="bottom btn-row">
      {#if page.n > 1}<button class="btn quiet" style="flex:0 0 30%" onclick={() => location.replace(`#/read/${id}/${page.n - 1}`)}>Back</button>{/if}
      {#if !last}
        <button class="btn" onclick={() => location.replace(`#/read/${id}/${page.n + 1}`)}>Next</button>
      {:else}
        <button class="btn" onclick={finish}>{lesson.level === 'deeper' ? 'Finish side trip' : 'Done — back to where I was'}</button>
      {/if}
    </div>
  {/if}
</div>
