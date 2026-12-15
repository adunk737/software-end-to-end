<script>
  import { parts, exams } from '../lib/content.js';
  import { currentPos, unitProgress } from '../lib/path.js';
  import { go } from '../lib/router.svelte.js';

  let curUnit = $derived.by(() => { const p = currentPos(); return p.unit ?? (p.lesson ? Number(p.lesson.split('.')[0]) : null); });
  const examAfter = new Map(exams.map((e) => [Number(e.after), e]));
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
          <div class="pi" style="border-style:dashed">
            <div class="n dim">★</div>
            <div class="grow"><b>{e.title}</b><span>{e.summary}</span></div>
            <span class="pill">Soon</span>
          </div>
        {/if}
      {/each}
    </div>
  {/each}
</div>
