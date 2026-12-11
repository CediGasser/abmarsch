<script lang="ts">
  import Seo from '#lib/components/Seo.svelte'
  import { t } from '#lib/i18n/index.js'
</script>

<!-- only reached by sending the contact form, nothing to find in search -->
<Seo title={$t('seo.title-thx')} noindex />

<main>
  <h1>{$t('general.thanks')}</h1>
</main>

<style>
  main {
    display: flex;
    justify-content: center;
    align-items: center;
  }
</style>
