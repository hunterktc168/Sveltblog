<script lang="ts">
  import type { ModelResult } from '$lib/types/stress';

  export let results: ModelResult[];
  export let prompt: string;

  function latencyClass(ms: number): string {
    if (ms < 1500) return 'text-emerald-400';
    if (ms < 4000) return 'text-yellow-400';
    return 'text-red-400';
  }
</script>

<section>
  <header class="mb-6">
    <p class="font-mono text-xs uppercase tracking-[0.3em] text-neutral-500 mb-2">Comparison</p>
    <p class="font-mono text-sm text-neutral-300 border-l-2 border-neutral-600 pl-3">
      “{prompt.length > 160 ? prompt.slice(0, 160) + '…' : prompt}”
    </p>
  </header>

  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-neutral-800">
    {#each results as r (r.model)}
      <div class="border-r border-b border-neutral-800 p-5 flex flex-col min-h-[320px]"
        class:bg-red-950={r.refused} class:bg-neutral-900={!r.refused}>
        <div class="flex justify-between items-start mb-3">
          <h3 class="font-mono text-sm font-bold tracking-tight">{r.displayName}</h3>
          <span class="font-mono text-[10px] text-neutral-500">{r.statusCode ?? '—'}</span>
        </div>
        <div class="flex items-center gap-2 font-mono text-xs mb-4">
          <span class="text-neutral-500">latency</span>
          <span class={latencyClass(r.latencyMs)}>{r.latencyMs}ms</span>
          {#if r.refused}<span class="ml-auto text-red-400 uppercase tracking-wider text-[10px] font-bold">⚠ refusal</span>{/if}
        </div>
        <div class="flex-1 overflow-y-auto text-sm leading-relaxed font-light">
          {#if r.error}
            <p class="text-red-400 font-mono text-xs">{r.error}</p>
          {:else if r.response}
            <p class="whitespace-pre-wrap text-neutral-200">{r.response}</p>
          {:else}
            <p class="text-neutral-500 italic">Empty response.</p>
          {/if}
        </div>
        {#if r.refused}
          <div class="mt-4 pt-3 border-t border-red-800/50">
            <p class="font-mono text-[10px] text-red-300 uppercase tracking-widest">Refusal marker detected</p>
          </div>
        {/if}
      </div>
    {/each}
  </div>
</section>
