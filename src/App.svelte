<script>
  import { route } from './lib/router.svelte.js';
  import Today from './screens/Today.svelte';
  import Welcome from './screens/Welcome.svelte';
  import Learn from './screens/Learn.svelte';
  import Read from './screens/Read.svelte';
  import Course from './screens/Course.svelte';
  import Unit from './screens/Unit.svelte';
  import Cards from './screens/Cards.svelte';
  import Progress from './screens/Progress.svelte';
  import Listen from './screens/Listen.svelte';
  import Quiz from './screens/Quiz.svelte';
  import Checks from './screens/Checks.svelte';
  import Exam from './screens/Exam.svelte';

  const tabs = [
    { name: '', label: 'Home', icon: '⌂' },
    { name: 'course', label: 'Course', icon: '☰' },
    { name: 'cards', label: 'Review', icon: '▢' },
    { name: 'progress', label: 'Progress', icon: '◔' },
  ];
  const tabOf = { '': '', course: 'course', unit: 'course', cards: 'cards', progress: 'progress' };
  let showNav = $derived(route.name in tabOf && !(route.name === 'cards' && route.args[0]));
</script>

<div class="app">
  <!-- Keyed on the whole route, so a screen re-opens fresh when only its
       argument changes (#/read/1.4/2 → #/read/1.4/3). -->
  {#key route.name + '/' + route.args.join('/')}
    {#if route.name === 'continue'}
      <Welcome />
    {:else if route.name === 'learn'}
      <Learn />
    {:else if route.name === 'read'}
      <Read id={route.args[0]} n={Number(route.args[1] ?? 1)} />
    {:else if route.name === 'course'}
      <Course />
    {:else if route.name === 'unit'}
      <Unit id={Number(route.args[0])} />
    {:else if route.name === 'quiz'}
      <Quiz unit={Number(route.args[0])} />
    {:else if route.name === 'exam'}
      <Exam n={Number(route.args[0])} />
    {:else if route.name === 'checks'}
      <Checks />
    {:else if route.name === 'cards'}
      <Cards mode={route.args[0] ?? ''} />
    {:else if route.name === 'progress'}
      <Progress />
    {:else if route.name === 'listen'}
      <Listen />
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
