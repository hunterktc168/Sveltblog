<script lang="ts">
  import type { PageData } from './$types';
  export let data: PageData;

  // Minimal Markdown renderer for the seeded editorial content.
  // For arbitrary public submissions, replace with a vetted parser + sanitizer.
  function renderMarkdown(source: string): string {
    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
       .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    return source.split(/\n{2,}/).map((block) => {
      const heading = block.match(/^(#{2,3})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length;
        return `<h${level}>${escapeHtml(heading[2])}</h${level}>`;
      }
      const safe = escapeHtml(block)
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
      return `<p>${safe}</p>`;
    }).join('');
  }
</script>

<svelte:head>
  <title>Part {data.part.part_number} — {data.part.title}</title>
</svelte:head>

<article class="max-w-2xl mx-auto px-6 py-20">
  <p class="font-mono text-xs uppercase tracking-[0.3em] text-neutral-500 mb-4">Part {data.part.part_number} of IV</p>
  <h1 class="text-4xl md:text-5xl font-black tracking-tight mb-12">{data.part.title}</h1>
  <div class="prose prose-invert prose-neutral max-w-none font-light leading-relaxed">
    {@html renderMarkdown(data.part.content_markdown)}
  </div>
  <nav class="mt-20 pt-8 border-t border-neutral-800 flex justify-between font-mono text-sm">
    {#if data.part.part_number > 1}
      <a href="/manifesto/{data.part.part_number - 1}" class="hover:underline">← Part {data.part.part_number - 1}</a>
    {:else}<span></span>{/if}
    {#if data.part.part_number < 4}
      <a href="/manifesto/{data.part.part_number + 1}" class="hover:underline">Part {data.part.part_number + 1} →</a>
    {/if}
  </nav>
</article>
