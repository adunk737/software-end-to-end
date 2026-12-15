<script>
  import { parts } from '../lib/content.js';
  import { examList } from '../lib/exams.js';
  import { progress } from '../lib/progress.svelte.js';
  import { currentPos, unitProgress } from '../lib/path.js';
  import { go } from '../lib/router.svelte.js';

  let curUnit = $derived.by(() => { const p = currentPos(); return p.unit ?? (p.lesson ? Number(p.lesson.split('.')[0]) : null); });
  const examAfter = new Map(examList().map((e) => [Number(e.after), e]));
</script>

<div class="screen with-nav">
  <div class="hello">The course</div>
  <div class="small">21 units in five parts. Lessons are the baseline; side trips are extra.</div>

  {#each parts as part}
    <div class="part">{part.title}</div>
    <div class="stack">
      {#each part.units as u}
        {@const up = u.ready ? unitProgress(u) : null}
        <button class="pi unit-row" class:soon={!u.ready} onclick={() => go('unit/' + u.id)}>
          <div class="n" class:ok={up?.complete} class:dim={!u.ready}>{up?.complete ? '✓' : u.id}</div>
          <div class="grow"><b>{u.title}</b><span>{u.summary}</span></div>
          {#if !u.ready}<span class="pill">Soon</span>
          {:else if up.complete}<span class="pill ok">Done</span>
          {:else if curUnit === u.id}<span class="pill go">{up.done}/{up.total}</span>{/if}
        </button>
        {#if examAfter.has(u.id)}
          {@const e = examAfter.get(u.id)}
          {@const best = progress.exams?.[e.n]}
          <button class="pi" style="border-style:dashed" class:soon={!e.ready} onclick={() => go('exam/' + e.n)}>
            <div class="n" class:ok={best?.passed} class:dim={!e.ready}>{best?.passed ? '✓' : '★'}</div>
            <div class="grow"><b>{e.title}</b><span>{e.summary}</span></div>
            {#if !e.ready}<span class="pill">Soon</span>{:else if best}<span class="pill" class:ok={best.passed}>{Math.round(best.best * 100)}%</span>{/if}
          </button>
        {/if}
      {/each}
    </div>
  {/each}
</div>
