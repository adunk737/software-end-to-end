<script>
  import { unitById } from '../lib/content.js';
  import { progress } from '../lib/progress.svelte.js';
  import { unitProgress, QUIZ_PASS } from '../lib/planner.js';
  import { go } from '../lib/router.svelte.js';

  let { id } = $props();
  let u = $derived(unitById.get(id));
  let up = $derived(u?.ready ? unitProgress(u) : null);
  let core = $derived(u?.bites.filter((b) => b.level === 'core') ?? []);
  let deeper = $derived(u?.bites.filter((b) => b.level === 'deeper') ?? []);
  let quiz = $derived(progress.quizzes[id]);
</script>

<div class="screen with-nav">
  <div class="top"><button class="icon-btn" onclick={() => go('course')} aria-label="Back">‹</button><span class="tt">Unit {id}</span></div>
  {#if !u}
    <div class="note">No such unit.</div>
  {:else}
    <div class="hello" style="font-size:23px">{u.title}</div>
    <div class="small" style="margin-bottom:6px">{u.summary}</div>

    {#if !u.ready}
      <div class="note" style="margin-top:12px">This unit hasn't been written yet. It will cover: {u.covers ?? u.summary}</div>
    {:else}
      <div class="prog"><i style="width:{(up.done / Math.max(1, up.total)) * 100}%"></i></div>
      <div class="small">{up.done} of {up.total} core bites{#if quiz} · quiz best {Math.round(quiz.best * 100)}%{/if}</div>

      {#if u.intro}<div class="note" style="margin-top:14px">{u.intro}</div>{/if}

      <div class="part">Core</div>
      <div class="stack">
        {#each core as b}
          {@const s = progress.bites[b.id]}
          <button class="pi" onclick={() => go('read/' + b.id)}>
            <div class="n" class:ok={s?.done}>{s?.done ? '✓' : b.id.split('.')[1]}</div>
            <div class="grow"><b>{b.title}</b><span>{s?.done ? (s.version === 'short' && b.hasFull ? 'Read the short version' : 'Read') : `${b.minutes.short}–${b.minutes.full} min`}</span></div>
          </button>
        {/each}
      </div>

      {#if u.quiz.length}
        <div class="part">Unit quiz</div>
        <button class="pi" onclick={() => go('quiz/' + u.id)}>
          <div class="n" class:ok={quiz?.passed}>{quiz?.passed ? '✓' : '?'}</div>
          <div class="grow"><b>Unit {u.id} quiz</b><span>{u.quiz.length} questions · pass at {Math.round(QUIZ_PASS * 100)}%{#if quiz} · best {Math.round(quiz.best * 100)}%{/if}</span></div>
          <div class="m">{Math.ceil(u.quiz.length * 0.75)} min</div>
        </button>
      {/if}

      {#if deeper.length}
        <div class="part">Go deeper</div>
        <div class="stack">
          {#each deeper as b}
            {@const s = progress.bites[b.id]}
            <button class="pi" onclick={() => go('read/' + b.id)}>
              <div class="n" class:ok={s?.done} class:dim={!s?.done}>{s?.done ? '✓' : '+'}</div>
              <div class="grow"><b>{b.title}</b><span>{b.minutes.full} min</span></div>
            </button>
          {/each}
        </div>
      {/if}

      {#if u.videos.length}
        <div class="part">Videos</div>
        <div>
          {#each u.videos as v}
            <a class="vid" href={'https://www.youtube.com/watch?v=' + v.id} target="_blank" rel="noopener" style="text-decoration:none;color:inherit">
              <div class="th" style="background-image:url(https://i.ytimg.com/vi/{v.id}/mqdefault.jpg)"></div>
              <div><b>{v.title}</b><span>{v.channel} · {v.audio === 'watch' ? 'better watched' : 'good as audio'}{progress.videos[v.id] ? ' · listened' : ''}</span></div>
              <div class="m">{v.minutes} min</div>
            </a>
          {/each}
        </div>
      {/if}
    {/if}
  {/if}
</div>
