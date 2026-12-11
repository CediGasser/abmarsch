<script lang="ts">
  import { t } from '#lib/i18n/index.js'
</script>

<svelte:head>
  <!-- only reached by sending the contact form, nothing to find in search -->
  <meta name="robots" content="noindex" />
</svelte:head>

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
