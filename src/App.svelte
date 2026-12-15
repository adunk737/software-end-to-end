<script>
  import { route } from './lib/router.svelte.js';
  import Today from './screens/Today.svelte';
  import Plan from './screens/Plan.svelte';
  import Session from './screens/Session.svelte';
  import Course from './screens/Course.svelte';
  import Unit from './screens/Unit.svelte';
  import Read from './screens/Read.svelte';
  import Cards from './screens/Cards.svelte';
  import Progress from './screens/Progress.svelte';
  import Drive from './screens/Drive.svelte';
  import Quiz from './screens/Quiz.svelte';

  const tabs = [
    { name: '', label: 'Today', icon: '⌂' },
    { name: 'course', label: 'Course', icon: '☰' },
    { name: 'cards', label: 'Cards', icon: '▢' },
    { name: 'progress', label: 'Progress', icon: '◔' },
  ];
  const tabOf = { '': '', course: 'course', unit: 'course', cards: 'cards', progress: 'progress' };
  let showNav = $derived(route.name in tabOf && !(route.name === 'cards' && route.args[0]));
</script>

<div class="app">
  <!-- Keyed on the whole route, so a screen re-opens fresh when only its
       argument changes (#/drive → #/drive/20). -->
  {#key route.name + '/' + route.args.join('/')}
  {#if route.name === 'plan'}
    <Plan minutes={Number(route.args[0])} />
  {:else if route.name === 'session'}
    <Session />
  {:else if route.name === 'course'}
    <Course />
  {:else if route.name === 'unit'}
    <Unit id={Number(route.args[0])} />
  {:else if route.name === 'read'}
    <Read id={route.args[0]} />
  {:else if route.name === 'quiz'}
    <Quiz unit={Number(route.args[0])} />
  {:else if route.name === 'cards'}
    <Cards mode={route.args[0] ?? ''} />
  {:else if route.name === 'progress'}
    <Progress />
  {:else if route.name === 'drive'}
    <Drive minutes={route.args[0] ? Number(route.args[0]) : 0} />
  {:else}
    <Today />
  {/if}
  {/key}

  {#if showNav}
    <nav class="nav">
      <div class="in">
        {#each tabs as t}
          <a href={'#/' + t.name} class:on={tabOf[route.name] === t.name}><i>{t.icon}</i>{t.label}</a>
        {/each}
      </div>
    </nav>
  {/if}
</div>
