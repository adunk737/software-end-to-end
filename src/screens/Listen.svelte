<script>
  // Audio for the car. Lessons play from your Continue point, page by page,
  // moving your place along as they go — like a podcast, screen locked, with
  // lock-screen and steering-wheel controls. Plus hands-free flashcards and
  // the unit videos.
  import { onDestroy } from 'svelte';
  import { progress, save, markPage } from '../lib/progress.svelte.js';
  import { listenStart, setListenPos, afterListenedLesson } from '../lib/path.js';
  import { lessonById, cardById, audio, audioUrl, allVideos, unitById } from '../lib/content.js';
  import { dueCards, practiceCards } from '../lib/cards.js';
  import { go } from '../lib/router.svelte.js';

  let mode = $state('lessons');
  let el = $state();
  let playing = $state(false);
  let time = $state(0);
  let rate = $state(Number(localStorage.getItem('e2e-rate')) || 1);

  // ---- lessons ----------------------------------------------------------
  let start = listenStart();
  let lessonId = $state(start?.lesson ?? null);
  let lesson = $derived(lessonId ? lessonById.get(lessonId) : null);
  let track = $derived(lessonId ? audio.lessons[lessonId] : null);
  // Where this lesson sits in its unit, and how long the unit's audio is.
  let unitCore = $derived(lesson ? unitById.get(lesson.unit).lessons.filter((l) => l.level === 'core') : []);
  let lessonNo = $derived(unitCore.findIndex((l) => l.id === lessonId) + 1);
  let unitMinutes = $derived(Math.round(unitCore.reduce((a, l) => a + (audio.lessons[l.id]?.seconds ?? 0), 0) / 60));
  let pageIdx = $derived(track ? Math.max(0, track.pages.findLastIndex((t) => t <= time + 0.25)) : 0);
  let finishedAll = $state(false);
  let loaded = null;
  // Show where playback will start before you press play.
  if (track) time = startPoint();

  function load(seekTo) {
    if (!track) return;
    el.src = audioUrl(track.file);
    loaded = lessonId;
    el.playbackRate = rate;
    el.addEventListener('loadedmetadata', () => {
      el.currentTime = seekTo;
      el.playbackRate = rate;
    }, { once: true });
  }

  function startPoint() {
    const resume = progress.listen?.lesson === lessonId ? progress.listen.time : null;
    const pageStart = track.pages[(start?.lesson === lessonId ? start.page : 1) - 1] ?? 0;
    return resume != null && resume >= pageStart ? resume : pageStart;
  }

  function toggle() {
    if (mode !== 'lessons') return toggleCards();
    if (!track) return;
    if (loaded !== lessonId) load(startPoint());
    if (el.paused) el.play();
    else el.pause();
  }

  function onTime() {
    time = el.currentTime;
    if (mode !== 'lessons' || !lesson) return;
    // Pages you've passed count as read, and your place moves with you.
    for (let i = 0; i < pageIdx; i++) markPage(lesson.pages[i].id);
    setListenPos(lesson.id, pageIdx + 1);
    if (Math.abs((progress.listen?.time ?? 0) - time) > 5) {
      progress.listen = { lesson: lesson.id, time };
      save();
    }
  }

  function onEnded() {
    if (mode !== 'lessons') return nextCardAudio();
    for (const p of lesson.pages) markPage(p.id);
    const next = afterListenedLesson(lesson.id);
    progress.listen = null;
    save();
    if (next.kind === 'page' && audio.lessons[next.lesson]) {
      start = { lesson: next.lesson, page: 1 };
      lessonId = next.lesson;
      time = 0;
      load(0);
      el.play();
    } else {
      finishedAll = true;
      playing = false;
    }
  }

  function seek(by) {
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + by));
  }

  function toPage(i) {
    if (!track) return;
    if (loaded !== lessonId) load(track.pages[i] ?? 0);
    else el.currentTime = track.pages[i] ?? 0;
  }

  function setRate(r) {
    rate = r;
    localStorage.setItem('e2e-rate', String(r));
    if (el) el.playbackRate = r;
  }

  // ---- hands-free flashcards ----------------------------------------------
  const due = dueCards();
  const deck = (due.length ? due : practiceCards(12)).filter((c) => audio.cards[c.id]).map((c) => c.id);
  const deckIsPractice = !due.length;
  let cardAt = $state(0);
  let card = $derived(cardById.get(deck[cardAt]));

  function toggleCards() {
    if (!deck.length) return;
    if (loaded !== 'card:' + cardAt) {
      el.src = audioUrl(audio.cards[deck[cardAt]].file);
      el.playbackRate = rate;
      loaded = 'card:' + cardAt;
    }
    if (el.paused) el.play();
    else el.pause();
  }

  function nextCardAudio() {
    if (cardAt + 1 >= deck.length) {
      playing = false;
      cardAt = deck.length; // done
      return;
    }
    cardAt++;
    el.src = audioUrl(audio.cards[deck[cardAt]].file);
    el.playbackRate = rate;
    loaded = 'card:' + cardAt;
    el.play();
  }

  function switchMode(m) {
    if (el && !el.paused) el.pause();
    loaded = null;
    mode = m;
  }

  // ---- videos -------------------------------------------------------------
  const curUnit = lesson?.unit ?? 1;
  const videos = allVideos
    .filter((v) => v.audio === 'good' && !progress.videos[v.id])
    .sort((a, b) => (a.unit === curUnit ? 0 : 1) - (b.unit === curUnit ? 0 : 1) || a.unit - b.unit || (a.order ?? 0) - (b.order ?? 0));
  const playAll = videos.length ? 'https://www.youtube.com/watch_videos?video_ids=' + videos.slice(0, 50).map((v) => v.id).join(',') : '';

  function toggleVideo(id) {
    if (progress.videos[id]) delete progress.videos[id];
    else progress.videos[id] = { at: Date.now() };
    save();
  }

  // ---- lock screen ------------------------------------------------------
  $effect(() => {
    if (!('mediaSession' in navigator)) return;
    const title = mode === 'lessons' ? (lesson ? `${lesson.id} ${lesson.title}` : 'Software, end to end') : 'Flashcards';
    navigator.mediaSession.metadata = new MediaMetadata({
      title,
      artist: 'Software, end to end',
      album: lesson ? `Unit ${lesson.unit} · ${unitById.get(lesson.unit)?.title}` : '',
      artwork: [{ src: './icon-512.png', sizes: '512x512', type: 'image/png' }],
    });
    const ms = navigator.mediaSession;
    ms.setActionHandler('play', () => el.play());
    ms.setActionHandler('pause', () => el.pause());
    ms.setActionHandler('seekbackward', () => seek(-15));
    ms.setActionHandler('seekforward', () => seek(30));
    ms.setActionHandler('previoustrack', () => (mode === 'lessons' ? toPage(Math.max(0, pageIdx - (time - (track?.pages[pageIdx] ?? 0) > 3 ? 0 : 1))) : null));
    ms.setActionHandler('nexttrack', () => (mode === 'lessons' ? (track && pageIdx + 1 < track.pages.length ? toPage(pageIdx + 1) : seek(1e6)) : nextCardAudio()));
  });

  onDestroy(() => {
    if (el && mode === 'lessons' && lesson) {
      progress.listen = { lesson: lesson.id, time: el.currentTime };
      save();
    }
  });

  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<audio bind:this={el} ontimeupdate={onTime} onended={onEnded} onplay={() => (playing = true)} onpause={() => (playing = false)} preload="none"></audio>

