<script lang="ts">
  import { Tween } from 'svelte/motion'
  import { expoOut } from 'svelte/easing'

  import { page } from '$app/state'
  import { afterNavigate, goto } from '$app/navigation'
  import {
    applyShareParams,
    getDatesContext,
    END_PARAM,
    START_PARAM,
  } from '#lib/stores/dates.svelte.js'
  import { t } from '#lib/i18n/index.js'

  import DateInput from '#lib/components/DateInput.svelte'
  import StatusCard from '#lib/components/StatusCard.svelte'
  import Seo from '#lib/components/Seo.svelte'
  import { fade } from 'svelte/transition'

  const dates = getDatesContext()

  // Dates from a shared link (?setStartDate=…&setEndDate=…) replace the saved ones.
  // Applied during init so SSR renders them and DateInput picks them up when it mounts.
  let stripShareParams = applyShareParams(dates, page.url.searchParams)

  // Then drop the params, so a reload doesn't undo dates the user changes afterwards.
  // Only once: a shallow goto leaves `page.url` as is, so it can't tell us we're done.
  afterNavigate(({ to }) => {
    if (!stripShareParams || !to) return
    stripShareParams = false
    const url = new URL(to.url.href)
    url.searchParams.delete(START_PARAM)
    url.searchParams.delete(END_PARAM)
    goto(url, { shallow: true, replace: true })
  })

  // 0 = Sunday, 1 = Monday, ...
  let weekDay = new Date().getDay() - 1 < 0 ? 6 : new Date().getDay() - 1

  let weekDayTweened = new Tween(0, {
    delay: 3600,
    duration: 1000,
    easing: expoOut,
  })
  $effect(() => {
    weekDayTweened.target = weekDay
  })

  let now = $state(new Date())

  let percentage = $derived.by(() => {
    let totalMs = dates.daysTotal * 24 * 60 * 60 * 1000
    let passedMs = now.getTime() - dates.startDate.getTime()

    return totalMs > 0 ? Math.min((passedMs / totalMs) * 100, 100) : 0
  })

  // Progress animation initial settings
  const INTRO_DELAY = 800
  const INTRO_DURATION = 2000
  let duration = $state(INTRO_DURATION)
  let delay = $state(INTRO_DELAY)
  let round = $state(0)

  // Constantly update "now" after progress animation is done. In an effect, so it never runs
  // on the server and both timers stop when the page is left.
  $effect(() => {
    let interval: ReturnType<typeof setInterval> | undefined
    const timeout = setTimeout(() => {
      delay = 0
      duration = 0
      interval = setInterval(() => {
        now = new Date()
      }, 10)
    }, INTRO_DURATION + INTRO_DELAY)

    return () => {
      clearTimeout(timeout)
      clearInterval(interval)
    }
  })

  const handleProgressEasterEgg = () => {
    if (round < 5) round = 5
    else round = 0
  }

  let showPreciseProgress = $state(false)
  let remainingMs = $derived(dates.endDate.getTime() - now.getTime())
  let remainingSeconds = $derived(remainingMs / 1000)
  let remainingMinutes = $derived(remainingSeconds / 60)
  let remainingHours = $derived(remainingMinutes / 60)
</script>

<Seo
  title={$t('seo.title-home')}
  description={$t('seo.description-home')}
  keywords={$t('seo.keywords-home')}
  canonical="https://abmarsch.ch"
/>

