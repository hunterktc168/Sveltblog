<script lang="ts">
  import '../app.css';
  import { supabaseBrowser } from '$lib/supabaseClient';
  import type { LayoutData } from './$types';

  export let data: LayoutData;
  const supabase = supabaseBrowser();

  $: if (data.session) {
    supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token
    });
  }
</script>

<nav class="border-b border-neutral-800 px-6 py-4 flex justify-between items-center">
  <a href="/" class="font-mono text-sm tracking-tight uppercase">The New Machine</a>
  <div class="flex gap-6 text-sm font-mono">
    <a href="/manifesto/1" class="hover:underline underline-offset-4">Manifesto</a>
    <a href="/stress-tester" class="hover:underline underline-offset-4">Stress-Tester</a>
  </div>
</nav>

<main class="min-h-screen bg-neutral-950 text-neutral-100 antialiased">
  <slot />
</main>
