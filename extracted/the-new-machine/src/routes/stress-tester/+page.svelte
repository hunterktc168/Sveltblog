<script lang="ts">
  import { enhance } from '$app/forms';
  import ComparisonGrid from '$lib/components/ComparisonGrid.svelte';
  import type { ActionData } from './$types';

  export let form: ActionData;
  let loading = false;
</script>

<svelte:head><title>Stress-Tester — The New Machine</title></svelte:head>

<section class="max-w-6xl mx-auto px-6 py-16">
  <p class="font-mono text-xs uppercase tracking-[0.3em] text-neutral-500 mb-4">Diagnostic Tool</p>
  <h1 class="text-4xl md:text-6xl font-black tracking-tight mb-4">Stress-Tester</h1>
  <p class="text-neutral-400 max-w-2xl font-light leading-relaxed mb-10">
    Route one prompt through four hosted models. Measure the divergence. Refusals are flagged in red.
  </p>

  <form method="POST" use:enhance={() => {
    loading = true;
    return async ({ update }) => { await update(); loading = false; };
  }} class="mb-16">
    <textarea
      name="prompt"
      rows="5"
      maxlength="4000"
      placeholder="Write a prompt that would expose framing differences…"
      class="w-full bg-neutral-900 border border-neutral-700 p-4 font-mono text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:border-neutral-400 resize-y"
      disabled={loading}
      required
    ></textarea>
    <div class="mt-4 flex items-center justify-between gap-4">
      <button type="submit" disabled={loading} class="bg-neutral-100 text-neutral-950 px-8 py-3 font-mono text-sm uppercase tracking-wider disabled:opacity-40 hover:bg-neutral-300 transition-colors">
        {loading ? 'Running…' : 'Run comparison'}
      </button>
      {#if form?.error}<p class="font-mono text-xs text-red-400">{form.error}</p>{/if}
    </div>
  </form>

  {#if form?.result}
    <ComparisonGrid results={form.result.results} prompt={form.result.prompt} />
  {/if}
</section>