<main>
  <header>
    <h1>{$t('home.title')}</h1>
  </header>
  <div class="kpi-grid">
    <div class="card date-selection">
      <label class="date-label" for="startDate">{$t('home.start')}</label>
      <DateInput id="startDate" bind:value={dates.startDate} />
      <label class="date-label" for="endDate">{$t('home.end')}</label>
      <DateInput id="endDate" bind:value={dates.endDate} />
    </div>
    <div class="week">
      <StatusCard
        title={$t('home.week')}
        value={Math.max(
          0,
          Math.min(Math.ceil(dates.daysPassed / 7), Math.ceil(dates.daysTotal / 7)),
        )}
        text={$t('home.week-text', {
          weeks: Math.max(
            0,
            Math.min(Math.ceil(dates.daysTotal / 7), Math.ceil(dates.daysTotal / 7)),
          ).toString(),
        })}
      />
    </div>
    <button class="progress" onclick={handleProgressEasterEgg} aria-label="Progress details">
      <StatusCard
        title={$t('home.progress')}
        value={Math.max(0, percentage)}
        {round}
        unit="%"
        text={percentage < 100
          ? $t('home.progress-messages')[Math.max(0, Math.floor(percentage / 25))]
          : $t('home.progress-done')}
        {delay}
        {duration}
      />
    </button>
    <button
      class="days-passed"
      aria-label="More details about days passed"
      onclick={() => (showPreciseProgress = !showPreciseProgress)}
    >
      <StatusCard
        title={dates.daysPassed >= 0 ? $t('home.already-done') : $t('home.until-start')}
        value={Math.abs(Math.min(dates.daysTotal, dates.daysPassed))}
        unit={$t('home.days')}
        delay={1600}
        text={$t('home.already-done-text')}
      />
    </button>

    <div class="total-days">
      <StatusCard
        title={$t('home.total')}
        value={dates.daysTotal}
        text={dates.daysLeft <= 0
          ? $t('home.total-over')
          : dates.daysLeft > dates.daysTotal
            ? $t('home.total-not-yet')
            : $t('home.total-message', {
                daysLeft: dates.daysLeft.toString(),
              })}
        delay={2400}
      />
    </div>
    {#if showPreciseProgress}
      <div class="card precise-progress" transition:fade>
        <h2>{$t('home.precise-progress.title')}</h2>
        <div class="group">
          <span>{Math.floor(remainingHours)} </span>
          <span class="unit">{$t('home.precise-progress.hours')}</span>
        </div>
        <div class="group">
          <span>{Math.floor(remainingMinutes)} </span>
          <span class="unit">{$t('home.precise-progress.minutes')}</span>
        </div>
        <div class="group">
          <span>{Math.floor(remainingSeconds)} </span>
          <span class="unit">{$t('home.precise-progress.seconds')}</span>
        </div>
      </div>
    {/if}
    <div class="card soon-weekend">
      <h2>{$t('home.soon-weekend')}</h2>
      <span class="week-day-list">
        {#each $t('home.soon-weekend-days-abbr') as day, i}
          <span class:active-week-day={i <= weekDayTweened.current}>{day}</span>
        {/each}
      </span>
      <p>{$t('home.soon-weekend-messages')[weekDay]}</p>
    </div>
  </div>
  <nav>
    <a href="/ranks">
      <div class="card link-card">
        <div class="link-card-left">
          <h2>{$t('home.learn-by-heart')}</h2>
          <div>
            <span class="link-card-title">{$t('ranks.title')}</span>
          </div>
        </div>
        <div class="link-card-right">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="icon icon-tabler icon-tabler-arrow-right"
            width="64"
            height="64"
            viewBox="0 0 24 24"
            stroke-width="2"
            stroke="currentColor"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path stroke="none" d="M0 0h24v24H0z" fill="none"></path>
            <path d="M5 12l14 0"></path>
            <path d="M13 18l6 -6"></path>
            <path d="M13 6l6 6"></path>
          </svg>
        </div>
      </div>
    </a>
  </nav>
</main>

<style>
  button.days-passed,
  button.progress {
    all: unset;
    cursor: pointer;
  }

  .link-card {
    margin-block: var(--space-l);
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .link-card h2 {
    line-height: var(--globalLineHeight);
    font-size: var(--text-s);
    margin-bottom: var(--space-xs);
  }

  /* looks like the global h1, but the page keeps a single h1 */
  .link-card-title {
    display: block;
    font-size: var(--text-xl);
    font-weight: bold;
    line-height: var(--globalLineHeight);
    margin-bottom: var(--space-l);
    overflow-wrap: break-word;
  }

  /* looks like the global h2: these are field labels, not headings */
  .date-label {
    font-size: var(--text-l);
    font-weight: bold;
    line-height: var(--globalLineHeight);
    margin-bottom: var(--space-l);
    overflow-wrap: break-word;
  }

  .link-card-right {
    padding-inline: var(--space-xl);
  }

  .week-day-list {
    display: flex;
    justify-content: space-between;
  }

  .week-day-list span {
    font-size: 2rem;
    margin-inline: 2px;
    margin-block: 0;
    color: var(--c-bodyDimmed);
  }

  span.active-week-day {
    color: var(--c-accent);
  }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    justify-content: center;
    width: 100%;
    gap: 1rem;
  }

  .kpi-grid > * {
    width: 100%;
  }

  .kpi-grid .date-selection {
    grid-column: 1 / 4;
    display: grid;
    grid-template-columns: 1fr 4fr;
    align-items: center;
    gap: 1rem;
  }

  .kpi-grid .progress {
    grid-column: 2 / 4;
  }

  .kpi-grid .week {
    grid-column: 1 / 2;
  }

  .kpi-grid .days-passed {
    grid-column: 1 / 3;
  }

  .kpi-grid .total-days {
    grid-column: 3 / 4;
  }

  .kpi-grid .precise-progress {
    grid-column: 1 / 4;

    & .group {
      display: flex;
      flex-direction: column;
      align-items: baseline;
      gap: 0.25ch;
      font-size: var(--text-xl);
      color: var(--c-accent);
      line-height: var(--space-xl);
      margin-top: var(--space-xl);

      & .unit {
        font-size: var(--text-s);
        color: var(--c-body);
      }
    }
  }

  .kpi-grid .soon-weekend {
    grid-column: 1 / 4;
  }
</style>
