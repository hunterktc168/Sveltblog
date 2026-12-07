import type { LayoutServerLoad } from './$types';
import { supabaseServer } from '$lib/supabaseClient';

export const load: LayoutServerLoad = async ({ cookies }) => {
  const supabase = supabaseServer(cookies);
  const { data: { session } } = await supabase.auth.getSession();
  return { session };
};
