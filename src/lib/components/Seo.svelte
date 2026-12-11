<script lang="ts">
  import { page } from '$app/state'

  interface Props {
    title: string
    description?: string | undefined
    keywords?: string | undefined
    canonical?: string | undefined
    type?: 'website' | 'article' | 'book' | 'profile'
    image?: string
    // keeps search engines from listing the page
    noindex?: boolean
  }

  let {
    title,
    description = undefined,
    keywords = undefined,
    canonical = undefined,
    type = 'website',
    image = '/social_preview.webp',
    noindex = false,
  }: Props = $props()

  // link previews need an absolute image URL
  let imageUrl = $derived(new URL(image, page.url.origin).href)
  let robots = $derived(noindex ? 'noindex' : 'index, follow')
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="robots" content={robots} />
  <meta name="googlebot" content={robots} />
  {#if description}
    <meta name="description" content={description} />
  {/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
  {/if}

  {#if keywords}
    <meta name="keywords" content={keywords} />
  {/if}

  <meta property="og:title" content={title} />
  {#if description}
    <meta property="og:description" content={description} />
  {/if}
  {#if canonical}
    <meta property="og:url" content={canonical} />
  {/if}

  <meta property="og:type" content={type} />
  <meta property="og:image" content={imageUrl} />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  {#if description}
    <meta name="twitter:description" content={description} />
  {/if}
  <meta name="twitter:image" content={imageUrl} />
</svelte:head>
