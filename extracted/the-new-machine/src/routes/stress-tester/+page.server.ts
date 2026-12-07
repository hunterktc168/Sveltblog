import type { Actions } from './$types';
import { error } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';
import { supabaseServer } from '$lib/supabaseClient';
import type { StressTestResponse } from '$lib/types/stress';

export const actions: Actions = {
  default: async ({ request, cookies }) => {
    const formData = await request.formData();
    const prompt = formData.get('prompt')?.toString().trim() ?? '';
    if (!prompt || prompt.length > 4000) {
      return { error: 'Prompt is required (max 4000 characters).' };
    }

    let res: Response;
    try {
      res = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/stress-test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${PUBLIC_SUPABASE_ANON_KEY}`,
          apikey: PUBLIC_SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ prompt })
      });
    } catch {
      return { error: 'Unable to reach the stress-tester. Retry.' };
    }

    if (!res.ok) {
      return { error: 'The stress-tester encountered a provider failure. Retry.' };
    }

    const data = await res.json() as StressTestResponse;
    if (!Array.isArray(data.results)) {
      return { error: 'The stress-tester returned an invalid response. Retry.' };
    }

    // Best-effort audit write. Await it, but never let an audit failure block results.
    try {
      const supabase = supabaseServer(cookies);
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from('stress_test_runs').insert({
        user_id: session?.user?.id ?? null,
        prompt_text: prompt,
        model_responses_json: data.results
      });
    } catch {
      // Audit logging is intentionally non-blocking.
    }

    return { result: data };
  }
};
