<script lang="ts">
  import '#lib/assets/reset.css'
  import '#lib/assets/global.css'

  import { untrack } from 'svelte'
  import { page } from '$app/state'
  import { locales, locale, t } from '#lib/i18n/index.js'
  import {
    buildShareUrl,
    formatShareDate,
    getDates,
    setDatesContext,
  } from '#lib/stores/dates.svelte.js'
  import { trackEvent } from '#lib/stores/utils.js'

  let { data, children } = $props()

  // Only the initial value, on purpose: on the server this picks the request's locale before
  // anything renders (an effect wouldn't run there), afterwards the footer <select> sets the store.
  locale.set(untrack(() => data.locale))

  const dates = setDatesContext(getDates())

  let shareUrl = $derived(buildShareUrl(page.url.origin, dates))
  let copied = $state(false)
  let copiedTimeout: ReturnType<typeof setTimeout> | undefined

  const trackShare = (method: 'clipboard' | 'native') =>
    trackEvent('Dates shared', {
      method,
      startDate: formatShareDate(dates.startDate),
      endDate: formatShareDate(dates.endDate),
    })

  const copyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch (error) {
      console.error('Could not copy share link', error)
      return
    }
    trackShare('clipboard')
    copied = true
    clearTimeout(copiedTimeout)
    copiedTimeout = setTimeout(() => (copied = false), 2000)
  }

  const share = async (event: MouseEvent) => {
    const canShare = 'share' in navigator
    const canCopy = !!navigator.clipboard?.writeText
    // Neither available: let the link open itself, it points at the same dates
    if (!canShare && !canCopy) return

    event.preventDefault()

    if (canShare) {
      try {
        await navigator.share({ title: $t('seo.title-home'), url: shareUrl })
        trackShare('native')
        return
      } catch (error) {
        // The user closed the share sheet
        if (error instanceof DOMException && error.name === 'AbortError') return
        // Otherwise fall back to copying
      }
    }

    if (canCopy) await copyShareUrl()
  }
</script>

{@render children?.()}

<footer>
  <div class="credits">
    <p><a href="https://github.com/CediGasser/abmarsch">Code on GitHub</a></p>
    <p>&copy; {new Date().getFullYear()} by Wm Gasser</p>
  </div>
  <select bind:value={$locale}>
    {#each locales as l}
      <option value={l}>{l}</option>
    {/each}
  </select>
  <a class="share" href={shareUrl} onclick={share}>
    <svg
      xmlns="http://www.w3.org/2000/svg"
      class="icon icon-tabler icon-tabler-share"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      stroke-width="2"
      stroke="currentColor"
      fill="none"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none"></path>
      <path d="M6 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"></path>
      <path d="M18 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"></path>
      <path d="M18 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"></path>
      <path d="M8.7 10.7l6.6 -3.4"></path>
      <path d="M8.7 13.3l6.6 3.4"></path>
    </svg>
    <span aria-live="polite">{copied ? $t('general.share-copied') : $t('general.share')}</span>
  </a>
  <ul class="footer-links">
    <li><a href="/contact">{$t('general.link-contact')}</a></li>
    <li><a href="/privacy">{$t('general.link-privacy')}</a></li>
  </ul>
</footer>

<style>
  a {
    color: var(--c-body);
    text-decoration: none;
  }

  a:hover {
    text-decoration: underline;
  }

  footer {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: var(--space-2xl);
    padding: var(--space-l);
    background-color: var(--c-overlay1);
    color: var(--c-body);
    font-size: 0.8rem;
    top: 100dvh;
  }

  footer .footer-links {
    list-style: none;
    padding: 0;
  }

  footer .share {
    display: inline-flex;
    align-items: center;
    gap: var(--space-s);
  }

  /* Below this the four items no longer fit on one row (French is the widest). Instead of letting
     them wrap unevenly, pair them up: the two text blocks on top, the two controls below. */
  @media (width < 48rem) {
    footer {
      display: grid;
      grid-template-columns: auto auto;
      grid-template-areas:
        'credits links'
        'share locale';
      justify-content: space-between;
      justify-items: start;
      align-items: center;
      gap: var(--space-xl) var(--space-l);
    }

    footer .credits {
      grid-area: credits;
      align-self: start;
    }

    footer .footer-links {
      grid-area: links;
      align-self: start;
    }

    footer .share {
      grid-area: share;
    }

    footer select {
      grid-area: locale;
    }
  }
</style>
