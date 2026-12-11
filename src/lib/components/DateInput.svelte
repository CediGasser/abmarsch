<script lang="ts">
  import { onMount } from 'svelte'

  interface Props {
    value?: Date
    id?: string | undefined
  }

  let { value = $bindable(new Date()), id = undefined }: Props = $props()

  let input: HTMLInputElement | undefined = $state()

  const dateChange = () => {
    // an emptied or half-typed date is NaN; keep the last valid date until there's a new one
    if (!input || Number.isNaN(input.valueAsNumber)) return
    value = new Date(input.valueAsNumber)
  }

  onMount(() => {
    if (!input) return
    input.valueAsNumber = value.getTime()
  })
</script>

<input {id} type="date" bind:this={input} onchange={dateChange} />

<style>
  input {
    display: block;
    width: 100%;
    min-width: 0;
    max-width: 100%;
    color: var(--c-body);
    padding-inline: var(--textFrameX);
    padding-block: var(--textFrameY);
    font-size: 1.5rem;
    background-color: var(--c-overlay2);
    border: var(--fieldBorderWidth);
    border-radius: var(--radius);
  }
</style>
