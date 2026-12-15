<script>
  import { progress, save } from '../lib/progress.svelte.js';
  import { drivePlan, DRIVE_TIMES } from '../lib/planner.js';
  import { unitById } from '../lib/content.js';
  import { go } from '../lib/router.svelte.js';

  let { minutes = 0 } = $props();
  // Picked once, so ticking one off doesn't swap the list mid-drive.
  const p = minutes ? drivePlan(minutes) : null;

  function toggle(id) {
    if (progress.videos[id]) delete progress.videos[id];
    else progress.videos[id] = { at: Date.now() };
    save();
  }

  // One link that queues every video as a single YouTube playlist.
  let playAll = $derived(p?.videos.length ? 'https://www.youtube.com/watch_videos?video_ids=' + p.videos.map((v) => v.id).join(',') : '');
</script>

<div class="screen">
  <div class="top">
    <button class="icon-btn" onclick={() => go(minutes ? 'drive' : '')} aria-label="Back">‹</button>
    <span class="tt">🚗 {minutes ? `${minutes}-minute drive` : 'Driving'}</span>
  </div>

  {#if !minutes}
    <div class="h2" style="margin-top:6px">How long is your drive?</div>
    <div class="times">
      {#each DRIVE_TIMES as m}
        <button class="t" onclick={() => go('drive/' + m)}><b>{m === 45 ? '45+' : m} min</b><span>{m === 10 ? 'One or two videos' : m === 45 ? 'A long one' : 'A few videos'}</span></button>
      {/each}
    </div>
    <div class="note" style="margin-top:16px">
      Picks videos that work as audio, starting with the unit you're on. They play in the YouTube app. To keep listening with the screen off you need YouTube Premium; otherwise leave the screen on (a car mount works).
    </div>
  {:else if !p.videos.length}
    <div class="note">You've listened to every video in the units written so far. New ones arrive with each new unit.</div>
  {:else}
    <div class="drivehead">
      <div class="small">{p.videos.length} video{p.videos.length === 1 ? '' : 's'} · about {p.total} minutes</div>
      <div style="font-size:17px;font-weight:700;margin:6px 0 14px">Your drive playlist</div>
      <a class="btn" href={playAll} target="_blank" rel="noopener" style="text-decoration:none">▶ Play all in YouTube</a>
    </div>

    <div class="small" style="margin:4px 0 2px">Tick each one off when you've heard it</div>
    {#each p.videos as v}
      <div class="vid">
        <a href={'https://www.youtube.com/watch?v=' + v.id} target="_blank" rel="noopener" class="th" style="background-image:url(https://i.ytimg.com/vi/{v.id}/mqdefault.jpg)" aria-label="Play {v.title}"></a>
        <div style="min-width:0">
          <b>{v.title}</b>
          <span>{v.channel} · Unit {v.unit}: {unitById.get(v.unit)?.title} · {v.minutes} min</span>
        </div>
        <button class="chk" class:on={progress.videos[v.id]} onclick={() => toggle(v.id)} aria-label="Mark as listened">{progress.videos[v.id] ? '✓' : ''}</button>
      </div>
    {/each}
    {#if p.remaining}<div class="small" style="margin-top:12px">{p.remaining} more video{p.remaining === 1 ? '' : 's'} waiting for another drive.</div>{/if}
    <div class="bottom"><button class="btn quiet" onclick={() => go('')}>Done</button></div>
  {/if}
</div>
