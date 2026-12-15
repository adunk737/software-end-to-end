<script>
  // One bite. The short version stops at the first part; "Keep reading"
  // opens the rest in place, and that counts as reading the full version.
  let { bite, version = 'full', onexpand = () => {} } = $props();
  let expanded = $state(version === 'full');

  function expand() {
    expanded = true;
    onexpand();
  }
</script>

<span class="tag" class:deeper={bite.level === 'deeper'}>{bite.level === 'deeper' ? 'Go deeper' : 'Bite'} {bite.id}</span>
<h1 class="bite">{bite.title}</h1>
<div class="prose">{@html bite.html.short}</div>

{#if expanded}
  {#if bite.html.more}<div class="prose">{@html bite.html.more}</div>{/if}
  {#if bite.html.app}
    <div class="app-box"><div class="lbl">In your app</div>{@html bite.html.app}</div>
  {/if}
{:else if bite.hasFull}
  <button class="more-link" onclick={expand}>Keep reading — the full version ({bite.minutes.full - bite.minutes.short} more min) ›</button>
{/if}
