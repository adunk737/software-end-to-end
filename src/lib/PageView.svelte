<script>
  // One page of a lesson. Terms taught in an earlier lesson are tappable:
  // a sheet shows what they mean, with a link to the page that taught them.
  import { termByKey, lessonById } from './content.js';
  import { go } from './router.svelte.js';

  let { lesson, page, previously = '' } = $props();
  let term = $state(null);

  function onclick(e) {
    const b = e.target.closest('.term');
    if (b) term = termByKey.get(b.dataset.term) ?? null;
  }

  function openTerm() {
    const t = term;
    term = null;
    const l = lessonById.get(t.lesson);
    const p = l?.pages.find((pg) => (pg.html ?? '').toLowerCase().includes(t.term.toLowerCase())) ?? l?.pages[0];
    go(`read/${t.lesson}/${p?.n ?? 1}`);
  }
</script>

{#if page.n === 1}
  <span class="tag" class:deeper={lesson.level === 'deeper'}>{lesson.level === 'deeper' ? 'Side trip' : 'Lesson'} {lesson.id}</span>
  <h1 class="bite">{lesson.title}</h1>
  {#if previously}<div class="previously"><b>Previously</b> {previously}</div>{/if}
{:else}
  <div class="small" style="margin-bottom:4px">{lesson.id} {lesson.title}</div>
{/if}

{#if page.kind === 'app'}
  <div class="app-box" {onclick} role="presentation"><div class="lbl">In your app</div>{@html page.html}</div>
{:else}
  {#if page.title && page.n > 1}<h2 class="page-title">{page.title}</h2>{/if}
  <div class="prose" {onclick} role="presentation">{@html page.html}</div>
{/if}

{#if term}
  <button class="scrim" onclick={() => (term = null)} aria-label="Close"></button>
  <div class="sheet" role="dialog" aria-label={term.term}>
    <div class="sheet-term">{term.term}</div>
    <div class="sheet-def">{term.def}</div>
    <div class="small" style="margin:10px 0 14px">First explained in {term.lesson} {lessonById.get(term.lesson)?.title}</div>
    <div class="btn-row">
      <button class="btn quiet" onclick={() => (term = null)}>Got it</button>
      <button class="btn" onclick={openTerm}>Go there</button>
    </div>
  </div>
{/if}
