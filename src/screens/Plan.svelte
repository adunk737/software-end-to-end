<script>
  import { progress, save } from '../lib/progress.svelte.js';
  import { plan, goDeeper } from '../lib/planner.js';
  import { biteById } from '../lib/content.js';
  import { describe } from '../lib/describe.js';
  import { go } from '../lib/router.svelte.js';

  let { minutes } = $props();

  // Planned once when the screen opens, so it doesn't reshuffle under you.
  const p = plan(minutes);
  const planned = new Set(p.steps.filter((s) => s.type === 'bite').map((s) => s.id));
  const later = goDeeper().filter((d) => !planned.has(d.id)).slice(0, 3);

  function start() {
    progress.session = { minutes, steps: p.steps, index: 0, startedAt: Date.now(), stepStartedAt: Date.now() };
    save();
    go('session');
  }

  function startOne(d) {
    progress.session = { minutes: d.minutes, steps: [d], index: 0, startedAt: Date.now(), stepStartedAt: Date.now() };
    save();
    go('session');
  }

  const label = minutes >= 45 ? '45+ minutes' : `${minutes} minutes`;
</script>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => go('')} aria-label="Back">‹</button><span class="tt">Your {label}</span></div>

  {#if p.steps.length}
    <div class="stack">
      {#each p.steps as s, i}
        {@const d = describe(s)}
        <div class="pi">
          <div class="n">{i + 1}</div>
          <div class="grow"><b>{d.title}</b><span>{d.sub}</span></div>
          <div class="m">{Math.max(1, Math.round(s.minutes * (progress.pace || 1)))} min</div>
        </div>
      {/each}
    </div>
    <div class="total"><span>Planned at your pace</span><b>{Math.round(p.total)} min</b></div>
  {/if}

  {#each p.notes as n}
    <div class="note" style="margin-bottom:10px">{n}</div>
  {/each}

  <div class="bottom">
    {#if later.length}
      <div class="small" style="margin-bottom:8px">Saved for later · Go deeper</div>
      <div class="stack" style="margin-bottom:14px">
        {#each later as d}
          {@const b = biteById.get(d.id)}
          <button class="pi" onclick={() => startOne(d)}>
            <div class="n dim">+</div>
            <div class="grow"><b>{b.id} {b.title}</b><span>{d.upgrade ? 'Full version' : 'Go deeper'}</span></div>
            <div class="m">{b.minutes.full} min</div>
          </button>
        {/each}
      </div>
    {/if}
    {#if p.steps.length}
      <button class="btn" onclick={start}>Start</button>
    {:else}
      <button class="btn quiet" onclick={() => go('')}>Back</button>
    {/if}
  </div>
</div>
