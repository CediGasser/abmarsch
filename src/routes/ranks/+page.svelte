<script lang="ts">
  import { t } from '#lib/i18n/index.js'
  import RankCard from '#lib/components/RankCard.svelte'
  import Seo from '#lib/components/Seo.svelte'
  import SwipeCardsContainer from '#lib/components/SwipeCardsContainer.svelte'
  import allRanks from './ranks.json'
  import { shuffleArray, trackEvent } from '#lib/stores/utils.js'
  import RetriesMeter from '#lib/components/RetriesMeter.svelte'
  import { tick } from 'svelte'
  import { SvelteMap } from 'svelte/reactivity'
  import Divider from '#lib/components/Divider.svelte'
  import type { Rank } from '#lib/ranks.js'

  const rankByPlace = new Map<number, Rank>(allRanks.map((rank) => [rank.place, rank]))

  const shuffledRanks = (): Rank[] => shuffleArray(structuredClone(allRanks))

  // Restores the last game from localStorage, or starts a new one. Retries are keyed by place:
  // the stored objects aren't the ones in `ranks` after a reload. Older saves keyed them by the
  // whole rank and could hold one rank twice, so take the highest count.
  const loadGameState = () => {
    try {
      const stored = JSON.parse(localStorage.getItem('gameState') ?? 'null')
      if (!Array.isArray(stored?.ranks)) {
        return { ranks: shuffledRanks(), retries: new SvelteMap<number, number>() }
      }

      const ranks = (stored.ranks as Pick<Rank, 'place'>[])
        .map(({ place }) => rankByPlace.get(place))
        .filter((rank) => rank !== undefined)
      const retries = new SvelteMap<number, number>()
      for (const [key, count] of (stored.retries ?? []) as [number | Rank, number][]) {
        const place = typeof key === 'number' ? key : key.place
        retries.set(place, Math.max(retries.get(place) ?? 0, count))
      }
      return { ranks, retries }
    } catch (error) {
      console.error('Failed to parse stored ranks:', error)
      return { ranks: shuffledRanks(), retries: new SvelteMap<number, number>() }
    }
  }

  const initial = loadGameState()
  let appState: 'playing' | 'ended' = $state(initial.ranks.length === 0 ? 'ended' : 'playing')
  let ranks = $state<Rank[]>(initial.ranks)
  // retries per place; 0 means right on the first try
  const retries = initial.retries
  let maxRetries = $derived(Math.max(...retries.values(), 0))

  // the answered ranks for the summary, leaving out places no longer in ranks.json
  let results = $derived(
    [...retries].flatMap(([place, count]) => {
      const rank = rankByPlace.get(place)
      return rank ? [{ rank, count }] : []
    }),
  )
  let retried = $derived(results.filter((r) => r.count >= 1).sort((a, b) => b.count - a.count))
  let firstTryRight = $derived(results.filter((r) => r.count <= 0))

  const onCardSwipe = (item: Rank, direction: string) => {
    // remove card from stack
    ranks = ranks.filter((rank) => rank.place !== item.place)

    if (direction === 'left') {
      // Readd card somewhere in the stack
      readdCard(item)

      retries.set(item.place, (retries.get(item.place) ?? 0) + 1)

      // Analytics tracking
      trackEvent('Rank swiped left', { rank: item.name })
    } else if (direction === 'right') {
      // Correct answer, add 0 in case it was never left swiped
      if (!retries.has(item.place)) {
        retries.set(item.place, 0)
      }

      // If there are no more cards left, end the game
      if (ranks.length === 0) {
        onCardsEnd()
      }

      // Analytics tracking
      trackEvent('Rank swiped right', { rank: item.name })
    }
  }

  const readdCard = async (item: Rank) => {
    const randomIndex = Math.ceil((Math.random() * ranks.length) / 2 + ranks.length / 2)
    await tick() // Ensure the DOM is updated before re-adding the card
    ranks.splice(randomIndex, 0, item)
  }

  const onCardsEnd = () => {
    if (appState === 'playing') {
      appState = 'ended'

      // Analytics tracking
      const totalRetries = Array.from(retries.values()).reduce((acc, count) => acc + count, 0)

      if (totalRetries === 0) {
        trackEvent('Ranks completed perfectly')
      } else {
        trackEvent('Ranks completed with retries', { retries: totalRetries })
      }
    }
  }

  const saveGameState = () => {
    const gameState = {
      ranks,
      retries: Array.from(retries.entries()),
    }
    localStorage.setItem('gameState', JSON.stringify(gameState))
  }

  $effect(() => {
    saveGameState()
  })

  const restartGame = () => {
    appState = 'playing'
    ranks = shuffledRanks()
    retries.clear()
  }
</script>

<Seo
  title={$t('seo.title-ranks')}
  description={$t('seo.description-ranks')}
  keywords={$t('seo.keywords-ranks')}
  canonical="https://abmarsch.ch/ranks"
/>

<main>
  {#if appState === 'playing'}
    <span class="ranks-count">{allRanks.length - ranks.length} / {allRanks.length}</span>
    <SwipeCardsContainer items={ranks} {onCardSwipe}>
      {#snippet cardSnippet({ name, src, lazyLoad })}
        <RankCard name={$t(name)} {src} {lazyLoad} />
      {/snippet}
    </SwipeCardsContainer>
  {:else if appState === 'ended'}
    <div class="summary">
      {#if firstTryRight.length >= allRanks.length}
        <h1 class="ef">{$t('ranks.ended.ef')}</h1>
      {:else}
        <h1 class="nef">{$t('ranks.ended.nef')}</h1>
      {/if}
      <p>
        {$t('ranks.ended.text', {
          count: firstTryRight.length.toString(),
          total: allRanks.length.toString(),
        })}
      </p>
    </div>
    {#if firstTryRight.length < allRanks.length}
      <div class="card stats">
        <h2>{$t('ranks.ended.evaluation')}</h2>
        <ol>
          {#each retried as { rank, count } (rank.place)}
            <li>
              <RetriesMeter retries={count} {rank} {maxRetries} />
            </li>
          {/each}
        </ol>
        <Divider text={$t('ranks.ended.first-try-right')} />
        <ul>
          {#each firstTryRight as { rank, count } (rank.place)}
            <li>
              <RetriesMeter retries={count} {rank} {maxRetries} />
            </li>
          {/each}
        </ul>
      </div>
    {/if}
    <button onclick={restartGame}>{$t('ranks.ended.restart')}</button>
  {/if}
</main>

<style>
  button {
    width: 100%;
    padding: var(--space-m);
    font-size: 1.25rem;
    background-color: var(--c-accent);
    color: var(--c-accentContrasted);
    border-radius: var(--radius-sm);
    cursor: pointer;
    border: none;
  }

  main {
    display: flex;
    flex-direction: column;
    gap: var(--space-l);
  }

  span.ranks-count {
    font-size: var(--text-xl);
    text-align: center;
    margin-top: var(--space-l);
    font-weight: bold;
  }

  .summary {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: var(--space-l);
  }

  .summary h1.nef {
    color: var(--c-secondary);
  }

  .summary h1.ef {
    color: var(--c-accent);
  }

  .summary p {
    font-size: 1.25rem;
    text-align: center;
    max-width: 600px;
  }

  .stats {
    display: flex;
    flex-direction: column;
    gap: var(--space-m);
    height: 50vh;
    overflow: scroll;
    scrollbar-gutter: stable;
  }

  ol {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: var(--space-m);
    margin-bottom: var(--space-l);
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(2rem, 1fr));
    gap: var(--space-m);

    list-style: none;
    padding: 0;
    margin: 0;
  }
</style>
