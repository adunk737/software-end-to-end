<script>
  // The score after a set of questions, with the page to re-read for each
  // miss. Results are saved, so going to re-read and coming back lands here
  // again rather than restarting the questions.
  import { questionById } from './content.js';
  import { pageFor } from './path.js';
  import { go } from './router.svelte.js';

  let { result, title = '', sub = '', nextLabel = 'Continue', onnext, children } = $props();
  let missed = $derived(result.missed.map((id) => questionById.get(id)).filter(Boolean));
</script>

<div class="score">{result.right}/{result.total}</div>
{#if title}<div class="hello center">{title}</div>{/if}
{#if sub}<div class="small center">{sub}</div>{/if}

{#if missed.length}
  <div class="small" style="margin:18px 0 8px">Worth another look</div>
  <div class="stack">
    {#each missed as m}
      {@const where = pageFor(m)}
      {#if where}
        <button class="pi" onclick={() => go(`read/${where.lesson.id}/${where.page.n}`)}>
          <div class="n dim">↺</div>
          <div class="grow"><b>{where.lesson.id} {where.lesson.title}{where.page.title ? ' · ' + where.page.title : ''}</b><span>"{m.q}"</span></div>
        </button>
      {/if}
    {/each}
  </div>
{/if}

<div class="bottom stack">
  {@render children?.()}
  <button class="btn" onclick={onnext}>{nextLabel}</button>
</div>
