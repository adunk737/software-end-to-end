<script>
  import { unitById } from '../lib/content.js';
  import { progress } from '../lib/progress.svelte.js';
  import { unitProgress, QUIZ_PASS } from '../lib/path.js';
  import { go } from '../lib/router.svelte.js';

  let { id } = $props();
  let u = $derived(unitById.get(id));
  let up = $derived(u?.ready ? unitProgress(u) : null);
  let core = $derived(u?.lessons.filter((l) => l.level === 'core') ?? []);
  let deeper = $derived(u?.lessons.filter((l) => l.level === 'deeper') ?? []);
  let quiz = $derived(progress.quizzes[id]);

  function pagesRead(l) {
    return l.pages.filter((p) => progress.pages[p.id]).length;
  }
</script>

<div class="screen with-nav">
  <div class="top"><button class="icon-btn" onclick={() => go('course')} aria-label="Back">‹</button><span class="tt">Unit {id}</span></div>
  {#if !u}
    <div class="note">No such unit.</div>
  {:else}
    <div class="hello" style="font-size:23px">{u.title}</div>
    <div class="small" style="margin-bottom:6px">{u.summary}</div>

    {#if !u.ready}
      <div class="note" style="margin-top:12px">This unit hasn't been written yet.</div>
    {:else}
      <div class="prog"><i style="width:{(up.done / Math.max(1, up.total)) * 100}%"></i></div>
      <div class="small">{up.done} of {up.total} lessons{#if quiz} · quiz best {Math.round(quiz.best * 100)}%{/if}</div>

      {#if u.intro}<div class="note" style="margin-top:14px">{u.intro}</div>{/if}

      <div class="part">Lessons</div>
      <div class="stack">
        {#each core as l}
          {@const s = progress.lessons[l.id]}
          {@const read = pagesRead(l)}
          <button class="pi" onclick={() => go(`read/${l.id}/1`)}>
            <div class="n" class:ok={s?.done}>{s?.done ? '✓' : l.id.split('.')[1]}</div>
            <div class="grow"><b>{l.title}</b><span>{s?.done ? l.recap : read ? `${read} of ${l.pages.length} pages read` : `${l.pages.length} pages · about ${l.minutes} min`}</span></div>
          </button>
        {/each}
      </div>

      {#if u.quiz.length}
        <div class="part">Unit quiz</div>
        <button class="pi" onclick={() => go('quiz/' + u.id)}>
          <div class="n" class:ok={quiz?.passed}>{quiz?.passed ? '✓' : '★'}</div>
          <div class="grow"><b>Unit {u.id} quiz</b><span>{u.quiz.length} questions · pass at {Math.round(QUIZ_PASS * 100)}%{#if quiz} · best {Math.round(quiz.best * 100)}%{/if}</span></div>
        </button>
      {/if}

      {#if deeper.length}
        <div class="part">Side trips (optional)</div>
        <div class="stack">
          {#each deeper as l}
            {@const s = progress.lessons[l.id]}
            <button class="pi" onclick={() => go(`read/${l.id}/1`)}>
              <div class="n" class:ok={s?.done} class:dim={!s?.done}>{s?.done ? '✓' : '+'}</div>
              <div class="grow"><b>{l.title}</b><span>{l.recap}</span></div>
              <div class="m">{l.minutes} min</div>
            </button>
          {/each}
        </div>
      {/if}

      {#if u.terms?.length}
        <div class="part">Key terms</div>
        <div class="card terms-list">
          {#each u.terms as t}
            <button class="term-row" onclick={() => go(`read/${t.lesson}/1`)}><b>{t.term}</b> — {t.def}</button>
          {/each}
        </div>
      {/if}

      {#if u.videos.length}
        <div class="part">Videos</div>
        <div>
          {#each u.videos as v}
            <a class="vid" href={'https://www.youtube.com/watch?v=' + v.id} target="_blank" rel="noopener" style="text-decoration:none;color:inherit">
              <div class="th" style="background-image:url(https://i.ytimg.com/vi/{v.id}/mqdefault.jpg)"></div>
              <div><b>{v.title}</b><span>{v.channel} · {v.audio === 'watch' ? 'better watched' : 'good as audio'}{progress.videos[v.id] ? ' · heard' : ''}</span></div>
              <div class="m">{v.minutes} min</div>
            </a>
          {/each}
        </div>
      {/if}
    {/if}
  {/if}
</div>
