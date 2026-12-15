<script>
  import { progress } from '../lib/progress.svelte.js';
  import { TIMES, currentUnit, unitProgress } from '../lib/planner.js';
  import { dueCards } from '../lib/cards.js';
  import { biteById } from '../lib/content.js';
  import { go } from '../lib/router.svelte.js';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  let unit = $derived(currentUnit());
  let up = $derived(unit ? unitProgress(unit) : null);
  let next = $derived(unit?.bites.find((b) => b.level === 'core' && !progress.bites[b.id]?.done));
  let due = $derived(dueCards().length);
  let resume = $derived(progress.session && progress.session.index < progress.session.steps.length ? progress.session : null);
  let resumeStep = $derived(resume ? resume.steps[resume.index] : null);

  function resumeLabel(s) {
    if (!s) return '';
    if (s.type === 'bite') return biteById.get(s.id)?.title ?? 'a bite';
    if (s.type === 'check') return 'Quick check';
    if (s.type === 'quiz') return `Unit ${s.unit} quiz`;
    return 'Flashcards';
  }
</script>

<div class="screen with-nav">
  <div class="small">{greeting}</div>
  <div class="hello">Software, end to end</div>

  {#if unit}
    <button class="card" style="margin-top:12px;width:100%" onclick={() => go('unit/' + unit.id)}>
      <div class="row"><b style="font-size:14.5px">Unit {unit.id} · {unit.title}</b><span class="small">{up.done} / {up.total}</span></div>
      <div class="prog"><i style="width:{(up.done / Math.max(1, up.total)) * 100}%"></i></div>
      <div class="small">
        {#if next}Next: {next.id} {next.title}{:else}Next: the Unit {unit.id} quiz{/if}
        {#if due} · {due} flashcard{due === 1 ? '' : 's'} due{/if}
      </div>
    </button>
  {:else}
    <div class="card" style="margin-top:12px">
      <b style="font-size:14.5px">You're up to date</b>
      <div class="small" style="margin-top:4px">You've finished every unit written so far.{#if due} {due} flashcard{due === 1 ? '' : 's'} due.{/if}</div>
    </div>
  {/if}

  {#if resume}
    <button class="pi" style="margin-top:10px;border-color:var(--pri-line)" onclick={() => go('session')}>
      <div class="n">▶</div>
      <div class="grow"><b>Pick up where you left off</b><span>{resumeLabel(resumeStep)} · step {resume.index + 1} of {resume.steps.length}</span></div>
    </button>
  {/if}

  <div class="h2">How much time do you have?</div>
  <div class="times">
    {#each TIMES as t}
      <button class="t" class:wide={t.wide} onclick={() => go('plan/' + t.min)}><b>{t.label}</b><span>{t.hint}</span></button>
    {/each}
    <button class="t drive" onclick={() => go('drive')}>
      <span class="ic">🚗</span>
      <div><b style="font-size:17px">Driving</b><span>Audio only, fits your drive</span></div>
    </button>
  </div>
</div>
