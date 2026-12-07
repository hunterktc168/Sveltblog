import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { supabaseServer } from '$lib/supabaseClient';

export const load: PageServerLoad = async ({ params, cookies }) => {
  const partNumber = Number(params.part);
  if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 4) {
    throw error(404, 'Part not found');
  }

  const supabase = supabaseServer(cookies);
  const { data: part, error: dbError } = await supabase
    .from('manifesto_parts')
    .select('id, part_number, title, content_markdown, publish_date')
    .eq('part_number', partNumber)
    .lte('publish_date', new Date().toISOString())
    .single();

  if (dbError || !part) throw error(404, 'Part not found');
  return { part };
};
