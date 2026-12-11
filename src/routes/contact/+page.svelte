<script lang="ts">
  import { enhance } from '$app/forms'
  import Seo from '#lib/components/Seo.svelte'
  import Textarea from '#lib/components/Textarea.svelte'
  import { maxMessageLength } from '#lib/contact.js'
  import { t } from '#lib/i18n/index.js'
  import type { PageProps } from './$types'

  let { form }: PageProps = $props()

  let sending = $state(false)
</script>

<Seo title={$t('seo.title-contact')} canonical="https://abmarsch.ch/contact" />

<main>
  <h1>{$t('contact.title')}</h1>
  <p>{$t('contact.text')}</p>

  <!-- works without JavaScript too; enhance only keeps the page from reloading -->
  <form
    method="POST"
    use:enhance={() => {
      sending = true
      return async ({ update }) => {
        await update()
        sending = false
      }
    }}
  >
    <label for="message">{$t('contact.message')}:</label>
    <Textarea
      placeholder={$t('contact.message-placeholder')}
      id="message"
      name="message"
      required
      maxlength={maxMessageLength}
      value={form?.message ?? ''}
      aria-invalid={form?.invalid === 'message'}
      aria-describedby={form?.invalid === 'message' ? 'error' : undefined}
    ></Textarea>
    <input
      type="text"
      name="name"
      placeholder="name"
      style="display: none;"
      aria-hidden="true"
      autocomplete="off"
    />

    {#if form?.error}
      <p id="error" class="error" role="alert">
        {$t(form.error, { max: String(maxMessageLength) })}
      </p>
    {/if}

    <input
      type="submit"
      value={sending ? $t('contact.sending') : $t('contact.submit')}
      disabled={sending}
    />
  </form>
</main>

<style>
  main {
    max-width: 800px;
    margin-inline: auto;
  }

  h1 {
    margin-top: 4rem;
  }

  form {
    display: grid;
    gap: var(--space-s);
    margin-top: 3rem;
  }

  label {
    font-weight: bold;
  }

  form :global(textarea[aria-invalid='true']) {
    border-color: var(--c-negative);
  }

  .error {
    color: var(--c-negative);
  }

  input[type='submit'] {
    padding: var(--space-s);
    background-color: var(--c-overlay1);
    color: var(--c-white);
    border: none;
    border-radius: var(--radius);
    cursor: pointer;
  }

  input[type='submit']:hover {
    background-color: var(--c-buttonBg);
  }

  input[type='submit']:disabled {
    opacity: 0.5;
    cursor: progress;
  }
</style>
