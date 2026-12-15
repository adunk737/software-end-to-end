<script>
  import { progress } from '../lib/progress.svelte.js';
  import { currentPos, describePos, unitProgress } from '../lib/path.js';
  import { dueCards } from '../lib/cards.js';
  import { dueQuestions } from '../lib/missed.js';
  import { unitById, readyUnits } from '../lib/content.js';
  import { go } from '../lib/router.svelte.js';
  import { examList, examDue } from '../lib/exams.js';

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  let pos = $derived(currentPos());
  let d = $derived(describePos(pos));
  let unit = $derived(d.unit ? unitById.get(d.unit) : null);
  let up = $derived(unit ? unitProgress(unit) : null);
  let dueC = $derived(dueCards().length);
  let dueQ = $derived(dueQuestions().length);
  let due = $derived(dueC + dueQ);
  let pending = $derived(progress.pendingChecks.length);
  // Unit quizzes you skipped or haven't passed.
  let quizzes = $derived(readyUnits.filter((u) => u.quiz.length && unitProgress(u).done === unitProgress(u).total && !progress.quizzes[u.id]?.passed && !(pos.kind === 'quiz' && pos.unit === u.id)));
  let examsDue = $derived(examList().filter(examDue));
</script>

<div class="screen with-nav">
  <div class="small">{greeting}</div>
  <div class="hello">Software, end to end</div>

  <div class="card continue-card">
    {#if unit}
      <div class="row"><span class="small">Unit {unit.id} · {unit.title}</span><span class="small">{up.done}/{up.total}</span></div>
      <div class="prog"><i style="width:{(up.done / Math.max(1, up.total)) * 100}%"></i></div>
    {/if}
    <div class="cont-title">{d.title}</div>
    <div class="small">{d.sub}</div>
    {#if pos.kind !== 'done'}
      <button class="btn big" onclick={() => go('continue')}>Continue</button>
    {/if}
  </div>

  <div class="btn-row" style="margin-top:12px">
    <button class="tile" disabled={!due} onclick={() => go('cards/review')}>
      <b>Review</b><span>{due ? [dueC && `${dueC} card${dueC === 1 ? '' : 's'}`, dueQ && `${dueQ} question${dueQ === 1 ? '' : 's'}`].filter(Boolean).join(' + ') + ' due' : 'Nothing due'}</span>
    </button>
    <button class="tile" onclick={() => go('listen')}>
      <b>🎧 Listen</b><span>For the car</span>
    </button>
  </div>

  {#if pending}
    <button class="pi" style="margin-top:12px" onclick={() => go('checks')}>
      <div class="n">?</div>
      <div class="grow"><b>Check yourself on what you heard</b><span>{pending} lesson{pending === 1 ? '' : 's'} · optional</span></div>
    </button>
  {/if}
  {#each examsDue as e}
    <button class="pi" style="margin-top:12px;border-style:dashed" onclick={() => go('exam/' + e.n)}>
      <div class="n">★</div>
      <div class="grow"><b>{e.title}</b><span>{e.questions} questions on Units 1–{e.after} · optional</span></div>
    </button>
  {/each}
  {#each quizzes as u}
    <button class="pi" style="margin-top:12px" onclick={() => go('quiz/' + u.id)}>
      <div class="n">★</div>
      <div class="grow"><b>Unit {u.id} quiz</b><span>{progress.quizzes[u.id] ? `Best ${Math.round(progress.quizzes[u.id].best * 100)}% · pass at 80%` : 'Ready when you are'}</span></div>
    </button>
  {/each}
</div>
