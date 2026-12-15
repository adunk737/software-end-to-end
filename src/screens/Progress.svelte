<script>
  import { progress, exportProgress, importProgress, resetProgress } from '../lib/progress.svelte.js';
  import { readyUnits, units, allBites, allVideos } from '../lib/content.js';
  import { unitProgress } from '../lib/planner.js';
  import { deckStats } from '../lib/cards.js';

  let stats = $derived(deckStats());
  let coreAll = $derived(allBites.filter((b) => b.level === 'core'));
  let coreDone = $derived(coreAll.filter((b) => progress.bites[b.id]?.done).length);
  let deeperDone = $derived(allBites.filter((b) => b.level === 'deeper' && progress.bites[b.id]?.done).length);
  let listened = $derived(allVideos.filter((v) => progress.videos[v.id]).length);
  let msg = $state('');

  function backup() {
    const blob = new Blob([exportProgress()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `end-to-end-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    msg = 'Backup saved to your downloads.';
  }

  async function restore(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      importProgress(await file.text());
      msg = 'Progress restored.';
    } catch (err) {
      msg = err.message;
    }
    e.target.value = '';
  }

  function reset() {
    if (confirm('Erase all progress on this phone? This cannot be undone (unless you have a backup).')) {
      resetProgress();
      msg = 'Progress erased.';
    }
  }

  const pace = $derived(progress.paceSamples ? Math.round(progress.pace * 100) : null);
</script>

<div class="screen with-nav">
  <div class="hello">Progress</div>
  <div class="small">Since {progress.started}</div>

  <div class="stat-grid" style="margin-top:16px">
    <div class="stat"><b>{coreDone}/{coreAll.length}</b><span>Core bites (written so far)</span></div>
    <div class="stat"><b>{deeperDone}</b><span>Go deeper bites</span></div>
    <div class="stat"><b>{stats.learned}/{stats.total}</b><span>Cards well known</span></div>
    <div class="stat"><b>{listened}/{allVideos.length}</b><span>Videos heard</span></div>
  </div>

  <div class="part">Units</div>
  <div class="stack">
    {#each readyUnits as u}
      {@const up = unitProgress(u)}
      <div class="card">
        <div class="row"><b style="font-size:14.5px">Unit {u.id} · {u.title}</b><span class="small">{up.done}/{up.total}</span></div>
        <div class="prog"><i style="width:{(up.done / Math.max(1, up.total)) * 100}%"></i></div>
        <div class="small">{up.quiz ? `Quiz best ${Math.round(up.quiz.best * 100)}%${up.quiz.passed ? ' · passed' : ''}` : 'Quiz not taken'}</div>
      </div>
    {/each}
    <div class="small">{units.length - readyUnits.length} more units on the way.</div>
  </div>

  <div class="part">Your pace</div>
  <div class="note">
    {#if pace === null}After a few sessions this shows how your speed compares with the estimates, and plans use it.
    {:else}You take about {pace}% of the estimated time. Plans are sized to that.{/if}
  </div>

  <div class="part">Backup</div>
  <div class="note" style="margin-bottom:10px">Progress is kept on this phone only. Back it up before switching phones or clearing Safari's data.</div>
  <div class="btn-row">
    <button class="btn quiet" onclick={backup}>Back up</button>
    <label class="btn quiet" style="cursor:pointer">Restore<input type="file" accept="application/json,.json" onchange={restore} hidden /></label>
  </div>
  <button class="btn ghost" style="margin-top:10px;color:var(--bad);border-color:var(--bad-soft)" onclick={reset}>Erase progress</button>
  {#if msg}<div class="small center" style="margin-top:10px">{msg}</div>{/if}
</div>