<div class="screen">
  <div class="top"><button class="icon-btn" onclick={() => go('')} aria-label="Back">‹</button><span class="tt">🎧 Listen</span></div>

  <div class="seg">
    <button class:on={mode === 'lessons'} onclick={() => switchMode('lessons')}>Lessons</button>
    <button class:on={mode === 'cards'} onclick={() => switchMode('cards')}>Flashcards</button>
    <button class:on={mode === 'videos'} onclick={() => switchMode('videos')}>Videos</button>
  </div>

  {#if mode === 'lessons'}
    {#if finishedAll || !lesson}
      <div class="note">You've listened up to the end of what's written so far. {#if progress.pendingChecks.length}Check-yourself questions for what you heard are waiting on the home screen.{/if}</div>
    {:else if !track}
      <div class="note">Audio for {lesson.id} {lesson.title} hasn't been recorded yet.</div>
    {:else}
      <div class="drivehead">
        <div class="small">Unit {lesson.unit} · lesson {lessonNo} of {unitCore.length} · about {unitMinutes} min for the unit</div>
        <div class="now">{lesson.id} {lesson.title}</div>
        <div class="small">Page {pageIdx + 1} of {lesson.pages.length}{lesson.pages[pageIdx]?.title ? ' · ' + lesson.pages[pageIdx].title : ''}</div>
        <div class="bar"><i style="width:{(time / Math.max(1, track.seconds)) * 100}%"></i></div>
        <div class="row small"><span>{fmt(time)}</span><span>{fmt(track.seconds)} this lesson</span></div>
        <div class="ctr">
          <button onclick={() => toPage(Math.max(0, pageIdx - 1))} aria-label="Previous page">⏮</button>
          <button onclick={() => seek(-15)} aria-label="Back 15 seconds">↺15</button>
          <button class="play" onclick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
          <button onclick={() => seek(30)} aria-label="Forward 30 seconds">30↻</button>
          <button onclick={() => (pageIdx + 1 < track.pages.length ? toPage(pageIdx + 1) : seek(1e6))} aria-label="Next page">⏭</button>
        </div>
      </div>
      <div class="rates">
        {#each [1, 1.25, 1.5, 1.75] as r}<button class:on={rate === r} onclick={() => setRate(r)}>{r}×</button>{/each}
      </div>
      {#if unitCore[lessonNo]}<div class="small" style="margin-top:12px">Up next: {unitCore[lessonNo].id} {unitCore[lessonNo].title}</div>{/if}
      <div class="note" style="margin-top:12px">Plays on from lesson to lesson, moving your place as it goes — the screen picks up where the audio stopped. Check-yourself questions wait on the home screen for later.</div>
    {/if}
  {:else if mode === 'cards'}
    {#if !deck.length}
      <div class="note">No flashcards yet — they unlock as you finish lessons.</div>
    {:else if cardAt >= deck.length}
      <div class="score">✓</div>
      <div class="hello center">That's all {deck.length}</div>
    {:else}
      <div class="drivehead">
        <div class="small">{deckIsPractice ? 'Practice' : 'Due'} · card {cardAt + 1} of {deck.length}</div>
        <div class="now">{card.front}</div>
        <div class="small">The answer follows after a pause — say it in your head first.</div>
        <div class="ctr">
          <button class="play" onclick={toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
          <button onclick={nextCardAudio} aria-label="Next card">⏭</button>
        </div>
      </div>
      <div class="note">Hands-free run-throughs don't change when cards come back. Rate them on screen to do that.</div>
    {/if}
  {:else}
    {#if !videos.length}
      <div class="note">You've heard every audio-friendly video in the units written so far.</div>
    {:else}
      <a class="btn" href={playAll} target="_blank" rel="noopener" style="text-decoration:none;margin-bottom:8px">▶ Play all in YouTube</a>
      <div class="small" style="margin:6px 0 2px">Tick each one off when you've heard it. YouTube keeps playing with the screen off only with YouTube Premium.</div>
      {#each videos as v}
        <div class="vid">
          <a href={'https://www.youtube.com/watch?v=' + v.id} target="_blank" rel="noopener" class="th" style="background-image:url(https://i.ytimg.com/vi/{v.id}/mqdefault.jpg)" aria-label="Play {v.title}"></a>
          <div style="min-width:0"><b>{v.title}</b><span>{v.channel} · Unit {v.unit} · {v.minutes} min</span></div>
          <button class="chk" class:on={progress.videos[v.id]} onclick={() => toggleVideo(v.id)} aria-label="Mark as heard">{progress.videos[v.id] ? '✓' : ''}</button>
        </div>
      {/each}
    {/if}
  {/if}
</div>
